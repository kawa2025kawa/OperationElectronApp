// src/renderer/features/spreadSheet/shop/table/shopTableConfig.ts

import { createColumnHelper } from "@tanstack/react-table";
import type { PublicShop } from "@shared/types/spreadsheet/spreadsheetTypes";
import type { SpreadSheetTableFeatures } from "@renderer/features/spreadSheet/components/table/spreadsheetTableConfig";
import { SHOP_FIELD_LABELS } from "../modal/shopFieldLabels";

const columnHelper = createColumnHelper<SpreadSheetTableFeatures, PublicShop>();

export function getShopRowId(row: PublicShop, index: number): string {
  return row.shopCode
    ? `${String(row.shopCode).trim()}_${index}`
    : `shop_${index}`;
}

export const SHOP_COLUMNS = columnHelper.columns([
  columnHelper.accessor("shopCode", {
    header: SHOP_FIELD_LABELS.shopCode,
    size: 10,
  }),
  columnHelper.accessor("shopName", {
    header: SHOP_FIELD_LABELS.shopName,
    size: 20,
  }),
  columnHelper.accessor("phoneNumber", {
    header: SHOP_FIELD_LABELS.phoneNumber,
    size: 15,
  }),
  columnHelper.accessor("postalCode", {
    header: SHOP_FIELD_LABELS.postalCode,
    size: 15,
  }),
  columnHelper.accessor("address", {
    header: SHOP_FIELD_LABELS.address,
    size: 40,
  }),
]);
