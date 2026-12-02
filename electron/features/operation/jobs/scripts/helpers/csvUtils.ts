// electron/features/operation/jobs/scripts/helpers/csvUtils.ts

import path from "node:path";
import fs from "fs-extra";
import iconv from "iconv-lite";
import Papa from "papaparse";
import { readEncodedText } from "./jobRunnerHelper";
import { formatAlignedColumns } from "./logFormatHelper";

export type CsvRow = {
  columns: string[];
  line: string;
};

export type ParsedCsv = {
  header: string;
  rows: CsvRow[];
};

type CsvOptions = {
  encoding?: string;
  lineEnding?: string;
};

interface ExcelCellObject {
  result?: unknown;
  richText?: Array<{ text?: unknown }>;
}

export interface StoreBudgetBaseEntry {
  readonly storeCode: string;
  readonly displayLabel: string;
  readonly amount: number;
}

export interface StoreBudgetComparisonRow {
  readonly storeCode: string;
  readonly displayLabel: string;
  readonly primaryAmount: number;
  readonly secondaryAmount: number;
  readonly diff: number;
}

export interface StoreBudgetComparisonSummary {
  readonly matchedCount: number;
  readonly ignoredCount: number;
  readonly totalPrimaryAmount: number;
  readonly totalSecondaryAmount: number;
  readonly totalDiff: number;
  readonly hasDifference: boolean;
  readonly comparisons: StoreBudgetComparisonRow[];
}

export function parseCsvLine(line: string): string[] {
  const { data } = Papa.parse<string[]>(line, {
    delimiter: ",",
    quoteChar: '"',
    escapeChar: '"',
    skipEmptyLines: false,
  });

  return (data[0] ?? []).map((col) => col.trim());
}

export async function readParsedCsv(
  filePath: string,
  encoding = "Shift_JIS",
): Promise<string[][]> {
  const csv = await readEncodedText(filePath, encoding);
  const { data } = Papa.parse<string[]>(csv, {
    delimiter: ",",
    quoteChar: '"',
    escapeChar: '"',
    skipEmptyLines: "greedy",
  });

  return data.map((row) => row.map((col) => col.trim()));
}

export async function readCsv(
  filePath: string,
  encoding = "Shift_JIS",
): Promise<ParsedCsv> {
  const content = await readEncodedText(filePath, encoding);
  const [header = "", ...lines] = content.split(/\r?\n/);

  return {
    header,
    rows: lines
      .filter((line) => line.trim() !== "")
      .map((line) => ({
        line,
        columns: parseCsvLine(line),
      })),
  };
}

export function groupCsvRowsBy(
  rows: CsvRow[],
  getKey: (row: CsvRow) => string,
): Map<string, CsvRow[]> {
  const groups = new Map<string, CsvRow[]>();

  for (const row of rows) {
    const key = getKey(row);
    const group = groups.get(key);
    if (group) {
      group.push(row);
    } else {
      groups.set(key, [row]);
    }
  }

  return groups;
}

export async function writeCsvRows(
  filePath: string,
  header: string,
  rows: CsvRow[],
  options: CsvOptions = {},
): Promise<void> {
  const { encoding = "Shift_JIS", lineEnding = "\r\n" } = options;
  const content =
    [header, ...rows.map((row) => row.line)].join(lineEnding) + lineEnding;

  await fs.ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, iconv.encode(content, encoding));
}

export function extractCellText(value: unknown): string {
  if (value == null) return "";

  if (typeof value === "object") {
    const cell = value as ExcelCellObject;
    if (cell.result != null) {
      return extractCellText(cell.result);
    }
    if (Array.isArray(cell.richText)) {
      return cell.richText
        .map((item) => String(item?.text ?? ""))
        .join("")
        .trim();
    }
  }

  return String(value).trim();
}

