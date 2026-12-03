// electron/features/operation/jobs/scripts/nseries/job_n12.ts

import path from "node:path";
import fs from "fs-extra";

import {
  NETWORK_HOSTS,
  getNetworkHostPath,
} from "@electron/features/system/credentialStore";
import { withNetworkAuthRetry } from "@electron/features/operation/jobs/scripts/helpers/networkAuthHelper";
import {
  getStatus,
} from "@electron/features/operation/application/statusState";
import type { ScriptOutput } from "@electron/features/operation/runners/scriptRunner";
import { JOB_STATUS } from "@shared/types/operation/operationTypes";

const TARGET_KEYWORDS = [
  "098_FTRDCSND",
  "982_FTRDCSND",
  "983_FTRDCSND",
  "FTRDCSNDSD",
] as const;

const CONFIG = {
  host: NETWORK_HOSTS.MDSYUHAI01,
  subPathsSv: ["if", "WMSSLIP", "RCV", "SV"] as const,
  subPathsRcv: ["if", "WMSSLIP", "RCV"] as const,
  refKanriNo: "49",
  keywords: TARGET_KEYWORDS,
} as const;

type MatchedFile = {
  keyword: string;
  fileName: string;
  mtime: number;
};

type JobResultData = {
  targetDir: string;
  matchedFiles: MatchedFile[];
  missingKeywords: string[];
};

/**
 * 管理番号49のステータスに応じた受信フォルダから、対象キーワードを含む最新ファイルの存在を確認する。
 */
export async function runJobN12(): Promise<ScriptOutput> {
  const result = await checkTargetFiles();

  const sections = [
    { title: "対象フォルダ", lines: [result.targetDir] },
    ...(result.matchedFiles.length > 0
      ? [
          {
            title: "検出ファイル",
            lines: result.matchedFiles.map(
              (file) => `[${file.keyword}] ${file.fileName}`,
            ),
          },
        ]
      : []),
  ];

  if (result.missingKeywords.length > 0) {
    return {
      outcome: "running",
      summary: `ファイル未検出 (対象: ${result.missingKeywords.join(", ")})`,
      sections: [
        ...sections,
        {
          title: "未検出ファイル",
          lines: result.missingKeywords.map(
            (keyword) => `[${keyword}] ファイルが見つかりません（配置待ち）`,
          ),
        },
      ],
      data: result,
    };
  }

  return {
    outcome: "success",
    sections,
    data: result,
  };
}

function resolveTargetDir(): string {
  const status = getStatus(CONFIG.refKanriNo)?.status;

  console.log("[job_n12] DSI8020 status", {
    kanriNo: CONFIG.refKanriNo,
    status,
  });

  const subPaths =
    status === JOB_STATUS.READY || status === JOB_STATUS.WAITING
      ? CONFIG.subPathsRcv
      : CONFIG.subPathsSv;

  return getNetworkHostPath(CONFIG.host, ...subPaths);
}

async function findLatestFile(
  directory: string,
  files: string[],
  keyword: string,
): Promise<MatchedFile | null> {
  let latest: MatchedFile | null = null;

  for (const fileName of files) {
    if (!fileName.includes(keyword)) {
      continue;
    }

    const fileStat = await fs.stat(path.join(directory, fileName));

    if (fileStat.isFile() && (!latest || fileStat.mtimeMs > latest.mtime)) {
      latest = {
        keyword,
        fileName,
        mtime: fileStat.mtimeMs,
      };
    }
  }

  return latest;
}

async function checkTargetFiles(): Promise<JobResultData> {
  const targetDir = resolveTargetDir();

  return withNetworkAuthRetry(targetDir, async () => {
    const files = await fs.readdir(targetDir);
    const matchedFiles: MatchedFile[] = [];
    const missingKeywords: string[] = [];

    for (const keyword of CONFIG.keywords) {
      const latest = await findLatestFile(targetDir, files, keyword);

      if (latest) {
        matchedFiles.push(latest);
      } else {
        missingKeywords.push(keyword);
      }
    }

    return {
      targetDir,
      matchedFiles,
      missingKeywords,
    };
  });
}
