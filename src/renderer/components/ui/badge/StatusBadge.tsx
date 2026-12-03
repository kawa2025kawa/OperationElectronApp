// src/renderer/components/ui/badge/StatusBadge.tsx

import { clsx } from "clsx";

import { normalizeDisplayStatus } from "@renderer/features/operation/utils/operationDisplayUtils";
import { JOB_STATUS_LABEL } from "@renderer/styles/tokens/statusTheme";
import {
  JOB_STATUS,
  type JobStatus,
} from "@shared/types/operation/operationTypes";

import * as styles from "./statusBadge.css";

interface StatusBadgeProps {
  status?: JobStatus;
}

export function StatusBadge({
  status = JOB_STATUS.SCHEDULED,
}: StatusBadgeProps) {
  const displayStatus = normalizeDisplayStatus(status);
  const toneClass = styles.tone[displayStatus] ?? styles.tone.scheduled;
  const label = JOB_STATUS_LABEL[displayStatus] ?? displayStatus;

  return <div className={clsx(styles.badge, toneClass)}>{label}</div>;
}