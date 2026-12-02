// src/shared/types/spreadsheet/spreadsheetTypes.ts

import type {
  IrregularMaster,
  OperationMaster,
} from "@shared/types/operation/operationTypes";

// ============================================================
// Spreadsheet Schema Constants (Single Source of Truth)
// ============================================================

export const PRINTER_TYPES = ["B", "K", "O"] as const;
export type PrinterType = (typeof PRINTER_TYPES)[number];

export const TR_INDICES = [1, 2, 3, 4] as const;
export type TrIndex = (typeof TR_INDICES)[number];

export const SHOP_RESOURCE_KEYS = [
  "tr1ImageUrl",
  "tr2ImageUrl",
  "tr3ImageUrl",
  "tr4ImageUrl",
  "hubImageUrl",
  "outletImageUrl",
  "excelFilePath",
  "pdfFilePath",
] as const;

export const PUBLIC_SHOP_KEYS = [
  "shopCode",
  "shopName",
  "shopKana",
  "openTime",
  "closeTime",
  "centerName",
  "areaName",
  "phoneNumber",
  "postalCode",
  "address",
  "mobileSales",
  "storeManagerName",
  "assistantManagerName1",
  "assistantManagerName2",
  "areaManagerName",
  "deviceCount",
  "comment",
  "printerModelB",
  "printerSerialNumberB",
  "printerPhoneB",
  "printerHolidayPhoneB",
  "printerContractIdB",
  "printerModelK",
  "printerSerialNumberK",
  "printerPhoneK",
  "printerHolidayPhoneK",
  "printerContractIdK",
  "printerModelO",
  "printerSerialNumberO",
  "printerPhoneO",
  "printerHolidayPhoneO",
  "printerContractIdO",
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
] as const;

export const PUBLIC_STAFF_KEYS = [
  "id",
  "name",
  "todayAmStatus",
  "todayAmDetail",
  "todayPmStatus",
  "todayPmDetail",
  "tomorrowAmStatus",
  "tomorrowAmDetail",
  "tomorrowPmStatus",
  "tomorrowPmDetail",
  "naisen",
  "tanshuku",
  "contactMobile",
  "position",
  "email",
] as const;

export const STAFF_HIDDEN_KEYS = ["nameKana", "scheduleLink"] as const;

export const PUBLIC_JUGYOIN_KEYS = [...PUBLIC_STAFF_KEYS, "bumon"] as const;

export const JUGYOIN_HIDDEN_KEYS = [...STAFF_HIDDEN_KEYS, "bumonKana"] as const;

export const TANTOU_KEYS = [
  "id",
  "todayHayaban",
  "todayShikai",
  "todayUketsuke",
  "todayDenwa",
  "todayNimotsu",
  "today2F",
  "today3F",
  "todayTensou",
  "todayAmAttendanceRate",
  "todayPmAttendanceRate",
  "tomorrowHayaban",
  "tomorrowShikai",
  "tomorrowUketsuke",
  "tomorrowDenwa",
  "tomorrowNimotsu",
  "tomorrow2F",
  "tomorrow3F",
  "tomorrowTensou",
  "tomorrowAmAttendanceRate",
  "tomorrowPmAttendanceRate",
] as const;

// ============================================================
// Spreadsheet Entity Types
// ============================================================

export type ShopResourceKey = (typeof SHOP_RESOURCE_KEYS)[number];
export type PublicShopFieldKey = (typeof PUBLIC_SHOP_KEYS)[number];

export type Shop = Record<PublicShopFieldKey | ShopResourceKey, string>;

export type PublicShop = Record<PublicShopFieldKey, string> & {
  availableResources: Partial<Record<ShopResourceKey, boolean>>;
};

type PublicStaffKey = (typeof PUBLIC_STAFF_KEYS)[number];
type StaffHiddenKey = (typeof STAFF_HIDDEN_KEYS)[number];

export type Kokyuhyo = Record<PublicStaffKey | StaffHiddenKey, string>;

export type PublicKokyuhyo = Record<PublicStaffKey, string> & {
  hasScheduleLink: boolean;
};

type PublicJugyoinKey = (typeof PUBLIC_JUGYOIN_KEYS)[number];
type JugyoinHiddenKey = (typeof JUGYOIN_HIDDEN_KEYS)[number];

export type Jugyoin = Record<PublicJugyoinKey | JugyoinHiddenKey, string>;

export type PublicJugyoin = Record<PublicJugyoinKey, string> & {
  hasScheduleLink: boolean;
};

