// electron/features/operation/jobs/scripts/numeric/job_80.ts

import path from "node:path";
import fs from "fs-extra";
import {
  NETWORK_HOSTS,
  getNetworkHostPath,
} from "@electron/features/system/credentialStore";
import {
  formatDateTime,
  getDateKey,
  listFilesInDir,
} from "@electron/features/operation/jobs/scripts/helpers/jobRunnerHelper";
import { withNetworkAuthRetry } from "@electron/features/operation/jobs/scripts/helpers/networkAuthHelper";
import type { ScriptOutput } from "@electron/features/operation/runners/scriptRunner";

const CONFIG = {
  host: NETWORK_HOSTS.MDSYUHAI01,
  subPaths: ["if", "MASTER", "RCV", "SV"] as const,
  requiredFiles: ["Okurikomi_toMD_JIZEN", "htsf0060_JIZEN"],
} as const;

interface MatchedFile {
  fileName: string;
  filePath: string;
  mtime: Date;
}

type JobResultData = {
  targetDir: string;
  files: (MatchedFile | null)[];
  missing: string[];
};

/**
 * 事前連携ファイル（Okurikomi_toMD_JIZEN, htsf0060_JIZEN）の存在を確認する。
 */
export async function runJob80(): Promise<ScriptOutput> {
  const result = await checkRequiredFiles();

  const fileLines: string[] = [];
  for (let index = 0; index < CONFIG.requiredFiles.length; index += 1) {
    const file = result.files[index];

    if (file) {
      fileLines.push(`  ${file.fileName}`);
      fileLines.push(`    更新日時 : ${formatDateTime(file.mtime)}`);
    } else {
      fileLines.push(
        `  [${CONFIG.requiredFiles[index]}] ファイルが見つかりません（配置待ち）`,
      );
    }
  }

  const sections = [
    { lines: [`対象フォルダ : ${result.targetDir}`] },
    { title: "検出ファイル", lines: fileLines },
  ];

  if (result.missing.length > 0) {
    return {
      outcome: "running",
      summary: `ファイル未検出 (対象: ${result.missing.join(", ")})`,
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

async function findMatchedFile(
  targetDir: string,
  fileNames: readonly string[],
  prefix: string,
): Promise<MatchedFile | null> {
  const matchedName = fileNames.find((name) => name.startsWith(prefix));

  if (!matchedName) {
    return null;
  }

  const filePath = path.join(targetDir, matchedName);
  const stat = await fs.stat(filePath);

  return {
    fileName: matchedName,
    filePath,
    mtime: stat.mtime,
  };
}

async function findRequiredFiles(
  targetDir: string,
  fileNames: readonly string[],
  prefixes: readonly string[],
): Promise<(MatchedFile | null)[]> {
  return Promise.all(
    prefixes.map((prefix) => findMatchedFile(targetDir, fileNames, prefix)),
  );
}

async function checkRequiredFiles(): Promise<JobResultData> {
  const targetDir = getNetworkHostPath(CONFIG.host, ...CONFIG.subPaths);
  return withNetworkAuthRetry(targetDir, async () => {
    const fileNames = await listFilesInDir(targetDir);
    const fixedFiles = await findRequiredFiles(
      targetDir,
      fileNames,
      CONFIG.requiredFiles,
    );

    if (fixedFiles.every((file) => file !== null)) {
      return {
        targetDir,
        files: fixedFiles,
        missing: [],
      };
    }

    const datedFiles = await findRequiredFiles(
      targetDir,
      fileNames,
      CONFIG.requiredFiles.map((target) => `${target}_${getDateKey()}`),
    );

    return {
      targetDir,
      files: datedFiles,
      missing: CONFIG.requiredFiles.filter(
        (_, index) => datedFiles[index] === null,
      ),
    };
  });
}
