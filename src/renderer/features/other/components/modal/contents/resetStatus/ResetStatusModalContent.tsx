// src/renderer/features/other/components/modal/contents/resetStatus/ResetStatusModalContent.tsx

import { memo, useCallback, useRef, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import * as scriptStyles from "@renderer/features/operation/components/modal/scriptModal/scriptModalContent.css";
import { useModalFooterSync } from "@renderer/hooks/useModalFooterSync";
import { useAppStore } from "@renderer/store";
import { toErrorMessage } from "@renderer/utils/rendererUtils";
import type { GlobalModalComponent } from "@renderer/types/modal";

type ResetPhase =
  | { readonly status: "idle" }
  | { readonly status: "executing" }
  | { readonly status: "completed"; readonly detail: string }
  | { readonly status: "error"; readonly detail: string };

interface ResetInfoMessage {
  text: string;
  type: "info" | "success" | "error";
}

const INITIAL_PHASE: ResetPhase = { status: "idle" };

const IDLE_BODY_TEXT =
  "現在の作業ステータス・開始／終了時刻・コメントをすべて初期状態（予定）にリセットします。\n※ この操作は元に戻せません。";

const EXECUTING_BODY_TEXT =
  "マスタデータの再読み込みと全ステータスの初期化を実行しています...";

function getResetViewContent(phase: ResetPhase): {
  infoMessage: ResetInfoMessage;
  bodyText: string;
} {
  switch (phase.status) {
    case "completed":
      return {
        infoMessage: {
          text: "すべてのステータスを初期化しました",
          type: "success",
        },
        bodyText: phase.detail,
      };
    case "error":
      return {
        infoMessage: { text: "エラーが発生しました", type: "error" },
        bodyText: phase.detail,
      };
    case "executing":
      return {
        infoMessage: {
          text: "すべてのステータスを初期化（未実行）に戻しますか？",
          type: "info",
        },
        bodyText: EXECUTING_BODY_TEXT,
      };
    case "idle":
      return {
        infoMessage: {
          text: "すべてのステータスを初期化（未実行）に戻しますか？",
          type: "info",
        },
        bodyText: IDLE_BODY_TEXT,
      };
  }
}

export const ResetStatusModalContent: GlobalModalComponent = memo(
  function ResetStatusModalContent() {
    const resetAllOperationStatuses = useAppStore(
      (state) => state.resetAllOperationStatuses,
    );

    const [phase, setPhase] = useState<ResetPhase>(INITIAL_PHASE);
    const isExecutingRef = useRef(false);

    const isExecuting = phase.status === "executing";
    const isFinished =
      phase.status === "completed" || phase.status === "error";

    const handleReset = useCallback(async () => {
      if (isExecutingRef.current || isFinished) return;

      isExecutingRef.current = true;
      setPhase({ status: "executing" });

      try {
        await resetAllOperationStatuses();
        const { tableRowsByMode } = useAppStore.getState();
        const targetCount =
          (tableRowsByMode.operation?.length ?? 0) +
          (tableRowsByMode.today?.length ?? 0);
        const executedAt = format(new Date(), "yyyy/MM/dd HH:mm:ss");

        setPhase({
          status: "completed",
          detail: `ステータス初期化完了\n対象件数: ${targetCount} 件\n実行日時: ${executedAt}`,
        });
        toast.success("ステータスを初期化しました");
      } catch (error) {
        console.error(
          "[ResetStatusModal] Failed to reset operation statuses:",
          error,
        );
        setPhase({
          status: "error",
          detail: toErrorMessage(
            error,
            "ステータスのリセット中にエラーが発生しました。",
          ),
        });
        toast.error("ステータスの初期化に失敗しました");
      } finally {
        isExecutingRef.current = false;
      }
    }, [isFinished, resetAllOperationStatuses]);

    useModalFooterSync({
      message: undefined,
      isProcessing: isExecuting,
      hideActions: isFinished,
      isCancelDisabled: isExecuting,
      executeLabel: isExecuting ? "リセット中..." : "リセット実行",
      isExecuteDisabled: isExecuting,
      onExecute: handleReset,
    });

    const { infoMessage, bodyText } = getResetViewContent(phase);

    return (
      <div className={scriptStyles.contentFlexContainer}>
        <div className={scriptStyles.infoBoxVariants[infoMessage.type]}>
          {infoMessage.text}
        </div>

        <div className={scriptStyles.mainContainer}>
          <pre className={scriptStyles.rawTextContent}>{bodyText}</pre>
        </div>
      </div>
    );
  },
);

ResetStatusModalContent.displayName = "ResetStatusModalContent";