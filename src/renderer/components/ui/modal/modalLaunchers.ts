// src/renderer/components/ui/modal/modalLaunchers.ts

import { createElement } from "react";

import { LinkModalContent } from "@renderer/features/operation/components/modal/linkModal/LinkModalContent";
import { ScriptModalContent } from "@renderer/features/operation/components/modal/scriptModal/ScriptModalContent";
import type { LinkConfig } from "@renderer/features/operation/utils/operationActionUtils";
import { getOperationWorkName } from "@renderer/features/operation/utils/operationDisplayUtils";
import { GiftMdModalContent } from "@renderer/features/other/components/modal/contents/giftMd/GiftMdModalContent";
import { GmailDraftContent } from "@renderer/features/other/components/modal/contents/gmailDraft/GmailDraftContent";
import { PdfUploadModalContent } from "@renderer/features/other/components/modal/contents/pdfUpload/PdfUploadModalContent";
import { ResetStatusModalContent } from "@renderer/features/other/components/modal/contents/resetStatus/ResetStatusModalContent";
import { StatusSyncModalContent } from "@renderer/features/other/components/modal/contents/statusSync/StatusSyncModalContent";
import type { AppState } from "@renderer/store";
import type { OperationViewItem } from "@shared/types/operation/operationTypes";
import { MODAL_TITLES } from "@renderer/types/modal";

export type OpenGlobalModal = AppState["openGlobalModal"];

/** Gmail 作成モーダルを開く */
export function openGmailModal(openGlobalModal: OpenGlobalModal): void {
  openGlobalModal(createElement(GmailDraftContent), {
    title: MODAL_TITLES.GMAIL,
  });
}

/** PDFアップロードモーダルを開く */
export function openPdfUploadModal(openGlobalModal: OpenGlobalModal): void {
  openGlobalModal(createElement(PdfUploadModalContent), {
    title: MODAL_TITLES.PDF_UPLOAD,
  });
}

/** ギフトMD処理モーダルを開く */
export function openGiftMdModal(openGlobalModal: OpenGlobalModal): void {
  openGlobalModal(createElement(GiftMdModalContent), {
    title: MODAL_TITLES.GIFT_MD,
  });
}

/** ステータス全リセットモーダルを開く */
export function openResetStatusModal(openGlobalModal: OpenGlobalModal): void {
  openGlobalModal(createElement(ResetStatusModalContent), {
    title: MODAL_TITLES.RESET_STATUS,
  });
}

/** Status 引き継ぎモーダルを開く */
export function openStatusSyncModal(openGlobalModal: OpenGlobalModal): void {
  openGlobalModal(createElement(StatusSyncModalContent), {
    title: MODAL_TITLES.STATUS_SYNC,
  });
}

/** スクリプト実行モーダルを開く */
export function openScriptModal(
  openGlobalModal: OpenGlobalModal,
  item: OperationViewItem,
  scriptKey?: string,
): void {
  const workName = getOperationWorkName(item.workName, item.kanriNo);
  const title = item.kanriNo ? `[${item.kanriNo}] ${workName}` : workName;

  openGlobalModal(
    createElement(ScriptModalContent, {
      item: { ...item, workName },
      scriptKey: scriptKey ?? String(item.kanriNo),
    }),
    { title },
  );
}

/** リンク一覧モーダルを開く */
export function openLinkModal(
  openGlobalModal: OpenGlobalModal,
  links: LinkConfig[],
): void {
  openGlobalModal(createElement(LinkModalContent, { link: links }), {
    title: MODAL_TITLES.LINK_LIST,
  });
}
