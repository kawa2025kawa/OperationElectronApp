// src/renderer/features/spreadSheet/SpreadSheetView.tsx

import { type ReactNode } from "react";

import { AuthView } from "@renderer/features/auth/AuthView";
import {
  SHEETS,
  type SheetId,
} from "@shared/types/spreadsheet/spreadsheetTypes";

import {
  SpreadSheetTable,
  type SpreadSheetTableProps,
} from "./components/table/SpreadSheetTable";
import { isSpreadSheetHolidayText } from "./components/table/spreadsheetTableConfig";
import {
  getJugyoinColumns,
  getJugyoinRowId,
} from "./jugyoin/table/jugyoinTableConfig";
import {
  getKokyuhyoColumns,
  getKokyuhyoRowId,
} from "./kokyuhyo/table/kokyuhyoTableConfig";
import { getShopRowId, SHOP_COLUMNS } from "./shop/table/shopTableConfig";
import {
  useBaseSpreadSheetView,
  useScheduleSheetView,
  useShopSheetView,
  type OpenSpreadsheetModal,
  type ScheduleSheetId,
  type ScheduleUpdatedAtKey,
  type SheetRow,
} from "./useSpreadSheetView";
import * as styles from "./spreadSheetView.css";

interface BaseSpreadSheetViewProps<T extends SheetId> {
  sheetId: T;
  columns: SpreadSheetTableProps<SheetRow<T>>["columns"];
  getRowId: (row: SheetRow<T>, index: number) => string;
  onRowClick: (row: SheetRow<T>, openModal: OpenSpreadsheetModal) => void;
  headerVariant?: "grouped" | "standard";
  placeholderColumnId?: string;
  placeholderContent?: ReactNode;
  isHolidayCell?: (value: unknown) => boolean;
}

function BaseSpreadSheetView<T extends SheetId>({
  sheetId,
  columns,
  getRowId,
  onRowClick,
  headerVariant,
  placeholderColumnId,
  placeholderContent,
  isHolidayCell,
}: BaseSpreadSheetViewProps<T>) {
  const { isAuthenticated, rows, sheetError, handleRowClick } =
    useBaseSpreadSheetView({
      sheetId,
      onRowClick,
    });

  if (!isAuthenticated) return <AuthView />;

  return (
    <div className={styles.viewContainer}>
      <div className={styles.inner}>
        <div className={styles.tableArea}>
          {sheetError ? (
            <div className={styles.errorContainer} role="alert">
              <div className={styles.errorTitle}>データ取得エラー</div>
              <div className={styles.errorMessage}>{sheetError}</div>
            </div>
          ) : (
            <SpreadSheetTable
              rows={rows}
              columns={columns}
              getRowId={getRowId}
              onRowClick={handleRowClick}
              headerVariant={headerVariant}
              placeholderColumnId={placeholderColumnId}
              placeholderContent={placeholderContent}
              isHolidayCell={isHolidayCell}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function createScheduleSheetView<T extends ScheduleSheetId>(params: {
  displayName: string;
  sheetId: T;
  updatedAtKey: ScheduleUpdatedAtKey;
  getColumns: (
    baseDate?: Date,
  ) => SpreadSheetTableProps<SheetRow<T>>["columns"];
  getRowId: (row: SheetRow<T>, index: number) => string;
}) {
  const { displayName, sheetId, updatedAtKey, getColumns, getRowId } = params;

  const Component = function ScheduleSheetView() {
    const { columns, handleOpenModal } = useScheduleSheetView({
      updatedAtKey,
      getColumns,
    });

    return (
      <BaseSpreadSheetView
        sheetId={sheetId}
        columns={columns}
        getRowId={getRowId}
        onRowClick={handleOpenModal}
        isHolidayCell={isSpreadSheetHolidayText}
      />
    );
  };

  Component.displayName = displayName;
  return Component;
}

// eslint-disable-next-line react-refresh/only-export-components
export const JugyoinView = createScheduleSheetView({
  displayName: "JugyoinView",
  sheetId: SHEETS.JUGYOIN.sheetName,
  updatedAtKey: "jugyoinUpdatedAt",
  getColumns: getJugyoinColumns,
  getRowId: getJugyoinRowId,
});

// eslint-disable-next-line react-refresh/only-export-components
export const KokyuhyoView = createScheduleSheetView({
  displayName: "KokyuhyoView",
  sheetId: SHEETS.KOKYUHYO.sheetName,
  updatedAtKey: "kokyuhyoUpdatedAt",
  getColumns: getKokyuhyoColumns,
  getRowId: getKokyuhyoRowId,
});

export function ShopView() {
  const { handleOpenModal } = useShopSheetView();

  return (
    <BaseSpreadSheetView
      sheetId={SHEETS.STORE.sheetName}
      columns={SHOP_COLUMNS}
      getRowId={getShopRowId}
      onRowClick={handleOpenModal}
      headerVariant="standard"
    />
  );
}