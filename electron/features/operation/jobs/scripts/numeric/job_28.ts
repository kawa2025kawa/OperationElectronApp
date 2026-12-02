// electron/features/operation/jobs/scripts/numeric/job_28.ts

import fs from "fs-extra";
import path from "node:path";
import {
  NETWORK_HOSTS,
  getNetworkHostPath,
} from "@electron/features/system/credentialStore";
import { getDateKey } from "@electron/features/operation/jobs/scripts/helpers/jobRunnerHelper";
import {
  readCsv,
  groupCsvRowsBy,
  writeCsvRows,
  type CsvRow,
  type ParsedCsv,
} from "@electron/features/operation/jobs/scripts/helpers/csvUtils";
import { withNetworkBaseDirAuthRetry } from "@electron/features/operation/jobs/scripts/helpers/networkAuthHelper";
import {
  ScriptExecutionError,
  type ScriptLogSection,
  type ScriptOutput,
} from "@electron/features/operation/runners/scriptRunner";

const CONFIG = {
  host: NETWORK_HOSTS.MDSYUHAI01,
  baseSubPaths: ["if", "LOG", "DCMEOB1"] as const,
  targetPrefix: "ＥＯＢ特売送込エラー-",
  targetExtension: ".csv",
  encoding: "Shift_JIS",
  directories: {
    request: "対応依頼",
    ignore: "対応不要",
    completed: "対応済",
  },
  departmentNames: {
    "1": "青果部",
    "3": "海産部",
    "4": "精肉部",
    "5": "デリカ部",
    "6": "菓子部",
    "7": "食品部",
    "9": "雑貨部",
    "12": "精肉部",
    "13": "酒部",
    "14": "精肉部",
    "16": "ベーカリー",
    "17": "食品部",
    "19": "食品部",
    "21": "青果部",
    "23": "海産部",
    "24": "精肉部",
    "25": "デリカ部",
    "29": "催事",
    "30": "ジョイテック",
  } as Record<string, string>,
} as const;

type RequestGroup = {
  departmentName: string;
  originalFileName: string;
  header: string;
  rows: CsvRow[];
  seenRows: Set<string>;
};

type SourceFile = {
  filePath: string;
  hasProblemRows: boolean;
};

function getDepartmentName(row: CsvRow): string {
  const rawCode = row.columns[1]?.trim() ?? "";
  const number = Number(rawCode);
  const code = Number.isNaN(number) ? rawCode : String(number);

  return CONFIG.departmentNames[code] ?? "不明";
}

function isProblemRow(row: CsvRow, today: string): boolean {
  const count = Number(row.columns[6]?.trim());

  return row.columns[4]?.trim() === today && !Number.isNaN(count) && count >= 1;
}

function getOriginalFileName(filePath: string, isRequestFile: boolean): string {
  const fileName = path.basename(filePath);

  if (!isRequestFile) return fileName;

  const prefixes = [
    ...new Set([...Object.values(CONFIG.departmentNames), "不明"]),
  ].sort((a, b) => b.length - a.length);

  const prefix = prefixes.find((name) => fileName.startsWith(`${name}_`));

  return prefix ? fileName.slice(prefix.length + 1) : fileName;
}

function aggregateRows(
  groups: Map<string, RequestGroup>,
  csv: ParsedCsv,
  rows: CsvRow[],
  originalFileName: string,
): void {
  for (const [departmentName, departmentRows] of groupCsvRowsBy(
    rows,
    getDepartmentName,
  )) {
    const key = JSON.stringify([departmentName, originalFileName]);
    let group = groups.get(key);

    if (!group) {
      group = {
        departmentName,
        originalFileName,
        header: csv.header,
        rows: [],
        seenRows: new Set(),
      };
      groups.set(key, group);
    }

    for (const row of departmentRows) {
      const rowKey = JSON.stringify(row.columns);
      if (group.seenRows.has(rowKey)) continue;

      group.seenRows.add(rowKey);
      group.rows.push(row);
    }
  }
}

async function findCsvFiles(dir: string): Promise<string[]> {
  if (!(await fs.pathExists(dir))) return [];

  const files: string[] = [];

  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const filePath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (
        entry.name === CONFIG.directories.completed ||
        entry.name === CONFIG.directories.ignore
      )
        continue;

      files.push(...(await findCsvFiles(filePath)));
      continue;
    }

    if (
      entry.isFile() &&
      entry.name.startsWith(CONFIG.targetPrefix) &&
      entry.name.endsWith(CONFIG.targetExtension)
    ) {
      files.push(filePath);
    }
  }

  return files;
}

