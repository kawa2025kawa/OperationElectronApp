// src/renderer/hooks/useAppInitialization.ts

import { useCallback, useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@renderer/store";

export function useAppInitialization() {
  const { isSidebarOpen, initializeApp, setSidebarOpen } = useAppStore(
    useShallow((state) => ({
      isSidebarOpen: state.isSidebarOpen,
      initializeApp: state.initializeApp,
      setSidebarOpen: state.setSidebarOpen,
    })),
  );

  const handleOverlayClick = useCallback(() => {
    setSidebarOpen(false);
  }, [setSidebarOpen]);

  useEffect(() => {
    void initializeApp();
  }, [initializeApp]);

  return {
    isSidebarOpen,
    handleOverlayClick,
  };
}