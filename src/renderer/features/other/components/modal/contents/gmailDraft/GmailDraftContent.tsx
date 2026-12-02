// src/renderer/features/other/components/modal/contents/gmailDraft/GmailDraftContent.tsx

import { memo, type ReactNode } from "react";
import { Select } from "@base-ui/react/select";

import { AuthView } from "@renderer/features/auth/AuthView";
import type { GlobalModalComponent } from "@renderer/types/modal";

import * as styles from "./gmailDraftContent.css";
import { useGmailModalLogic } from "./useGmailModalLogic";

interface FormFieldProps {
  readonly htmlFor: string;
  readonly label: string;
  readonly isBody?: boolean;
  readonly children: ReactNode;
}

function FormField({ htmlFor, label, isBody, children }: FormFieldProps) {
  return (
    <div className={isBody ? styles.bodyFieldGroup : styles.fieldGroup}>
      <label className={styles.label} htmlFor={htmlFor}>
        {label}
      </label>
      {children}
    </div>
  );
}

export const GmailDraftContent: GlobalModalComponent = memo(() => {
  const {
    isAuthenticated,
    userEmail,
    templateKey,
    templateItems,
    formValues,
    isSaving,
    isLoadingTemplate,
    handleInputChange,
    handleTemplateChange,
  } = useGmailModalLogic();

  if (!isAuthenticated) {
    return <AuthView />;
  }

  const isFieldDisabled = isSaving || isLoadingTemplate;

  return (
    <div className={styles.formContainer}>
      <div className={styles.fieldGroup}>
        <Select.Root
          value={templateKey}
          items={templateItems}
          disabled={isSaving}
          onValueChange={handleTemplateChange}
        >
          <Select.Label className={styles.label}>テンプレート</Select.Label>

          <Select.Trigger id="gmail-template" className={styles.selectInput}>
            <Select.Value placeholder="手動作成" />
          </Select.Trigger>

          <Select.Portal>
            <Select.Positioner
              className={styles.selectPositioner}
              side="bottom"
              align="start"
              sideOffset={4}
              alignItemWithTrigger={false}
            >
              <Select.Popup className={styles.selectPopup}>
                <Select.List className={styles.selectList}>
                  {templateItems.map((item) => (
                    <Select.Item
                      key={item.value ?? "manual"}
                      value={item.value}
                      className={styles.selectItem}
                    >
                      <Select.ItemText>{item.label}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </div>

      <FormField htmlFor="gmail-from" label="送信元 (From)">
        <input
          id="gmail-from"
          type="text"
          className={styles.input}
          value={userEmail || "me"}
          disabled
        />
      </FormField>

      <FormField htmlFor="gmail-to" label="宛先 (To)">
        <textarea
          id="gmail-to"
          className={styles.addressTextarea}
          rows={1}
          placeholder="example@domain.com"
          value={formValues.to}
          onChange={handleInputChange("to")}
          disabled={isFieldDisabled}
        />
      </FormField>

      <FormField htmlFor="gmail-cc" label="CC">
        <textarea
          id="gmail-cc"
          className={styles.addressTextarea}
          rows={1}
          placeholder="cc@domain.com"
          value={formValues.cc}
          onChange={handleInputChange("cc")}
          disabled={isFieldDisabled}
        />
      </FormField>

      <FormField htmlFor="gmail-subject" label="件名 (Subject)">
        <input
          id="gmail-subject"
          type="text"
          className={styles.input}
          value={formValues.subject}
          onChange={handleInputChange("subject")}
          disabled={isFieldDisabled}
        />
      </FormField>

      <FormField htmlFor="gmail-body" label="本文 (Body)" isBody>
        <textarea
          id="gmail-body"
          className={styles.bodyTextarea}
          value={formValues.body}
          onChange={handleInputChange("body")}
          disabled={isFieldDisabled}
        />
      </FormField>
    </div>
  );
});

GmailDraftContent.displayName = "GmailDraftContent";