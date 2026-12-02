// electron/features/operation/jobs/scripts/eseries/job_e9.ts

import {
  NETWORK_HOSTS,
  getNetworkHostPath,
} from "@electron/features/system/credentialStore";
import {
  buildCheckedFilesSection,
  buildDateIssuesNeedsActionOutput,
  checkAndArchiveTodayFiles,
  listFilesInDir,
  type CheckedFileStatus,
} from "@electron/features/operation/jobs/scripts/helpers/jobRunnerHelper";
import { withNetworkAuthRetry } from "@electron/features/operation/jobs/scripts/helpers/networkAuthHelper";
import type { ScriptOutput } from "@electron/features/operation/runners/scriptRunner";

interface JobE9ResultData {
  targetDir: string;
  matchedFiles: CheckedFileStatus[];
  dateIssueFiles: CheckedFileStatus[];
  zipFilePath?: string | null;
}

const CONFIG = {
  host: NETWORK_HOSTS.S0088003,
  subPaths: ["syn_tran", "from_ACOS", "SendData"] as const,
  expectedFileCount: 16,
  filePrefix: "FPOPHAT",
  fileExtension: ".TXT",
  zipPrefix: "SendData_POP",
} as const;

/**
 * POP関連ファイル（FPOPHAT*.TXT 16件）の存在と更新日を確認し、ZIPアーカイブを作成する。
 */
export async function runJobE9(): Promise<ScriptOutput> {
  const result = await checkAndArchiveFiles();

  const sections = [
    { title: "対象フォルダ", lines: [result.targetDir] },
    ...buildCheckedFilesSection(result.matchedFiles),
    ...(result.zipFilePath
      ? [{ title: "出力先", lines: [result.zipFilePath] }]
      : []),
  ];

  if (result.matchedFiles.length !== CONFIG.expectedFileCount) {
    return {
      outcome: "needsAction",
      summary: `検出ファイル数が不正です (検出: ${result.matchedFiles.length}件 / 想定: ${CONFIG.expectedFileCount}件)`,
      sections: [
        ...sections,
        {
          title: "件数不整合",
          lines: [
            `検出数: ${result.matchedFiles.length}件 / 想定件数: ${CONFIG.expectedFileCount}件`,
          ],
        },
      ],
      data: result,
    };
  }

  if (result.dateIssueFiles.length > 0) {
    return {
      ...buildDateIssuesNeedsActionOutput(sections, result.dateIssueFiles),
      data: result,
    };
  }

  if (!result.zipFilePath) {
    throw new Error("ZIPアーカイブの作成に失敗しました。");
  }

  return {
    outcome: "success",
    sections,
    data: result,
  };
}

async function checkAndArchiveFiles(): Promise<JobE9ResultData> {
  const targetDir = getNetworkHostPath(CONFIG.host, ...CONFIG.subPaths);
  const fileNames = await withNetworkAuthRetry(targetDir, () =>
    listFilesInDir(targetDir),
  );

  const matchedNames = fileNames.filter((name) => {
    const upperName = name.toUpperCase();
    return (
      upperName.startsWith(CONFIG.filePrefix) &&
      upperName.endsWith(CONFIG.fileExtension)
    );
  });

  const archived = await checkAndArchiveTodayFiles(
    targetDir,
    matchedNames,
    CONFIG.zipPrefix,
    matchedNames.length === CONFIG.expectedFileCount,
  );

  return {
    targetDir,
    ...archived,
  };
}
