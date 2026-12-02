// src/renderer/hooks/usePersistentScroll.ts

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { useAppStore } from "@renderer/store";

interface ScrollPosition {
  top: number;
  left: number;
}

interface UsePersistentScrollOptions {
  /** スクロール位置を識別する一意キー */
  readonly scrollKey: string;
  /** スクロール復元が可能かどうか */
  readonly canRestore: boolean;
  /** 表示中かどうか（display: none からの復帰検知用） */
  readonly isActive?: boolean;
  /** 検索フィルタ適用中は保存・復元しない */
  readonly isFiltered?: boolean;
  /** データ更新などによる再復元のトリガー */
  readonly restoreTrigger?: unknown;
  /** 横スクロール位置の同期 */
  readonly onHorizontalSync?: (scrollLeft: number) => void;
  /** 復元後の仮想スクロール等との同期 */
  readonly onAfterRestore?: (position: ScrollPosition) => void;
}

interface LatestRefs {
  scrollKey: string;
  canRestore: boolean;
  isActive: boolean;
  isFiltered: boolean;
  onHorizontalSync?: (scrollLeft: number) => void;
  onAfterRestore?: (position: ScrollPosition) => void;
}

const isZeroScroll = (element: HTMLElement): boolean =>
  element.scrollTop === 0 && element.scrollLeft === 0;

const isElementVisible = (element: HTMLElement): boolean =>
  element.clientHeight > 0 || element.clientWidth > 0;

const canSyncScroll = (state: {
  canRestore: boolean;
  isActive: boolean;
  isFiltered: boolean;
}): boolean => state.canRestore && state.isActive && !state.isFiltered;

const cancelFrame = (frameId: { current: number | null }): void => {
  if (frameId.current === null) return;
  cancelAnimationFrame(frameId.current);
  frameId.current = null;
};

export function usePersistentScroll<
  TElement extends HTMLElement = HTMLDivElement,
