"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createDemoCore, type DemoCore } from "@/lib/demo-core";
import { createEmptyWorkspace, createSeedWorkspace, emptyDaily } from "@/lib/defaults";
import { getLocalDateStr } from "@/lib/dates";
import { createOptionalClient } from "@/lib/supabase/client";
import type {
  DailyCheckinRow, HabitLogRow, HabitRow, MoodOption, PlannerEventRow, RestPassRow, WorkspaceData,
} from "@/lib/types";
import { loadFallback, loadLocalCore, loadLocalWorkspace, loadWorkspace, stripSeedEvents } from "@/lib/workspace";
import type { PlotCore } from "./usePlotCore";

/** `preview` is the explicit demo, `local` is a real blank workspace saved in this browser, `cloud` is Supabase. */
export type BootMode = "preview" | "local" | "cloud";

const EMPTY_CORE: DemoCore = { habits: [], logs: [], restPasses: [], events: [], checkin: null };

function tidyName(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .slice(0, 3)
    .join(" ")
    .slice(0, 40);
}

/** The signed-in user's real name: auth metadata first, then a tidied email prefix, else empty. */
export function displayNameFromUser(user: Pick<User, "email" | "user_metadata">): string {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  for (const key of ["full_name", "name", "display_name", "preferred_name", "user_name"]) {
    const value = meta[key];
    if (typeof value === "string" && value.trim()) return tidyName(value);
  }
  const prefix = (user.email ?? "").split("@")[0]?.split("+")[0] ?? "";
  return tidyName(prefix.replace(/[._-]+/g, " "));
}

interface BootRefs {
  supabaseRef: MutableRefObject<SupabaseClient | null>;
  localModeRef: MutableRefObject<boolean>;
  userIdRef: MutableRefObject<string>;
  checkinTableRef: MutableRefObject<boolean>;
}
interface BootArgs {
  core: PlotCore;
  configure: (config: { supabase: SupabaseClient | null; userId: string; cloudWorkspace: boolean }) => void;
  hydrateWorkspace: (data: WorkspaceData) => void;
  replace: (href: string) => void;
  setErrorMsg: (message: string | null) => void;
  setMode: (mode: BootMode) => void;
  refs: BootRefs;
}

export function usePlotBoot(args: BootArgs): boolean {
  const [loading, setLoading] = useState(true);
  const bootedRef = useRef(false);
  const argsRef = useRef(args);
  argsRef.current = args;

  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;
    const boot = async () => {
      const { core, configure, hydrateWorkspace, replace, setErrorMsg, setMode, refs } = argsRef.current;
      const preview = new URLSearchParams(window.location.search).get("preview") === "1";
      const client = preview ? null : createOptionalClient();
      refs.supabaseRef.current = client;

      if (preview) {
        // Explicit demo only: sample habits, logs, calendar and workspace, editable in this browser.
        const userId = "preview";
        refs.userIdRef.current = userId;
        refs.localModeRef.current = true;
        refs.checkinTableRef.current = false;
        const demoCore = loadLocalCore(userId) ?? createDemoCore();
        const previewWorkspace = loadLocalWorkspace(userId, { demo: true }) ?? createSeedWorkspace();
        core.hydrate(demoCore, { supabase: null, userId, localMode: true, passesTable: true, eventsTable: true });
        configure({ supabase: null, userId, cloudWorkspace: false });
        hydrateWorkspace(previewWorkspace);
        setMode("preview");
        setLoading(false);
        return;
      }

      if (!client) {
        // No Supabase configured: a real, blank workspace kept on this device (no sample data).
        const userId = "local";
        refs.userIdRef.current = userId;
        refs.localModeRef.current = true;
        refs.checkinTableRef.current = false;
        const localCore = loadLocalCore(userId) ?? EMPTY_CORE;
        const localWorkspace = loadLocalWorkspace(userId) ?? createEmptyWorkspace();
        core.hydrate(localCore, { supabase: null, userId, localMode: true, passesTable: true, eventsTable: true });
        configure({ supabase: null, userId, cloudWorkspace: false });
        hydrateWorkspace(localWorkspace);
        setMode("local");
        setLoading(false);
        return;
      }

      try {
        const { data: { user }, error: authError } = await client.auth.getUser();
        if (authError || !user) { replace("/login"); return; }
        const userId = user.id;
        refs.userIdRef.current = userId;
        refs.localModeRef.current = false;
        const today = getLocalDateStr(0);

        const [habitsRes, logsRes, passesRes, checkinRes, eventsRes] = await Promise.all([
          client.from("habits").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
          client.from("habit_logs").select("*").eq("user_id", userId),
          client.from("rest_passes").select("*").eq("user_id", userId),
          client.from("daily_checkins").select("*").eq("user_id", userId).eq("checkin_date", today).maybeSingle(),
          client.from("planner_events").select("*").eq("user_id", userId).order("event_date", { ascending: true }),
        ]);

        if (habitsRes.error) setErrorMsg(habitsRes.error.message);
        const passesTable = !passesRes.error;
        const eventsTable = !eventsRes.error;
        const checkinTable = !checkinRes.error;
        refs.checkinTableRef.current = checkinTable;

        const loaded = await loadWorkspace(client, userId);
        let workspaceData = loaded.data;
        const legacyCheckin = checkinRes.data as DailyCheckinRow | null;
        if (legacyCheckin) {
          const current = workspaceData.daily[today] ?? emptyDaily();
          workspaceData = {
            ...workspaceData,
            daily: {
              ...workspaceData.daily,
              [today]: {
                ...current,
                water: legacyCheckin.water_glasses ?? current.water,
                mood: (legacyCheckin.mood as MoodOption | null) ?? current.mood,
                reflection: legacyCheckin.reflection_note
                  ? { ...current.reflection, wentWell: legacyCheckin.reflection_note }
                  : current.reflection,
              },
            },
          };
        }
        // Greet people by their own name, never a placeholder from the sample data.
        workspaceData = { ...workspaceData, profile: { ...workspaceData.profile, name: displayNameFromUser(user) } };

        // Devices that had no planner table yet stored a local fallback; never seed it with demo events.
        const fallbackEvents = stripSeedEvents(loadFallback<PlannerEventRow[]>(`events:${userId}`, []));
        const fallbackPasses = loadFallback<RestPassRow[]>(`passes:${userId}`, []);
        const events = eventsRes.data ? (eventsRes.data as PlannerEventRow[]) : fallbackEvents;
        const restPasses = passesRes.data ? (passesRes.data as RestPassRow[]) : fallbackPasses;
        const habits = (habitsRes.data ?? []) as HabitRow[];
        const logs = (logsRes.data ?? []) as HabitLogRow[];

        core.hydrate(
          { habits, logs, restPasses, events, checkin: legacyCheckin },
          { supabase: client, userId, localMode: false, passesTable, eventsTable },
        );
        configure({ supabase: client, userId, cloudWorkspace: loaded.cloudReady });
        hydrateWorkspace(workspaceData);
        setMode("cloud");
        setLoading(false);
      } catch {
        replace("/login");
      }
    };
    void boot();
  }, []);

  return loading;
}
