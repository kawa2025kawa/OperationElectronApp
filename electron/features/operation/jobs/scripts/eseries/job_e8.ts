// electron/features/operation/jobs/scripts/eseries/job_e8.ts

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

const TARGET_FILES_E8 = [
  "JCATANAWARI.TXT",
  "JCAPRIPC2.TXT",
  "SHELF_ERR_DATA.TXT",
] as const;

interface JobE8ResultData {
  targetDir: string;
  matchedFiles: CheckedFileStatus[];
  missingFiles: string[];
  dateIssueFiles: CheckedFileStatus[];
  zipFilePath?: string | null;
}

const CONFIG = {
  host: NETWORK_HOSTS.S0088003,
  subPaths: ["syn_tran", "from_ACOS", "SendData"] as const,
  targetFiles: TARGET_FILES_E8,
  zipPrefix: "SendData_Shelf",
} as const;

/**
 * 棚割関連ファイル（3ファイル）の存在と更新日を確認し、ZIPアーカイブを作成する。
 */
export async function runJobE8(): Promise<ScriptOutput> {
  const result = await checkAndArchiveFiles();

  const sections = [
    { title: "対象フォルダ", lines: [result.targetDir] },
    ...buildCheckedFilesSection(result.matchedFiles),
    ...(result.zipFilePath
      ? [{ title: "出力先", lines: [result.zipFilePath] }]
      : []),
  ];

  if (result.missingFiles.length > 0) {
    return {
      outcome: "needsAction",
      summary: `不足ファイルあり (対象: ${result.missingFiles.join(", ")})`,
      sections: [
        ...sections,
        { title: "不足ファイル", lines: result.missingFiles },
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

async function checkAndArchiveFiles(): Promise<JobE8ResultData> {
  const targetDir = getNetworkHostPath(CONFIG.host, ...CONFIG.subPaths);
  const currentFileSet = new Set(
    await withNetworkAuthRetry(targetDir, () => listFilesInDir(targetDir)),
  );
  const missingFiles = CONFIG.targetFiles.filter(
    (fileName) => !currentFileSet.has(fileName),
  );
  const presentFiles = CONFIG.targetFiles.filter((fileName) =>
    currentFileSet.has(fileName),
  );

  const archived = await checkAndArchiveTodayFiles(
    targetDir,
    presentFiles,
    CONFIG.zipPrefix,
    missingFiles.length === 0,
  );

  return {
    targetDir,
    ...archived,
    missingFiles,
  };
}
