// src/renderer/store/slices/uiStateSlice.ts

import type { ReactNode } from "react";
import type { StateCreator } from "zustand";
import type { AppState } from "@renderer/store";
import type { ModalConfig } from "@renderer/types/modal";

interface ModalState {
  isOpen: boolean;
  content: ReactNode | null;
  config: ModalConfig | null;
}

interface GlobalProcessingState {
  message: string;
  target?: string;
}

export interface UiStateSlice {
  // Overlay
  globalProcessing: GlobalProcessingState | null;
  setGlobalProcessing: (processing: GlobalProcessingState | null) => void;

  // Modal
  modal: ModalState;
  openGlobalModal: (content: ReactNode, config?: ModalConfig) => void;
  updateModalConfig: (configPartial: Partial<ModalConfig>) => void;
  closeGlobalModal: () => void;
}

export const createUiStateSlice: StateCreator<
  AppState,
  [["zustand/immer", never]],
  [],
  UiStateSlice
> = (set) => ({
  // Overlay
  globalProcessing: null,
  setGlobalProcessing: (processing) =>
    set((state) => {
      state.globalProcessing = processing;
    }),

  // Modal
  modal: {
    isOpen: false,
    content: null,
    config: null,
  },
  openGlobalModal: (content, config) =>
    set((state) => {
      state.modal.isOpen = true;
      state.modal.content = content;
      state.modal.config = config ?? {};
    }),
  updateModalConfig: (configPartial) =>
    set((state) => {
      if (!state.modal.config) return;
      state.modal.config = {
        ...state.modal.config,
        ...configPartial,
      };
    }),
  closeGlobalModal: () =>
    set((state) => {
      state.modal.isOpen = false;
      state.modal.content = null;
      state.modal.config = null;
    }),
});