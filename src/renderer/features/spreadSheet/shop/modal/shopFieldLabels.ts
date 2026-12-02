// src/renderer/features/spreadSheet/shop/modal/shopFieldLabels.ts

import type { Shop } from "@shared/types/spreadsheet/spreadsheetTypes";

export const SHOP_PRINTER_ITEM_LABELS = {
  Model: "機種名",
  SerialNumber: "シリアル",
  Phone: "連絡先",
  HolidayPhone: "休日連絡先",
  ContractId: "土日祝契約ID",
} as const;

export const SHOP_TR_ITEM_LABELS = {
  Name: "機器名",
  Ip: "IP",
  Model: "型番",
  LogicalName: "論理",
  PhysicalName: "物理",
  ImageUrl: "画像",
} as const;

export const SHOP_FIELD_LABELS = {
  shopCode: "店番",
  shopName: "店舗名",
  shopKana: "店舗カナ",
  openTime: "開店時間",
  closeTime: "閉店時間",
  centerName: "センタ",
  areaName: "エリア",
  phoneNumber: "電話番号",
  postalCode: "郵便番号",
  address: "住所",
  mobileSales: "移動販売",

  storeManagerName: "店長",
  assistantManagerName1: "副店長1",
  assistantManagerName2: "副店長2",
  areaManagerName: "マネージャ",

  excelFilePath: "Excelパス",
  pdfFilePath: "PDFパス",

  deviceCount: "端末台数",
  comment: "コメント",
  hubImageUrl: "HUB",
  outletImageUrl: "コンセント",

  printerModelB: "プリンター(B) 機種名",
  printerSerialNumberB: "プリンター(B) シリアル",
  printerPhoneB: "プリンター(B) 連絡先",
  printerHolidayPhoneB: "プリンター(B) 休日連絡先",
  printerContractIdB: "プリンター(B) 土日祝ID",

  printerModelK: "プリンター(K) 機種名",
  printerSerialNumberK: "プリンター(K) シリアル",
  printerPhoneK: "プリンター(K) 連絡先",
  printerHolidayPhoneK: "プリンター(K) 休日連絡先",
  printerContractIdK: "プリンター(K) 土日祝ID",

  printerModelO: "プリンター(O) 機種名",
  printerSerialNumberO: "プリンター(O) シリアル",
  printerPhoneO: "プリンター(O) 連絡先",
  printerHolidayPhoneO: "プリンター(O) 休日連絡先",
  printerContractIdO: "プリンター(O) 土日祝ID",

  tr1Name: "TR1 端末名",
  tr1Ip: "TR1 IP",
  tr1Model: "TR1 型番",
  tr1LogicalName: "TR1 論理",
  tr1PhysicalName: "TR1 物理",
  tr1ImageUrl: "TR1 画像",

  tr2Name: "TR2 端末名",
  tr2Ip: "TR2 IP",
  tr2Model: "TR2 型番",
  tr2LogicalName: "TR2 論理",
  tr2PhysicalName: "TR2 物理",
  tr2ImageUrl: "TR2 画像",

  tr3Name: "TR3 端末名",
  tr3Ip: "TR3 IP",
  tr3Model: "TR3 型番",
  tr3LogicalName: "TR3 論理",
  tr3PhysicalName: "TR3 物理",
  tr3ImageUrl: "TR3 画像",

  tr4Name: "TR4 端末名",
  tr4Ip: "TR4 IP",
  tr4Model: "TR4 型番",
  tr4LogicalName: "TR4 論理",
  tr4PhysicalName: "TR4 物理",
  tr4ImageUrl: "TR4 画像",
} as const satisfies Record<keyof Shop, string>;
