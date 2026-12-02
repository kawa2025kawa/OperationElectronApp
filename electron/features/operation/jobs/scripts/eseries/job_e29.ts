// electron/features/operation/jobs/scripts/eseries/job_e29.ts

import path from "node:path";
import ExcelJS from "exceljs";

import {
  findFilesByKeywords,
  resolveInputPaths,
} from "@electron/features/operation/jobs/scripts/helpers/jobRunnerHelper";
import {
  aggregateCsvAmountByStore,
  compareStoreBudgets,
  extractCellText,
  formatBudgetComparisonLines,
  formatSignedYen,
  formatYen,
  normalizeStoreCode,
  parseRealYosanAmount,
  type StoreBudgetBaseEntry,
} from "@electron/features/operation/jobs/scripts/helpers/csvUtils";
import { formatStoreDisplayLabel } from "@electron/features/operation/jobs/scripts/helpers/logFormatHelper";
import type { ScriptOutput } from "@electron/features/operation/runners/scriptRunner";

const CONFIG = {
  realYosanKeyword: "リアル予算",
  realYosanExtension: ".xlsx",
  meis0120Keyword: "MEIS0120",
  meis0120Extension: ".csv",
  targetSheetName: "店舗毎（税抜き）",
  csvEncoding: "Shift_JIS",
  forbiddenKeys: new Set(["11", "24", "43", "57", "59", "88", "94", "98"]),
  storeCodeRegex: /^(\d{3})\s*[:：]/,
  totalRowRegex: /^合[\s\u3000]*計$/,
  existingStoreRegex: /既存/,
  completionMessage: "予算集計完了",
} as const;

type RealYosanMap = Map<string, StoreBudgetBaseEntry>;

type StoreComparison = {
  storeCode: string;
  displayLabel: string;
  realAmount: number;
  meisAmount: number;
  diff: number;
};

type JobResultData = {
  realYosanPath: string;
  meis0120Path: string;
  realStoreCount: number;
  meisStoreCount: number;
  matchedCount: number;
  ignoredCount: number;
  totalRealAmount: number;
  totalMeisAmount: number;
  totalDiff: number;
  comparisons: StoreComparison[];
};

/**
 * リアル予算（Excel）と MD予算（MEIS0120 CSV）を集計し、店舗別および全体の予算差異を算出・確認する。
 */
export async function runJobE29(
  inputFilePath?: string | string[],
): Promise<ScriptOutput> {
  const inputPaths = resolveInputPaths(inputFilePath);
  const result = await aggregateBudgets(inputPaths);

  return {
    outcome: "success",
    summary: CONFIG.completionMessage,
    sections: [
      {
        title: "入力ファイル",
        lines: [
          `リアル予算 : ${path.basename(result.realYosanPath)}`,
          `MEIS0120   : ${path.basename(result.meis0120Path)}`,
        ],
      },
      {
        title: "集計店舗数",
        lines: [
          `リアル予算 : ${result.realStoreCount}件`,
          `MD予算     : ${result.meisStoreCount}件`,
          `突合対象   : ${result.matchedCount}件 (対象外: ${result.ignoredCount}件)`,
        ],
      },
      {
        title: "集計結果",
        lines: [
          `リアル予算計 : ${formatYen(result.totalRealAmount)}`,
          `MD予算計     : ${formatYen(result.totalMeisAmount)}`,
          `差分         : ${formatSignedYen(result.totalDiff)}`,
        ],
      },
      {
        title: "店舗別明細",
        lines: formatBudgetComparisonLines(
          result.comparisons.map((item) => ({
            storeCode: item.storeCode,
            displayLabel: item.displayLabel,
            primaryAmount: item.realAmount,
            secondaryAmount: item.meisAmount,
            diff: item.diff,
          })),
          "リアル",
          "MD",
        ),
      },
    ],
    data: result,
  };
}

