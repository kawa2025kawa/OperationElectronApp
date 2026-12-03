// src/renderer/features/spreadsheet/components/table/SpreadSheetTable.tsx

import type { ReactNode } from "react";
import type { RowData, TableOptions } from "@tanstack/react-table";
import { clsx } from "clsx";

import { EmptyState } from "@renderer/components/ui/emptyState/EmptyState";
import { Tooltip } from "@renderer/components/ui/tooltip/Tooltip";
import {
  getColumnAlign,
  getSpreadSheetCellText,
  type SpreadSheetTableFeatures,
} from "./spreadsheetTableConfig";
import { SpreadSheetTableHeader } from "./SpreadSheetTableHeader";
import { useSpreadSheetTable } from "./useSpreadSheetTable";
import * as styles from "./spreadSheetTable.css";

export interface SpreadSheetTableProps<TData extends RowData> {
  readonly rows: readonly TData[] | undefined;
  readonly columns: TableOptions<SpreadSheetTableFeatures, TData>["columns"];
  readonly getRowId: (row: TData, index: number) => string;
  readonly onRowClick?: (item: TData) => void;
  readonly headerVariant?: "grouped" | "standard";
  readonly placeholderColumnId?: string;
  readonly placeholderContent?: ReactNode;
  readonly isHolidayCell?: (value: unknown) => boolean;
}

function TableColGroup({
  columnWidths,
}: {
  readonly columnWidths: ReadonlyArray<{
    readonly id: string;
    readonly width: string;
  }>;
}) {
  return (
    <colgroup>
      {columnWidths.map((column) => (
        <col key={column.id} style={{ width: column.width }} />
      ))}
    </colgroup>
  );
}

function VirtualSpacerRow({
  colSpan,
  height,
}: {
  readonly colSpan: number;
  readonly height: number;
}) {
  if (height <= 0) return null;

  return (
    <tr aria-hidden="true">
      <td
        colSpan={colSpan}
        style={{ height: `${height}px`, padding: 0, border: 0 }}
      />
    </tr>
  );
}

export function SpreadSheetTable<TData extends RowData>({
  rows,
  columns,
  getRowId,
  onRowClick,
  headerVariant = "grouped",
  placeholderColumnId,
  placeholderContent,
  isHolidayCell,
}: SpreadSheetTableProps<TData>) {
  const {
    headerWrapperRef,
    containerRef,
    table,
    columnWidths,
    tableRows,
    colSpanCount,
    virtualItems,
    paddingTop,
    paddingBottom,
    isEmpty,
    handleScroll,
  } = useSpreadSheetTable(rows, columns, getRowId);

  if (isEmpty) return <EmptyState />;

  const headerGroups = table.getHeaderGroups();

  return (
    <div className={styles.container}>
      <div ref={headerWrapperRef} className={styles.headerWrapper}>
        <table className={styles.headerTable}>
          <TableColGroup columnWidths={columnWidths} />
          <SpreadSheetTableHeader
            table={table}
            headerGroups={headerGroups}
            variant={headerVariant}
            placeholderColumnId={placeholderColumnId}
            placeholderContent={placeholderContent}
          />
        </table>
      </div>

      <div
        ref={containerRef}
        className={styles.bodyWrapper}
        onScroll={handleScroll}
      >
        <table className={styles.table}>
          <TableColGroup columnWidths={columnWidths} />
          <tbody>
            <VirtualSpacerRow colSpan={colSpanCount} height={paddingTop} />

            {virtualItems.map((virtualRow) => {
              const row = tableRows[virtualRow.index];
              if (!row) return null;

              return (
                <tr
                  key={row.id}
                  data-index={virtualRow.index}
                  className={clsx(
                    styles.tableRowBase,
                    styles.tableRowStates[onRowClick ? "clickable" : "idle"],
                  )}
                  onClick={() => onRowClick?.(row.original)}
                >
                  {row.getAllCells().map((cell) => {
                    const align = getColumnAlign(cell.column.columnDef.meta);
                    const rawValue = cell.getValue();
                    const holiday = isHolidayCell?.(rawValue) ?? false;
                    const cellText = getSpreadSheetCellText(rawValue);

                    return (
                      <td
                        key={cell.id}
                        className={clsx(
                          styles.tdBase,
                          styles.alignVariants[align],
                        )}
                      >
                        <Tooltip content={cellText} side="top" align="start">
                          <span
                            className={clsx(
                              styles.cellText,
                              holiday && styles.cellTextHoliday,
                            )}
                          >
                            <table.FlexRender cell={cell} />
                          </span>
                        </Tooltip>
                      </td>
                    );
                  })}
                </tr>
              );
            })}

            <VirtualSpacerRow colSpan={colSpanCount} height={paddingBottom} />
          </tbody>
        </table>
      </div>
    </div>
  );
}