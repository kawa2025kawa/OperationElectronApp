// electron/features/operation/runners/scriptRunner.ts

import * as jobs from "@electron/features/operation/jobs/scripts";
import {
  isAutoWorkType,
  normalizeKanriNo,
} from "@electron/features/operation/domain/operationRules";
import { JobLogger } from "@electron/features/operation/jobs/scripts/helpers/jobLogger";
import { startRdpSession } from "@electron/features/rdp/rdpService";
import type {
  JobResult,
  OperationScriptKey,
  OperationWorkType,
  ScriptExecutionRequirement,
} from "@shared/types/operation/operationTypes";

export type ScriptFilePath = string | string[];

type ScriptExecutionType = "manual" | "auto";

interface OperationRdpKey {
  key: string;
  label?: string;
  executionTypes?: ScriptExecutionType[];
}

type JobResultKind =
  | "success"
  | "difference"
  | "needsAction"
  | "error"
  | "retrying"
  | "running";

export interface ScriptLogSection {
  readonly title?: string;
  readonly lines: readonly string[];
}

export interface ScriptOutput {
  readonly outcome: "success" | "needsAction" | "running";
  readonly summary?: string;
  readonly sections: readonly ScriptLogSection[];
  readonly data?: unknown;
  readonly artifacts?: JobResult["artifacts"];
}

export class ScriptExecutionError extends Error {
  public readonly sections: readonly ScriptLogSection[];
  public readonly overridePrefix?: string;

  constructor(
    message: string,
    sections: readonly ScriptLogSection[] = [],
    overridePrefix?: string,
  ) {
    super(message);
    this.name = "ScriptExecutionError";
    this.sections = sections;
    this.overridePrefix = overridePrefix;
  }
}

type ScriptRunnerFn = (
  kanriNo: string,
  filePath?: ScriptFilePath,
) => Promise<ScriptOutput>;

interface DefineScriptOptions {
  readonly requiresFileSelection?: boolean;
  readonly errorPrefix?: string;
}

interface RegisteredScript {
  readonly key: string;
  readonly label?: string;
  readonly run?: ScriptRunnerFn;
  readonly requiresFileSelection?: boolean;
  readonly errorPrefix?: string;
}

const DEFAULT_ERROR_PREFIX = "ファイル処理に失敗しました";

const defineScript = (
  key: string,
  label: string,
  run?: ScriptRunnerFn,
  options?: DefineScriptOptions,
): RegisteredScript => ({
  key,
  label,
  ...(run ? { run } : {}),
  ...(options?.requiresFileSelection ? { requiresFileSelection: true } : {}),
  ...(options?.errorPrefix ? { errorPrefix: options.errorPrefix } : {}),
});

const SHARED_SCRIPTS = {
  JOB_28: defineScript("28", "Script", jobs.runJob28, {
    errorPrefix: "システムエラーが発生しました",
  }),
  LOCK_STATUS: (key: string) =>
    defineScript(key, "ロック状態", jobs.runJob6066, {
      errorPrefix: "API 接続エラー",
    }),
} as const;

const DEFAULT_OPERATION_RDP_KEYS: Readonly<
  Record<string, readonly OperationRdpKey[]>
> = {
  E51: [{ key: "MD帳票サーバ", label: "MD帳票", executionTypes: ["manual"] }],
  N27: [
    { key: "WEBEDI_DB", label: "webedi_db", executionTypes: ["manual"] },
    { key: "WEBEDI", label: "webedi", executionTypes: ["manual"] },
  ],
  N28: [{ key: "WEBEDI", label: "webedi", executionTypes: ["manual"] }],
};

const OPERATION_SCRIPT_REGISTRY: Readonly<
  Record<string, readonly RegisteredScript[]>
