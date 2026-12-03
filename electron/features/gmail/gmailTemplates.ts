// electron/features/gmail/gmailTemplates.ts

import { format, nextMonday } from "date-fns";
import { ja } from "date-fns/locale";
import type { EmailTemplateKey, GmailDraft } from "@shared/types/electron/ipcTypes";
import { getPreviousYearMonth } from "./gmailUtils";

interface TemplateParams {
  familyName?: string;
  links?: Record<string, string> | null;
}

type TemplateFactory = (params: TemplateParams) => GmailDraft;

// シェルフラベル発注
function createTemplateE8(): GmailDraft {
  return {
    to: "mw-data@tkcc-jp.com",
    cc: "ml-sec-digisui-all@belc.co.jp",
    subject: "【ベルク】プライスカード申し込み",
    body: "ここにリンクを貼り付け",
  };
}

function createTemplateE9(): GmailDraft {
  return {
    to: "belc@taiyosha-insatsu.co.jp",
    cc: "ml-sec-digisui-all@belc.co.jp",
    subject: "ベルク POPデータ",
    body: "ここにリンクを貼り付け",
  };
}

function createTemplateE10(familyName = ""): GmailDraft {
  const ym = getPreviousYearMonth();

  return {
    to: [
      "hassan-a@aeonpeople.biz",
      "taguchi-hisao@aeonpeople.biz",
      "mitamura-to@aeonpeople.biz",
      "takashima-ru@aeonpeople.biz",
      "sasaki-t@aeonpeople.biz",
    ].join("\n"),
    cc: "ml-sec-digisui-all@belc.co.jp",
    subject: `【送付】${ym} トップバリュ売上実績（ベルク）`,
    body: [
      "イオントップバリュ株式会社 担当者様",
      "",
      "いつもお世話になっております。",
      `ベルクの${familyName}です。`,
      "",
      `${ym} 「トップバリュ商品 販売実績」及び、「部門別売上実績」をご報告いたします。`,
      "下記リンクよりダウンロードをお願いいたします。",
      "",
      "※ここにリンクを貼り付け",
      "",
      "以上、よろしくお願いいたします。",
    ].join("\n"),
  };
}

// 新店シェルフラベル発注
function createTemplateE88(familyName = ""): GmailDraft {
  const deliveryDate = format(nextMonday(new Date()), "M月d日(E)", {
    locale: ja,
  });

  return {
    to: "mw-data@tkcc-jp.com",
    cc: "ml-sec-digisui-all@belc.co.jp",
    subject: "【ベルク】プライスカード申し込み",
    body: [
      "高崎共同計算センター",
      "アウトソーシングサービス部",
      "ご担当者様",
      "",
      "いつもお世話になっております。",
      `ベルクの${familyName}です。`,
      "",
      "シェルフラベルデータの発行をお願いいたします。",
      "FAXは送信いたしません。",
      "",
      `1. 納品希望日：${deliveryDate}`,
      `2. 担当者名称：${familyName}`,
      "3. 連絡先電話：049-287-1117",
      "",
      '※"ここにリンクを貼り付け",',
      "",
      "以上、よろしくお願いいたします。",
    ].join("\n"),
  };
}

const templateFactories: Record<EmailTemplateKey, TemplateFactory> = {
  E8: () => createTemplateE8(),
  E9: () => createTemplateE9(),
  E10: ({ familyName }) => createTemplateE10(familyName),
  E88: ({ familyName }) => createTemplateE88(familyName),
};

export function createEmailTemplate(
  templateKey: EmailTemplateKey,
  params: TemplateParams = {},
): GmailDraft {
  return templateFactories[templateKey](params);
}