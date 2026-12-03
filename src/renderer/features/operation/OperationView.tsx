// src/renderer/features/operation/OperationView.tsx

import { memo } from "react";
import { OperationTable } from "@renderer/features/operation/components/table/OperationTable";
import { OperationActionMenu } from "./components/operationActionMenu/OperationActionMenu";
import { OperationInfoRow } from "./components/operationInfoRow/OperationInfoRow";
import { OperationModeSwitcher } from "./components/operationModeSwitcher/OperationModeSwitcher";
import { useOperationView } from "./useOperationView";
import * as styles from "./operationView.css";

export const OperationView = memo(function OperationView() {
  const {
    currentMode,
    selectedId,
    selectedItem,
    infoRows,
    handleModeChange,
  } = useOperationView();

  return (
    <div className={styles.container}>
      <div className={styles.tableArea}>
        <div className={styles.tableCard}>
          <OperationTable />
        </div>
      </div>

      <aside className={styles.panelArea}>
        <div className={styles.panelContainer}>
          <div className={styles.topControls}>
            <OperationModeSwitcher
              currentMode={currentMode}
              onModeChange={handleModeChange}
            />

            <OperationActionMenu selectedItem={selectedItem} />
          </div>

          <div
            key={selectedId || "empty"}
            data-operation-info-list="true"
            className={styles.infoList}
          >
            {infoRows.map((row) => (
              <OperationInfoRow key={row.field} {...row} />
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
});

OperationView.displayName = "OperationView";