async function writeRequestFiles(
  requestDir: string,
  groups: Map<string, RequestGroup>,
): Promise<string[]> {
  const createdFiles: string[] = [];

  for (const group of groups.values()) {
    const fileName = `${group.departmentName}_${group.originalFileName}`;

    await writeCsvRows(
      path.join(requestDir, fileName),
      group.header,
      group.rows,
      { encoding: CONFIG.encoding },
    );

    createdFiles.push(fileName);
  }

  return createdFiles;
}

export async function runJob28(): Promise<ScriptOutput> {
  const baseDir = getNetworkHostPath(CONFIG.host, ...CONFIG.baseSubPaths);
  const today = getDateKey();
  const todayDir = path.join(baseDir, today);
  const requestDir = path.join(todayDir, CONFIG.directories.request);
  const ignoreDir = path.join(todayDir, CONFIG.directories.ignore);
  const completedDir = path.join(todayDir, CONFIG.directories.completed);

  const headLines: string[] = [`対象フォルダ : ${todayDir}`];

  try {
    return await withNetworkBaseDirAuthRetry(baseDir, async () => {
      if (!(await fs.pathExists(todayDir))) {
        return {
          outcome: "success",
          summary: "処理対象なしで終了",
          sections: [
            { lines: [...headLines, `当日フォルダが存在しません (${today})`] },
          ],
        };
      }

      const files = await findCsvFiles(todayDir);

      if (files.length === 0) {
        return {
          outcome: "success",
          summary: "完了 (処理件数: 0)",
          sections: [
            {
              lines: [
                ...headLines,
                "検出対象の CSV ファイルはありませんでした",
              ],
            },
          ],
        };
      }

      headLines.push(`対象CSVファイル : ${files.length}件`);

      const requestGroups = new Map<string, RequestGroup>();
      const sourceFiles: SourceFile[] = [];
      let unknownCount = 0;

      for (const filePath of files) {
        const relative = path.relative(
          path.resolve(requestDir),
          path.resolve(filePath),
        );
        const isRequestFile =
          relative === "" ||
          (relative !== ".." &&
            !relative.startsWith(`..${path.sep}`) &&
            !path.isAbsolute(relative));

        const csv = await readCsv(filePath, CONFIG.encoding);
        const problemRows = csv.rows.filter((row) => isProblemRow(row, today));

        if (!isRequestFile) {
          sourceFiles.push({ filePath, hasProblemRows: problemRows.length > 0 });
        }

        if (problemRows.length === 0) continue;

        aggregateRows(
          requestGroups,
          csv,
          problemRows,
          getOriginalFileName(filePath, isRequestFile),
        );

        if (problemRows.some((row) => getDepartmentName(row) === "不明")) {
          unknownCount++;
        }

        headLines.push(`ファイル名 : ${path.basename(filePath)}`);
      }

      const createdFiles = await writeRequestFiles(requestDir, requestGroups);
      let completedCount = 0;
      let ignoredCount = 0;

      for (const file of sourceFiles) {
        const destinationDir = file.hasProblemRows ? completedDir : ignoreDir;

        await fs.ensureDir(destinationDir);
        await fs.move(
          file.filePath,
          path.join(destinationDir, path.basename(file.filePath)),
          { overwrite: true },
        );

        completedCount += Number(file.hasProblemRows);
        ignoredCount += Number(!file.hasProblemRows);
      }

      headLines.push(`対応不要（移動） : ${ignoredCount}件`);
      headLines.push(`対応要（分割処理・移動完了） : ${completedCount}件`);

      const sections: ScriptLogSection[] = [
        { lines: headLines },
        ...(createdFiles.length > 0
          ? [
              {
                title: "作成された対応依頼ファイル",
                lines: createdFiles,
              },
            ]
          : []),
      ];

      const summaries = [
        ...(createdFiles.length > 0
          ? [`対応依頼ファイル作成: ${createdFiles.length}件`]
          : []),
        ...(unknownCount > 0
          ? [`未定義の部門コードが含まれるファイル: ${unknownCount}件`]
          : []),
      ];

      return summaries.length > 0
        ? {
            outcome: "needsAction",
            summary: summaries.join("、"),
            sections,
          }
        : {
            outcome: "success",
            summary: "正常終了",
            sections,
          };
    });
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new ScriptExecutionError(detail, [{ lines: headLines }]);
  }
}
