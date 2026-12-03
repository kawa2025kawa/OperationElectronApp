// electron/features/operation/application/operationScheduler.ts

import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { clearSpreadsheetMasterDataCache } from "@electron/features/masterData/application/spreadsheetMasterDataManager";
import {
  isAutoWorkType,
  isRunningStatus,
  normalizeKanriNo,
} from "@electron/features/operation/domain/operationRules";
import {
  executeSingleScriptJob,
  getScriptKeysForOperation,
} from "@electron/features/operation/runners/scriptRunner";
import {
  registerOperationTargets,
} from "./statusLifecycleService";
import {
  getRegisteredTargets,
  getStatus,
  onReadyStatus,
  type StatusTarget,
} from "./statusState";
import {
  recalculateAllStatuses,
  updateStatus,
} from "./statusUpdater";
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
import { JST_TIME_ZONE } from "@shared/utils/sharedUtils";
import {
  syncReadyTrackerStatus,
  syncStatuses,
} from "./operationStatusEvaluator";

const POLLING_INTERVAL_MS = 60_000;
const MAX_CONCURRENT_JOBS = 4;
const MAX_CONCURRENT_BROWSER_JOBS = 1;
const BROWSER_HEAVY_KANRI_NOS = new Set<string>(["N250", "N31"]);

let pollingTimer: NodeJS.Timeout | null = null;
let isPollingActive = false;
let isCycleExecuting = false;
let lastPollingJstDateKey: string | null = null;
let unsubscribeReadyStatus: (() => void) | null = null;

function getCurrentJstDateKey(): string {
  return format(new TZDate(new Date(), JST_TIME_ZONE), "yyyy-MM-dd");
}

const readyQueue: StatusTarget[] = [];
/** キュー待機中およびワーカー実行中の管理No（二重エンキュー防止） */
const activeKanriNos = new Set<string>();
/** 現在のポーリングサイクル内で既にエンキューされた管理No（同一サイクル内の重複起動防止） */
const queuedInCurrentCycle = new Set<string>();

let activeWorkerCount = 0;
let activeBrowserWorkerCount = 0;

const isReadyOrRunning = (kanriNo: string): boolean => {
  const currentStatus = getStatus(kanriNo)?.status;
  return currentStatus === JOB_STATUS.READY || isRunningStatus(currentStatus);
};

const isBrowserHeavyJob = (kanriNo: string): boolean =>
  BROWSER_HEAVY_KANRI_NOS.has(normalizeKanriNo(kanriNo).toUpperCase());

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

function dequeueNextRunnableTarget(): StatusTarget | undefined {
  for (let index = 0; index < readyQueue.length; index += 1) {
    const candidate = readyQueue[index];
    const kanriNo = normalizeKanriNo(candidate.kanriNo);
    const heavy = isBrowserHeavyJob(kanriNo);

    if (heavy && activeBrowserWorkerCount >= MAX_CONCURRENT_BROWSER_JOBS) {
      continue;
    }

    readyQueue.splice(index, 1);
    return candidate;
  }

  return undefined;
}

function dispatchWorkers(): void {
  if (!isPollingActive) return;

  while (
    activeWorkerCount < MAX_CONCURRENT_JOBS &&
    readyQueue.length > 0
  ) {
    const target = dequeueNextRunnableTarget();
    if (!target) {
      break;
    }

    const kanriNo = normalizeKanriNo(target.kanriNo);
    if (!kanriNo) {
      continue;
    }

    const heavy = isBrowserHeavyJob(kanriNo);
    activeWorkerCount += 1;
    if (heavy) {
      activeBrowserWorkerCount += 1;
    }

    void (async () => {
      try {
        await processReadyTarget(target);
      } catch (error) {
        console.error(
          `[Scheduler] ジョブ処理失敗 (kanriNo=${kanriNo}):`,
          error,
        );
      } finally {
        activeKanriNos.delete(kanriNo);
        activeWorkerCount = Math.max(0, activeWorkerCount - 1);
        if (heavy) {
          activeBrowserWorkerCount = Math.max(
            0,
            activeBrowserWorkerCount - 1,
          );
        }
        dispatchWorkers();
      }
    })();
  }
}

function enqueueReadyTarget(
  target: StatusTarget,
  fromPollingCycle = false,
): void {
  if (!isPollingActive || !isAutoWorkType(target.workType)) return;

  const kanriNo = normalizeKanriNo(target.kanriNo);
  if (!kanriNo || !isReadyOrRunning(kanriNo)) {
    return;
  }

  if (activeKanriNos.has(kanriNo)) {
    return;
  }

  if (fromPollingCycle && queuedInCurrentCycle.has(kanriNo)) {
    return;
  }

  activeKanriNos.add(kanriNo);
  queuedInCurrentCycle.add(kanriNo);
  readyQueue.push(target);
  dispatchWorkers();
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
  queuedInCurrentCycle.clear();

  try {
    await refreshTargetsOnDateRollover();

    const targets = getRegisteredTargets();
    if (targets.length > 0) {
      recalculateAllStatuses();
      await syncStatuses(targets);
      recalculateAllStatuses();
      for (const target of targets) {
        enqueueReadyTarget(target, true);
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
  unsubscribeReadyStatus = onReadyStatus((target) =>
    enqueueReadyTarget(target, false),
  );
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
  activeKanriNos.clear();
  queuedInCurrentCycle.clear();
  if (wasActive) {
    notifyPollingStateChanged(false);
  }
}
