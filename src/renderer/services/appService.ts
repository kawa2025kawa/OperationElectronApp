// src/renderer/services/appService.ts

import { toast } from "sonner";
import { operationService } from "@renderer/features/operation/service/operationService";
import { APP_VIEW_IDS, VIEW_MODES } from "@renderer/registry/appRegistry";
import { updateService } from "@renderer/services/updateService";
import { useAppStore } from "@renderer/store";
import {
  createInitStatusPatch,
  INIT_STATUS_GROUPS,
} from "@renderer/types/initializationTypes";
import { SHEETS } from "@shared/types/spreadsheet/spreadsheetTypes";

// 運用データおよび不定期運用データの読み込みと初期化を行う。
async function loadOperationData(): Promise<void> {
  const store = useAppStore.getState();

  const markOperationDataFailed = (): void => {
    store.setInitStatus(
      createInitStatusPatch(INIT_STATUS_GROUPS.operationData, "NG"),
    );
  };

  try {
    const activeFlags = await operationService.getActiveFlags();
    store.applyCenterFlags(activeFlags);

    const masterData = await store.fetchMasterData();

    if (!masterData) {
      const errorMessage =
        Object.values(useAppStore.getState().sheetErrors).find(Boolean) ??
        "マスターデータの取得に失敗しました";
      toast.error(errorMessage);
      markOperationDataFailed();
      return;
    }

    if (!masterData.dailyUpdateStatus.isUpdatedToday) {
      toast.warning(
        masterData.dailyUpdateStatus.warningMessage ??
          "スプレッドシートのデータが本日更新されていません",
        { duration: 15000 },
      );
    }

    const operationMasterFailed = Boolean(
      masterData.errors[SHEETS.OPERATION.sheetName],
    );
    const irregularMasterFailed = Boolean(
      masterData.errors[SHEETS.IRREGULAR.sheetName],
    );

    if (operationMasterFailed || irregularMasterFailed) {
      markOperationDataFailed();
      return;
    }

    await operationService.initializeStatus();
    await operationService.registerTargets();
  } catch (error) {
    console.error("[AppService] Failed to initialize operation data:", error);
    markOperationDataFailed();
    return;
  }

  await store.fetchStatusSummary();

  const [operationResult, irregularResult] = await Promise.allSettled([
    store.fetchTableData(VIEW_MODES.OPERATION),
    operationService.getTableData(VIEW_MODES.IRREGULAR),
  ]);

  store.setInitStatus({
    operation: operationResult.status === "fulfilled" ? "OK" : "NG",
    irregular: irregularResult.status === "fulfilled" ? "OK" : "NG",
  });

  if (operationResult.status === "rejected") {
    console.error(
      "[AppService] Failed to fetch operation data:",
      operationResult.reason,
    );
  }

  if (irregularResult.status === "rejected") {
    console.error(
      "[AppService] Failed to fetch irregular data:",
      irregularResult.reason,
    );
  }
}

// アプリケーション全体の初期化シーケンスを実行する。
async function initializeAppData(): Promise<void> {
  const store = useAppStore.getState();

  if (!(await updateService.check())) {
    console.warn("[AppService] Update check failed; skipping initialization.");
    store.settleUnsettledAsNg();
    return;
  }

  store.setInitStatus({ auth: "LOADING" });

  if (!(await store.checkAuthStatus())) {
    store.settleUnsettledAsNg();
    store.setCurrentView(APP_VIEW_IDS.AUTH);
    return;
  }

  store.setInitStatus({ auth: "OK" });
  store.setCurrentView(APP_VIEW_IDS.OPERATION);

  await loadOperationData();
}

export const appService = {
  initializeAppData,
  loadOperationData,
};