> = {
  // Eシリーズ
  E1: [defineScript("E1", "Script", () => jobs.runJobE1())],
  E4: [defineScript("E4", "Script", () => jobs.runJobE4())],
  E5: [
    defineScript("E5", "Script1", (_, p) => jobs.runJobE5(p), {
      requiresFileSelection: true,
    }),
    defineScript("E55", "Script2", () => jobs.runJobE55()),
  ],
  E8: [defineScript("E8", "Script", () => jobs.runJobE8())],
  E88: [defineScript("E88", "Script", () => jobs.runJobE8())],
  E9: [defineScript("E9", "Script", () => jobs.runJobE9())],
  E14: [
    defineScript("E14", "Script", (_, p) => jobs.runJobE14(p), {
      requiresFileSelection: true,
    }),
  ],
  E27: [
    defineScript("E27", "Script", (_, p) => jobs.runJobE27(p), {
      requiresFileSelection: true,
      errorPrefix: "STR_DSP 処理に失敗しました",
    }),
  ],
  E29: [
    defineScript("E29", "Script", (_, p) => jobs.runJobE29(p), {
      requiresFileSelection: true,
    }),
  ],
  E30: [
    defineScript("E30", "Script", (_, p) => jobs.runJobE30(p), {
      requiresFileSelection: true,
    }),
  ],
  E41: [
    defineScript("E41", "Script", (_, p) => jobs.runJobE41(p), {
      requiresFileSelection: true,
    }),
  ],

  // Nシリーズ
  N12: [defineScript("N12", "Script", jobs.runJobN12)],
  N250: [
    defineScript("N250", "N250", jobs.runJobN250, {
      errorPrefix: "業務日付の取得・検証に失敗しました",
    }),
  ],
  N31: [
    defineScript("N31", "Script", jobs.runJobN31, {
      errorPrefix: "WEB-EDI操作に失敗しました",
    }),
  ],
  N33: [
    defineScript("N33", "Script", jobs.runJobN33, {
      errorPrefix: "FTPチェック処理に失敗しました",
    }),
  ],

  // 数字系
  "114": [
    defineScript("114", "Script", jobs.runJob114, {
      errorPrefix: "ログ処理に失敗しました",
    }),
  ],
  "16": [defineScript("16", "Script", jobs.runJob16)],
  "20": [
    defineScript("20", "Script", jobs.runJob20, {
      errorPrefix: "対象ファイルの確認中にシステムエラーが発生しました",
    }),
  ],
  "25": [
    defineScript("25", "Script", jobs.runJob25, {
      errorPrefix: "フォルダにアクセスできません",
    }),
  ],
  "28": [SHARED_SCRIPTS.JOB_28],
  "39": [defineScript("39", "Script", jobs.runJob39)],
  "43": [SHARED_SCRIPTS.JOB_28],
  "56": [
    defineScript("56", "Script", jobs.runJob56, {
      errorPrefix: "システムエラーが発生しました",
    }),
  ],
  "60": [SHARED_SCRIPTS.LOCK_STATUS("60")],
  "62": [defineScript("62", "Script", jobs.runJob62)],
  "64": [
    defineScript("64", "Script", jobs.runJob64, {
      errorPrefix: "システムエラーが発生しました",
    }),
  ],
  "66": [SHARED_SCRIPTS.LOCK_STATUS("66")],
  "68": [SHARED_SCRIPTS.JOB_28],
  "80": [
    defineScript("80", "Script", jobs.runJob80, {
      errorPrefix: "ファイル確認に失敗しました",
    }),
  ],

  // PDF
  "30": [defineScript("30", "PDF")],
  "37": [defineScript("37", "PDF")],
  "45": [defineScript("45", "PDF")],
  "48": [defineScript("48", "PDF")],
  "54": [defineScript("54", "PDF")],
};

const NEEDS_ACTION_PATTERN =
  /▶\s*\[\d{2}\/\d{2}\s+\d{2}:\d{2}:\d{2}\]\s*要対応/;
const DIFFERENCE_PATTERN =
  /▶\s*\[\d{2}\/\d{2}\s+\d{2}:\d{2}:\d{2}\]\s*差分あり/;

const normalizeKey = (key: string): string => key.trim().toUpperCase();

function resolveExecutionTypes(
  workType?: OperationWorkType | string | null,
  hasRunner = true,
): ScriptExecutionType[] {
  return hasRunner && isAutoWorkType(workType)
    ? ["auto", "manual"]
    : ["manual"];
}

function findRegisteredScript(scriptKey: string): RegisteredScript | undefined {
  const normalizedKey = normalizeKey(scriptKey);
  for (const scripts of Object.values(OPERATION_SCRIPT_REGISTRY)) {
    const matched = scripts.find(
      (script) => normalizeKey(script.key) === normalizedKey,
    );
    if (matched) return matched;
  }
  return undefined;
}

export function getRdpKeysForOperation(
  kanriNo: string,
  rdpKeys?: readonly OperationRdpKey[] | null,
): readonly OperationRdpKey[] {
  return rdpKeys?.length
    ? rdpKeys
    : (DEFAULT_OPERATION_RDP_KEYS[normalizeKanriNo(kanriNo).toUpperCase()] ??
        []);
}

