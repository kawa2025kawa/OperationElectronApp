// src/renderer/store/slices/spreadsheetSlice.ts

import type { StateCreator } from "zustand";
import { spreadsheetIpcService } from "@renderer/services/ipcServices";
import type { AppState } from "@renderer/store";
import { toErrorMessage } from "@renderer/utils/rendererUtils";
import type {
  SpreadsheetDailyUpdateStatus,
  SpreadsheetMasterDataResponse,
} from "@shared/types/spreadsheet/spreadsheetTypes";
import {
  SHEETS,
  type SheetData,
  type SheetId,
} from "@shared/types/spreadsheet/spreadsheetTypes";

interface SheetDataResponse<TSheetId extends SheetId> {
  sheetId: TSheetId;
  data: SheetData<TSheetId>;
}

type SheetDataState = {
  [TSheetId in SheetId]: SheetDataResponse<TSheetId> | null;
};

const SHEET_IDS = Object.values(SHEETS).map(
  ({ sheetName }) => sheetName,
) as SheetId[];

const MASTER_DATA_SHEET_BINDINGS = [
  { sheetId: SHEETS.STORE.sheetName, key: "stores" },
  { sheetId: SHEETS.KOKYUHYO.sheetName, key: "kokyuhyos" },
  { sheetId: SHEETS.JUGYOIN.sheetName, key: "jugyoin" },
  { sheetId: SHEETS.KOKYUHYO_TANTOU.sheetName, key: "kokyuhyoTantous" },
] as const satisfies readonly {
  sheetId: SheetId;
  key: keyof SpreadsheetMasterDataResponse;
}[];

function createSheetState<T>(value: T): Record<SheetId, T> {
  return Object.fromEntries(
    SHEET_IDS.map((sheetId) => [sheetId, value]),
  ) as Record<SheetId, T>;
}

function resolveSheetEntry<TSheetId extends SheetId>(
  sheetId: TSheetId,
  data: SheetData<TSheetId>,
  errors: Partial<Record<SheetId, string>>,
): SheetDataResponse<TSheetId> | null {
  return errors[sheetId] ? null : { sheetId, data };
}

export interface SpreadSheetSlice {
  sheetData: SheetDataState;
  sheetErrors: Partial<Record<SheetId, string>>;
  dailyUpdateStatus: SpreadsheetDailyUpdateStatus | null;

  fetchMasterData(): Promise<SpreadsheetMasterDataResponse | null>;
  clearMasterData(): void;
}

export const createSpreadSheetSlice: StateCreator<
  AppState,
  [["zustand/immer", never]],
  [],
  SpreadSheetSlice
> = (set, get) => {
  const clearMasterData = (): void => {
    set((state) => {
      state.sheetData = createSheetState(null) as SheetDataState;
      state.sheetErrors = {};
      state.dailyUpdateStatus = null;
    });
  };

  const applyMasterData = (masterData: SpreadsheetMasterDataResponse): void => {
    const { errors } = masterData;
    set((state) => {
      state.sheetErrors = { ...errors };
      state.dailyUpdateStatus = masterData.dailyUpdateStatus;

      for (const { sheetId, key } of MASTER_DATA_SHEET_BINDINGS) {
        (state.sheetData as Record<SheetId, unknown>)[sheetId] =
          resolveSheetEntry(
            sheetId,
            masterData[key] as SheetData<typeof sheetId>,
            errors,
          );
      }
    });
  };

  const syncInitStatus = (
    isUpdatedToday: boolean,
    errors?: Partial<Record<SheetId, string>>,
  ): void => {
    const statusFor = (sheetId: SheetId): "OK" | "NG" =>
      errors && !errors[sheetId] ? "OK" : "NG";

    get().setInitStatus({
      sheetSync: isUpdatedToday ? "OK" : "NG",
      store: statusFor(SHEETS.STORE.sheetName),
      kokyuhyo: statusFor(SHEETS.KOKYUHYO.sheetName),
      jugyoin: statusFor(SHEETS.JUGYOIN.sheetName),
      tantou: statusFor(SHEETS.KOKYUHYO_TANTOU.sheetName),
      operationMaster: statusFor(SHEETS.OPERATION.sheetName),
      irregularMaster: statusFor(SHEETS.IRREGULAR.sheetName),
      rdp: statusFor(SHEETS.RDP.sheetName),
    });
  };

  const fetchMasterData =
    async (): Promise<SpreadsheetMasterDataResponse | null> => {
      try {
        const masterData = await spreadsheetIpcService.getMasterData();
        applyMasterData(masterData);

        const { dailyUpdateStatus, errors } = masterData;
        syncInitStatus(dailyUpdateStatus.isUpdatedToday, errors);

        return masterData;
      } catch (error: unknown) {
        console.error("[SpreadSheetSlice] fetchMasterData エラー詳細:", error);
        const message = toErrorMessage(
          error,
          "マスターデータの取得に失敗しました",
        );

        set((state) => {
          state.sheetErrors = createSheetState(message);
          state.sheetData = createSheetState(null) as SheetDataState;
          state.dailyUpdateStatus = null;
        });

        syncInitStatus(false);
        return null;
      }
    };

  return {
    sheetData: createSheetState(null) as SheetDataState,
    sheetErrors: {},
    dailyUpdateStatus: null,
    fetchMasterData,
    clearMasterData,
  };
};