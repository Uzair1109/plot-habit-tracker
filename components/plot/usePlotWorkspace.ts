"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Notify, ToastMessage, WorkspaceData } from "@/lib/types";
import { saveLocalWorkspace, saveWorkspaceCloud } from "@/lib/workspace";

interface StoreConfig { supabase: SupabaseClient | null; userId: string; cloudWorkspace: boolean; }

export function usePlotWorkspace() {
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const workspaceRef = useRef<WorkspaceData | null>(null);
  const configRef = useRef<StoreConfig>({ supabase: null, userId: "", cloudWorkspace: false });
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastRef = useRef<ToastMessage | null>(null);
  const autoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [burst, setBurst] = useState(0);

  const setToastBoth = useCallback((next: ToastMessage | null) => { toastRef.current = next; setToast(next); }, []);
  const clearToastTimers = useCallback(() => {
    if (autoTimer.current) { clearTimeout(autoTimer.current); autoTimer.current = null; }
    if (leaveTimer.current) { clearTimeout(leaveTimer.current); leaveTimer.current = null; }
  }, []);

  const notify = useCallback<Notify>((message, actionLabel, onAction) => {
    clearToastTimers();
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToastBoth({ id, message, actionLabel, onAction });
    autoTimer.current = setTimeout(() => {
      const current = toastRef.current;
      if (!current || current.id !== id) return;
      setToastBoth({ ...current, leaving: true });
      leaveTimer.current = setTimeout(() => {
        if (toastRef.current?.id === id) setToastBoth(null);
      }, 220);
    }, 4600);
  }, [clearToastTimers, setToastBoth]);

  const dismissToast = useCallback(() => {
    const current = toastRef.current;
    if (!current || current.leaving) return;
    if (autoTimer.current) { clearTimeout(autoTimer.current); autoTimer.current = null; }
    if (leaveTimer.current) { clearTimeout(leaveTimer.current); leaveTimer.current = null; }
    const id = current.id;
    setToastBoth({ ...current, leaving: true });
    leaveTimer.current = setTimeout(() => { if (toastRef.current?.id === id) setToastBoth(null); }, 210);
  }, [setToastBoth]);

  const celebrate = useCallback(() => setBurst((b) => b + 1), []);

  const configure = useCallback((config: StoreConfig) => { configRef.current = config; }, []);
  const hydrate = useCallback((data: WorkspaceData) => { workspaceRef.current = data; setWorkspace(data); }, []);

  const updateWorkspace = useCallback((updater: (prev: WorkspaceData) => WorkspaceData) => {
    const prev = workspaceRef.current;
    if (!prev) return;
    const next = updater(prev);
    if (next === prev) return;
    workspaceRef.current = next;
    setWorkspace(next);
    const cfg = configRef.current;
    if (cfg.userId) saveLocalWorkspace(cfg.userId, next);
    if (cfg.cloudWorkspace && cfg.supabase && cfg.userId) {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      const client = cfg.supabase;
      const userId = cfg.userId;
      saveTimer.current = setTimeout(() => {
        const latest = workspaceRef.current;
        if (!latest) return;
        void saveWorkspaceCloud(client, userId, latest).then((ok) => {
          if (!ok) setErrorMsg("Changes are saved on this device, but the cloud workspace table did not accept them. Run the Plot upgrade migration.");
        });
      }, 650);
    }
  }, []);

  useEffect(() => () => {
    clearToastTimers();
    if (saveTimer.current) clearTimeout(saveTimer.current);
  }, [clearToastTimers]);

  return {
    workspace, workspaceRef, updateWorkspace, configure, hydrate,
    errorMsg, setErrorMsg, toast, notify, dismissToast, burst, celebrate,
  };
}
