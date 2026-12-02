// src/renderer/features/spreadSheet/shop/modal/useShopModalContent.ts

import { useMemo, useCallback } from "react";
import { EMPTY_VALUE_FALLBACK } from "@renderer/utils/rendererUtils";
import type {
  PublicShop,
  ShopResourceKey,
} from "@shared/types/spreadsheet/spreadsheetTypes";
import type { ModalAction } from "@renderer/types/modal";
import { useSpreadSheetTabData } from "../../hooks/useSpreadSheetTabData";
import { spreadSheetService } from "../../service/spreadSheetService";
import {
  SHOP_MODAL_GROUPS,
  TIME_RECORDER_IMAGE_ITEMS,
  SHOP_MODAL_CONSTANTS,
  TERMINAL_TYPES,
  TERMINAL_FIELDS,
} from "./shopModalConfig";

interface UseShopModalContentParams {
  data: PublicShop;
}

const TIME_RECORDER_FILE_ITEMS: readonly {
  id: string;
  key: ShopResourceKey;
  label: string;
}[] = [
  {
    id: "excel",
    key: "excelFilePath",
    label: SHOP_MODAL_CONSTANTS.FILES.EXCEL_LABEL,
  },
  {
    id: "pdf",
    key: "pdfFilePath",
    label: SHOP_MODAL_CONSTANTS.FILES.PDF_LABEL,
  },
];

export const useShopModalContent = ({ data }: UseShopModalContentParams) => {
  const { selectedIndex, setSelectedIndex, groups, displayItems } =
    useSpreadSheetTabData(data, SHOP_MODAL_GROUPS);

  const tabItems = useMemo(
    () =>
      groups.map((group, idx) => ({
        id: idx,
        label: group.title,
      })),
    [groups],
  );

  const terminalRows = useMemo(
    () =>
      TERMINAL_TYPES.map((type) => ({
        type,
        badge: type.toUpperCase(),
        cells: TERMINAL_FIELDS.map(({ suffix }) => {
          const fieldKey = `${type}${suffix}` as Exclude<
            keyof PublicShop,
            "availableResources"
          >;
          return {
            key: suffix,
            value: data[fieldKey] || EMPTY_VALUE_FALLBACK,
          };
        }),
      })),
    [data],
  );

  const isTimeRecorderTab =
    SHOP_MODAL_GROUPS[selectedIndex]?.title ===
    SHOP_MODAL_CONSTANTS.TAB_TITLES.TIME_RECORDER;

  const handleOpenResource = useCallback(
    (resourceKey: ShopResourceKey) => {
      if (!data.shopCode) return;
      void spreadSheetService.openShopResource(data.shopCode, resourceKey);
    },
    [data.shopCode],
  );

  const timeRecorderActions = useMemo<ModalAction[]>(() => {
    if (!isTimeRecorderTab) return [];

    const resources = data.availableResources ?? {};

    const imageActions: ModalAction[] = TIME_RECORDER_IMAGE_ITEMS.map(
      ({ key, label }) => ({
        id: `image-${key}`,
        label,
        onClick: () => handleOpenResource(key),
        disabled: !resources[key],
        variant: "default",
      }),
    );

    const fileActions: ModalAction[] = TIME_RECORDER_FILE_ITEMS.filter(
      ({ key }) => Boolean(resources[key]),
    ).map(({ id, key, label }) => ({
      id,
      label,
      onClick: () => handleOpenResource(key),
      variant: "default",
    }));

    return [...imageActions, ...fileActions];
  }, [isTimeRecorderTab, data.availableResources, handleOpenResource]);

  return {
    selectedIndex,
    setSelectedIndex,
    tabItems,
    displayItems,
    terminalRows,
    trHeaderBadge: SHOP_MODAL_CONSTANTS.TR_HEADER_BADGE,
    terminalFields: TERMINAL_FIELDS,
    isTimeRecorderTab,
    timeRecorderActions,
  };
};