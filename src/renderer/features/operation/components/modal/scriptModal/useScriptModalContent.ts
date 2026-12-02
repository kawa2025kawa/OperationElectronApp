// src/renderer/features/operation/components/modal/scriptModal/useScriptModalContent.ts

import { useCallback, useMemo, useRef, useState } from "react";
import { operationService } from "@renderer/features/operation/service/operationService";
import { getScriptFileRule } from "@renderer/features/operation/utils/scriptFileRules";
import {
  getScriptExecutionState,
  getScriptInfoMessage,
  SCRIPT_MODAL_LABELS,
  toScriptFileItems,
  type InfoBoxMessage,
  type ScriptExecutionState,
  type ScriptFileItem,
} from "@renderer/features/operation/utils/scriptModalUtils";
import { useModalFooterSync } from "@renderer/hooks/useModalFooterSync";
import { useAppStore } from "@renderer/store";
import { toErrorMessage } from "@renderer/utils/rendererUtils";
import type {
  JobResult,
  OperationViewItem,
} from "@shared/types/operation/operationTypes";

interface FileSelectionState {
  readonly files: ScriptFileItem[];
  readonly error: string | null;
}

type ExecutionPhase =
  | { readonly status: "idle" }
  | { readonly status: "executing" }
  | {
      readonly status: "finished";
      readonly state: Exclude<ScriptExecutionState, "idle">;
      readonly result: JobResult;
    };

const INITIAL_FILE_SELECTION: FileSelectionState = {
  files: [],
  error: null,
};

const INITIAL_EXECUTION_PHASE: ExecutionPhase = { status: "idle" };

export function useScriptModalContent(
  item: OperationViewItem | null | undefined,
  scriptKey: string,
) {
  const currentMode = useAppStore((state) => state.currentMode);
  const fetchTableData = useAppStore((state) => state.fetchTableData);

  const [fileSelection, setFileSelection] = useState<FileSelectionState>(
    INITIAL_FILE_SELECTION,
  );
  const [execution, setExecution] = useState<ExecutionPhase>(
    INITIAL_EXECUTION_PHASE,
  );
  const isExecutingRef = useRef(false);

  const matchedKey = item?.ScriptKeys?.find(
    (key) => key.key.trim().toLowerCase() === scriptKey.trim().toLowerCase(),
  );
  const isFileSelectionRequired = Boolean(matchedKey?.requiresFileSelection);
  const fileRule = useMemo(
    () => getScriptFileRule(matchedKey?.key ?? scriptKey),
    [matchedKey?.key, scriptKey],
  );

  const selectionStatus = useMemo(
    () => fileRule?.getSelectionStatus(fileSelection.files),
    [fileRule, fileSelection.files],
  );

  const kanriNo = String(item?.kanriNo ?? "");
  const targetName = item?.workName;

  const isExecuting = execution.status === "executing";
  const isFinished = execution.status === "finished";
  const executionState: ScriptExecutionState = isFinished
    ? execution.state
    : "idle";
  const executionResult = isFinished ? execution.result : null;

  const isDropZoneVisible = !isFinished && isFileSelectionRequired;
  const isFileConditionMet = !isFileSelectionRequired
    ? true
    : fileSelection.files.length > 0 &&
      (selectionStatus?.isReadyToExecute ?? true);

  const isExecuteDisabled =
    isFinished ||
    isExecuting ||
    !kanriNo ||
    !scriptKey ||
    !isFileConditionMet;

  const idleMessage = useMemo<InfoBoxMessage | null>(() => {
    if (fileSelection.error) {
      return { text: fileSelection.error, type: "error" };
    }
    if (selectionStatus?.message) {
      return selectionStatus.message;
    }
    if (fileRule?.initialMessage) {
      return { text: fileRule.initialMessage, type: "info" };
    }
    return null;
  }, [fileSelection.error, selectionStatus?.message, fileRule?.initialMessage]);

  const infoMessage = getScriptInfoMessage(
    executionState,
    executionResult,
    idleMessage,
  );

  const handleFileSelect = useCallback(
    (files: File[]) => {
      if (isExecutingRef.current) return;

      const items = toScriptFileItems(files);
      if (items.length === 0) return;

      setFileSelection((current) => {
        const existingPaths = new Set(current.files.map((file) => file.path));
        const uniqueIncoming = items.filter(
          (file) => !existingPaths.has(file.path),
        );

        if (uniqueIncoming.length === 0) {
          return current;
        }

        if (fileRule) {
          const error = fileRule.validateIncomingFiles(
            uniqueIncoming,
            current.files,
          );
          if (error) {
            return { ...current, error };
          }
        }

        return {
          files: [...current.files, ...uniqueIncoming],
          error: null,
        };
      });
    },
    [fileRule],
  );

  const handleRemoveFile = useCallback((index: number) => {
    if (isExecutingRef.current) return;

    setFileSelection((current) => ({
      files: current.files.filter((_, currentIndex) => currentIndex !== index),
      error: null,
    }));
  }, []);

  const handleOpenArtifact = useCallback((artifactPath: string) => {
    void operationService
      .openExternal(artifactPath, "成果物を開けませんでした")
      .catch(() => undefined);
  }, []);

  const handleExecute = useCallback(async () => {
    if (isExecuteDisabled || isExecutingRef.current) return;

    const filePaths = fileSelection.files
      .map(({ path }) => path)
      .filter(Boolean);
    if (isFileSelectionRequired && filePaths.length === 0) return;

    isExecutingRef.current = true;
    setExecution({ status: "executing" });

    try {
      const result = await operationService.executeScriptJob({
        kanriNo,
        scriptKey,
        targetName,
        filePath: filePaths.length > 0 ? filePaths : undefined,
        ignoreDependencies: true,
        onSuccess: () => fetchTableData(currentMode, true),
      });

      const resolvedState = getScriptExecutionState(result);
      setExecution({
        status: "finished",
        state: resolvedState === "idle" ? "completed" : resolvedState,
        result,
      });
      setFileSelection(INITIAL_FILE_SELECTION);
    } catch (error) {
      setExecution({
        status: "finished",
        state: "error",
        result: {
          success: false,
          kind: "error",
          message: toErrorMessage(error),
        },
      });
    } finally {
      isExecutingRef.current = false;
    }
  }, [
    isExecuteDisabled,
    fileSelection.files,
    isFileSelectionRequired,
    kanriNo,
    scriptKey,
    targetName,
    fetchTableData,
    currentMode,
  ]);

  useModalFooterSync({
    isProcessing: isExecuting,
    hideActions: isFinished,
    cancelLabel: SCRIPT_MODAL_LABELS.CANCEL_BUTTON,
    isCancelDisabled: isExecuting,
    executeLabel: isExecuting
      ? SCRIPT_MODAL_LABELS.EXECUTING_BUTTON
      : SCRIPT_MODAL_LABELS.EXECUTE_BUTTON,
    isExecuteDisabled,
    onExecute: handleExecute,
  });

  return {
    state: {
      infoMessage,
      selectedFiles: fileSelection.files,
      dropZoneAccept: fileRule?.accept,
      dropZoneLabel: fileRule?.dropLabel,
      executionResult,
      isExecuting,
      isFinished,
      isDropZoneVisible,
      defaultArtifactName: SCRIPT_MODAL_LABELS.DEFAULT_ARTIFACT_NAME,
    },
    actions: {
      handleFileSelect,
      handleRemoveFile,
      handleOpenArtifact,
    },
  };
}