// src/renderer/features/spreadSheet/shop/modal/shopModalConfig.ts

import type {
  PrinterType,
  PublicShopFieldKey,
  ShopResourceKey,
} from "@shared/types/spreadsheet/spreadsheetTypes";
import {
  SHOP_FIELD_LABELS,
  SHOP_PRINTER_ITEM_LABELS,
  SHOP_TR_ITEM_LABELS,
} from "./shopFieldLabels";
import type { TabGroupConfig } from "../../hooks/useSpreadSheetTabData";

export const SHOP_MODAL_CONSTANTS = {
  TAB_TITLES: {
    BASIC: "基本情報",
    STAFF: "人員/エリア",
    PRINTER_K: "プリンター (K)",
    PRINTER_B: "プリンター (B)",
    PRINTER_O: "プリンター (O)",
    TIME_RECORDER: "タイムレコーダー",
  },
  TR_HEADER_BADGE: "TR",
  FILES: {
    EXCEL_LABEL: "完成図書.xlsx",
    PDF_LABEL: "完成図書.pdf",
  },
} as const;

export const TERMINAL_TYPES = ["tr1", "tr2", "tr3", "tr4"] as const;

export const TERMINAL_FIELDS = [
  { suffix: "Name", label: SHOP_TR_ITEM_LABELS.Name },
  { suffix: "Ip", label: SHOP_TR_ITEM_LABELS.Ip },
  { suffix: "Model", label: SHOP_TR_ITEM_LABELS.Model },
  { suffix: "LogicalName", label: SHOP_TR_ITEM_LABELS.LogicalName },
  { suffix: "PhysicalName", label: SHOP_TR_ITEM_LABELS.PhysicalName },
] as const;

export const TIME_RECORDER_IMAGE_ITEMS: readonly {
  key: ShopResourceKey;
  label: string;
}[] = [
  { key: "tr1ImageUrl", label: SHOP_FIELD_LABELS.tr1ImageUrl },
  { key: "tr2ImageUrl", label: SHOP_FIELD_LABELS.tr2ImageUrl },
  { key: "tr3ImageUrl", label: SHOP_FIELD_LABELS.tr3ImageUrl },
  { key: "tr4ImageUrl", label: SHOP_FIELD_LABELS.tr4ImageUrl },
  { key: "hubImageUrl", label: SHOP_FIELD_LABELS.hubImageUrl },
  { key: "outletImageUrl", label: SHOP_FIELD_LABELS.outletImageUrl },
];

const createPrinterGroup = (
  title: string,
  type: PrinterType,
): TabGroupConfig<PublicShopFieldKey> => ({
  title,
  items: [
    { key: `printerModel${type}`, label: SHOP_PRINTER_ITEM_LABELS.Model },
    {
      key: `printerSerialNumber${type}`,
      label: SHOP_PRINTER_ITEM_LABELS.SerialNumber,
    },
    { key: `printerPhone${type}`, label: SHOP_PRINTER_ITEM_LABELS.Phone },
    {
      key: `printerHolidayPhone${type}`,
      label: SHOP_PRINTER_ITEM_LABELS.HolidayPhone,
    },
    {
      key: `printerContractId${type}`,
      label: SHOP_PRINTER_ITEM_LABELS.ContractId,
    },
  ],
});

const toTabItems = (keys: readonly PublicShopFieldKey[]) =>
  keys.map((key) => ({ key, label: SHOP_FIELD_LABELS[key] }));

export const SHOP_MODAL_GROUPS: readonly TabGroupConfig<PublicShopFieldKey>[] =
  [
    {
      title: SHOP_MODAL_CONSTANTS.TAB_TITLES.BASIC,
      items: toTabItems([
        "openTime",
        "closeTime",
        "phoneNumber",
        "postalCode",
        "address",
        "mobileSales",
      ]),
    },
    {
      title: SHOP_MODAL_CONSTANTS.TAB_TITLES.STAFF,
      items: toTabItems([
        "storeManagerName",
        "assistantManagerName1",
        "assistantManagerName2",
        "areaManagerName",
        "areaName",
        "centerName",
      ]),
    },
    createPrinterGroup(SHOP_MODAL_CONSTANTS.TAB_TITLES.PRINTER_K, "K"),
    createPrinterGroup(SHOP_MODAL_CONSTANTS.TAB_TITLES.PRINTER_B, "B"),
    createPrinterGroup(SHOP_MODAL_CONSTANTS.TAB_TITLES.PRINTER_O, "O"),
    {
      title: SHOP_MODAL_CONSTANTS.TAB_TITLES.TIME_RECORDER,
      items: toTabItems([
        "deviceCount",
        "tr1Name",
        "tr1Ip",
        "tr1Model",
        "tr1LogicalName",
        "tr1PhysicalName",
        "tr2Name",
        "tr2Ip",
        "tr2Model",
        "tr2LogicalName",
        "tr2PhysicalName",
        "tr3Name",
        "tr3Ip",
        "tr3Model",
        "tr3LogicalName",
        "tr3PhysicalName",
        "tr4Name",
        "tr4Ip",
        "tr4Model",
        "tr4LogicalName",
        "tr4PhysicalName",
        "comment",
      ]),
    },
  ];
