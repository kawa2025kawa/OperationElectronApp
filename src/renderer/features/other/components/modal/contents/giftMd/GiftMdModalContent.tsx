// src/renderer/features/other/components/modal/contents/giftMd/GiftMdModalContent.tsx

import { useRef, useState, useTransition } from "react";
import { FileDropZone } from "@renderer/components/ui/fileDropZone/FileDropZone";
import { useModalFooterSync } from "@renderer/hooks/useModalFooterSync";
import { otherIpcService } from "@renderer/services/ipcServices";
import {
  toErrorMessage,
  toResolvedFileItem,
  type ResolvedFileItem,
} from "@renderer/utils/rendererUtils";
import type { GlobalModalComponent } from "@renderer/types/modal";

interface GiftMessage {
  text: string;
  type: "info" | "success" | "error" | "warning";
}

interface GiftMdState {
  readonly file: ResolvedFileItem | null;
  readonly message: GiftMessage;
}

const DEFAULT_INFO_MESSAGE: GiftMessage = {
  text: "処理対象のギフトデータファイル (.txt, .DAT) をドラッグ＆ドロップしてください。",
  type: "info",
};

const INITIAL_GIFT_MD_STATE: GiftMdState = {
  file: null,
  message: DEFAULT_INFO_MESSAGE,
};

export const GiftMdModalContent: GlobalModalComponent = () => {
  const [state, setState] = useState<GiftMdState>(INITIAL_GIFT_MD_STATE);
  const [isProcessing, startTransition] = useTransition();
  const isProcessingRef = useRef(false);

  const setGiftMdFileFromRaw = (rawFiles: File[]) => {
    if (isProcessingRef.current || rawFiles.length === 0) return;

    const resolved = toResolvedFileItem(rawFiles[0], true);
    if (!resolved) return;

    setState({
      file: resolved,
      message: {
        text: `選択中のファイル: ${resolved.name}`,
        type: "info",
      },
    });
  };

  const handleRemoveFile = () => {
    if (isProcessingRef.current) return;
    setState(INITIAL_GIFT_MD_STATE);
  };

  const handleExecute = () => {
    const targetFile = state.file;
    if (!targetFile || isProcessingRef.current) return;

    isProcessingRef.current = true;
    startTransition(async () => {
      setState((current) => ({
        ...current,
        message: {
          text: "ギフトデータの処理を実行しています...",
          type: "info",
        },
      }));

      try {
        const message = await otherIpcService.processGiftMd(targetFile.path);
        setState({
          file: null,
          message: {
            text: message || "ギフトデータの処理が正常に完了しました。",
            type: "success",
          },
        });
      } catch (error) {
        console.error("[GiftMdModalContent] Process error:", error);
        setState((current) => ({
          ...current,
          message: {
            text: toErrorMessage(
              error,
              "ギフトデータの処理中にエラーが発生しました。",
            ),
            type: "error",
          },
        }));
      } finally {
        isProcessingRef.current = false;
      }
    });
  };

  useModalFooterSync({
    message: state.message,
    isProcessing,
    isCancelDisabled: isProcessing,
    executeLabel: isProcessing ? "実行中..." : "実行",
    isExecuteDisabled: !state.file || isProcessing,
    onExecute: handleExecute,
  });

  return (
    <FileDropZone
      files={state.file ? [state.file] : []}
      accept=".txt,.DAT,text/plain"
      label="ギフトデータファイルをドラッグ＆ドロップ または クリックして選択"
      disabled={isProcessing}
      onFileSelect={setGiftMdFileFromRaw}
      onRemoveFile={handleRemoveFile}
    />
  );
};