function assertFileExtension(filePath: string, expectedExt: string): void {
  const actualExt = path.extname(filePath).toLowerCase();
  if (actualExt !== expectedExt.toLowerCase()) {
    throw new Error(
      `拡張子が不正です (${expectedExt} が必要): ${path.basename(filePath)}`,
    );
  }
}

async function aggregateBudgets(inputPaths: string[]): Promise<JobResultData> {
  if (inputPaths.length === 0) {
    throw new Error("入力ファイルが指定されていません");
  }

  const { realYosanPath, meis0120Path } = findFilesByKeywords(
    inputPaths,
    {
      realYosanPath: CONFIG.realYosanKeyword,
      meis0120Path: CONFIG.meis0120Keyword,
    },
    {
      exactMatchCount: true,
    },
  );

  assertFileExtension(realYosanPath, CONFIG.realYosanExtension);
  assertFileExtension(meis0120Path, CONFIG.meis0120Extension);

  const [realYosanMap, meisYosanMap] = await Promise.all([
    parseRealYosan(realYosanPath),
    aggregateCsvAmountByStore(
      meis0120Path,
      CONFIG.csvEncoding,
      CONFIG.forbiddenKeys,
      true,
    ),
  ]);

  const summary = compareStoreBudgets(
    realYosanMap,
    meisYosanMap,
    "突合可能な店舗が0件でした。Excelの店舗コード形式またはファイル内容を確認してください。",
  );

  return {
    realYosanPath,
    meis0120Path,
    realStoreCount: realYosanMap.size,
    meisStoreCount: meisYosanMap.size,
    matchedCount: summary.matchedCount,
    ignoredCount: summary.ignoredCount,
    totalRealAmount: summary.totalPrimaryAmount,
    totalMeisAmount: summary.totalSecondaryAmount,
    totalDiff: summary.totalDiff,
    comparisons: summary.comparisons.map((item) => ({
      storeCode: item.storeCode,
      displayLabel: item.displayLabel,
      realAmount: item.primaryAmount,
      meisAmount: item.secondaryAmount,
      diff: item.diff,
    })),
  };
}

function extractStoreHeader(
  value: unknown,
): { normalizedCode: string; displayLabel: string } | null {
  const text = extractCellText(value);

  if (!text || CONFIG.existingStoreRegex.test(text)) return null;

  const rawCode = text.match(CONFIG.storeCodeRegex)?.[1];
  if (!rawCode) return null;

  const normalizedCode = normalizeStoreCode(rawCode);
  if (!normalizedCode) return null;

  const normalizedColonText = text.replace("：", ":");
  return {
    normalizedCode,
    displayLabel: formatStoreDisplayLabel(normalizedColonText, normalizedCode),
  };
}

function isTotalRow(value: unknown): boolean {
  const text = extractCellText(value);

  return Boolean(
    text &&
      !CONFIG.existingStoreRegex.test(text) &&
      CONFIG.totalRowRegex.test(text),
  );
}

async function parseRealYosan(filePath: string): Promise<RealYosanMap> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);

  const worksheet = workbook.getWorksheet(CONFIG.targetSheetName);
  if (!worksheet) {
    throw new Error(`シート '${CONFIG.targetSheetName}' が見つかりません。`);
  }

  const result: RealYosanMap = new Map();
  let currentStore: { normalizedCode: string; displayLabel: string } | null =
    null;

  worksheet.eachRow((row) => {
    const storeValue = row.getCell(2).value;
    const storeHeader = extractStoreHeader(storeValue);

    if (storeHeader !== null) {
      currentStore = storeHeader;
      return;
    }

    if (currentStore === null || !isTotalRow(storeValue)) return;

    const amount = parseRealYosanAmount(row.getCell(21).value);
    if (amount !== null) {
      result.set(currentStore.normalizedCode, {
        storeCode: currentStore.normalizedCode,
        displayLabel: currentStore.displayLabel,
        amount,
      });
    }
  });

  return result;
}
