// src/renderer/features/spreadSheet/components/modal/ScheduleModalContent.tsx

import { memo } from "react";
import { ActionButton } from "@renderer/components/ui/button/actionButton/ActionButton";
import type { GlobalModalComponent } from "@renderer/types/modal";
import { dayTone } from "../table/spreadSheetTable.css";
import {
  useScheduleModalContent,
  type ScheduleModalTarget,
} from "./useScheduleModalContent";
import * as styles from "./scheduleModalContent.css";

export interface ScheduleModalContentProps {
  data: ScheduleModalTarget;
}

const PROFILE_LABELS = {
  POSITION: "役職",
  EMAIL: "Email",
  EXTENSION: "内線",
  MOBILE_SHORT: "短縮",
  MOBILE: "携帯",
  SCHEDULE_SUB: "Schedule",
} as const;

const GOOGLE_LETTERS = [
  { char: "G", tone: "blue" },
  { char: "o", tone: "red" },
  { char: "o", tone: "yellow" },
  { char: "g", tone: "blue" },
  { char: "l", tone: "green" },
  { char: "e", tone: "red" },
] as const;

const CONTACT_FIELDS = [
  { key: "email", label: PROFILE_LABELS.EMAIL },
  { key: "mobile", label: PROFILE_LABELS.MOBILE },
  { key: "extension", label: PROFILE_LABELS.EXTENSION },
  { key: "mobileShort", label: PROFILE_LABELS.MOBILE_SHORT },
] as const;

const TABLE_HEADER_LABELS = {
  CATEGORY: "区分",
  LOCATION: "場所",
  DETAIL: "詳細",
  AM: "AM",
  PM: "PM",
} as const;

export const ScheduleModalContent: GlobalModalComponent<ScheduleModalContentProps> =
  memo(({ data }) => {
    const { state, actions } = useScheduleModalContent(data);

    return (
      <div className={styles.contentContainer}>
        <div className={styles.profileCard}>
          <div className={styles.profileGrid}>
            <div className={styles.profilePositionBox}>
              <span className={styles.profilePositionLabel}>
                {PROFILE_LABELS.POSITION}
              </span>
              <span className={styles.profilePositionValue}>
                {state.profile.position}
              </span>
            </div>
            {CONTACT_FIELDS.map(({ key, label }) => (
              <div key={key} className={styles.profileItem}>
                <span className={styles.profileLabel}>{label}:</span>
                <span className={styles.profileText}>
                  {state.profile[key]}
                </span>
              </div>
            ))}
          </div>
          {state.hasScheduleLink && (
            <ActionButton
              className={styles.scheduleButton}
              onClick={actions.handleOpenSchedule}
              aria-label="Google Schedule"
            >
              <span className={styles.googleBrandRow} aria-hidden="true">
                {GOOGLE_LETTERS.map((item, idx) => (
                  <span key={idx} className={styles.googleChar[item.tone]}>
                    {item.char}
                  </span>
                ))}
              </span>
              <span className={styles.scheduleSubLabel}>
                {PROFILE_LABELS.SCHEDULE_SUB}
              </span>
            </ActionButton>
          )}
        </div>
        {state.schedules.map((item) => {
          const dayClass =
            item.date.tone === "weekday" ? undefined : dayTone[item.date.tone];

          return (
            <div key={item.label} className={styles.tableGrid}>
              <div className={styles.cell.date}>
                <div className={styles.value}>{item.label}</div>
                <div className={styles.label}>
                  {item.date.text}
                  <span className={dayClass}>{item.date.dayText}</span>
                </div>
              </div>
              <div className={styles.cell.header}>
                {TABLE_HEADER_LABELS.CATEGORY}
              </div>
              <div className={styles.cell.header}>
                {TABLE_HEADER_LABELS.LOCATION}
              </div>
              <div className={styles.cell.header}>
                {TABLE_HEADER_LABELS.DETAIL}
              </div>
              <div className={styles.cell.section}>{TABLE_HEADER_LABELS.AM}</div>
              <div className={styles.cell.data}>{item.amStatus}</div>
              <div className={styles.cell.data}>{item.amDetail}</div>
              <div className={styles.cell.section}>{TABLE_HEADER_LABELS.PM}</div>
              <div className={styles.cell.data}>{item.pmStatus}</div>
              <div className={styles.cell.data}>{item.pmDetail}</div>
            </div>
          );
        })}
      </div>
    );
  });

ScheduleModalContent.displayName = "ScheduleModalContent";