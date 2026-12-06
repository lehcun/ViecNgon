import type { ApplicationItem } from "@viecngon/types";
import { normalizeApplicationStatus } from "@/lib/application-status";
import type { TodayQuickFilterKey } from "./ApplicationsTodayStrip";
import type {
  AiMatchFilterKey,
  ApplicationSortKey,
  EducationFilterKey,
  JobFilterOption,
  PipelineTabKey,
} from "./ApplicationsFilterBar";

export interface ApplicationsFilterState {
  statusTab: PipelineTabKey;
  activeQuickFilter: TodayQuickFilterKey;
  searchQuery: string;
  jobFilter: string;
  aiFilter: AiMatchFilterKey;
  educationFilter: EducationFilterKey;
  sortBy: ApplicationSortKey;
  ownerHrId?: string;
}

export function resolveInitialFilterState(
  initialStatusParam: string | null,
  initialQuickParam: string | null,
): {
  statusTab: PipelineTabKey;
  quickFilter: TodayQuickFilterKey;
  aiFilter: AiMatchFilterKey;
} {
  if (initialQuickParam === "interviews") {
    return { statusTab: "ALL", quickFilter: "interviews", aiFilter: "ALL" };
  }
  if (initialQuickParam === "highAi") {
    return { statusTab: "ALL", quickFilter: "highAi", aiFilter: "HIGH" };
  }
  const statusTab: PipelineTabKey = initialStatusParam
    ? normalizeApplicationStatus(initialStatusParam)
    : "ALL";
  if (initialQuickParam === "unreviewed" || statusTab === "CHO_DUYET") {
    return { statusTab: "CHO_DUYET", quickFilter: "unreviewed", aiFilter: "ALL" };
  }
  return { statusTab, quickFilter: null, aiFilter: "ALL" };
}

export function computeTodayStats(apps: ApplicationItem[]) {
  let unreviewedCount = 0;
  let highMatchUnreviewedCount = 0;
  let highAiCount = 0;
  const interviewApps: ApplicationItem[] = [];

  for (const app of apps) {
    const canonical = normalizeApplicationStatus(app.status);
    if (canonical === "CHO_DUYET") {
      unreviewedCount += 1;
      if ((app.aiMatchScore ?? 0) >= 85) highMatchUnreviewedCount += 1;
    }
    if ((app.aiMatchScore ?? 0) >= 80) highAiCount += 1;
    if (app.todayInterview) interviewApps.push(app);
  }

  return {
    unreviewedCount,
    highMatchUnreviewedCount,
    todayInterviewsCount: interviewApps.length,
    todayInterviewTimes: interviewApps
      .map((a) => a.todayInterview?.time)
      .filter((t): t is string => Boolean(t)),
    hasOnlineInterviewToday: interviewApps.some(
      (a) => a.todayInterview?.isOnline,
    ),
    highAiCount,
  };
}

export function computeTabCounts(
  apps: ApplicationItem[],
): Record<PipelineTabKey, number> {
  const counts: Record<PipelineTabKey, number> = {
    ALL: apps.length,
    CHO_DUYET: 0,
    DANG_XEM_XET: 0,
    PHONG_VAN: 0,
    DUOC_NHAN: 0,
    BI_LOAI: 0,
    DA_RUT: 0,
  };
  for (const app of apps) {
    counts[normalizeApplicationStatus(app.status)] += 1;
  }
  return counts;
}

export function extractJobFilterOptions(
  apps: ApplicationItem[],
): JobFilterOption[] {
  const map = new Map<string, string>();
  for (const app of apps) {
    if (!map.has(app.jobId)) map.set(app.jobId, app.jobTitle);
  }
  return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
}

export function filterAndSortApplications(
  apps: ApplicationItem[],
  state: ApplicationsFilterState,
): ApplicationItem[] {
  const keyword = state.searchQuery.trim().toLowerCase();

  const matched = apps.filter((app) => {
    if (
      state.statusTab !== "ALL" &&
      normalizeApplicationStatus(app.status) !== state.statusTab
    ) {
      return false;
    }
    if (state.activeQuickFilter === "interviews" && !app.todayInterview) {
      return false;
    }
    if (state.jobFilter !== "ALL" && app.jobId !== state.jobFilter) {
      return false;
    }
    if (state.ownerHrId && app.ownerHrId !== state.ownerHrId) {
      return false;
    }
    if (state.aiFilter !== "ALL") {
      const score = app.aiMatchScore;
      if (state.aiFilter === "UNSCORED" && typeof score === "number") return false;
      if (state.aiFilter === "HIGH" && (typeof score !== "number" || score < 80)) return false;
      if (
        state.aiFilter === "MEDIUM" &&
        (typeof score !== "number" || score < 50 || score >= 80)
      ) {
        return false;
      }
      if (state.aiFilter === "LOW" && (typeof score !== "number" || score >= 50)) return false;
    }
    if (
      state.educationFilter !== "ALL" &&
      (app.graduationStatus ?? "CHUA_CAP_NHAT") !== state.educationFilter
    ) {
      return false;
    }
    if (keyword) {
      const haystacks = [
        app.candidateName,
        app.jobTitle,
        app.contactEmail,
        app.educationLabel ?? "",
        ...(app.skills ?? []),
      ];
      if (!haystacks.some((h) => h.toLowerCase().includes(keyword))) {
        return false;
      }
    }
    return true;
  });

  return [...matched].sort((a, b) => {
    if (state.sortBy === "AI_DESC") {
      const diff = (b.aiMatchScore ?? -1) - (a.aiMatchScore ?? -1);
      if (diff !== 0) return diff;
    }
    return new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime();
  });
}
