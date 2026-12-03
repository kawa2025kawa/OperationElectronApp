// src/renderer/features/remoteDesktop/useRdpView.ts

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { rdpIpcService } from "@renderer/services/ipcServices";
import { toErrorMessage } from "@renderer/utils/rendererUtils";
import type { RdpTarget } from "@shared/types/electron/ipcTypes";

const RDP_LAUNCH_COOLDOWN_MS = 1500;

export function useRdpView() {
  const [rdpTargets, setRdpTargets] = useState<readonly RdpTarget[]>([]);
  const [isRdpLoading, setIsRdpLoading] = useState(false);
  const isFetchingRef = useRef(false);
  const isMountedRef = useRef(true);
  const launchingNamesRef = useRef(new Set<string>());

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const fetchRdpTargets = async () => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      setIsRdpLoading(true);

      try {
        const targets = await rdpIpcService.getMasters();
        if (isMountedRef.current) {
          setRdpTargets(targets);
        }
      } catch (error: unknown) {
        if (isMountedRef.current) {
          toast.error(`RDP取得エラー: ${toErrorMessage(error)}`);
        }
      } finally {
        isFetchingRef.current = false;
        if (isMountedRef.current) {
          setIsRdpLoading(false);
        }
      }
    };

    void fetchRdpTargets();
  }, []);

  const runRdp = async (name: string) => {
    const normalized = name.trim();
    if (!normalized || launchingNamesRef.current.has(normalized)) {
      return;
    }

    launchingNamesRef.current.add(normalized);
    try {
      await rdpIpcService.startSession(normalized);
    } catch (error: unknown) {
      toast.error(`RDP起動エラー: ${toErrorMessage(error)}`);
    } finally {
      window.setTimeout(() => {
        launchingNamesRef.current.delete(normalized);
      }, RDP_LAUNCH_COOLDOWN_MS);
    }
  };

  return {
    rdpTargets,
    isRdpLoading,
    runRdp,
  };
}