// src/renderer/store/slices/operationStatusSlice.ts

import type { StateCreator } from "zustand";

import { usePollingToastStore } from "@renderer/components/ui/toast/pollingToastStore";
import { operationService } from "@renderer/features/operation/service/operationService";
import {
  ALL_VIEW_MODES,
  VIEW_MODES,
  type ViewMode,
} from "@shared/types/registry/viewDefinition";
import type { AppState } from "@renderer/store";
import type {
  OperationStatusNotification,
  OperationStatusState,
  OperationViewItem,
} from "@shared/types/operation/operationTypes";

type OperationStatusUpdate = Pick<
  OperationStatusState,
  "kanriNo" | "status" | "comment"
>;

function createEmptyRowsByMode(): Record<ViewMode, OperationViewItem[]> {
  return Object.fromEntries(
    ALL_VIEW_MODES.map((mode) => [mode, []]),
  ) as unknown as Record<ViewMode, OperationViewItem[]>;
}

/** 表示モードに対応する最新の行配列を取得する共通セレクタ */
export function selectRowsForMode(
  state: Pick<
    OperationStatusSlice,
    "tableRows" | "tableRowsMode" | "tableRowsByMode"
  >,
  mode: ViewMode,
): OperationViewItem[] {
  return state.tableRowsMode === mode
    ? state.tableRows
    : (state.tableRowsByMode[mode] ?? []);
}

/** Operation と TODAY の行データを重複排除して合算する共通セレクタ */
export function selectMergedOperationAndTodayRows(
  state: Pick<
    OperationStatusSlice,
    "tableRows" | "tableRowsMode" | "tableRowsByMode"
  >,
): OperationViewItem[] {
  const operationRows = selectRowsForMode(state, VIEW_MODES.OPERATION);
  const todayRows = selectRowsForMode(state, VIEW_MODES.TODAY);
  const seenKanriNos = new Set<string>();
  const merged: OperationViewItem[] = [];

  for (const row of [...operationRows, ...todayRows]) {
    const key = row.kanriNo.trim();
    if (!key || seenKanriNos.has(key)) continue;
    seenKanriNos.add(key);
    merged.push(row);
  }

  return merged;
}

/** サマリーフィルタ有無と表示モードに応じて表示対象の行配列を取得する共通セレクタ */
export function selectActiveOperationRows(
  state: Pick<
    OperationStatusSlice,
    "tableRows" | "tableRowsMode" | "tableRowsByMode"
  >,
  mode: ViewMode,
  isSummaryFilterActive: boolean,
): OperationViewItem[] {
  return isSummaryFilterActive
    ? selectMergedOperationAndTodayRows(state)
    : selectRowsForMode(state, mode);
}

/** 行データに対してステータス通知の差分を適用する */
function applyNotificationToRow(
  row: OperationViewItem,
  notification: OperationStatusNotification,
): void {
  if (notification.type === "updated") {
    const { update } = notification;
    if (update.status !== undefined) row.status = update.status;
    if (update.comment !== undefined) row.comment = update.comment;
    if (update.startTime !== undefined) row.startTime = update.startTime;
    if (update.endTime !== undefined) row.endTime = update.endTime;
  } else if (notification.type === "cleared") {
    delete row.status;
    row.comment = "";
    delete row.startTime;
    delete row.endTime;
  }
}

/** tableRows と全モードキャッシュの該当行に対して重複なく一括更新を適用する */
function forEachCachedRow(
  state: AppState,
  updater: (row: OperationViewItem, kanriNo: string) => void,
): void {
  const uniqueLists = new Set<OperationViewItem[]>([state.tableRows]);
  for (const mode of ALL_VIEW_MODES) {
    const modeRows = state.tableRowsByMode[mode];
    if (modeRows) uniqueLists.add(modeRows);
  }

  for (const rows of uniqueLists) {
    for (const row of rows) {
      const kanriNo = row.kanriNo?.trim();
      if (kanriNo) {
        updater(row, kanriNo);
      }
    }
  }
}

function applyActiveTableRows(
  state: AppState,
  mode: ViewMode,
  rows: OperationViewItem[],
): void {
  state.tableRowsByMode[mode] = rows;
  state.tableRows = state.tableRowsByMode[mode];
  state.tableRowsMode = mode;
}

export interface OperationStatusSlice {
  tableRows: OperationViewItem[];
  tableRowsMode: ViewMode | null;
  tableRowsByMode: Record<ViewMode, OperationViewItem[]>;
  isTableLoading: boolean;
  isMergedSummaryLoading: boolean;
  fetchTableData: (mode: ViewMode, force?: boolean) => Promise<void>;
  ensureOperationAndTodayData: () => Promise<void>;
  applyOperationStatusUpdates: (
    notifications: OperationStatusNotification[],
  ) => void;
  updateOperationStatus: (update: OperationStatusUpdate) => void;
  resetOperationRuntimeState: () => void;
  resetAllOperationStatuses: () => Promise<void>;
}