export function getScriptKeysForOperation(
  kanriNo: string,
  scriptKeys?: readonly OperationScriptKey[] | null,
  workType?: OperationWorkType | string | null,
): readonly OperationScriptKey[] {
  if (scriptKeys?.length) {
    return scriptKeys.map((script) => ({
      ...script,
      executionTypes: script.executionTypes?.length
        ? script.executionTypes
        : resolveExecutionTypes(
            workType,
            Boolean(findRegisteredScript(script.key)?.run),
          ),
    }));
  }

  const registered =
    OPERATION_SCRIPT_REGISTRY[normalizeKanriNo(kanriNo).toUpperCase()] ?? [];

  return registered.map(({ key, label, run, requiresFileSelection }) => ({
    key,
    label,
    executionTypes: resolveExecutionTypes(workType, Boolean(run)),
    ...(requiresFileSelection ? { requiresFileSelection: true } : {}),
  }));
}

export function isPdfUploadOperation(
  kanriNo: string,
  scriptKeys?: readonly OperationScriptKey[] | null,
): boolean {
  return getScriptKeysForOperation(kanriNo, scriptKeys).some(
    (key) => key.label?.toUpperCase() === "PDF",
  );
}

export const getScriptExecutionRequirement = (
  scriptKey: string,
): ScriptExecutionRequirement => ({
  requiresFileSelection:
    findRegisteredScript(scriptKey)?.requiresFileSelection ?? false,
});

function detectKindFromMessage(message: string): JobResultKind {
  if (NEEDS_ACTION_PATTERN.test(message) || message.includes("要対応")) {
    return "needsAction";
  }
  if (DIFFERENCE_PATTERN.test(message) || message.includes("差分あり")) {
    return "difference";
  }
  return "success";
}

function appendSectionsToLogger(
  logger: JobLogger,
  sections: readonly ScriptLogSection[],
): void {
  for (const section of sections) {
    if (section.title) {
      logger.section(section.title);
    }
    for (const line of section.lines) {
      logger.log(line);
    }
  }
}

function buildJobResultFromScriptOutput(output: ScriptOutput): JobResult {
  const logger = new JobLogger();
  appendSectionsToLogger(logger, output.sections);

  const extras = {
    ...(output.data !== undefined ? { data: output.data } : {}),
    ...(output.artifacts !== undefined ? { artifacts: output.artifacts } : {}),
  };

  switch (output.outcome) {
    case "needsAction":
      return {
        success: true,
        kind: "needsAction",
        message: logger.needsAction(output.summary),
        ...extras,
      };
    case "running":
      return {
        success: true,
        kind: "running",
        message: logger.complete(
          output.summary
            ? `${output.summary}。バックグラウンドで監視中`
            : "バックグラウンドで監視中",
        ),
        ...extras,
      };
    case "success":
      return {
        success: true,
        kind: "success",
        message: logger.complete(output.summary),
        ...extras,
      };
  }
}

function formatScriptFailureMessage(
  err: unknown,
  defaultErrorPrefix: string,
): string {
  if (err instanceof Error && err.message.includes("\n\n▶ ")) {
    return `エラー: ${err.message.trim()}`;
  }

  const logger = new JobLogger();
  let prefix = defaultErrorPrefix;

  if (err instanceof ScriptExecutionError) {
    appendSectionsToLogger(logger, err.sections);
    if (err.overridePrefix) {
      prefix = err.overridePrefix;
    }
  }

  const rawDetail =
    err instanceof Error ? err.message.trim() : String(err).trim();
  const fullErrorMessage =
    rawDetail && rawDetail !== prefix ? `${prefix} (${rawDetail})` : prefix;

  const failedError = logger.fail(fullErrorMessage);
  return `エラー: ${failedError.message.trim()}`;
}

function formatRdpSessionResult(result: string): JobResult {
  const message = result.trim() || "正常終了";
  return {
    success: true,
    kind: detectKindFromMessage(message),
    message,
  };
}

export async function executeSingleScriptJob(
  kanriNo: string,
  targetKey: string,
  filePath?: ScriptFilePath,
): Promise<JobResult> {
  const cleanKanriNo = normalizeKanriNo(kanriNo);
  const cleanKey = targetKey.trim();

  if (!cleanKey) {
    return {
      success: false,
      kind: "error",
      message: `スクリプトキーが指定されていません (No.${cleanKanriNo})`,
    };
  }

  const registered =
    findRegisteredScript(cleanKey) ?? findRegisteredScript(cleanKanriNo);
  const errorPrefix = registered?.errorPrefix ?? DEFAULT_ERROR_PREFIX;

  try {
    const runner = registered?.run;
    if (runner) {
      const output = await runner(cleanKanriNo, filePath);
      return buildJobResultFromScriptOutput(output);
    }

    return formatRdpSessionResult(await startRdpSession(cleanKey));
  } catch (err) {
    return {
      success: false,
      kind: "error",
      message: formatScriptFailureMessage(err, errorPrefix),
    };
  }
}