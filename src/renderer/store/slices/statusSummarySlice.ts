// src/renderer/store/slices/statusSummarySlice.ts

import type { StateCreator } from "zustand";
import { operationService } from "@renderer/features/operation/service/operationService";
import type { AppState } from "@renderer/store";
import {
  EMPTY_STATUS_SUMMARY,
  type StatusSummary,
} from "@shared/types/operation/operationTypes";

export interface StatusSummarySlice {
  summary: StatusSummary;
  fetchStatusSummary: () => Promise<void>;
  resetStatusSummaryState: () => void;
}

export const createStatusSummarySlice: StateCreator<
  AppState,
  [["zustand/immer", never]],
  [],
  StatusSummarySlice
> = (set) => {
  let requestId = 0;

  return {
    summary: { ...EMPTY_STATUS_SUMMARY },

    fetchStatusSummary: async () => {
      const currentRequestId = ++requestId;

      try {
        const summary = await operationService.getStatusSummary();
        if (currentRequestId !== requestId) return;

        set((state) => {
          state.summary = summary;
        });
      } catch (error) {
        if (currentRequestId === requestId) {
          console.error(
            "[StatusSummaryStore] fetchStatusSummary Error:",
            error,
          );
        }
      }
    },

    resetStatusSummaryState: () => {
      requestId += 1;
      set((state) => {
        state.summary = { ...EMPTY_STATUS_SUMMARY };
      });
    },
  };
};