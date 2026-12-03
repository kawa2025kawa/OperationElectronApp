// electron/features/operation/jobs/scripts/numeric/job_114.ts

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
  readEncodedText,
} from "@electron/features/operation/jobs/scripts/helpers/jobRunnerHelper";
import { withNetworkAuthRetry } from "@electron/features/operation/jobs/scripts/helpers/networkAuthHelper";
import type { ScriptOutput } from "@electron/features/operation/runners/scriptRunner";

const CONFIG = {
  host: NETWORK_HOSTS.LOG_192_88,
  logSubPaths: ["diskD", "execute", "log"] as const,
  fileSuffix: "ORJH0010.log",
  keyword: "READ=",
  encoding: "Shift_JIS",
} as const;

interface LogFileInfo {
  fileName: string;
  filePath: string;
  modifiedAt: Date;
}

interface ReadCountResult {
  rawCount: string;
  formattedCount: string;
}

type JobResultData = {
  logDir: string;
  datePrefix: string;
  fileInfo: LogFileInfo | null;
  countResult: ReadCountResult | null;
  businessErrorMessage?: string;
};

export async function runJob114(): Promise<ScriptOutput> {
  const result = await processLogFile();

  if (result.businessErrorMessage) {
    return {
      outcome: "needsAction",
      summary: result.businessErrorMessage,
      sections: [
        {
          lines: [
            `ファイルパス : ${result.logDir}`,
            result.businessErrorMessage,
          ],
        },
      ],
      data: result,
    };
  }

  if (result.fileInfo && result.countResult) {
    return {
      outcome: "success",
      sections: [
        { lines: [`ファイルパス : ${result.logDir}`] },
        { title: "検出ファイル", lines: [result.fileInfo.fileName] },
        {
          title: "ファイル更新日時",
          lines: [formatDateTime(result.fileInfo.modifiedAt)],
        },
        { title: "READ件数", lines: [result.countResult.formattedCount] },
      ],
      data: result,
    };
  }

  return {
    outcome: "needsAction",
    summary: "想定外の状態です",
    sections: [{ lines: [`ファイルパス : ${result.logDir}`] }],
    data: result,
  };
}

async function processLogFile(): Promise<JobResultData> {
  const logDir = getNetworkHostPath(CONFIG.host, ...CONFIG.logSubPaths);
  let entries: string[];
  try {
    entries = await withNetworkAuthRetry(logDir, () => listFilesInDir(logDir));
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      (error as { code?: string }).code === "ENOENT"
    ) {
      throw new Error(`フォルダが存在しないかアクセスできません: ${logDir}`, {
        cause: error,
      });
    }
    throw error;
  }

  const datePrefix = getDateKey(new Date(), "yyMMdd");

  const targetFileName = entries.find(
    (fileName) =>
      fileName.startsWith(datePrefix) && fileName.includes(CONFIG.fileSuffix),
  );

  if (!targetFileName) {
    return {
      logDir,
      datePrefix,
      fileInfo: null,
      countResult: null,
      businessErrorMessage: `対象ファイルなし (${datePrefix}*_${CONFIG.fileSuffix})`,
    };
  }

  const filePath = path.join(logDir, targetFileName);
  const stats = await fs.stat(filePath);
  const fileInfo: LogFileInfo = {
    fileName: targetFileName,
    filePath,
    modifiedAt: stats.mtime,
  };

  const text = await readEncodedText(filePath, CONFIG.encoding);
  const match = text.match(/READ=([^\s\r\n,]+)/);

  if (!match?.[1]) {
    return {
      logDir,
      datePrefix,
      fileInfo,
      countResult: null,
      businessErrorMessage: `必須キーワード "${CONFIG.keyword}" なし`,
    };
  }

  const rawCount = match[1];
  const count = Number.parseInt(rawCount, 10);
  const countResult: ReadCountResult = {
    rawCount,
    formattedCount: Number.isNaN(count)
      ? `${rawCount}件`
      : `${count.toLocaleString()}件`,
  };

  return {
    logDir,
    datePrefix,
    fileInfo,
    countResult,
  };
}