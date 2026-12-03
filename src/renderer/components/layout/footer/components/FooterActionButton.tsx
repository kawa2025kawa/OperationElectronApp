// src/renderer/components/layout/footer/components/FooterActionButton.tsx

import { Toggle } from "@base-ui/react/toggle";

import * as styles from "./footerActionButton.css";

interface FooterActionButtonProps {
  label: string;
  isActive?: boolean;
  onClick: () => void;
}

export function FooterActionButton({
  label,
  isActive = false,
  onClick,
}: FooterActionButtonProps) {
  return (
    <Toggle
      type="button"
      className={styles.actionButton}
      pressed={isActive}
      onClick={onClick}
    >
      <span className={styles.actionButtonText}>{label}</span>
    </Toggle>
  );
}
