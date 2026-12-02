// electron/features/operation/jobs/scripts/numeric/job_64.ts

import fs from "fs-extra";
import path from "node:path";
import iconv from "iconv-lite";
import {
  NETWORK_HOSTS,
  getNetworkHostPath,
} from "@electron/features/system/credentialStore";
import { parseCsvLine } from "@electron/features/operation/jobs/scripts/helpers/csvUtils";
import {
  directoryExists,
  getDateKey,
  listFilesInDir,
  readEncodedLines,
  readEncodedText,
} from "@electron/features/operation/jobs/scripts/helpers/jobRunnerHelper";
import { withNetworkBaseDirAuthRetry } from "@electron/features/operation/jobs/scripts/helpers/networkAuthHelper";
import {
  ScriptExecutionError,
  type ScriptOutput,
} from "@electron/features/operation/runners/scriptRunner";

const CONFIG = {
  host: NETWORK_HOSTS.MDSYUHAI01,
  baseSubPaths: ["if", "LOG", "DCMMD"] as const,
  systemId: "C1088241",
  encoding: "Shift_JIS",
  pluEncoding: "EUC-JP",
  excludedStatuses: new Set(["8", "9"]),
  syohinTypes: new Set(["11", "12", "13", "14", "21"]),
  tokusyoTypes: new Set(["31", "32", "41", "42"]),
  pluDuplicatePrefix: "ＰＬＵ重複",
  skuKeyword: "ＳＫＵ",
  shelfPrefix: "棚",
  processedDir: "対応済",
  excludedDir: "対応不要",
} as const;

const OUTPUT_TARGET_CONFIG = [
  { type: "syohin", prefix: "Syohin_toMD_N_", label: "商品DAT" },
  { type: "tokusyo", prefix: "Tokusyo_toMD_N_MD_", label: "特商DAT" },
] as const;

type OutputType = "syohin" | "tokusyo";

interface CheckResult {
  pluNg: boolean;
  skuNg: boolean;
  syohinNg: boolean;
  tokusyoNg: boolean;
}

interface JobContext {
  baseDir: string;
  targetDir: string;
  date: string;
  result: CheckResult;
}

interface OutputTarget {
  type: OutputType;
  fileName: string;
}

interface ProcessedFileResult {
  processed: boolean;
  lastOutputType: OutputType | null;
}

function createJobContext(now: Date): JobContext {
  const baseDir = getNetworkHostPath(CONFIG.host, ...CONFIG.baseSubPaths);
  const date = getDateKey(now);
  return {
    baseDir,
    targetDir: path.join(baseDir, date),
    date,
    result: {
      pluNg: false,
      skuNg: false,
      syohinNg: false,
      tokusyoNg: false,
    },
  };
}

function getOutputType(type: string): OutputType | null {
  if (CONFIG.syohinTypes.has(type)) return "syohin";
  if (CONFIG.tokusyoTypes.has(type)) return "tokusyo";
  return null;
}

function getDmyPath(datPath: string): string {
  return datPath.replace(/\.dat$/i, ".dmy");
}

function isOutputFile(fileName: string): boolean {
  return OUTPUT_TARGET_CONFIG.some(
    ({ prefix }) =>
      fileName.startsWith(`${prefix}${CONFIG.systemId}_`) &&
      /\.(dat|dmy)$/i.test(fileName),
  );
}

async function getInputFilePaths(targetDir: string): Promise<string[]> {
  const fileNames = await listFilesInDir(targetDir);

  return fileNames
    .filter((name) => !isOutputFile(name))
    .map((name) => path.join(targetDir, name));
}

async function createOutputTarget(
  targetDir: string,
  date: string,
  type: OutputType,
  prefix: string,
): Promise<OutputTarget> {
  for (let sequence = 0; sequence <= 999999; sequence += 1) {
    const timestamp = `${date}${String(sequence).padStart(6, "0")}`;
    const fileName = `${prefix}${CONFIG.systemId}_${timestamp}.dat`;
    const datPath = path.join(targetDir, fileName);

    if (
      !(await fs.pathExists(datPath)) &&
      !(await fs.pathExists(getDmyPath(datPath)))
    ) {
      return { type, fileName };
    }
  }

  throw new Error(`${prefix}の出力可能な連番がありません`);
}

async function createOutputTargets(
  targetDir: string,
  date: string,
): Promise<OutputTarget[]> {
  return Promise.all(
    OUTPUT_TARGET_CONFIG.map(({ type, prefix }) =>
      createOutputTarget(targetDir, date, type, prefix),
    ),
  );
}

async function moveFile(
  filePath: string,
  targetDir: string,
  directoryName: string,
): Promise<boolean> {
  const destinationDir = path.join(targetDir, directoryName);
  const destinationPath = path.join(destinationDir, path.basename(filePath));

  await fs.ensureDir(destinationDir);

  if (await fs.pathExists(destinationPath)) return false;

  await fs.move(filePath, destinationPath);
  return true;
}

