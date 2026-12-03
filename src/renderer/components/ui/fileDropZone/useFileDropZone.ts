// src/renderer/components/ui/fileDropZone/useFileDropZone.ts

import { useState, useRef } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { format } from "date-fns";

import { ORDER_TIME_OPTIONS, type FileDropZoneItem } from "./fileDropZoneTypes";

interface UseFileDropZoneProps {
  files?: readonly FileDropZoneItem[];
  disabled?: boolean;
  onFileSelect: (files: File[]) => void;
  onReorderFile?: (fromIndex: number, toIndex: number) => void;
  onRemoveFile?: (index: number) => void;
  onRenameFile?: (filePath: string, newName: string) => void | Promise<void>;
}

function generateOrderErrorFileName(timeLabel: string): string {
  const today = format(new Date(), "yyyy年MM月dd日");
  return `${today}_${timeLabel}発注_発注エラーリスト.pdf`;
}

export function useFileDropZone({
  files = [],
  disabled = false,
  onFileSelect,
  onReorderFile,
  onRemoveFile,
  onRenameFile,
}: UseFileDropZoneProps) {
  const [isDragOverMain, setIsDragOverMain] = useState(false);
  const [rawDraggedFileIndex, setRawDraggedFileIndex] = useState<number | null>(
    null,
  );
  const [rawDragOverFileIndex, setRawDragOverFileIndex] = useState<number | null>(
    null,
  );

  const [rawOpenMenuPath, setRawOpenMenuPath] = useState<string | null>(null);
  const mainInputRef = useRef<HTMLInputElement>(null);

  const hasFiles = files.length > 0;
  const openMenuPath = disabled || !hasFiles ? null : rawOpenMenuPath;
  const draggedFileIndex =
    hasFiles &&
    rawDraggedFileIndex !== null &&
    rawDraggedFileIndex < files.length
      ? rawDraggedFileIndex
      : null;
  const dragOverFileIndex =
    hasFiles &&
    rawDragOverFileIndex !== null &&
    rawDragOverFileIndex < files.length
      ? rawDragOverFileIndex
      : null;

  const resetFileDrag = () => {
    setRawDraggedFileIndex(null);
    setRawDragOverFileIndex(null);
  };

  const handleMenuOpenChange = (path: string, open: boolean) => {
    if (disabled) return;

    setRawOpenMenuPath((current) => {
      if (open) return path;
      return current === path ? null : current;
    });
  };

  const handleMainDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (!disabled && draggedFileIndex === null) {
      setIsDragOverMain(true);
    }
  };

  const handleMainDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    setIsDragOverMain(false);
  };

  const handleMainDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    setIsDragOverMain(false);

    if (disabled || draggedFileIndex !== null) return;

    const droppedFiles = Array.from(event.dataTransfer.files);

    if (droppedFiles.length > 0) {
      onFileSelect(droppedFiles);
    }
  };

  const handleMainInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);

    if (!disabled && selectedFiles.length > 0) {
      onFileSelect(selectedFiles);
    }

    event.target.value = "";
  };

  const handleFileDragStart = (
    event: DragEvent<HTMLDivElement>,
    index: number,
  ) => {
    if (disabled || !onReorderFile) return;

    event.dataTransfer.effectAllowed = "move";
    setRawDraggedFileIndex(index);
  };

  const handleFileDragOver = (
    event: DragEvent<HTMLDivElement>,
    index: number,
  ) => {
    if (disabled || !onReorderFile || draggedFileIndex === null) return;

    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";

    setRawDragOverFileIndex(index);
  };

  const handleFileDrop = (
    event: DragEvent<HTMLDivElement>,
    targetIndex: number,
  ) => {
    if (disabled || !onReorderFile || draggedFileIndex === null) return;

    event.preventDefault();
    event.stopPropagation();

    if (
      draggedFileIndex !== targetIndex &&
      draggedFileIndex >= 0 &&
      draggedFileIndex < files.length &&
      targetIndex >= 0 &&
      targetIndex < files.length
    ) {
      onReorderFile(draggedFileIndex, targetIndex);
    }

    resetFileDrag();
  };

  const handleFileDragEnd = resetFileDrag;

  const handleRemoveFileItem = (index: number) => {
    if (!disabled) {
      resetFileDrag();
      onRemoveFile?.(index);
    }
  };

  const handleRowSelectRename = (filePath: string, orderValue: string) => {
    if (disabled || !onRenameFile || !filePath || !orderValue) return;

    const option = ORDER_TIME_OPTIONS.find(
      ({ value }) => value === orderValue,
    );

    if (!option) return;

    setRawOpenMenuPath(null);
    void onRenameFile(filePath, generateOrderErrorFileName(option.timeLabel));
  };

  return {
    isDragOverMain,
    draggedFileIndex,
    dragOverFileIndex,
    openMenuPath,
    mainInputRef,
    handleMenuOpenChange,
    handleMainDragOver,
    handleMainDragLeave,
    handleMainDrop,
    handleMainInputChange,
    handleFileDragStart,
    handleFileDragOver,
    handleFileDrop,
    handleFileDragEnd,
    handleRemoveFileItem,
    handleRowSelectRename,
  };
}