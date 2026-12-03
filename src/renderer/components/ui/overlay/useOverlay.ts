// src/renderer/components/ui/overlay/useOverlay.ts

import { useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@renderer/store";
import { isInitStatusSettled } from "@renderer/store/slices/initSlice";
import type { InitStatus } from "@renderer/types/initializationTypes";
import * as styles from "./overlay.css";

const APP_LOADER_DELAY_MS = 2000;

const PANEL_LABELS: Record<keyof InitStatus, string> = {
  update: "App Update Check",
  operation: "Operation Data",
  irregular: "Irregular Data",
  operationMaster: "Operation Master",
  irregularMaster: "Irregular Master",
  rdp: "RDP Master",
  auth: "Google Auth",
  sheetSync: "Sheet Daily Sync",
  store: "Store Master",
  jugyoin: "jugyoin Master",
  kokyuhyo: "kokyuhyo Data",
  tantou: "tantou Data",
};

function getStatusTone(value: string): string {
  switch (value) {
    case "OK":
    case "CONNECTED":
      return styles.tone.ok;
    case "LOADING":
      return styles.tone.info;
    default:
      return styles.tone.ng;
  }
}

export function useAppStartupLoader() {
  const {
    initStatus,
    isInitializing,
    isInitialLoaded,
    completeInitialLoad,
  } = useAppStore(
    useShallow((state) => ({
      initStatus: state.initStatus,
      isInitializing: state.isInitializing,
      isInitialLoaded: state.isInitialLoaded,
      completeInitialLoad: state.completeInitialLoad,
    })),
  );

  const isSettled = useMemo(
    () => isInitStatusSettled(initStatus),
    [initStatus],
  );

  useEffect(() => {
    if (!isSettled || isInitializing || isInitialLoaded) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      completeInitialLoad();
    }, APP_LOADER_DELAY_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [isSettled, isInitializing, isInitialLoaded, completeInitialLoad]);

  const statusRows = useMemo(
    () =>
      (Object.entries(initStatus) as Array<[keyof InitStatus, string]>).map(
        ([key, value]) => ({
          key: String(key),
          label: PANEL_LABELS[key],
          value,
          toneClass: getStatusTone(value),
        }),
      ),
    [initStatus],
  );

  const currentTarget =
    statusRows.find((row) => row.value === "LOADING")?.label ?? null;

  return {
    isInitialLoaded,
    statusRows,
    currentTarget,
  };
}

export function useProcessingLoader() {
  return useAppStore(
    useShallow((state) => state.globalProcessing ?? null),
  );
}