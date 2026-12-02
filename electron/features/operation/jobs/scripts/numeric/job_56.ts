// electron/features/operation/jobs/scripts/numeric/job_56.ts

import fs from "fs-extra";
import path from "node:path";
import iconv from "iconv-lite";
import {
  NETWORK_HOSTS,
  getNetworkHostPath,
} from "@electron/features/system/credentialStore";
import {
  formatDateTime,
  getDateKey,
  listFilesInDir,
  readEncodedLines,
} from "@electron/features/operation/jobs/scripts/helpers/jobRunnerHelper";
import { withNetworkAuthRetry } from "@electron/features/operation/jobs/scripts/helpers/networkAuthHelper";
import {
  ScriptExecutionError,
  type ScriptOutput,
} from "@electron/features/operation/runners/scriptRunner";

const CONFIG = {
  host: NETWORK_HOSTS.MDSYUHAI01,
  subPaths: ["if", "WEB-SV", "RCV", "SV"] as const,
  encoding: "Windows-31J",
  maxByteLength: 256,
  charAByte: 0x41,
  validCharRegex: /^[AD0-9 ]+$/,
} as const;

type ValidationResult = {
  fileName: string;
  lineCount: number;
  mtime: Date;
  errors: string[];
};

function validateLine(
  line: string,
  fileName: string,
  lineNum: number,
): string[] {
  const errors: string[] = [];
  const trimmed = line.replace(/[\s\u00A0]+$/g, "");
  const lineBuffer = iconv.encode(line, CONFIG.encoding);

  if (trimmed.length > 0 && !CONFIG.validCharRegex.test(trimmed)) {
    errors.push(
      `${fileName} (${lineNum}行目): A, D, 0-9, 半角スペース以外の文字が含まれています`,
    );
  }

  if (lineBuffer.length > CONFIG.maxByteLength) {
    errors.push(
      `${fileName} (${lineNum}行目): レコード長超過 (${lineBuffer.length}バイト / 最大${CONFIG.maxByteLength}バイト)`,
    );
  }

  if (
    lineBuffer.length >= 3 &&
    lineBuffer.subarray(2).includes(CONFIG.charAByte)
  ) {
    errors.push(
      `${fileName} (${lineNum}行目): 3バイト目以降に "A" が含まれています`,
    );
  }

  return errors;
}

async function validateFile(filePath: string): Promise<ValidationResult> {
  const [stats, lines] = await Promise.all([
    fs.stat(filePath),
    readEncodedLines(filePath, CONFIG.encoding, false),
  ]);
  const fileName = path.basename(filePath);

  return {
    fileName,
    lineCount: lines.length,
    mtime: stats.mtime,
    errors: lines.flatMap((line, index) =>
      index === lines.length - 1 && line.length === 0
        ? []
        : validateLine(line, fileName, index + 1),
    ),
  };
}

export async function runJob56(): Promise<ScriptOutput> {
  const targetDir = getNetworkHostPath(CONFIG.host, ...CONFIG.subPaths);
  const today = getDateKey();
  const filePrefix = `SEIKYUDT_${today}`;
  const lines: string[] = [`対象フォルダ : ${targetDir}`];

  try {
    return await withNetworkAuthRetry(targetDir, async () => {
      const fileNames = await listFilesInDir(targetDir);
      const targetFiles = fileNames
        .filter((name) => name.startsWith(filePrefix))
        .map((name) => path.join(targetDir, name));

      if (targetFiles.length === 0) {
        lines.push(`対象ファイルなし (${filePrefix}*)`);
        return {
          outcome: "success",
          sections: [{ lines }],
        };
      }

      lines.push(`検出ファイル数 : ${targetFiles.length} 件`);

      const results = await Promise.all(targetFiles.map(validateFile));
      const allErrors: string[] = [];

      for (const result of results) {
        lines.push(`${result.fileName}`);
        lines.push(`    更新日時 : ${formatDateTime(result.mtime)}`);

        result.errors.forEach((error) => {
          allErrors.push(error);
          lines.push(`      [エラー] ${error}`);
        });
      }

      return allErrors.length > 0
        ? {
            outcome: "needsAction",
            summary: `データ不正 (${allErrors.length} 件のエラー):\n${allErrors.join("\n")}`,
            sections: [{ lines }],
          }
        : {
            outcome: "success",
            summary: `対象 ${targetFiles.length} ファイル検証完了`,
            sections: [{ lines }],
          };
    });
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new ScriptExecutionError(detail, [{ lines }]);
  }
}
