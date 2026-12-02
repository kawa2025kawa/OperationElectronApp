// src/renderer/features/operation/components/operationActionMenu/useOperationActionMenu.ts

import { useCallback, useMemo } from "react";

import {
  buildOperationMenuActions,
  type OperationActionItem,
} from "@renderer/features/operation/utils/operationActionUtils";
import { useAppStore } from "@renderer/store";
import type { OperationViewItem } from "@shared/types/operation/operationTypes";

const EMPTY_ACTIONS: readonly OperationActionItem[] = Object.freeze([]);

export function useOperationActionMenu(item?: OperationViewItem) {
  const openGlobalModal = useAppStore((state) => state.openGlobalModal);
  const currentMode = useAppStore((state) => state.currentMode);
  const fetchTableData = useAppStore((state) => state.fetchTableData);

  const handleRefreshTable = useCallback(
    () => fetchTableData(currentMode, true),
    [fetchTableData, currentMode],
  );

  const actions = useMemo(
    () =>
      item
        ? buildOperationMenuActions(item, {
            openGlobalModal,
            onRefreshTable: handleRefreshTable,
          })
        : (EMPTY_ACTIONS as OperationActionItem[]),
    [item, openGlobalModal, handleRefreshTable],
  );

  const isMenuEnabled = Boolean(item && actions.length > 0);

  const handleActionSelect = useCallback(
    (key: string) => {
      if (!item) return;

      const targetAction = actions.find((candidate) => candidate.key === key);
      if (!targetAction) return;

      requestAnimationFrame(() => {
        void targetAction.execute(item);
      });
    },
    [item, actions],
  );

  return {
    actions,
    isMenuEnabled,
    handleActionSelect,
  };
}