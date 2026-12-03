// src/renderer/components/layout/navbar/components/statusSummary/StatusSummary.tsx

import { clsx } from "clsx";

import {
  useStatusSummary,
  type StatusSummaryItemData,
  type SummaryDisplayKey,
} from "./useStatusSummary";
import * as styles from "./statusSummary.css";

interface StatusSummaryButtonProps {
  readonly item: StatusSummaryItemData;
  readonly onClick: (key: SummaryDisplayKey) => void;
}

function StatusSummaryButton({
  item,
  onClick,
}: StatusSummaryButtonProps) {
  const handleButtonClick = () => {
    onClick(item.key);
  };

  const isStatusFilterActive =
    item.key !== "total" && item.key !== "progress" && item.isActive;

  return (
    <button
      type="button"
      className={clsx(
        styles.statusItem,
        !item.isInteractive && styles.statusItemProgress,
        isStatusFilterActive && styles.statusItemActive,
      )}
      aria-pressed={item.isInteractive ? isStatusFilterActive : undefined}
      onClick={handleButtonClick}
    >
      <span className={clsx(styles.valueBadge, item.badgeClass)}>
        {item.displayValue}
      </span>
      <span className={styles.label}>{item.label}</span>
    </button>
  );
}

export function StatusSummary() {
  const { items, handleClick } = useStatusSummary();

  return (
    <div className={styles.container}>
      {items.map((item) => (
        <StatusSummaryButton key={item.key} item={item} onClick={handleClick} />
      ))}
    </div>
  );
}
