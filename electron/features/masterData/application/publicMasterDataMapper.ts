// electron/features/masterData/application/publicMasterDataMapper.ts

import type { SpreadsheetMasterDataResponse } from "@shared/types/spreadsheet/spreadsheetTypes";
import {
  PUBLIC_JUGYOIN_KEYS,
  PUBLIC_SHOP_KEYS,
  PUBLIC_STAFF_KEYS,
  SHEETS,
  SHOP_RESOURCE_KEYS,
  TANTOU_KEYS,
  type Jugyoin,
  type Kokyuhyo,
  type PublicJugyoin,
  type PublicKokyuhyo,
  type PublicShop,
  type SheetId,
  type Shop,
  type ShopResourceKey,
} from "@shared/types/spreadsheet/spreadsheetTypes";
import { cleanDashCell } from "@shared/utils/sharedUtils";
import { getSpreadsheetMasterData } from "./spreadsheetMasterDataManager";

function pickAllowedFields<T extends object, K extends keyof T>(
  source: T,
  keys: readonly K[],
): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (const key of keys) {
    result[key] = source[key] ?? ("" as T[K]);
  }
  return result;
}

function toPublicShop(shop: Shop): PublicShop {
  const availableResources: Partial<Record<ShopResourceKey, boolean>> = {};
  for (const key of SHOP_RESOURCE_KEYS) {
    if (cleanDashCell(shop[key])) {
      availableResources[key] = true;
    }
  }

  return {
    ...pickAllowedFields(shop, PUBLIC_SHOP_KEYS),
    availableResources,
  };
}

function toPublicKokyuhyo(row: Kokyuhyo): PublicKokyuhyo {
  return {
    ...pickAllowedFields(row, PUBLIC_STAFF_KEYS),
    hasScheduleLink: Boolean(cleanDashCell(row.scheduleLink)),
  };
}

function toPublicJugyoin(row: Jugyoin): PublicJugyoin {
  return {
    ...pickAllowedFields(row, PUBLIC_JUGYOIN_KEYS),
    hasScheduleLink: Boolean(cleanDashCell(row.scheduleLink)),
  };
}

// レンダラー公開用に機密パス等を除外したマスタデータを返す
export async function getPublicSpreadsheetMasterData(): Promise<SpreadsheetMasterDataResponse> {
  const masterData = await getSpreadsheetMasterData();
  return {
    stores: masterData.stores.map(toPublicShop),
    kokyuhyos: masterData.kokyuhyos.map(toPublicKokyuhyo),
    jugyoin: masterData.jugyoin.map(toPublicJugyoin),
    kokyuhyoTantous: masterData.kokyuhyoTantous.map((row) =>
      pickAllowedFields(row, TANTOU_KEYS),
    ),
    operations: masterData.operations,
    irregulars: masterData.irregulars,
    todayIrregulars: masterData.todayIrregulars,
    dailyUpdateStatus: masterData.dailyUpdateStatus,
    errors: { ...masterData.errors },
  };
}

// 対象スタッフのスケジュールリンクを解決する
export async function resolveStaffScheduleLink(
  sheetId: SheetId,
  staffId: string,
): Promise<string> {
  const cleanId = staffId?.trim();
  if (!cleanId) {
    throw new Error("対象スタッフIDが指定されていません");
  }

  const masterData = await getSpreadsheetMasterData();
  const list =
    sheetId === SHEETS.JUGYOIN.sheetName
      ? masterData.jugyoin
      : masterData.kokyuhyos;
  const link = cleanDashCell(
    list.find((item) => item.id?.trim() === cleanId)?.scheduleLink,
  );

  if (!link) {
    throw new Error("スケジュールリンクが登録されていません");
  }

  return link;
}

// 対象店舗のリソースパスを解決する
export async function resolveShopResourcePath(
  shopCode: string,
  resourceKey: ShopResourceKey,
): Promise<string> {
  const cleanCode = shopCode?.trim();
  if (!cleanCode || !SHOP_RESOURCE_KEYS.includes(resourceKey)) {
    throw new Error("店舗リソースの指定が不正です");
  }

  const masterData = await getSpreadsheetMasterData();
  const resourcePath = cleanDashCell(
    masterData.stores.find((item) => item.shopCode?.trim() === cleanCode)?.[
      resourceKey
    ],
  );

  if (!resourcePath) {
    throw new Error("対象のファイルまたは画像が登録されていません");
  }

  return resourcePath;
}
