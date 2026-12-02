// electron/features/operation/jobs/scripts/nseries/job_n33.ts

import { Client } from "basic-ftp";
import iconv from "iconv-lite";
import { PassThrough, type Readable } from "node:stream";
import readline from "node:readline";

import { parseCsvLine } from "@electron/features/operation/jobs/scripts/helpers/csvUtils";
import { getDateKey } from "@electron/features/operation/jobs/scripts/helpers/jobRunnerHelper";
import { getServiceCredentialAsync } from "@electron/features/system/systemService";
import type { ScriptOutput } from "@electron/features/operation/runners/scriptRunner";

const TARGET_CODES = ["S330", "S332"] as const;

interface UnassignedDetail {
  code: string;
  detail: string;
}

interface TargetCodeResult {
  codeName: string;
  fileName: string | null;
  unassignedItems: UnassignedDetail[];
}

interface JobN33ResultData {
  host: string;
  port: number;
  today: string;
  results: TargetCodeResult[];
  missingCodes: string[];
  unassignedCodes: string[];
}

const CONFIG = {
  ftpDir: "/fep/chkcount/",
  targetCodes: TARGET_CODES,
  excludeStoreCodes: [
    "24",
    "43",
    "51",
    "57",
    "59",
    "88",
    "88*",
    "7**",
  ] as const,
} as const;

/**
 * FEP FTPサーバー上の当日CSV（S330, S332）をストリーム走査し、未格納データの有無を検証する。
 */
export async function runJobN33(): Promise<ScriptOutput> {
  const result = await checkFtpCsvFiles();

  const checkLines: string[] = [];
  for (const item of result.results) {
    if (!item.fileName) {
      checkLines.push(`[${item.codeName}] 当日CSV (${result.today}) なし`);
      continue;
    }

    checkLines.push(
      `[${item.codeName}] ファイル: ${item.fileName} / 未格納: ${item.unassignedItems.length}件`,
    );

    if (item.unassignedItems.length > 0) {
      for (const unassigned of item.unassignedItems) {
        checkLines.push(`  - ${unassigned.code}:${unassigned.detail}`);
      }
    }
  }

  const sections = [
    {
      title: "FTP接続情報",
      lines: [
        `接続先        : ${result.host}:${result.port}`,
        `フォルダ  : ${CONFIG.ftpDir}`,
        `対象日付      : ${result.today}`,
      ],
    },
    {
      title: "チェック結果",
      lines: checkLines,
    },
  ];

  if (result.missingCodes.length > 0 || result.unassignedCodes.length > 0) {
    const actionItems: string[] = [];

    if (result.missingCodes.length > 0) {
      actionItems.push(`当日CSVなし: ${result.missingCodes.join(", ")}`);
    }

    if (result.unassignedCodes.length > 0) {
      actionItems.push(
        `未格納データあり: ${result.unassignedCodes.join(", ")}`,
      );
    }

    return {
      outcome: "needsAction",
      summary: `要対応項目あり (${actionItems.join("; ")})`,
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

function isExcludedStoreCode(code: string): boolean {
  return CONFIG.excludeStoreCodes.some((pattern) =>
    pattern.includes("*")
      ? code.length === pattern.length &&
        code.startsWith(pattern.slice(0, pattern.indexOf("*")))
      : code === pattern,
  );
}

function findTargetFile(
  files: Awaited<ReturnType<Client["list"]>>,
  codeName: string,
  today: string,
) {
  return files
    .filter(
      ({ name }) =>
        name.includes(`_${codeName}_${today}`) && name.endsWith(".csv"),
    )
    .sort((a, b) => b.name.localeCompare(a.name))[0];
}

async function processCsvStream(stream: Readable): Promise<UnassignedDetail[]> {
  const reader = readline.createInterface({
    input: stream.pipe(iconv.decodeStream("Shift_JIS")),
    crlfDelay: Infinity,
  });

  const unassignedItems: UnassignedDetail[] = [];
  let isHeader = true;

  try {
    for await (const line of reader) {
      if (isHeader) {
        isHeader = false;
        continue;
      }

      if (!line.trim()) {
        continue;
      }

      const [, status = "", rawCode = "", detail = ""] = parseCsvLine(line);

      const code = rawCode.replace(/^0+/, "");

      if (status !== "未格納" || isExcludedStoreCode(code)) {
        continue;
      }

      unassignedItems.push({ code, detail });
    }
  } finally {
    reader.close();
  }

  return unassignedItems;
}

async function checkFtpCsvFiles(): Promise<JobN33ResultData> {
  const ftpConfig = await getServiceCredentialAsync("fepFtp");
  const client = new Client();
  const today = getDateKey();

  try {
    await client.access(ftpConfig);
    await client.cd(CONFIG.ftpDir);

    const files = await client.list();
    const results: TargetCodeResult[] = [];
    const missingCodes: string[] = [];
    const unassignedCodes: string[] = [];

    for (const codeName of CONFIG.targetCodes) {
      const targetFile = findTargetFile(files, codeName, today);

      if (!targetFile) {
        missingCodes.push(codeName);
        results.push({
          codeName,
          fileName: null,
          unassignedItems: [],
        });
        continue;
      }

      const stream = new PassThrough();
      const parsePromise = processCsvStream(stream);

      const [, unassignedItems] = await Promise.all([
        client.downloadTo(stream, targetFile.name),
        parsePromise,
      ]);

      if (unassignedItems.length > 0) {
        unassignedCodes.push(codeName);
      }

      results.push({
        codeName,
        fileName: targetFile.name,
        unassignedItems,
      });
    }

    return {
      host: ftpConfig.host,
      port: ftpConfig.port,
      today,
      results,
      missingCodes,
      unassignedCodes,
    };
  } finally {
    client.close();
  }
}
