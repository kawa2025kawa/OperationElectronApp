// src/renderer/store/slices/initSlice.ts

import type { StateCreator } from "zustand";

import { appService } from "@renderer/services/appService";
import type { AppState } from "@renderer/store";
import { setupInitIpcListeners } from "@renderer/store/listeners/initIpcListeners";
import {
  createInitStatus,
  INITIAL_INIT_STATUS,
  SETTLED_INIT_STATUS_VALUES,
  type InitStatus,
} from "@renderer/types/initializationTypes";
import { toErrorMessage } from "@shared/utils/sharedUtils";

const isSettledStatus = (value: unknown): boolean =>
  SETTLED_INIT_STATUS_VALUES.some((status) => status === value);

export const isInitStatusSettled = (status: InitStatus): boolean =>
  Object.values(status).every(isSettledStatus);

const getUnsettledStatus = (status: InitStatus): Partial<InitStatus> =>
  Object.fromEntries(
    Object.entries(status)
      .filter(([, value]) => !isSettledStatus(value))
      .map(([key]) => [key, "NG"]),
  ) as Partial<InitStatus>;

export interface InitSlice {
  isInitialLoaded: boolean;
  isInitializing: boolean;
  initStatus: InitStatus;

  setInitStatus(
    update:
      | Partial<InitStatus>
      | ((prev: InitStatus) => Partial<InitStatus> | void),
  ): void;

  completeInitialLoad(): void;

  settleUnsettledAsNg(): void;

  initializeApp(): Promise<void>;
}

export const createInitSlice: StateCreator<
  AppState,
  [["zustand/immer", never]],
  [],
  InitSlice
> = (set, get) => {
  const markInitializationFailed = (error: unknown): void => {
    console.error(
      "[InitSlice] Failed to initialize app:",
      toErrorMessage(error),
    );

    get().settleUnsettledAsNg();
  };

  return {
    isInitialLoaded: false,
    isInitializing: false,
    initStatus: INITIAL_INIT_STATUS,

    setInitStatus: (update) => {
      set((state) => {
        const next =
          typeof update === "function" ? update(state.initStatus) : update;

        if (next) {
          Object.assign(state.initStatus, next);
        }
      });
    },

    completeInitialLoad: () => {
      set((state) => {
        state.isInitialLoaded = true;
      });
    },

    settleUnsettledAsNg: () => {
      get().setInitStatus(getUnsettledStatus(get().initStatus));
    },

    initializeApp: async () => {
      if (get().isInitializing || get().isInitialLoaded) return;

      set((state) => {
        state.isInitializing = true;
        state.isInitialLoaded = false;
        state.initStatus = createInitStatus("LOADING");
      });

      try {
        setupInitIpcListeners(get);
        await appService.initializeAppData();
      } catch (error) {
        markInitializationFailed(error);
      } finally {
        set((state) => {
          state.isInitializing = false;
        });
      }
    },
  };
};