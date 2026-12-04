import type { EmployerCompanyRole } from "./admin-users.types";
import type { EmployerScope } from "./employer-job.types";

export type DashboardChartRange = "7d" | "30d";

export interface DashboardDailyTrendPoint {
  date: string; // YYYY-MM-DD
  label: string; // "T2".."CN" (7d) hoặc "dd/MM" (30d)
  applications: number;
}

export interface DashboardFunnelSummary {
  newApplications: number;
  reviewed: number;
  interview: number;
  hired: number;
}

export interface DashboardActionQueue {
  unreviewedApplicationsCount: number;
  highMatchUnreviewedCount: number;
  todayInterviewsCount: number;
  todayInterviewTimes: string[];
  hasOnlineInterviewToday: boolean;
  expiringJobsCount: number;
  nearestExpiringJob: {
    id: string;
    title: string;
    daysLeft: number;
  } | null;
}

export interface DashboardRecentJobItem {
  id: string;
  title: string;
  slug: string;
  status: string;
  applicationsCount: number;
  highMatchCount: number;
  isVip: boolean;
  adLabel: string | null;
  postedAt: string;
}

export interface DashboardRecentApplicantItem {
  applicationId: string;
  candidateId: string;
  candidateName: string;
  avatarUrl: string | null;
  jobTitle: string;
  aiMatchScore: number | null;
  appliedAt: string;
  status: string;
}

export interface EmployerDashboardOverviewResponse {
  role: EmployerCompanyRole;
  effectiveScope: EmployerScope;
  canSwitchScope: boolean;
  companyName: string;
  recruiterName: string;
  range: DashboardChartRange;
  kpis: {
    totalJobs: { count: number; changeThisMonth: number };
    activeJobs: { count: number };
    pendingJobs: { count: number; avgReviewTimeText: string };
    totalApplications: { count: number; percentChangeThisWeek: number };
  };
  trend: DashboardDailyTrendPoint[];
  funnel: DashboardFunnelSummary;
  actionQueue: DashboardActionQueue;
  recentJobs: DashboardRecentJobItem[];
  recentApplicants: DashboardRecentApplicantItem[];
}