export type Tantou = Record<(typeof TANTOU_KEYS)[number], string>;

export interface RdpTarget {
  name: string;
  ipAddress: string;
}

export type CredentialRow = Record<
  | "key"
  | "category"
  | "hostOrUrl"
  | "port"
  | "username"
  | "password"
  | "apiKey"
  | "note",
  string
>;

// ============================================================
// Spreadsheet Definitions
// ============================================================

const SPREADSHEET_ID = {
  MASTER: "1VdlHfI2Z3eker8vvqTNEeO0rI5kqV-d_6UlRZOHNV2Q",
} as const;

export const SHEETS = {
  STORE: {
    sheetName: "StoreMasterData",
    spreadsheetId: SPREADSHEET_ID.MASTER,
  },
  KOKYUHYO: {
    sheetName: "KokyuhyoMasterData",
    spreadsheetId: SPREADSHEET_ID.MASTER,
  },
  JUGYOIN: {
    sheetName: "JugyoinMasterData",
    spreadsheetId: SPREADSHEET_ID.MASTER,
  },
  KOKYUHYO_TANTOU: {
    sheetName: "KokyuhyoTantouMasterData",
    spreadsheetId: SPREADSHEET_ID.MASTER,
  },
  OPERATION: {
    sheetName: "OperationMasterData",
    spreadsheetId: SPREADSHEET_ID.MASTER,
  },
  IRREGULAR: {
    sheetName: "IrregularMasterData",
    spreadsheetId: SPREADSHEET_ID.MASTER,
  },
  RDP: {
    sheetName: "RdpMasterData",
    spreadsheetId: SPREADSHEET_ID.MASTER,
  },
  UPDATE_META: {
    sheetName: "UpdateMetaData",
    spreadsheetId: SPREADSHEET_ID.MASTER,
  },
  CREDENTIALS: {
    sheetName: "Credentials",
    spreadsheetId: SPREADSHEET_ID.MASTER,
  },
  STATUS_SYNC: {
    sheetName: "OperationStatusSync",
    spreadsheetId: SPREADSHEET_ID.MASTER,
  },
} as const;

// ============================================================
// Spreadsheet Data Mapping
// ============================================================

type SheetDefinition = (typeof SHEETS)[keyof typeof SHEETS];

export type SheetId = SheetDefinition["sheetName"];

type SheetRowMap = {
  [SHEETS.STORE.sheetName]: PublicShop;
  [SHEETS.KOKYUHYO.sheetName]: PublicKokyuhyo;
  [SHEETS.JUGYOIN.sheetName]: PublicJugyoin;
  [SHEETS.KOKYUHYO_TANTOU.sheetName]: Tantou;
  [SHEETS.OPERATION.sheetName]: OperationMaster;
  [SHEETS.IRREGULAR.sheetName]: IrregularMaster;
  [SHEETS.RDP.sheetName]: RdpTarget;
  [SHEETS.UPDATE_META.sheetName]: Record<
    "target" | "updatedAt" | "status" | "message",
    string
  >;
  [SHEETS.CREDENTIALS.sheetName]: CredentialRow;
  [SHEETS.STATUS_SYNC.sheetName]: Record<string, string>;
};

type SheetRow<TSheetId extends SheetId> = SheetRowMap[TSheetId];

export type SheetData<TSheetId extends SheetId> = SheetRow<TSheetId>[];

// ============================================================
// Master Data Response
// ============================================================

export interface SpreadsheetDailyUpdateStatus {
  isUpdatedToday: boolean;
  updatedAt: string | null;
  kokyuhyoUpdatedAt: string | null;
  jugyoinUpdatedAt: string | null;
  status: string | null;
  message: string | null;
  warningMessage: string | null;
}

export interface SpreadsheetMasterDataResponse {
  stores: SheetData<typeof SHEETS.STORE.sheetName>;
  kokyuhyos: SheetData<typeof SHEETS.KOKYUHYO.sheetName>;
  jugyoin: SheetData<typeof SHEETS.JUGYOIN.sheetName>;
  kokyuhyoTantous: SheetData<typeof SHEETS.KOKYUHYO_TANTOU.sheetName>;

  operations: OperationMaster[];
  irregulars: IrregularMaster[];
  todayIrregulars: IrregularMaster[];

  dailyUpdateStatus: SpreadsheetDailyUpdateStatus;

  errors: Partial<Record<SheetId, string>>;
}