export const createOperationStatusSlice: StateCreator<
  AppState,
  [["zustand/immer", never]],
  [],
  OperationStatusSlice
> = (set, get) => {
  let tableDataRequestId = 0;

  const resetOperationRuntimeState = (): void => {
    tableDataRequestId += 1;
    usePollingToastStore.getState().resetToastState();

    set((state) => {
      state.tableRows = [];
      state.tableRowsMode = null;
      state.tableRowsByMode = createEmptyRowsByMode();
    });
  };

  return {
    tableRows: [],
    tableRowsMode: null,
    tableRowsByMode: createEmptyRowsByMode(),
    isTableLoading: false,
    isMergedSummaryLoading: false,

    fetchTableData: async (mode, force = false) => {
      const currentCache = get().tableRowsByMode[mode];
      if (!force && currentCache && currentCache.length > 0) {
        set((state) => {
          applyActiveTableRows(state, mode, currentCache);
          state.isTableLoading = false;
        });
        return;
      }

      const requestId = ++tableDataRequestId;
      set((state) => {
        state.isTableLoading = true;
      });

      try {
        const data = await operationService.getTableData(mode);
        if (requestId !== tableDataRequestId || get().currentMode !== mode) {
          return;
        }

        set((state) => {
          applyActiveTableRows(state, mode, data);
        });
      } catch (error) {
        if (requestId === tableDataRequestId) {
          console.error("[OperationStore] Failed to fetch table data:", error);
        }
        throw error;
      } finally {
        if (requestId === tableDataRequestId) {
          set((state) => {
            state.isTableLoading = false;
          });
        }
      }
    },

    ensureOperationAndTodayData: async () => {
      const targetModes: readonly ViewMode[] = [
        VIEW_MODES.OPERATION,
        VIEW_MODES.TODAY,
      ];
      const missingModes = targetModes.filter(
        (mode) => get().tableRowsByMode[mode].length === 0,
      );

      if (missingModes.length === 0) return;

      const requestId = tableDataRequestId;
      set((state) => {
        state.isMergedSummaryLoading = true;
      });

      try {
        const results = await Promise.all(
          missingModes.map(async (mode) => ({
            mode,
            data: await operationService.getTableData(mode),
          })),
        );

        if (requestId !== tableDataRequestId) {
          return;
        }

        set((state) => {
          for (const { mode, data } of results) {
            if (state.currentMode === mode) {
              applyActiveTableRows(state, mode, data);
            } else {
              state.tableRowsByMode[mode] = data;
            }
          }
        });
      } finally {
        set((state) => {
          state.isMergedSummaryLoading = false;
        });
      }
    },

    applyOperationStatusUpdates: (notifications) => {
      if (notifications.length === 0) return;

      const notificationMap = new Map<string, OperationStatusNotification>();
      for (const notification of notifications) {
        const kanriNo = (
          notification.type === "updated"
            ? notification.update.kanriNo
            : notification.kanriNo
        )?.trim();

        if (kanriNo) {
          notificationMap.set(kanriNo, notification);
        }
      }

      if (notificationMap.size === 0) return;

      set((state) => {
        forEachCachedRow(state, (row, kanriNo) => {
          const notification = notificationMap.get(kanriNo);
          if (notification) {
            applyNotificationToRow(row, notification);
          }
        });
      });

      void get().fetchStatusSummary();
    },

    updateOperationStatus: (update) => {
      const kanriNo = update.kanriNo.trim();
      if (!kanriNo || !update.status) return;

      set((state) => {
        forEachCachedRow(state, (row, rowKanriNo) => {
          if (rowKanriNo === kanriNo) {
            row.status = update.status;
            row.comment = update.comment ?? "";
          }
        });
      });

      void get().fetchStatusSummary();

      void operationService
        .updateJobStatus({
          kanriNo,
          status: update.status,
          comment: update.comment ?? "",
        })
        .catch((error: unknown) => {
          console.error("[OperationStore] updateOperationStatus Error:", error);
        });
    },

    resetOperationRuntimeState,

    resetAllOperationStatuses: async () => {
      try {
        await operationService.resetStatuses();
        resetOperationRuntimeState();

        await Promise.all([
          get().fetchTableData(get().currentMode, true),
          get().fetchStatusSummary(),
        ]);
      } catch (error) {
        console.error(
          "[OperationStore] resetAllOperationStatuses Error:",
          error,
        );
        throw error;
      }
    },
  };
};