>({
  scrollKey,
  canRestore,
  isActive = true,
  isFiltered = false,
  restoreTrigger,
  onHorizontalSync,
  onAfterRestore,
}: UsePersistentScrollOptions) {
  const containerRef = useRef<TElement | null>(null);
  const rafSaveIdRef = useRef<number | null>(null);
  const cancelRestoreRef = useRef<(() => void) | null>(null);
  const isRestoringRef = useRef(false);
  const lastKnownPositionRef = useRef<Record<string, ScrollPosition>>({});

  const latestRef = useRef<LatestRefs>({
    scrollKey,
    canRestore,
    isActive,
    isFiltered,
    onHorizontalSync,
    onAfterRestore,
  });

  const setScrollPosition = useAppStore((state) => state.setScrollPosition);

  // レンダリング同期フェーズで即座に最新状態を反映（useEffect より前に scroll イベントが来ても防げるようにする）
  latestRef.current = {
    scrollKey,
    canRestore,
    isActive,
    isFiltered,
    onHorizontalSync,
    onAfterRestore,
  };

  const cancelRestoreFrames = useCallback(() => {
    cancelRestoreRef.current?.();
    cancelRestoreRef.current = null;
  }, []);

  // 非アクティブ化（display: none）になる前に、現在確定しているスクロール位置をストアへ退避
  useLayoutEffect(() => {
    if (!isActive && canRestore && !isFiltered) {
      cancelFrame(rafSaveIdRef);
      const saved = lastKnownPositionRef.current[scrollKey];
      if (saved) {
        setScrollPosition(scrollKey, saved);
      }
    }
  }, [isActive, canRestore, isFiltered, scrollKey, setScrollPosition]);

  const applyScrollPosition = useCallback(
    (container: TElement, targetTop: number, targetLeft: number) => {
      container.scrollTop = targetTop;
      container.scrollLeft = targetLeft;

      latestRef.current.onHorizontalSync?.(targetLeft);
      latestRef.current.onAfterRestore?.({
        top: targetTop,
        left: targetLeft,
      });
    },
    [],
  );

  const restorePosition = useCallback(() => {
    const container = containerRef.current;
    if (!container || !canSyncScroll({ canRestore, isActive, isFiltered })) {
      return;
    }

    const saved =
      useAppStore.getState().scrollPositions[scrollKey] ??
      lastKnownPositionRef.current[scrollKey];

    const targetTop = saved?.top ?? 0;
    const targetLeft = saved?.left ?? 0;

    cancelRestoreFrames();
    isRestoringRef.current = true;

    let cancelled = false;
    let activeFrameId: number | null = null;

    cancelRestoreRef.current = () => {
      cancelled = true;
      if (activeFrameId !== null) {
        cancelAnimationFrame(activeFrameId);
        activeFrameId = null;
      }
    };

    const scheduleStep = (step: () => void) => {
      activeFrameId = requestAnimationFrame(() => {
        activeFrameId = null;
        if (cancelled) return;
        step();
      });
    };

    // 1段階目: ブラウザの次フレームで即座に適用
    scheduleStep(() => {
      const firstContainer = containerRef.current;
      if (!firstContainer || !latestRef.current.isActive) {
        isRestoringRef.current = false;
        return;
      }

      applyScrollPosition(firstContainer, targetTop, targetLeft);

      // 2段階目: display: none 解除後の ResizeObserver / 仮想リスト高さ再計算完了後に再確定
      scheduleStep(() => {
        const secondContainer = containerRef.current;
        if (!secondContainer || !latestRef.current.isActive) {
          isRestoringRef.current = false;
          return;
        }

        applyScrollPosition(secondContainer, targetTop, targetLeft);
        lastKnownPositionRef.current[scrollKey] = {
          top: secondContainer.scrollTop,
          left: secondContainer.scrollLeft,
        };

        scheduleStep(() => {
          isRestoringRef.current = false;
          cancelRestoreRef.current = null;
        });
      });
    });
  }, [
    canRestore,
    isActive,
    isFiltered,
    scrollKey,
    cancelRestoreFrames,
    applyScrollPosition,
  ]);

  useLayoutEffect(() => {
    if (!canSyncScroll({ canRestore, isActive, isFiltered })) {
      cancelRestoreFrames();
      isRestoringRef.current = false;
      return;
    }

    restorePosition();
  }, [
    canRestore,
    isActive,
    isFiltered,
    scrollKey,
    restoreTrigger,
    restorePosition,
    cancelRestoreFrames,
  ]);

  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    const latest = latestRef.current;
    if (!container || !latest.isActive) return;

    latest.onHorizontalSync?.(container.scrollLeft);

    if (
      !canSyncScroll(latest) ||
      isRestoringRef.current ||
      !isElementVisible(container)
    ) {
      return;
    }

    const targetKey = latest.scrollKey;
    lastKnownPositionRef.current[targetKey] = {
      top: container.scrollTop,
      left: container.scrollLeft,
    };
    cancelFrame(rafSaveIdRef);

    rafSaveIdRef.current = requestAnimationFrame(() => {
      rafSaveIdRef.current = null;

      const currentContainer = containerRef.current;
      const current = latestRef.current;
      if (
        !currentContainer ||
        !canSyncScroll(current) ||
        current.scrollKey !== targetKey ||
        isRestoringRef.current ||
        !isElementVisible(currentContainer)
      ) {
        return;
      }

      const finalPos: ScrollPosition = {
        top: currentContainer.scrollTop,
        left: currentContainer.scrollLeft,
      };
      lastKnownPositionRef.current[targetKey] = finalPos;
      setScrollPosition(targetKey, finalPos);
    });
  }, [setScrollPosition]);

  useEffect(() => {
    const container = containerRef.current;

    return () => {
      cancelFrame(rafSaveIdRef);

      const wasRestoring = isRestoringRef.current;
      cancelRestoreFrames();
      isRestoringRef.current = false;

      const latest = latestRef.current;
      if (!container || !latest.canRestore || latest.isFiltered || wasRestoring) {
        return;
      }

      const fallback = lastKnownPositionRef.current[latest.scrollKey];
      const pos: ScrollPosition =
        isZeroScroll(container) && fallback
          ? fallback
          : {
              top: container.scrollTop,
              left: container.scrollLeft,
            };

      setScrollPosition(latest.scrollKey, pos);
    };
  }, [setScrollPosition, cancelRestoreFrames]);

  return {
    containerRef,
    handleScroll,
  };
}