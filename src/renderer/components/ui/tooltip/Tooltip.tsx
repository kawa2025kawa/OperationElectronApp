// src/renderer/components/ui/tooltip/Tooltip.tsx

import {
  cloneElement,
  memo,
  useCallback,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";

import * as styles from "./tooltip.css";

export const TooltipProvider = BaseTooltip.Provider;

export interface TooltipProps {
  readonly content: ReactNode;
  readonly children: ReactElement<Record<string, unknown>>;
  readonly side?: ComponentProps<typeof BaseTooltip.Positioner>["side"];
  readonly align?: ComponentProps<typeof BaseTooltip.Positioner>["align"];
  readonly sideOffset?: number;
  readonly disabled?: boolean;
  /** true の場合、対象要素のテキストが省略（scrollWidth > clientWidth）されているときのみ表示する */
  readonly onlyWhenTruncated?: boolean;
}

export const Tooltip = memo(function Tooltip({
  content,
  children,
  side = "top",
  align = "center",
  sideOffset = 6,
  disabled = false,
  onlyWhenTruncated = true,
}: TooltipProps) {
  const [isTruncated, setIsTruncated] = useState(false);

  const originalOnMouseEnter = children.props.onMouseEnter as
    | ((event: MouseEvent<HTMLElement>) => void)
    | undefined;

  const handleMouseEnter = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (onlyWhenTruncated) {
        const target = event.currentTarget;
        const truncated = target.scrollWidth > target.clientWidth;
        setIsTruncated((prev) => (prev === truncated ? prev : truncated));
      }
      originalOnMouseEnter?.(event);
    },
    [onlyWhenTruncated, originalOnMouseEnter],
  );

  if (disabled || content == null || content === "") {
    return children;
  }

  const targetChild = onlyWhenTruncated
    ? cloneElement(children, { onMouseEnter: handleMouseEnter })
    : children;

  if (onlyWhenTruncated && !isTruncated) {
    return targetChild;
  }

  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={targetChild} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner
          className={styles.positioner}
          side={side}
          align={align}
          sideOffset={sideOffset}
        >
          <BaseTooltip.Popup className={styles.popup}>
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
});

Tooltip.displayName = "Tooltip";