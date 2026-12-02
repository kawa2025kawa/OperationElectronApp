// electron/features/operation/jobs/scripts/numeric/job_62.ts

import {
  NETWORK_HOSTS,
  getNetworkHostPath,
} from "@electron/features/system/credentialStore";
import {
  evaluateKeywordCounts,
  listFilesInDir,
  type KeywordCountCheckItem,
} from "@electron/features/operation/jobs/scripts/helpers/jobRunnerHelper";
import { withNetworkAuthRetry } from "@electron/features/operation/jobs/scripts/helpers/networkAuthHelper";
import type { ScriptOutput } from "@electron/features/operation/runners/scriptRunner";

const CONFIG = {
  host: NETWORK_HOSTS.MDSYUHAI01,
  subPaths: ["if", "MASTER", "RCV"] as const,
  expectedFiles: [
    { keyword: "htsf0060", minCount: 1, maxCount: 1 },
    { keyword: "Syohin_toMD_N", minCount: 4, maxCount: 4 },
    { keyword: "Tokusyo_toMD_N", minCount: 4, maxCount: 4 },
  ],
} as const;

type JobResultData = {
  targetDir: string;
  results: KeywordCountCheckItem[];
  hasMissing: boolean;
  hasExcess: boolean;
};

/**
 * 指定フォルダ内のキーワード別ファイル件数が想定通りであるかを確認する。
 *
 * 監視継続 (running):
 * - 各キーワードのファイル件数が期待値未満（未着）の場合（バックグラウンドでポーリング監視）
 *
 * 業務上の要対応 (needsAction):
 * - 各キーワードのファイル件数が期待値を超過している場合
 */
export async function runJob62(): Promise<ScriptOutput> {
  const result = await checkExpectedFiles();

  const sections = [
    {
      title: "対象フォルダ",
      lines: [result.targetDir, ""],
    },
    {
      title: "対象ファイル",
      lines: [
        ...result.results.map(
          (item) =>
            `${item.keyword} (検出: ${item.actualCount}, 未検出: ${item.missingCount})`,
        ),
        "",
      ],
    },
  ];

  if (result.hasExcess) {
    const excessDetails = result.results
      .filter((item) => item.excessCount > 0)
      .map(
        (item) =>
          `${item.keyword} (期待: ${item.expectedCount}, 検出: ${item.actualCount})`,
      );

    return {
      outcome: "needsAction",
      summary: `ファイル件数超過: ${excessDetails.join(", ")}`,
      sections,
      data: result,
    };
  }

  if (result.hasMissing) {
    const missingDetails = result.results
      .filter((item) => item.missingCount > 0)
      .map(
        (item) =>
          `${item.keyword} (期待: ${item.expectedCount}, 検出: ${item.actualCount})`,
      );

    return {
      outcome: "running",
      summary: `ファイル未達 (${missingDetails.join(", ")})`,
      sections,
      data: result,
    };
  }

  return {
    outcome: "success",
    sections,
    data: result,
  };
}

async function checkExpectedFiles(): Promise<JobResultData> {
  const targetDir = getNetworkHostPath(CONFIG.host, ...CONFIG.subPaths);
  const fileNames = await withNetworkAuthRetry(targetDir, () =>
    listFilesInDir(targetDir),
  );

  const evaluated = evaluateKeywordCounts(fileNames, CONFIG.expectedFiles);

  return {
    targetDir,
    results: evaluated.results,
    hasMissing: evaluated.hasMissing,
    hasExcess: evaluated.hasExcess,
  };
}