async function processPluFile(
  filePath: string,
  context: JobContext,
): Promise<void> {
  const text = await readEncodedText(filePath, CONFIG.pluEncoding);
  context.result.pluNg = text.length !== 12;
}

function extractOutputLine(line: string): string {
  let position = 0;

  for (let count = 0; count < 4; count += 1) {
    const commaPosition = line.indexOf(",", position);
    if (commaPosition < 0) return line;
    position = commaPosition + 1;
  }

  return line.slice(position);
}

async function appendOutputLine(
  targetDir: string,
  target: OutputTarget,
  line: string,
): Promise<void> {
  const outputPath = path.join(targetDir, target.fileName);
  await fs.appendFile(outputPath, iconv.encode(`${line}\r\n`, CONFIG.encoding));
}

async function processTextFile(
  filePath: string,
  context: JobContext,
  outputTargets: OutputTarget[],
): Promise<ProcessedFileResult> {
  const lines = await readEncodedLines(filePath, CONFIG.encoding);
  let processed = false;
  let lastOutputType: OutputType | null = null;

  for (const line of lines) {
    const columns = parseCsvLine(line);
    if (columns.length < 6) continue;

    const type = columns[4] ?? "";
    const status = columns[5] ?? "";

    if (CONFIG.excludedStatuses.has(status)) continue;

    const outputType = getOutputType(type);
    if (outputType === null) continue;

    const outputTarget = outputTargets.find(
      (target) => target.type === outputType,
    );
    if (!outputTarget) continue;

    await appendOutputLine(
      context.targetDir,
      outputTarget,
      extractOutputLine(line),
    );

    processed = true;
    lastOutputType = outputType;

    if (outputType === "syohin") {
      context.result.syohinNg = true;
    } else {
      context.result.tokusyoNg = true;
    }
  }

  return { processed, lastOutputType };
}

async function finalizeTextFile(
  filePath: string,
  context: JobContext,
  outputTargets: OutputTarget[],
  fileResult: ProcessedFileResult,
): Promise<void> {
  await moveFile(
    filePath,
    context.targetDir,
    fileResult.processed ? CONFIG.processedDir : CONFIG.excludedDir,
  );

  if (!fileResult.processed || fileResult.lastOutputType === null) return;

  const outputTarget = outputTargets.find(
    (target) => target.type === fileResult.lastOutputType,
  );
  if (!outputTarget) return;

  const datPath = path.join(context.targetDir, outputTarget.fileName);

  if (await fs.pathExists(datPath)) {
    await fs.copy(datPath, getDmyPath(datPath), { overwrite: true });
  }
}

async function processFile(
  filePath: string,
  context: JobContext,
  outputTargets: OutputTarget[],
): Promise<void> {
  const fileName = path.basename(filePath);

  if (fileName.startsWith(CONFIG.pluDuplicatePrefix)) {
    await processPluFile(filePath, context);
    return;
  }

  if (fileName.includes(CONFIG.skuKeyword)) {
    context.result.skuNg = true;
    return;
  }

  if (fileName.startsWith(CONFIG.shelfPrefix)) {
    await moveFile(filePath, context.targetDir, CONFIG.excludedDir);
    return;
  }

  const fileResult = await processTextFile(filePath, context, outputTargets);

  await finalizeTextFile(filePath, context, outputTargets, fileResult);
}

export async function runJob64(): Promise<ScriptOutput> {
  const context = createJobContext(new Date());
  const lines: string[] = [`対象フォルダ: ${context.targetDir}`];

  try {
    return await withNetworkBaseDirAuthRetry(context.baseDir, async () => {
      if (!(await directoryExists(context.targetDir))) {
        return {
          outcome: "needsAction",
          summary: `本日分のDCMMDフォルダが存在しません: ${context.targetDir}`,
          sections: [{ lines }],
        };
      }

      const filePaths = await getInputFilePaths(context.targetDir);
      lines.push(`検出ファイル数: 計 ${filePaths.length} 件`);

      if (filePaths.length === 0) {
        return {
          outcome: "needsAction",
          summary: "ファイルがありません",
          sections: [{ lines }],
        };
      }

      const outputTargets = await createOutputTargets(
        context.targetDir,
        context.date,
      );

      for (const filePath of filePaths) {
        await processFile(filePath, context, outputTargets);
      }

      for (const target of outputTargets) {
        if (
          !(await fs.pathExists(path.join(context.targetDir, target.fileName)))
        ) {
          continue;
        }

        const targetConfig = OUTPUT_TARGET_CONFIG.find(
          (item) => item.type === target.type,
        );

        lines.push(
          `[${targetConfig?.label ?? target.type}] 生成完了: ${target.fileName}`,
        );
      }

      const { pluNg, skuNg, syohinNg, tokusyoNg } = context.result;
      const hasNg = pluNg || skuNg || syohinNg || tokusyoNg;

      return {
        outcome: hasNg ? "needsAction" : "success",
        ...(hasNg ? { summary: "" } : {}),
        sections: [{ lines }],
      };
    });
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new ScriptExecutionError(detail, [{ lines }]);
  }
}
