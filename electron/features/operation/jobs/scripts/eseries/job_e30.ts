// electron/features/operation/jobs/scripts/eseries/job_e30.ts

import path from "node:path";

import {
  aggregateCsvAmountByStore,
  compareStoreBudgets,
  formatBudgetComparisonLines,
  formatSignedYen,
  formatYen,
  normalizeStoreCode,
  parseAmount,
  readParsedCsv,
  type StoreBudgetBaseEntry,
} from "@electron/features/operation/jobs/scripts/helpers/csvUtils";
import {
  findFilesByKeywords,
  resolveInputPaths,
} from "@electron/features/operation/jobs/scripts/helpers/jobRunnerHelper";
import { formatStoreDisplayLabel } from "@electron/features/operation/jobs/scripts/helpers/logFormatHelper";
import type { ScriptOutput } from "@electron/features/operation/runners/scriptRunner";

const CONFIG = {
  meis0120Keyword: "MEIS0120",
  uriYosanKeyword: "売上予算確認",
  requiredExtension: ".csv",
  csvEncoding: "Shift_JIS",
  startStoreCode: "002",
  endStoreCode: "700",
  completionMessage: "予算差異なし",
} as const;

type YosanMap = Map<string, StoreBudgetBaseEntry>;

type StoreComparison = {
  storeCode: string;
  displayLabel: string;
  uriAmount: number;
  meisAmount: number;
  diff: number;
};

type JobResultData = {
  meis0120Path: string;
  uriYosanPath: string;
  meisStoreCount: number;
  uriStoreCount: number;
  matchedCount: number;
  ignoredCount: number;
  totalUriAmount: number;
  totalMeisAmount: number;
  totalDiff: number;
  hasDifference: boolean;
  comparisons: StoreComparison[];
};

/**
 * 売上予算確認ファイルと MEIS0120 ファイルを突き合わせ、店舗別および合計の予算差異を検証する。
 */
export async function runJobE30(
  inputFilePath?: string | string[],
): Promise<ScriptOutput> {
  const inputPaths = resolveInputPaths(inputFilePath);
  const result = await compareBudgets(inputPaths);

  const sections = [
    {
      title: "入力ファイル",
      lines: [
        `MEIS0120 : ${path.basename(result.meis0120Path)}`,
        `売上予算 : ${path.basename(result.uriYosanPath)}`,
      ],
    },
    {
      title: "集計店舗数",
      lines: [
        `MEIS0120 : ${result.meisStoreCount}件`,
        `売上予算 : ${result.uriStoreCount}件`,
        `突合対象 : ${result.matchedCount}件 (対象外: ${result.ignoredCount}件)`,
      ],
    },
    {
      title: "合計結果",
      lines: [
        `売上予算計 : ${formatYen(result.totalUriAmount)}`,
        `MEIS予算計 : ${formatYen(result.totalMeisAmount)}`,
        `差額合計   : ${formatSignedYen(result.totalDiff)}`,
      ],
    },
    {
      title: "店舗別明細",
      lines: formatBudgetComparisonLines(
        result.comparisons.map((item) => ({
          storeCode: item.storeCode,
          displayLabel: item.displayLabel,
          primaryAmount: item.uriAmount,
          secondaryAmount: item.meisAmount,
          diff: item.diff,
        })),
        "予算",
        "MEIS",
      ),
    },
  ];

  if (result.hasDifference) {
    return {
      outcome: "needsAction",
      summary: `予算差異が発生しています (差額合計: ${formatSignedYen(result.totalDiff)})`,
      sections,
      data: result,
    };
  }

  return {
    outcome: "success",
    summary: CONFIG.completionMessage,
    sections,
    data: result,
  };
}

async function parseUriYosan(filePath: string): Promise<YosanMap> {
  const rows = await readParsedCsv(filePath, CONFIG.csvEncoding);
  const startIndex = rows.findIndex((row) =>
    row[0]?.trim().startsWith(`${CONFIG.startStoreCode}:`),
  );

  if (startIndex === -1) {
    throw new Error(
      `開始店舗コード '${CONFIG.startStoreCode}' が見つかりませんでした`,
    );
  }

  const endIndex = rows.findIndex(
    (row, index) =>
      index >= startIndex &&
      row[0]?.trim().startsWith(`${CONFIG.endStoreCode}:`),
  );
  const validRows =
    endIndex === -1
      ? rows.slice(startIndex)
      : rows.slice(startIndex, endIndex + 1);

  const result: YosanMap = new Map();

  for (const row of validRows) {
    const rawCell = row[0]?.trim() ?? "";
    if (!rawCell) continue;

    const normalizedCode = normalizeStoreCode(rawCell);
    if (!normalizedCode) continue;

    const amount = parseAmount(row[1]);
    if (amount === null) continue;

    result.set(normalizedCode, {
      storeCode: normalizedCode,
      displayLabel: formatStoreDisplayLabel(rawCell, normalizedCode),
      amount,
    });
  }

  return result;
}

async function compareBudgets(inputPaths: string[]): Promise<JobResultData> {
  if (inputPaths.length === 0) {
    throw new Error("比較対象ファイルがありません。");
  }

  const { meis0120Path, uriYosanPath } = findFilesByKeywords(
    inputPaths,
    {
      meis0120Path: CONFIG.meis0120Keyword,
      uriYosanPath: CONFIG.uriYosanKeyword,
    },
    {
      requiredExtension: CONFIG.requiredExtension,
      exactMatchCount: true,
    },
  );

  const [meisMap, uriMap] = await Promise.all([
    aggregateCsvAmountByStore(
      meis0120Path,
      CONFIG.csvEncoding,
      undefined,
      true,
    ),
    parseUriYosan(uriYosanPath),
  ]);

  const summary = compareStoreBudgets(
    uriMap,
    meisMap,
    "突合可能な店舗が0件でした。CSVの店舗コード形式またはファイル内容を確認してください。",
  );

  return {
    meis0120Path,
    uriYosanPath,
    meisStoreCount: meisMap.size,
    uriStoreCount: uriMap.size,
    matchedCount: summary.matchedCount,
    ignoredCount: summary.ignoredCount,
    totalUriAmount: summary.totalPrimaryAmount,
    totalMeisAmount: summary.totalSecondaryAmount,
    totalDiff: summary.totalDiff,
    hasDifference: summary.hasDifference,
    comparisons: summary.comparisons.map((item) => ({
      storeCode: item.storeCode,
      displayLabel: item.displayLabel,
      uriAmount: item.primaryAmount,
      meisAmount: item.secondaryAmount,
      diff: item.diff,
    })),
  };
}
