// src/renderer/features/operation/components/table/useOperationTable.ts

import {
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { useTable, type ColumnFiltersState } from "@tanstack/react-table";
import { useShallow } from "zustand/shallow";

import { usePersistentScroll } from "@renderer/hooks/usePersistentScroll";
import {
  useTableVirtualizer,
  type TableRowVirtualizer,
} from "@renderer/hooks/useTableVirtualizer";
import { useIsViewActive } from "@renderer/layout/MainView";
import { VIEW_MODES } from "@renderer/registry/appRegistry";
import { createRegistryGlobalFilter } from "@renderer/features/table/utils/tableSearchUtils";
import { useAppStore } from "@renderer/store";
import { selectActiveOperationRows } from "@renderer/store/slices/operationStatusSlice";
import {
  JOB_STATUS,
  type OperationViewItem,
} from "@shared/types/operation/operationTypes";

import {
  getOperationColumns,
  OPERATION_TABLE_FEATURES,
  type OperationColumnMeta,
  type TableFeaturesType,
} from "./operationTableConfig";
import { useOperationTableContextMenuStore } from "./useOperationTableContextMenu";

export function useOperationTable() {
  const isViewActive = useIsViewActive();
  const headerContainerRef = useRef<HTMLDivElement | null>(null);
  const virtualizerRef = useRef<TableRowVirtualizer | null>(null);

  const {
    currentView,
    currentMode,
    searchTerm,
    summaryStatusFilter,
    setSelectedId,
    tableRowsByMode,
    isLoading,
    isMergedSummaryLoading,
    fetchTableData,
    ensureOperationAndTodayData,
    updateOperationStatus,
  } = useAppStore(
    useShallow((state) => ({
      currentView: state.currentView,
      currentMode: state.currentMode,
      searchTerm: state.searchTerm,
      summaryStatusFilter: state.summaryStatusFilter,
      setSelectedId: state.setSelectedId,
      tableRowsByMode: state.tableRowsByMode,
      isLoading: state.isTableLoading,
      isMergedSummaryLoading: state.isMergedSummaryLoading,
      fetchTableData: state.fetchTableData,
      ensureOperationAndTodayData: state.ensureOperationAndTodayData,
      updateOperationStatus: state.updateOperationStatus,
    })),
  );

  const deferredSearchTerm = useDeferredValue(searchTerm);

  const hasCurrentModeRows = tableRowsByMode[currentMode].length > 0;

  useEffect(() => {
    if (!hasCurrentModeRows) {
      void fetchTableData(currentMode).catch((error: unknown) => {
        console.error("[OperationTable] Failed to load table data:", error);
      });
    }
  }, [currentMode, hasCurrentModeRows, fetchTableData]);

  const isSummaryFilterActive = summaryStatusFilter !== null;

  useEffect(() => {
    if (!isSummaryFilterActive) return;

    void ensureOperationAndTodayData().catch((error: unknown) => {
      console.error(
        "[OperationTable] Failed to load merged summary table data:",
        error,
      );
    });
  }, [isSummaryFilterActive, ensureOperationAndTodayData]);

  const rows = selectActiveOperationRows(
    { tableRowsByMode },
    currentMode,
    isSummaryFilterActive,
  );

  const isFiltered = Boolean(deferredSearchTerm) || isSummaryFilterActive;

  const isSwitchingMode =
    isLoading || (isSummaryFilterActive && isMergedSummaryLoading);

  const canRestoreScroll = !isSwitchingMode && rows.length > 0;

  const syncHeaderScrollLeft = (scrollLeft: number) => {
    if (headerContainerRef.current) {
      headerContainerRef.current.scrollLeft = scrollLeft;
    }
  };

  const handleAfterRestore = ({ top }: { top: number; left: number }) => {
    virtualizerRef.current?.scrollToOffset(top, { align: "start" });
  };

  const { containerRef, handleScroll: handlePersistentScroll } =
    usePersistentScroll<HTMLDivElement>({
      scrollKey: isSummaryFilterActive
        ? `${currentView}:summary`
        : `${currentView}:${currentMode}`,
      canRestore: canRestoreScroll,
      isActive: isViewActive,
      isFiltered,
      restoreTrigger: rows,
      onHorizontalSync: syncHeaderScrollLeft,
      onAfterRestore: handleAfterRestore,
    });

  const contextMenuStore = useOperationTableContextMenuStore();

  const handleTableScroll = () => {
    contextMenuStore.close();
    handlePersistentScroll();
  };

  useLayoutEffect(() => {
    const header = headerContainerRef.current;
    const body = containerRef.current;
    if (header && body) header.scrollLeft = body.scrollLeft;
  }, [containerRef, currentMode, isSummaryFilterActive]);

  const columns = getOperationColumns(currentMode, isSummaryFilterActive);

  const globalFilterFn = createRegistryGlobalFilter<
    TableFeaturesType,
    OperationViewItem
  >();

  const columnFilters: ColumnFiltersState = summaryStatusFilter
    ? [{ id: "status", value: summaryStatusFilter }]
    : [];

  const table = useTable({
    features: OPERATION_TABLE_FEATURES,
    columns,
    data: rows,
    getRowId: (row, index) => row.kanriNo.trim() || String(index),
    globalFilterFn,
    state: {
      globalFilter: deferredSearchTerm,
      columnFilters,
    },
  });

  const columnWidths = columns.map((column, index) => {
    const meta = column.meta as OperationColumnMeta | undefined;
    return {
      id: column.id ?? String(index),
      width: meta?.width ?? "auto",
    };
  });

  const tableRowsModel = table.getRowModel().rows;
  const colSpanCount = Math.max(columns.length, 1);

  const { virtualItems, paddingTop, paddingBottom } = useTableVirtualizer({
    count: isSwitchingMode ? 0 : tableRowsModel.length,
    containerRef,
    overscan: 4,
    virtualizerRef,
  });

  const handleRowClick = (kanriNo: string) => {
    setSelectedId(currentMode, kanriNo);
    if (isSummaryFilterActive) {
      const trimmed = kanriNo.trim();
      const isInOperation = tableRowsByMode.operation.some(
        (item) => item.kanriNo.trim() === trimmed,
      );
      const isInToday = tableRowsByMode.today.some(
        (item) => item.kanriNo.trim() === trimmed,
      );
      if (isInOperation) setSelectedId(VIEW_MODES.OPERATION, kanriNo);
      if (isInToday) setSelectedId(VIEW_MODES.TODAY, kanriNo);
    }
  };

  const handleMarkSuccess = (kanriNo: string) => {
    updateOperationStatus({
      kanriNo,
      status: JOB_STATUS.SUCCESS,
      comment: "",
    });
  };

  return {
    headerContainerRef,
    containerRef,
    table,
    columnWidths,
    tableRows: tableRowsModel,
    colSpanCount,
    virtualItems,
    paddingTop,
    paddingBottom,
    isLoading: isSwitchingMode,
    contextMenuStore,
    handleTableScroll,
    handleRowClick,
    handleMarkSuccess,
  };
}