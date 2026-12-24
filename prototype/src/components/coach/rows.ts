"use client";

import { useMemo } from "react";
import { coachRows, type CoachRow } from "@/state/coach-rows";
import { useStore } from "@/state/store";

export { COACH_ID, MSG_LABEL, buildRow, type CoachRow, type MsgStatus } from "@/state/coach-rows";

export function useCoachRows(): CoachRow[] {
  const { state } = useStore();
  return useMemo(() => coachRows(state), [state]);
}
