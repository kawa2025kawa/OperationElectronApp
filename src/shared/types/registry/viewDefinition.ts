// src/shared/types/registry/viewDefinition.ts

export const VIEW_MODES = {
  OPERATION: "operation",
  IRREGULAR: "irregular",
  TODAY: "today",
} as const;

export type ViewMode = (typeof VIEW_MODES)[keyof typeof VIEW_MODES];

export const ALL_VIEW_MODES = [
  VIEW_MODES.OPERATION,
  VIEW_MODES.IRREGULAR,
  VIEW_MODES.TODAY,
] as const satisfies readonly ViewMode[];
