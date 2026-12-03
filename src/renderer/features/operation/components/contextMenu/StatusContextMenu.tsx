// src/renderer/features/operation/components/contextMenu/StatusContextMenu.tsx

import { type ComponentProps, type Ref } from "react";
import { ContextMenu } from "@base-ui/react/context-menu";
import clsx from "clsx";

import { CloseButton } from "@renderer/components/ui/button/closeButton/CloseButton";
import { Tooltip } from "@renderer/components/ui/tooltip/Tooltip";
import type { JobStatus } from "@shared/types/operation/operationTypes";

import {
  useStatusContextMenu,
  type StatusMenuOption,
} from "./useStatusContextMenu";
import * as styles from "./statusContextMenu.css";

interface StatusContextMenuProps {
  kanriNo: string | null;
  workName?: string;
  currentStatus?: JobStatus;
  menuWidth?: number;
  anchor?: ComponentProps<typeof ContextMenu.Positioner>["anchor"];
  popupRef?: Ref<HTMLDivElement>;
  onClose?: () => void;
}

export function StatusContextMenu({
  kanriNo,
  workName,
  currentStatus,
  menuWidth,
  anchor,
  popupRef,
  onClose,
}: StatusContextMenuProps) {
  const {
    headerKanriNo,
    headerWorkName,
    primaryItems,
    secondaryItems,
    handleSelectStatus,
  } = useStatusContextMenu(kanriNo, workName, currentStatus);

  const popupStyle = menuWidth ? { width: `${menuWidth}px` } : undefined;

  if (!kanriNo) {
    return null;
  }

  const renderStatusItems = (items: readonly StatusMenuOption[]) =>
    items.map((item) => (
      <ContextMenu.Item
        key={item.status}
        className={clsx(styles.itemBase, styles.itemVariants[item.status])}
        data-current={item.isCurrent}
        closeOnClick
        onClick={() => handleSelectStatus(item.status)}
      >
        <span>{item.label}</span>
        {item.isCurrent && <span className={styles.currentIndicator}>✓</span>}
      </ContextMenu.Item>
    ));

  return (
    <ContextMenu.Portal>
      <ContextMenu.Positioner
        className={styles.positioner}
        anchor={anchor}
        align="start"
        side="bottom"
        sideOffset={12}
        alignOffset={0}
      >
        <ContextMenu.Popup
          ref={popupRef}
          className={styles.content}
          style={popupStyle}
        >
          <div className={styles.rowKanriNo}>
            <span>{headerKanriNo}</span>
            <CloseButton
              className={styles.closeButtonCompact}
              onClick={onClose}
            />
          </div>

          <Tooltip content={headerWorkName} side="top" align="start">
            <div className={styles.rowWorkName}>{headerWorkName}</div>
          </Tooltip>

          {renderStatusItems(primaryItems)}
          {renderStatusItems(secondaryItems)}
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  );
}