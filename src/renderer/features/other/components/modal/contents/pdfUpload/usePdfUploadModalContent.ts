// src/renderer/features/other/components/modal/contents/pdfUpload/usePdfUploadModalContent.ts

import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

import type { FileDropZoneItem } from "@renderer/components/ui/fileDropZone/fileDropZoneTypes";
import { runJobWithGlobalProcessing } from "@renderer/features/operation/helpers/asyncProcessor";
import { useModalFooterSync } from "@renderer/hooks/useModalFooterSync";
import { otherIpcService, systemIpcService } from "@renderer/services/ipcServices";
import {
  toErrorMessage,
  toResolvedFileItem,
} from "@renderer/utils/rendererUtils";
import { MODAL_TITLES } from "@renderer/types/modal";

interface PdfMessage {
  text: string;
  type: "info" | "success" | "error" | "warning";
}

interface PdfSelectionState {
  readonly files: FileDropZoneItem[];
  readonly message: PdfMessage;
}

const PDF_UPLOAD_MESSAGES = {
  INITIAL: "PDFファイルをドラッグ＆ドロップまたは選択してください。",
  PROCESSING: "PDF処理中...",
  SUCCESS: "PDFのアップロードが完了しました。",
  SUCCESS_TOAST: "PDFアップロード完了",
  FAILED_PREFIX: "アップロード失敗: ",
  selectedCount: (count: number) =>
    `${count} 件のPDFファイルが選択されています。`,
  invalidFiles: (names: string) => `対象外のファイルが含まれています: ${names}`,
  unavailablePaths: (names: string) =>
    `ファイルパスを取得できないファイルがあります: ${names}`,
} as const;

const INITIAL_MESSAGE: PdfMessage = {
  text: PDF_UPLOAD_MESSAGES.INITIAL,
  type: "info",
};

const INITIAL_SELECTION_STATE: PdfSelectionState = {
  files: [],
  message: INITIAL_MESSAGE,
};

function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
  );
}

function toCountMessage(count: number): PdfMessage {
  return count === 0
    ? INITIAL_MESSAGE
    : { text: PDF_UPLOAD_MESSAGES.selectedCount(count), type: "info" };
}

export function usePdfUploadModalContent() {
  const [selection, setSelection] = useState<PdfSelectionState>(
    INITIAL_SELECTION_STATE,
  );
  const [isBusy, setIsBusy] = useState(false);
  const isBusyRef = useRef(false);

  const runExclusive = useCallback(async (task: () => Promise<void>) => {
    if (isBusyRef.current) return;

    isBusyRef.current = true;
    setIsBusy(true);
    try {
      await task();
    } finally {
      isBusyRef.current = false;
      setIsBusy(false);
    }
  }, []);

  const addPdfFiles = useCallback((rawFiles: File[]) => {
    if (isBusyRef.current || rawFiles.length === 0) return;

    const incomingFiles: FileDropZoneItem[] = [];
    const invalidNames: string[] = [];
    const unavailableNames: string[] = [];

    for (const file of rawFiles) {
      if (!isPdfFile(file)) {
        invalidNames.push(file.name);
        continue;
      }

      const resolved = toResolvedFileItem(file);
      if (!resolved) {
        unavailableNames.push(file.name);
        continue;
      }

      incomingFiles.push(resolved);
    }

    const errorMessages: string[] = [];
    if (invalidNames.length > 0) {
      errorMessages.push(
        PDF_UPLOAD_MESSAGES.invalidFiles(invalidNames.join(", ")),
      );
    }
    if (unavailableNames.length > 0) {
      errorMessages.push(
        PDF_UPLOAD_MESSAGES.unavailablePaths(unavailableNames.join(", ")),
      );
    }

    setSelection((current) => {
      const existingPaths = new Set(current.files.map((file) => file.path));
      const newFiles = incomingFiles.filter((file) => {
        if (existingPaths.has(file.path)) return false;
        existingPaths.add(file.path);
        return true;
      });

      const nextFiles = [...current.files, ...newFiles];
      const nextMessage: PdfMessage =
        errorMessages.length > 0
          ? { text: errorMessages.join(" / "), type: "error" }
          : toCountMessage(nextFiles.length);

      return { files: nextFiles, message: nextMessage };
    });
  }, []);

  const handleRenameFile = useCallback(
    (filePath: string, newName: string) =>
      runExclusive(async () => {
        if (!selection.files.some((file) => file.path === filePath)) return;

        try {
          const result = await systemIpcService.renameFile(filePath, newName);

          setSelection((current) => ({
            ...current,
            files: current.files.map((file) =>
              file.path === filePath
                ? { ...file, name: newName, path: result.newPath }
                : file,
            ),
          }));

          toast.success(`ファイル名を「${newName}」に変更しました`);
        } catch (error: unknown) {
          console.error("[PdfUpload] Failed to rename file:", error);
          toast.error(`リネーム失敗: ${toErrorMessage(error)}`);
        }
      }),
    [runExclusive, selection.files],
  );

  const handleFileReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (isBusyRef.current) return;

      setSelection((current) => {
        const { files } = current;
        if (
          fromIndex < 0 ||
          fromIndex >= files.length ||
          toIndex < 0 ||
          toIndex >= files.length ||
          fromIndex === toIndex
        ) {
          return current;
        }

        const nextFiles = [...files];
        const [movedFile] = nextFiles.splice(fromIndex, 1);
        if (!movedFile) return current;

        nextFiles.splice(toIndex, 0, movedFile);
        return { ...current, files: nextFiles };
      });
    },
    [],
  );

  const handleRemoveFile = useCallback((index: number) => {
    if (isBusyRef.current) return;

    setSelection((current) => {
      if (index < 0 || index >= current.files.length) return current;

      const nextFiles = current.files.filter(
        (_, fileIndex) => fileIndex !== index,
      );

      return {
        files: nextFiles,
        message: toCountMessage(nextFiles.length),
      };
    });
  }, []);

  const handleExecuteUpload = useCallback(
    () =>
      runExclusive(async () => {
        if (selection.files.length === 0) return;

        const filesToUpload = selection.files.map(({ path, name }) => ({
          path,
          name,
        }));

        try {
          await runJobWithGlobalProcessing(
            PDF_UPLOAD_MESSAGES.PROCESSING,
            MODAL_TITLES.PDF_UPLOAD,
            () =>
              otherIpcService.uploadTempomaticPdf({
                files: filesToUpload,
              }),
          );

          setSelection({
            files: [],
            message: {
              text: PDF_UPLOAD_MESSAGES.SUCCESS,
              type: "success",
            },
          });
          toast.success(PDF_UPLOAD_MESSAGES.SUCCESS_TOAST);
        } catch (error: unknown) {
          const message = toErrorMessage(error);
          console.error("[PdfUpload] upload failed:", error);
          setSelection((current) => ({
            ...current,
            message: {
              text: `${PDF_UPLOAD_MESSAGES.FAILED_PREFIX}${message}`,
              type: "error",
            },
          }));
          toast.error(message);
        }
      }),
    [runExclusive, selection.files],
  );

  useModalFooterSync({
    message: selection.message,
    isProcessing: isBusy,
    isCancelDisabled: isBusy,
    executeLabel: isBusy ? "アップロード中..." : "アップロード実行",
    isExecuteDisabled: selection.files.length === 0 || isBusy,
    onExecute: handleExecuteUpload,
  });

  return {
    files: selection.files,
    isBusy,
    addPdfFiles,
    handleRenameFile,
    handleFileReorder,
    handleRemoveFile,
  };
}