// src/renderer/store/listeners/initIpcListeners.ts

import {
  handleStatusToastNotification,
  usePollingToastStore,
} from "@renderer/components/ui/toast/pollingToastStore";
import type { AppState } from "@renderer/store";
import { IPC_CHANNELS } from "@shared/types/electron/ipcTypes";

type GetAppState = () => AppState;

let cleanupIpcListeners: (() => void) | null = null;

export function setupInitIpcListeners(getState: GetAppState): void {
  if (cleanupIpcListeners !== null) return;

  const unbindStatus = window.electronAPI.on(
    IPC_CHANNELS.OPERATION.STATUS_UPDATED,
    (notification) => {
      switch (notification.type) {
        case "updated":
          handleStatusToastNotification(notification.update);
          getState().applyOperationStatusUpdates([notification]);
          break;

        case "cleared":
          getState().applyOperationStatusUpdates([notification]);
          break;
      }
    },
  );

  const unbindPolling = window.electronAPI.on(
    IPC_CHANNELS.OPERATION.POLLING_CYCLE_COMPLETE,
    () => {
      getState().updateLastPollTime();
      usePollingToastStore.getState().markPollingCycleCompleted();
    },
  );

  const unbindPollingState = window.electronAPI.on(
    IPC_CHANNELS.OPERATION.POLLING_STATE_CHANGED,
    (isPolling) => {
      getState().syncPollingState(isPolling);
    },
  );

  cleanupIpcListeners = () => {
    unbindStatus();
    unbindPolling();
    unbindPollingState();
    cleanupIpcListeners = null;
  };
}