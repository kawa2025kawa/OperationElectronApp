// electron/features/operation/jobs/scripts/eseries/job_e55.ts

import {
  NETWORK_HOSTS,
  getNetworkHostPath,
} from "@electron/features/system/credentialStore";
import { parseCsvLine } from "@electron/features/operation/jobs/scripts/helpers/csvUtils";
import {
  checkFileUpdatedToday,
  readEncodedLines,
} from "@electron/features/operation/jobs/scripts/helpers/jobRunnerHelper";
import { withNetworkAuthRetry } from "@electron/features/operation/jobs/scripts/helpers/networkAuthHelper";
import type { ScriptOutput } from "@electron/features/operation/runners/scriptRunner";

type JobE55CheckStatus =
  | "SUCCESS"
  | "NOT_UPDATED_TODAY"
  | "LINE_NOT_FOUND"
  | "LINE_MISMATCH";

interface TargetLineDetailE55 {
  dept: string;
  store: string;
  purchase: string;
  transfer: string;
  sales: string;
  startDate: string;
  endDate: string;
}

interface JobE55ResultData {
  status: JobE55CheckStatus;
  sourcePath: string;
  targetPath: string;
  invalidFilePath?: string;
  detail?: TargetLineDetailE55;
}

const CONFIG = {
  sourceHost: NETWORK_HOSTS.FTP_192_12,
  sourceSubPaths: ["d$", "BELC", "ftp", "PC0140.dat"] as const,
  targetHost: NETWORK_HOSTS.C0088150,
  targetSubPaths: ["nec", "ftp", "TENF0140.dat"] as const,
  encoding: "Windows-31J",
  targetLinePrefix: "01,012,",
  targetStoreName: "12.すねおり店",
  targetDeptName: "01",
} as const;

/**
 * e5 仕入原価リストデータ作成完了後の整合性チェックを行う（対象: 12.すねおり店）
 */
export async function runJobE55(): Promise<ScriptOutput> {
  const result = await checkCostListData();

  const baseSections = [
    {
      title: "確認対象ファイル",
      lines: [
        `元データ   : ${result.sourcePath}`,
        `送信データ : ${result.targetPath}`,
      ],
    },
  ];

  if (result.status === "NOT_UPDATED_TODAY") {
    return {
      outcome: "needsAction",
      summary: `ファイルが存在しないか、更新日が本日ではありません: ${result.invalidFilePath}`,
      sections: baseSections,
      data: result,
    };
  }

  if (result.status === "LINE_NOT_FOUND") {
    return {
      outcome: "needsAction",
      summary: "PC0140.datに部門01・店番号012のデータがありません。",
      sections: baseSections,
      data: result,
    };
  }

  const sections = result.detail
    ? [
        ...baseSections,
        {
          title: `抽出データ (${CONFIG.targetStoreName})`,
          lines: [
            `店番号       : ${result.detail.store}`,
            `部門         : ${result.detail.dept}`,
            `仕入原価税抜 : ${result.detail.purchase}`,
            `振替原価税抜 : ${result.detail.transfer}`,
            `売上計税抜   : ${result.detail.sales}`,
            `開始日       : ${result.detail.startDate}`,
            `終了日       : ${result.detail.endDate}`,
          ],
        },
      ]
    : baseSections;

  if (result.status === "LINE_MISMATCH") {
    return {
      outcome: "needsAction",
      summary: "PC0140.datとTENF0140.datの対象行が一致しません。",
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

async function checkCostListData(): Promise<JobE55ResultData> {
  const now = new Date();
  const sourcePath = getNetworkHostPath(
    CONFIG.sourceHost,
    ...CONFIG.sourceSubPaths,
  );
  const targetPath = getNetworkHostPath(
    CONFIG.targetHost,
    ...CONFIG.targetSubPaths,
  );

  for (const filePath of [sourcePath, targetPath]) {
    const status = await withNetworkAuthRetry(filePath, () =>
      checkFileUpdatedToday(filePath, now),
    );
    if (!status.isToday) {
      return {
        status: "NOT_UPDATED_TODAY",
        sourcePath,
        targetPath,
        invalidFilePath: filePath,
      };
    }
  }

  const [sourceLines, targetLines] = await Promise.all([
    withNetworkAuthRetry(sourcePath, () =>
      readEncodedLines(sourcePath, CONFIG.encoding),
    ),
    withNetworkAuthRetry(targetPath, () =>
      readEncodedLines(targetPath, CONFIG.encoding),
    ),
  ]);

  const targetLine = sourceLines.find((line) =>
    line.startsWith(CONFIG.targetLinePrefix),
  );

  if (!targetLine) {
    return {
      status: "LINE_NOT_FOUND",
      sourcePath,
      targetPath,
    };
  }

  const [
    dept = "",
    store = "",
    purchase = "",
    transfer = "",
    sales = "",
    startDate = "",
    endDate = "",
  ] = parseCsvLine(targetLine);

  const detail: TargetLineDetailE55 = {
    dept,
    store,
    purchase,
    transfer,
    sales,
    startDate,
    endDate,
  };

  if (!targetLines.includes(targetLine)) {
    return {
      status: "LINE_MISMATCH",
      sourcePath,
      targetPath,
      detail,
    };
  }

  return {
    status: "SUCCESS",
    sourcePath,
    targetPath,
    detail,
  };
}
