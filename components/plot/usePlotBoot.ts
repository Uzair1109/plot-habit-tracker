"use client";

import { useEffect, useRef, useState, type MutableRefObject } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createDemoCore } from "@/lib/demo-core";
import { createSeedWorkspace, emptyDaily } from "@/lib/defaults";
import { getLocalDateStr } from "@/lib/dates";
import { createOptionalClient } from "@/lib/supabase/client";
import type {
  DailyCheckinRow, HabitLogRow, HabitRow, MoodOption, PlannerEventRow, RestPassRow, WorkspaceData,
} from "@/lib/types";
import { loadFallback, loadLocalCore, loadLocalWorkspace, loadWorkspace } from "@/lib/workspace";
import type { PlotCore } from "./usePlotCore";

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
      const { core, configure, hydrateWorkspace, replace, setErrorMsg, refs } = argsRef.current;
      const preview = new URLSearchParams(window.location.search).get("preview") === "1";
      const client = preview ? null : createOptionalClient();
      refs.supabaseRef.current = client;

      if (!client) {
        const userId = "preview";
        refs.userIdRef.current = userId;
        refs.localModeRef.current = true;
        refs.checkinTableRef.current = false;
        const demoCore = loadLocalCore(userId) ?? createDemoCore();
        const seedWorkspace = loadLocalWorkspace(userId) ?? createSeedWorkspace();
        core.hydrate(demoCore, { supabase: null, userId, localMode: true, passesTable: true, eventsTable: true });
        configure({ supabase: null, userId, cloudWorkspace: false });
        hydrateWorkspace(seedWorkspace);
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

        const demo = createDemoCore();
        const fallbackEvents = loadFallback<PlannerEventRow[]>(`events:${userId}`, demo.events);
        const fallbackPasses = loadFallback<RestPassRow[]>(`passes:${userId}`, []);
        const events = eventsRes.data ? (eventsRes.data as PlannerEventRow[]) : fallbackEvents;
        const restPasses = passesRes.data ? (passesRes.data as RestPassRow[]) : fallbackPasses;
        const habits = (habitsRes.data ?? []) as HabitRow[];
        const logs = (logsRes.data ?? []) as HabitLogRow[];

        core.hydrate(
          { habits, logs, restPasses, events, checkin: legacyCheckin },
          { supabase: client, userId, localMode: false, passesTable, eventsTable },
        );
        configure({ supabase: client, userId, cloudWorkspace: loaded.source === "supabase" });
        hydrateWorkspace(workspaceData);
        setLoading(false);
      } catch {
        replace("/login");
      }
    };
    void boot();
  }, []);

  return loading;
}
