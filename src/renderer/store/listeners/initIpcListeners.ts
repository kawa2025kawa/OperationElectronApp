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
      if (notification.type === "updated") {
        handleStatusToastNotification(notification.update);
      }
      getState().applyOperationStatusUpdates([notification]);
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

export function cleanupInitIpcListeners(): void {
  cleanupIpcListeners?.();
}