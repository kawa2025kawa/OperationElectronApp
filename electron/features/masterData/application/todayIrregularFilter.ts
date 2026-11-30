// electron/features/masterData/application/todayIrregularFilter.ts

import { TZDate } from "@date-fns/tz";
import { format, getDaysInMonth, isValid } from "date-fns";
import type { IrregularMaster } from "@shared/types/operation/operationTypes";
import { cleanDashCell } from "@shared/utils/sharedUtils";

const JST_TIME_ZONE = "Asia/Tokyo" as const;
const WEEKDAY_JA = ["日", "月", "火", "水", "木", "金", "土"] as const;

interface JstDateParts {
  year: number;
  month: number;
  day: number;
  weekday: string;
  lastDay: number;
}

function getJstDateParts(value: Date): JstDateParts {
  const jst = new TZDate(value, JST_TIME_ZONE);
  return {
    year: jst.getFullYear(),
    month: jst.getMonth() + 1,
    day: jst.getDate(),
    weekday: WEEKDAY_JA[jst.getDay()] ?? "",
    lastDay: getDaysInMonth(jst),
  };
}

function getJstDateKey(value: Date): string {
  return format(new TZDate(value, JST_TIME_ZONE), "yyyy-MM-dd");
}

// 指定日時が現在の日本時間の日付と一致するか判定する
export function isSameJstDay(value: string): boolean {
  const date = new Date(value);
  return isValid(date) && getJstDateKey(date) === getJstDateKey(new Date());
}

// 周期指定が月日・週・曜日などの条件に一致するか判定する。
function matchesCycle(cycleValue: string, today: JstDateParts): boolean {
  return cycleValue.split(/[,，、]/).some((rawRule) => {
    const rule = cleanDashCell(rawRule);
    if (!rule) return false;

    if (/^(?:月次\s*[（(]\s*)?(月末|末日)(?:\s*[）)])?$/.test(rule)) {
      return today.day === today.lastDay;
    }

    const monthDay = rule.match(/^(\d{1,2})\/(\d{1,2})$/);
    if (monthDay) {
      return (
        today.month === Number(monthDay[1]) && today.day === Number(monthDay[2])
      );
    }

    const week = rule.match(/^第([1-5])週$/);
    if (week) {
      return Math.ceil(today.day / 7) === Number(week[1]);
    }

    const weekday = rule.match(/^([月火水木金土日])(?:曜日?)?$/);
    if (weekday) {
      return today.weekday === weekday[1];
    }

    const day = rule.match(/^(\d{1,2})日?$/);
    if (day) {
      return today.day === Number(day[1]);
    }

    return false;
  });
}

// 予定時刻（"hh:mm" もしくは "-"）を並べ替え用の数値に変換する。
function getScheduledTimeRank(value: unknown): number {
  const time = cleanDashCell(value);
  if (!time) return 9999;

  const match = time.match(/^(\d{1,2}):(\d{2})$/);
  if (match) {
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours <= 23 && minutes <= 59) {
      return hours * 60 + minutes;
    }
  }

  return 9999;
}

// 不定期運用データから当日の対象レコードを抽出し、予定時刻順に並べる。
export function buildTodayIrregulars(
  source: IrregularMaster[],
  now: Date = new Date(),
): IrregularMaster[] {
  const today = getJstDateParts(now);

  return source
    .filter((item) => {
      const kanriNo = String(item.kanriNo ?? "").trim();
      const workName = String(item.workName ?? "").trim();
      const cycle = String(item.cycle ?? "").trim();
      const cycle2 = String(item.cycle2 ?? "").trim();

      if (!kanriNo || !workName) {
        return false;
      }

      // E16 かつ cycle2 が 1 の場合：四半期末月（3, 6, 9, 12月）の 1日 のみ抽出対象
      if (kanriNo === "E16" && cycle2 === "1") {
        return today.month % 3 === 0 && today.day === 1;
      }

      return Boolean(cycle) && matchesCycle(cycle, today);
    })
    .map((item) => ({
      item,
      timeRank: getScheduledTimeRank(item.scheduledTime),
    }))
    .sort((a, b) => a.timeRank - b.timeRank)
    .map(({ item }) => item);
}
