// src/renderer/features/spreadSheet/useSpreadSheetView.ts

import { createElement } from "react";
import { IconBuildingStore, IconUser } from "@tabler/icons-react";
import { useShallow } from "zustand/shallow";

import { useAppStore, type AppState } from "@renderer/store";
import {
  SHEETS,
  type PublicShop,
  type SheetData,
  type SheetId,
} from "@shared/types/spreadsheet/spreadsheetTypes";

import {
  ScheduleModalContent,
  type ScheduleModalContentProps,
} from "./components/modal/ScheduleModalContent";
import type { SpreadSheetTableProps } from "./components/table/SpreadSheetTable";
import { ShopModalContent } from "./shop/modal/ShopModalContent";
import { resolveScheduleBaseDate } from "./utils/spreadsheetDateUtils";

export type SheetRow<T extends SheetId> = SheetData<T>[number];
export type OpenSpreadsheetModal = AppState["openGlobalModal"];

export type ScheduleSheetId =
  | typeof SHEETS.JUGYOIN.sheetName
  | typeof SHEETS.KOKYUHYO.sheetName;

export type ScheduleUpdatedAtKey = "jugyoinUpdatedAt" | "kokyuhyoUpdatedAt";

const EMPTY_SHEET_ROWS: readonly never[] = Object.freeze([]);

export function useBaseSpreadSheetView<T extends SheetId>(params: {
  sheetId: T;
  onRowClick: (row: SheetRow<T>, openModal: OpenSpreadsheetModal) => void;
}) {
  const { sheetId, onRowClick } = params;

  const { openGlobalModal, isAuthenticated, rows, sheetError } = useAppStore(
    useShallow((state: AppState) => ({
      openGlobalModal: state.openGlobalModal,
      isAuthenticated: state.isAuthenticated,
      rows: (state.sheetData[sheetId]?.data ?? EMPTY_SHEET_ROWS) as SheetData<T>,
      sheetError: state.sheetErrors[sheetId],
    })),
  );

  const handleRowClick = (row: SheetRow<T>) => onRowClick(row, openGlobalModal);

  return {
    isAuthenticated,
    rows,
    sheetError,
    handleRowClick,
  };
}

export function useScheduleSheetView<T extends ScheduleSheetId>(params: {
  updatedAtKey: ScheduleUpdatedAtKey;
  getColumns: (
    baseDate?: Date,
  ) => SpreadSheetTableProps<SheetRow<T>>["columns"];
}) {
  const { updatedAtKey, getColumns } = params;

  const updatedAt = useAppStore(
    (state: AppState) => state.dailyUpdateStatus?.[updatedAtKey],
  );

  const baseDate = resolveScheduleBaseDate(updatedAt);

  const columns = getColumns(baseDate);

  const handleOpenModal = (row: SheetRow<T>, openModal: OpenSpreadsheetModal) => {
      openModal(
        createElement(ScheduleModalContent, {
          data: row as ScheduleModalContentProps["data"],
        }),
        {
          title: row.name || "",
          titleIcon: createElement(IconUser, { size: 22, stroke: 2 }),
        },
      );
    };

  return {
    columns,
    handleOpenModal,
  };
}

export function useShopSheetView() {
  const handleOpenModal = (row: PublicShop, openModal: OpenSpreadsheetModal) => {
      const shopTitle = [row.shopCode, row.shopName].filter(Boolean).join(".");

      openModal(createElement(ShopModalContent, { data: row }), {
        title: shopTitle,
        titleIcon: createElement(IconBuildingStore, { size: 22, stroke: 2 }),
      });
    };

  return {
    handleOpenModal,
  };
}