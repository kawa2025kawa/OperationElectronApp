// src/renderer/components/layout/footer/useFooterLogic.ts

import type { ChangeEvent } from "react";
import { useShallow } from "zustand/shallow";

import { getAppViewConfig } from "@renderer/registry/appRegistry";
import { useAppStore } from "@renderer/store";
import { CenterId } from "@renderer/store/slices/operationControlSlice";

interface FooterCenterItem {
  readonly id: CenterId;
  readonly isActive: boolean;
}

export const useFooterLogic = () => {
  const {
    is1CActive,
    is2CActive,
    is3CActive,
    toggleCenter,
    currentView,
    searchTerm,
    setSearchTerm,
  } = useAppStore(
    useShallow((state) => ({
      is1CActive: state.is1CActive,
      is2CActive: state.is2CActive,
      is3CActive: state.is3CActive,
      toggleCenter: state.toggleCenter,
      currentView: state.currentView,
      searchTerm: state.searchTerm,
      setSearchTerm: state.setSearchTerm,
    })),
  );

  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
      setSearchTerm(event.target.value);
    };

  const handleToggleCenter = (id: CenterId) => {
      void toggleCenter(id);
    };

  const centers: readonly FooterCenterItem[] = (() => {
    const activeMap: Record<CenterId, boolean> = {
      "1C": is1CActive,
      "2C": is2CActive,
      "3C": is3CActive,
    };

    return CenterId.VALUES.map((id) => ({
      id,
      isActive: activeMap[id],
    }));
  })();

  return {
    centers,
    searchTerm,
    searchPlaceholder: getAppViewConfig(currentView).searchPlaceholder ?? null,
    handleSearchChange,
    handleToggleCenter,
  };
};