export function parseAmount(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  const normalized = extractCellText(value).replace(/[\s,]/g, "").trim();
  if (!normalized || !/^-?\d+(?:\.\d+)?$/.test(normalized)) {
    return null;
  }

  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

export function parseRealYosanAmount(value: unknown): number | null {
  const amount = parseAmount(value);
  return amount !== null ? amount * 1000 : null;
}

export function formatYen(amount: number): string {
  return `${amount.toLocaleString("ja-JP")}円`;
}

export function formatSignedYen(amount: number): string {
  const formatted = formatYen(amount);
  return amount > 0 ? `+${formatted}` : formatted;
}

/** 店舗コードを比較用の正規化キー（先頭ゼロなしの数字文字列、例: "002:002東町店" -> "2"）に変換する */
export function normalizeStoreCode(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  const head = trimmed.split(/[:：]/)[0]?.trim() ?? "";
  const match = head.match(/^0*(\d+)$/);
  if (!match) return null;

  return String(Number(match[1]));
}

export async function aggregateCsvAmountByStore(
  filePath: string,
  encoding = "Shift_JIS",
  excludedStoreCodes?: ReadonlySet<string>,
  normalizeKey = false,
) {
  const rows = (await readParsedCsv(filePath, encoding)).slice(1);
  const result = new Map<string, number>();

  for (const row of rows) {
    const rawCode = row[0]?.trim() ?? "";
    if (!rawCode || excludedStoreCodes?.has(rawCode)) continue;

    const storeCode = normalizeKey ? normalizeStoreCode(rawCode) : rawCode;
    if (!storeCode) continue;

    const amount = parseAmount(row[4]);
    if (amount === null) continue;

    result.set(storeCode, (result.get(storeCode) ?? 0) + amount);
  }

  return result;
}

export function compareStoreBudgets(
  primaryMap: ReadonlyMap<string, StoreBudgetBaseEntry>,
  secondaryMap: ReadonlyMap<string, number>,
  emptyMatchErrorMessage: string,
): StoreBudgetComparisonSummary {
  let matchedCount = 0;
  let ignoredCount = 0;
  let totalPrimaryAmount = 0;
  let totalSecondaryAmount = 0;
  let hasDifference = false;

  const comparisons: StoreBudgetComparisonRow[] = [];
  const sortedCodes = [...primaryMap.keys()].sort(
    (a, b) => Number(a) - Number(b),
  );

  for (const storeCode of sortedCodes) {
    const primaryEntry = primaryMap.get(storeCode)!;

    if (!secondaryMap.has(storeCode)) {
      ignoredCount += 1;
      continue;
    }

    const secondaryAmount = secondaryMap.get(storeCode)!;
    const diff = primaryEntry.amount - secondaryAmount;

    matchedCount += 1;
    totalPrimaryAmount += primaryEntry.amount;
    totalSecondaryAmount += secondaryAmount;

    if (Math.abs(diff) > 0.0001) {
      hasDifference = true;
    }

    comparisons.push({
      storeCode,
      displayLabel: primaryEntry.displayLabel,
      primaryAmount: primaryEntry.amount,
      secondaryAmount,
      diff,
    });
  }

  if (matchedCount === 0) {
    throw new Error(emptyMatchErrorMessage);
  }

  const totalDiff = totalPrimaryAmount - totalSecondaryAmount;
  if (Math.abs(totalDiff) > 0.0001) {
    hasDifference = true;
  }

  return {
    matchedCount,
    ignoredCount,
    totalPrimaryAmount,
    totalSecondaryAmount,
    totalDiff,
    hasDifference,
    comparisons,
  };
}

export function formatBudgetComparisonLines(
  comparisons: readonly StoreBudgetComparisonRow[],
  primaryLabel: string,
  secondaryLabel: string,
): string[] {
  return formatAlignedColumns(comparisons, [
    {
      prefix: "店舗[",
      getValue: (item) => item.displayLabel,
      align: "left",
      suffix: "]",
    },
    {
      prefix: `${primaryLabel}: `,
      getValue: (item) => formatYen(item.primaryAmount),
      align: "right",
    },
    {
      prefix: `${secondaryLabel}: `,
      getValue: (item) => formatYen(item.secondaryAmount),
      align: "right",
    },
    {
      prefix: "差: ",
      getValue: (item) => formatSignedYen(item.diff),
      align: "right",
    },
  ]);
}
