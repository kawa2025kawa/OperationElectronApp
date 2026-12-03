// src/renderer/components/ui/overlay/Overlay.tsx

import type { ReactNode } from "react";
import { clsx } from "clsx";
import { useAppStartupLoader, useProcessingLoader } from "./useOverlay";
import * as styles from "./overlay.css";

interface OverlayProps {
  isOpen: boolean;
  onClick?: () => void;
}

const DOT_DELAYS = [0, 0.2, 0.4];

export const Overlay = ({ isOpen, onClick }: OverlayProps) => (
  <div
    className={clsx(
      styles.backdropBase,
      styles.backdropStates[isOpen ? "open" : "closed"],
    )}
    onClick={onClick}
  />
);

const LoaderTarget = ({ value }: { value: string }) => (
  <div className={styles.processingTargetPanel}>
    <span className={styles.processingTargetLabel}>PROCESSING TARGET</span>
    <span className={styles.processingTargetValue}>{value}</span>
  </div>
);

const LoadingOverlay = ({
  isOpen,
  message = "SYSTEM INITIALIZING",
  statusMessage = "INITIALIZING SYSTEM CORE",
  children,
}: {
  isOpen: boolean;
  message?: string;
  statusMessage?: string;
  children?: ReactNode;
}) => (
  <div
    className={clsx(
      styles.fullScreenLoaderBase,
      styles.fullScreenLoaderStates[isOpen ? "active" : "inactive"],
    )}
  >
    <div className={styles.contentWrapper}>
      <div className={styles.grid}>
        <div className={styles.scanline} />
        <div className={styles.content}>
          <div className={styles.title}>{message}</div>
          <div className={styles.dots}>
            {DOT_DELAYS.map((delay) => (
              <span
                key={delay}
                className={styles.dot}
                style={{ animationDelay: `${delay}s` }}
              />
            ))}
          </div>
          <div className={styles.status}>{statusMessage}</div>
        </div>
      </div>
    </div>
    {children}
  </div>
);

export const AppStartupLoader = () => {
  const { isInitialLoaded, statusRows, currentTarget } = useAppStartupLoader();

  return (
    <LoadingOverlay
      isOpen={!isInitialLoaded}
      message="INITIALIZING APPLICATION..."
      statusMessage="INITIALIZING SYSTEM CORE"
    >
      {currentTarget && <LoaderTarget value={currentTarget} />}

      <div className={styles.statusPanel}>
        {statusRows.map((row) => (
          <div className={styles.statusRow} key={row.key}>
            <span>{row.label}:</span>
            <span className={row.toneClass}>{row.value}</span>
          </div>
        ))}
      </div>
    </LoadingOverlay>
  );
};

export const ProcessingLoader = () => {
  const globalProcessing = useProcessingLoader();

  if (!globalProcessing) {
    return null;
  }

  return (
    <LoadingOverlay isOpen={true} message={globalProcessing.message}>
      {globalProcessing.target && (
        <LoaderTarget value={globalProcessing.target} />
      )}
    </LoadingOverlay>
  );
};