// electron/features/operation/jobs/scripts/numeric/job_25.ts

import {
  NETWORK_HOSTS,
  getNetworkHostPath,
} from "@electron/features/system/credentialStore";
import {
  evaluateKeywordCounts,
  getDateKey,
  listFilesInDir,
  type KeywordCountCheckItem,
} from "@electron/features/operation/jobs/scripts/helpers/jobRunnerHelper";
import { withNetworkAuthRetry } from "@electron/features/operation/jobs/scripts/helpers/networkAuthHelper";
import {
  ScriptExecutionError,
  type ScriptOutput,
} from "@electron/features/operation/runners/scriptRunner";

const CONFIG = {
  host: NETWORK_HOSTS.MDSYUHAI01,
  subPaths: ["if", "MASTER", "RCV", "SV"] as const,
  keywords: ["htsf0060", "Okurikomi"],
  minFilesPerKeyword: 1,
  maxFilesPerKeyword: 2,
} as const;

type Job25CheckResult = {
  targetDir: string;
  results: KeywordCountCheckItem[];
  missingKeywords: KeywordCountCheckItem[];
  excessKeywords: KeywordCountCheckItem[];
};

/**
 * 当日分の対象ファイルを確認する。
 */
export async function runJob25(): Promise<ScriptOutput> {
  const targetDir = getNetworkHostPath(CONFIG.host, ...CONFIG.subPaths);
  let result: Job25CheckResult;

  try {
    result = await findTargetFiles(targetDir);
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new ScriptExecutionError(
      detail,
      [],
      `フォルダにアクセスできません: ${targetDir}`,
    );
  }

  const baseSections = [
    { lines: [`対象フォルダ : ${result.targetDir}`] },
    {
      title: "検索結果",
      lines: result.results.flatMap((item) => item.fileNames),
    },
  ];

  if (result.excessKeywords.length > 0) {
    return {
      outcome: "needsAction",
      summary: "対象ファイルが上限件数を超えています",
      sections: [
        ...baseSections,
        {
          title: "ファイル件数超過",
          lines: result.excessKeywords.map(
            (item) =>
              `${item.keyword} (${item.fileNames.length}件 / 上限${CONFIG.maxFilesPerKeyword}件): ${item.fileNames.join(", ")}`,
          ),
        },
      ],
      data: result,
    };
  }

  if (result.missingKeywords.length > 0) {
    const missingNames = result.missingKeywords.map((item) => item.keyword);

    return {
      outcome: "running",
      summary: `ファイル未検出 (対象: ${missingNames.join(", ")})`,
      sections: [
        ...baseSections,
        {
          title: "不足ファイル",
          lines: result.missingKeywords.map(
            (item) => `${item.keyword}: 該当ファイルなし（配置待ち）`,
          ),
        },
      ],
      data: result,
    };
  }

  return {
    outcome: "success",
    sections: baseSections,
    data: result,
  };
}

async function findTargetFiles(targetDir: string): Promise<Job25CheckResult> {
  const today = getDateKey();
  const fileNames = await withNetworkAuthRetry(targetDir, () =>
    listFilesInDir(targetDir),
  );

  const todayFiles = fileNames
    .filter((name) => name.includes(today))
    .sort((a, b) => a.localeCompare(b));

  const evaluated = evaluateKeywordCounts(
    todayFiles,
    CONFIG.keywords.map((keyword) => ({
      keyword,
      minCount: CONFIG.minFilesPerKeyword,
      maxCount: CONFIG.maxFilesPerKeyword,
    })),
  );

  return {
    targetDir,
    results: evaluated.results,
    missingKeywords: evaluated.missingItems,
    excessKeywords: evaluated.excessItems,
  };
}
