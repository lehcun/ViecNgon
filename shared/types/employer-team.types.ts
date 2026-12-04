import type { AccountStatus } from "./index";
import type { EmployerCompanyRole } from "./admin-users.types";

export interface CompanyTeamMemberWorkload {
  maNTD: string;
  maTaiKhoan: string;
  hoTen: string;
  email: string;
  sdt: string | null;
  chucVu: string | null;
  vaiTroTrongCongTy: EmployerCompanyRole;
  accountStatus: AccountStatus;
  isCurrentUser: boolean;
  activeJobsCount: number;
  totalJobsCount: number;
  unreviewedApplicationsCount: number;
  totalApplicationsCount: number;
  todayInterviewsCount: number;
}

export interface CompanyTeamSummary {
  totalMembers: number;
  activeMembers: number;
  ownersCount: number;
  totalActiveJobs: number;
  totalUnreviewedApplications: number;
  totalTodayInterviews: number;
}

export interface CompanyTeamOverviewResponse {
  companyName: string;
  summary: CompanyTeamSummary;
  members: CompanyTeamMemberWorkload[];
}
