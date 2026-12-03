// src/renderer/features/operation/useOperationView.ts

import { useCallback, useMemo, useTransition } from "react";
import { useShallow } from "zustand/shallow";
import { VIEW_MODES, type ViewMode } from "@renderer/registry/appRegistry";
import { useAppStore } from "@renderer/store";
import { selectActiveOperationRows } from "@renderer/store/slices/operationStatusSlice";
import { JOB_STATUS } from "@shared/types/operation/operationTypes";
import { createInfoRows } from "./utils/operationDisplayUtils";

export function useOperationView() {
  const {
    currentMode,
    setMode,
    selectedId,
    summaryStatusFilter,
    tableRowsByMode,
  } = useAppStore(
    useShallow((state) => ({
      currentMode: state.currentMode,
      setMode: state.setMode,
      selectedId: state.selectedIds[state.currentMode] ?? "",
      summaryStatusFilter: state.summaryStatusFilter,
      tableRowsByMode: state.tableRowsByMode,
    })),
  );

  const [, startTransition] = useTransition();

  const isSummaryFilterActive = summaryStatusFilter !== null;

  const rows = useMemo(
    () =>
      selectActiveOperationRows(
        { tableRowsByMode },
        currentMode,
        isSummaryFilterActive,
      ),
    [tableRowsByMode, currentMode, isSummaryFilterActive],
  );

  const selectedItem = useMemo(() => {
    const targetId = selectedId.trim();
    return targetId
      ? rows.find((row) => row.kanriNo.trim() === targetId)
      : undefined;
  }, [rows, selectedId]);

  const status = selectedItem?.status ?? JOB_STATUS.SCHEDULED;

  const infoRows = useMemo(
    () =>
      createInfoRows(
        isSummaryFilterActive ? VIEW_MODES.TODAY : currentMode,
        selectedItem,
        status,
      ),
    [isSummaryFilterActive, currentMode, selectedItem, status],
  );

  const handleModeChange = useCallback(
    (mode: ViewMode): void => {
      startTransition(() => {
        setMode(mode);
      });
    },
    [setMode],
  );

  return {
    currentMode,
    selectedId,
    selectedItem,
    infoRows,
    handleModeChange,
  };
}