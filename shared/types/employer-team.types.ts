import type { AccountStatus } from "./index";
import type { EmployerCompanyRole } from "./admin-users.types";

export interface TeamSeatQuota {
  tierLevel: number;
  tierName: string;
  maxSeats: number;
  activeMembers: number;
  pendingInvites: number;
  usedSeats: number;
  canInviteMore: boolean;
}

export type TeamInviteStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export interface TeamInviteItem {
  id: string;
  email: string;
  role: "RECRUITER";
  status: TeamInviteStatus;
  expiresAt: string;
  createdAt: string;
  invitedByName: string;
}

export interface CreateTeamInvitePayload {
  email: string;
}

export interface DeactivateTeamMemberPayload {
  handoverToNtdId?: string;
  reason?: string;
}

export interface UpdateTeamMemberRolePayload {
  vaiTroTrongCongTy: EmployerCompanyRole;
}

export interface AcceptTeamInvitePreviewResponse {
  email: string;
  companyName: string;
  invitedByName: string;
  expiresAt: string;
}

export interface AcceptTeamInvitePayload {
  token: string;
  fullName: string;
  password: string;
  phone?: string;
  title?: string;
}

export interface UpdateRecruiterAccountPayload {
  hoTen: string;
  chucVu?: string;
  soDienThoai?: string;
}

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
  isCorporateEmail?: boolean;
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
  seatQuota?: TeamSeatQuota;
  pendingInvites?: TeamInviteItem[];
}
