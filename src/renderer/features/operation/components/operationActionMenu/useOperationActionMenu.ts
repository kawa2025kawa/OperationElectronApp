// src/renderer/features/operation/components/operationActionMenu/useOperationActionMenu.ts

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

  const handleRefreshTable = () => fetchTableData(currentMode, true);

  const actions = (item
        ? buildOperationMenuActions(item, {
            openGlobalModal,
            onRefreshTable: handleRefreshTable,
          })
        : (EMPTY_ACTIONS as OperationActionItem[]));

  const isMenuEnabled = Boolean(item && actions.length > 0);

  const handleActionSelect = (key: string) => {
      if (!item) return;

      const targetAction = actions.find((candidate) => candidate.key === key);
      if (!targetAction) return;

      requestAnimationFrame(() => {
        void targetAction.execute(item);
      });
    };

  return {
    actions,
    isMenuEnabled,
    handleActionSelect,
  };
}