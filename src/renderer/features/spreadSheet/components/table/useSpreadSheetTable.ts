// src/renderer/features/spreadSheet/components/table/useSpreadSheetTable.ts

import {
  useCallback,
  useDeferredValue,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import {
  useTable,
  type RowData,
  type TableOptions,
} from "@tanstack/react-table";

import { usePersistentScroll } from "@renderer/hooks/usePersistentScroll";
import {
  useTableVirtualizer,
  type TableRowVirtualizer,
} from "@renderer/hooks/useTableVirtualizer";
import { useIsViewActive } from "@renderer/layout/MainView";
import { useAppStore } from "@renderer/store";
import { createRegistryGlobalFilter } from "@renderer/features/table/utils/tableSearchUtils";
import {
  getSpreadSheetCellText,
  SPREADSHEET_TABLE_FEATURES,
  type SpreadSheetTableFeatures,
} from "./spreadsheetTableConfig";

const EMPTY_ROWS: readonly never[] = Object.freeze([]);
const VIRTUAL_OVERSCAN_COUNT = 8;

export function useSpreadSheetTable<TData extends RowData>(
  rows: readonly TData[] | undefined,
  columns: TableOptions<SpreadSheetTableFeatures, TData>["columns"],
  getRowId: (row: TData, index: number) => string,
) {
  "use no memo";

  const isViewActive = useIsViewActive();
  const headerWrapperRef = useRef<HTMLDivElement | null>(null);
  const virtualizerRef = useRef<TableRowVirtualizer | null>(null);
  const currentView = useAppStore((state) => state.currentView);
  const searchTerm = useAppStore((state) => state.searchTerm);
  const deferredSearchTerm = useDeferredValue(searchTerm);

  const safeRows = rows ?? (EMPTY_ROWS as readonly TData[]);

  const globalFilterFn = useMemo(
    () => createRegistryGlobalFilter<SpreadSheetTableFeatures, TData>(),
    [],
  );

  const table = useTable({
    features: SPREADSHEET_TABLE_FEATURES,
    data: safeRows,
    columns,
    getRowId,
    defaultColumn: {
      minSize: 0,
      cell: (info) => getSpreadSheetCellText(info.getValue()),
    },
    globalFilterFn,
    state: {
      globalFilter: deferredSearchTerm,
    },
  });

  const syncHeaderScrollLeft = useCallback((scrollLeft: number) => {
    const header = headerWrapperRef.current;

    if (header && header.scrollLeft !== scrollLeft) {
      header.scrollLeft = scrollLeft;
    }
  }, []);

  const handleAfterRestore = useCallback(
    ({ top }: { top: number; left: number }) => {
      virtualizerRef.current?.scrollToOffset(top, { align: "start" });
    },
    [],
  );

  const { containerRef, handleScroll } = usePersistentScroll<HTMLDivElement>({
    scrollKey: currentView,
    canRestore: safeRows.length > 0,
    isActive: isViewActive,
    isFiltered: Boolean(deferredSearchTerm.trim()),
    restoreTrigger: safeRows,
    onHorizontalSync: syncHeaderScrollLeft,
    onAfterRestore: handleAfterRestore,
  });

  useLayoutEffect(() => {
    const header = headerWrapperRef.current;
    const body = containerRef.current;

    if (header && body && header.scrollLeft !== body.scrollLeft) {
      header.scrollLeft = body.scrollLeft;
    }
  }, [containerRef, rows, columns]);

  const leafColumns = table.getAllLeafColumns();
  const columnWidths = leafColumns.map((column) => ({
    id: column.id,
    width: `${column.getSize()}%`,
  }));
  const tableRows = table.getRowModel().rows;
  const colSpanCount = Math.max(leafColumns.length, 1);

  const { virtualItems, paddingTop, paddingBottom } = useTableVirtualizer({
    count: tableRows.length,
    containerRef,
    overscan: VIRTUAL_OVERSCAN_COUNT,
    virtualizerRef,
  });

  return {
    headerWrapperRef,
    containerRef,
    table,
    columnWidths,
    tableRows,
    colSpanCount,
    virtualItems,
    paddingTop,
    paddingBottom,
    isEmpty: tableRows.length === 0,
    handleScroll,
  };
}

export type SpreadSheetTableInstance<TData extends RowData> = ReturnType<
  typeof useSpreadSheetTable<TData>
>["table"];