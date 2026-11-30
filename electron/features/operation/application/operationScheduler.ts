// electron/features/operation/application/operationScheduler.ts

import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { clearSpreadsheetMasterDataCache } from "@electron/features/masterData/application/spreadsheetMasterDataManager";
import {
  isAutoWorkType,
  normalizeKanriNo,
} from "@electron/features/operation/domain/operationRules";
import {
  executeSingleScriptJob,
  getScriptKeysForOperation,
} from "@electron/features/operation/runners/scriptRunner";
import {
  getRegisteredTargets,
  getStatus,
  onReadyStatus,
  recalculateAllStatuses,
  registerOperationTargets,
  updateStatus,
  type StatusTarget,
} from "@electron/features/operation/application/statusManager";
import {
  notifyPollingCycleCompleted,
  notifyPollingStateChanged,
} from "@electron/features/operation/application/statusState";
import { executeScriptAndApplyStatus } from "@electron/features/operation/application/scriptExecutionService";
import {
  JOB_STATUS,
  type JobResult,
  type OperationViewItem,
} from "@shared/types/operation/operationTypes";
import {
  syncReadyTrackerStatus,
  syncStatuses,
} from "./operationStatusEvaluator";

const JST_TIME_ZONE = "Asia/Tokyo" as const;
const POLLING_INTERVAL_MS = 60_000;
let pollingTimer: NodeJS.Timeout | null = null;
let isPollingActive = false;
let isCycleExecuting = false;
let lastPollingJstDateKey: string | null = null;
let unsubscribeReadyStatus: (() => void) | null = null;

function getCurrentJstDateKey(): string {
  return format(new TZDate(new Date(), JST_TIME_ZONE), "yyyy-MM-dd");
}

const readyQueue: StatusTarget[] = [];
const queuedKanriNos = new Set<string>();
let isProcessingReadyQueue = false;

const isReadyOrRunning = (kanriNo: string): boolean => {
  const currentStatus = getStatus(kanriNo)?.status;
  return (
    currentStatus === JOB_STATUS.READY ||
    currentStatus === JOB_STATUS.SCRIPT_RUNNING
  );
};

async function executeScript(
  kanriNo: string,
  scriptKey: string,
): Promise<JobResult> {
  updateStatus({
    kanriNo,
    status: JOB_STATUS.SCRIPT_RUNNING,
    startTime: new Date().toISOString(),
  });

  if (normalizeKanriNo(kanriNo) === "N250") {
    console.info(
      `[N250][Scheduler] 自動実行開始: ${new Date().toLocaleString("ja-JP")}`,
    );
  }

  return executeScriptAndApplyStatus(kanriNo, () =>
    executeSingleScriptJob(kanriNo, scriptKey),
  );
}

async function executeReadyJob(item: OperationViewItem): Promise<void> {
  const { kanriNo } = item;
  if (!isReadyOrRunning(kanriNo) || !isAutoWorkType(item.workType)) return;

  const scriptKeys = getScriptKeysForOperation(
    kanriNo,
    item.ScriptKeys,
    item.workType,
  )
    .filter((e) => e.executionTypes?.includes("auto"))
    .map((e) => e.key.trim())
    .filter(Boolean);

  if (scriptKeys.length === 0) return;

  try {
    for (const key of scriptKeys) {
      const result = await executeScript(kanriNo, key);
      if (
        result.success === false ||
        result.kind === "needsAction" ||
        result.kind === "running"
      ) {
        return;
      }
    }
  } catch (error) {
    console.error(
      `[Scheduler] ジョブ実行中に予期しないエラー (kanriNo=${kanriNo}):`,
      error,
    );
  }
}

async function processReadyTarget(target: StatusTarget): Promise<void> {
  const kanriNo = normalizeKanriNo(target.kanriNo);
  if (!kanriNo || !isReadyOrRunning(kanriNo)) return;

  await syncReadyTrackerStatus(target);
  if (isReadyOrRunning(kanriNo)) {
    await executeReadyJob(target);
  }
}

async function processReadyQueue(): Promise<void> {
  if (isProcessingReadyQueue) return;
  isProcessingReadyQueue = true;
  try {
    while (readyQueue.length > 0) {
      const target = readyQueue.shift()!;
      const kanriNo = normalizeKanriNo(target.kanriNo);
      queuedKanriNos.delete(kanriNo);
      if (!kanriNo) continue;

      try {
        await processReadyTarget(target);
      } catch (error) {
        console.error(
          `[Scheduler] ジョブ処理失敗 (kanriNo=${kanriNo}):`,
          error,
        );
      }
    }
  } finally {
    isProcessingReadyQueue = false;
  }
}

function enqueueReadyTarget(target: StatusTarget): void {
  if (!isAutoWorkType(target.workType)) return;

  const kanriNo = normalizeKanriNo(target.kanriNo);
  if (!kanriNo || !isReadyOrRunning(kanriNo) || queuedKanriNos.has(kanriNo)) {
    return;
  }

  queuedKanriNos.add(kanriNo);
  readyQueue.push(target);
  void processReadyQueue();
}

async function refreshTargetsOnDateRollover(): Promise<void> {
  const todayKey = getCurrentJstDateKey();
  if (lastPollingJstDateKey === null) {
    lastPollingJstDateKey = todayKey;
    return;
  }

  if (lastPollingJstDateKey === todayKey) {
    return;
  }

  console.info(
    `[Scheduler] JST日付変更を検知 (${lastPollingJstDateKey} -> ${todayKey})。マスタ・監視対象を再同期します。`,
  );
  await clearSpreadsheetMasterDataCache();
  await registerOperationTargets();
  lastPollingJstDateKey = todayKey;
}

async function runPollingCycle(): Promise<void> {
  if (isCycleExecuting || !isPollingActive) return;
  isCycleExecuting = true;
  try {
    await refreshTargetsOnDateRollover();

    const targets = getRegisteredTargets();
    if (targets.length > 0) {
      recalculateAllStatuses();
      await syncStatuses(targets);
      recalculateAllStatuses();
      for (const target of targets) {
        enqueueReadyTarget(target);
      }
    }
    notifyPollingCycleCompleted();
  } catch (error) {
    console.error("[Scheduler] ポーリングエラー:", error);
  } finally {
    isCycleExecuting = false;
    scheduleNextCycle();
  }
}

function scheduleNextCycle(): void {
  if (!isPollingActive) return;
  if (pollingTimer !== null) clearTimeout(pollingTimer);
  pollingTimer = setTimeout(() => void runPollingCycle(), POLLING_INTERVAL_MS);
}

export function startPolling(): void {
  if (isPollingActive) return;
  isPollingActive = true;
  lastPollingJstDateKey = getCurrentJstDateKey();
  unsubscribeReadyStatus = onReadyStatus(enqueueReadyTarget);
  notifyPollingStateChanged(true);
  void runPollingCycle();
}

export function stopPolling(): void {
  const wasActive = isPollingActive;
  isPollingActive = false;
  if (pollingTimer !== null) {
    clearTimeout(pollingTimer);
    pollingTimer = null;
  }
  unsubscribeReadyStatus?.();
  unsubscribeReadyStatus = null;
  readyQueue.length = 0;
  queuedKanriNos.clear();
  if (wasActive) {
    notifyPollingStateChanged(false);
  }
}