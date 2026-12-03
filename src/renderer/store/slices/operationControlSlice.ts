// src/renderer/store/slices/operationControlSlice.ts

import type { StateCreator } from "zustand";
import { operationService } from "@renderer/features/operation/service/operationService";
import type { AppState } from "@renderer/store";
import type { ActiveFlags } from "@shared/types/operation/operationTypes";

export const CenterId = {
  VALUES: ["1C", "2C", "3C"] as const,
} as const;

export type CenterId = (typeof CenterId.VALUES)[number];

export interface OperationControlSlice extends ActiveFlags {
  // Polling
  isPolling: boolean;
  lastPollTime: number | null;
  updateLastPollTime: () => void;
  syncPollingState: (isPolling: boolean) => void;
  startPolling: () => Promise<void>;
  stopPolling: () => Promise<void>;

  // Center Flags
  toggleCenter: (id: CenterId) => Promise<void>;
  applyCenterFlags: (flags: ActiveFlags) => void;
}

const getCenterFlagsSnapshot = (state: ActiveFlags): ActiveFlags => ({
  is1CActive: state.is1CActive,
  is2CActive: state.is2CActive,
  is3CActive: state.is3CActive,
});

export const createOperationControlSlice: StateCreator<
  AppState,
  [["zustand/immer", never]],
  [],
  OperationControlSlice
> = (set, get) => {
  let centerUpdateRevision = 0;
  let pollingTransitionQueue: Promise<void> = Promise.resolve();

  const enqueuePollingTransition = (
    task: () => Promise<void>,
  ): Promise<void> => {
    const next = pollingTransitionQueue.then(task, task);
    pollingTransitionQueue = next.catch(() => undefined);
    return next;
  };

  return {
    // Polling
    isPolling: false,
    lastPollTime: null,
    updateLastPollTime: () =>
      set((state) => {
        state.lastPollTime = Date.now();
      }),
    syncPollingState: (isPolling) =>
      set((state) => {
        state.isPolling = isPolling;
      }),
    startPolling: () =>
      enqueuePollingTransition(async () => {
        if (get().isPolling) return;

        set((state) => {
          state.isPolling = true;
        });

        try {
          await operationService.startPolling();
        } catch (error: unknown) {
          set((state) => {
            state.isPolling = false;
          });
          console.error(
            "[OperationControlSlice] startPolling failed:",
            error,
          );
        }
      }),
    stopPolling: () =>
      enqueuePollingTransition(async () => {
        if (!get().isPolling) return;

        try {
          await operationService.stopPolling();
          set((state) => {
            state.isPolling = false;
          });
        } catch (error: unknown) {
          console.error(
            "[OperationControlSlice] stopPolling failed:",
            error,
          );
        }
      }),

    // Center Flags
    is1CActive: false,
    is2CActive: false,
    is3CActive: false,
    applyCenterFlags: (flags) =>
      set((state) => {
        Object.assign(state, flags);
      }),
    toggleCenter: async (id) => {
      const previousFlags = getCenterFlagsSnapshot(get());
      const key = `is${id}Active` as keyof ActiveFlags;
      const revision = ++centerUpdateRevision;

      set((state) => {
        state[key] = !state[key];
      });

      const nextFlags = getCenterFlagsSnapshot(get());

      try {
        await operationService.setActiveFlags(nextFlags);
      } catch (error) {
        console.error(
          "[OperationControlSlice] Failed to update center flags:",
          error,
        );
        if (revision !== centerUpdateRevision) return;

        try {
          const currentFlags = await operationService.getActiveFlags();
          if (revision === centerUpdateRevision) {
            get().applyCenterFlags(currentFlags);
          }
        } catch (restoreError) {
          console.error(
            "[OperationControlSlice] Failed to restore center flags:",
            restoreError,
          );
          if (revision === centerUpdateRevision) {
            get().applyCenterFlags(previousFlags);
          }
        }
      }
    },
  };
};