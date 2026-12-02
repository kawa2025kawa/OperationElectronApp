// src/renderer/features/other/OtherView.tsx

import { memo, useMemo } from "react";
import {
  openGiftMdModal,
  openGmailModal,
  openPdfUploadModal,
  openResetStatusModal,
  openStatusSyncModal,
} from "@renderer/components/ui/modal/modalLaunchers";
import { systemIpcService } from "@renderer/services/ipcServices";
import { useAppStore } from "@renderer/store";
import * as styles from "./otherView.css";

const OKI_URL = "https://oki-corefido-connect.accel-mart.com/imart/login";

export const OtherView = memo(() => {
  const openGlobalModal = useAppStore((state) => state.openGlobalModal);

  const cards = useMemo(
    () => [
      {
        id: "pdf",
        label: "Tempomatic PDF",
        onClick: () => openPdfUploadModal(openGlobalModal),
      },
      {
        id: "gmail",
        label: "Gmail",
        onClick: () => openGmailModal(openGlobalModal),
      },
      {
        id: "giftMd",
        label: "ギフトMD処理",
        onClick: () => openGiftMdModal(openGlobalModal),
      },
      {
        id: "resetStatus",
        label: "ステータス全リセット",
        onClick: () => openResetStatusModal(openGlobalModal),
      },
      {
        id: "statusSync",
        label: "Status 引き継ぎ",
        onClick: () => openStatusSyncModal(openGlobalModal),
      },
      {
        id: "oki",
        label: "OKI/Aqwo000292",
        onClick: () => {
          void systemIpcService.openExternalWithToast(
            OKI_URL,
            "URLを開けませんでした",
          );
        },
      },
    ],
    [openGlobalModal],
  );

  return (
    <div className={styles.container}>
      <div className={styles.grid}>
        {cards.map((card) => (
          <button
            key={card.id}
            className={styles.card}
            onClick={card.onClick}
            type="button"
          >
            {card.label}
          </button>
        ))}
      </div>
    </div>
  );
});

OtherView.displayName = "OtherView";