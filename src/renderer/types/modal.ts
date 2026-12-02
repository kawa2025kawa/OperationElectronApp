// src/renderer/types/modal.ts

import type { ComponentType, ReactNode } from "react";

export const MODAL_SIZES = {
  DEFAULT: {
    width: "80vw",
    height: "80vh",
  },
} as const satisfies Record<string, { readonly width: string; readonly height: string }>;

/**
- モーダルタイトルの定義（一元管理）
 */
export const MODAL_TITLES = {
  GMAIL: "Gmail",
  PDF_UPLOAD: "Tempomatic PDF",
  GIFT_MD: "ギフトMD処理",
  RESET_STATUS: "ステータスの全リセット",
  STATUS_SYNC: "Status 引き継ぎ",
  LINK_LIST: "リンク一覧",
} as const;

type ModalMessageType = "info" | "success" | "error" | "warning";

interface ModalMessageConfig {
  text: string;
  type?: ModalMessageType;
}

export interface ModalAction {
  id: string;
  label: string;
  onClick: () => void | Promise<void>;
  variant?: "default" | "tab" | "pill";
  disabled?: boolean;
}

export interface ModalConfig {
  width?: string;
  height?: string;

  title?: string;
  titleIcon?: ReactNode;
  hideFooter?: boolean;

  rightActions?: ModalAction[];

  footerContent?: ReactNode;

  message?: ModalMessageConfig | null;
  isProcessing?: boolean;

  confirmText?: string;
  cancelText?: string;
  isConfirmDisabled?: boolean;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
}

interface ModalMeta {
  id: string;
  name: string;
}

export type GlobalModalComponent<P = object> = ComponentType<P> & {
  modalMeta?: ModalMeta;
};
