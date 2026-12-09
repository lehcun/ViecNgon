/**
 * =====================================================================
 * ADMIN COMPANIES & KYB SHARED TYPES
 * ---------------------------------------------------------------------
 * ⚠️ QUY TẮC MONOREPO:
 * CHỈ CHỨA `type` và `interface` — tuyệt đối KHÔNG export enum, const hay hàm.
 * =====================================================================
 */

import type { CompanyKybStatus } from './index';

export type CompanyPostStatus = 'HIEN_THI' | 'DA_AN';

export interface AdminCompanyQueryParams {
  page?: number;
  limit?: number;
  q?: string;
  kybStatus?: CompanyKybStatus | 'ALL';
}

export interface AdminCompanySummary {
  all: number;
  pending: number;
  verified: number;
  rejected: number;
  suspended: number;
}

export interface AdminCompanyItem {
  maCongTy: string;
  tenCongTy: string;
  tenPhapLy: string | null;
  slug: string;
  logoUrl: string | null;
  maSoThue: string | null;
  giayPhepKdUrl: string | null;
  trangThaiXacThuc: CompanyKybStatus;
  lyDoTuChoiKyb: string | null;
  lyDoDinhChi: string | null;
  ngayXacThuc: string | null;
  ngayDinhChi: string | null;
  ngayTao: string;
  ownerEmail: string | null;
  ownerName: string | null;
  hrCount: number;
  activeJobsCount: number;
  postsCount: number;
}

export interface AdminCompanyListResponse {
  items: AdminCompanyItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: AdminCompanySummary;
}

export interface AdminCompanyPostItem {
  maBaiViet: string;
  tieuDe: string;
  anhBiaUrl: string | null;
  noiDung: string;
  ngayDang: string;
  trangThai: CompanyPostStatus;
  lyDoAn: string | null;
}

export interface AdminCompanyDetailResponse extends AdminCompanyItem {
  website: string | null;
  thanhPho: string | null;
  diaChi: string | null;
  moHinhCongTy: string | null;
  quyMo: string | null;
  baiViets: AdminCompanyPostItem[];
}

export interface AdminCompanyKybActionPayload {
  action: 'APPROVE' | 'REJECT' | 'REVOKE';
  reason?: string;
}

export interface AdminCompanySuspendPayload {
  reason: string;
}

export interface AdminCompanyUnsuspendPayload {
  restoreStatus?: 'DA_XAC_THUC' | 'CHO_XAC_THUC';
}

export interface AdminCompanyPostModeratePayload {
  action: 'HIDE' | 'SHOW';
  reason?: string;
}

export interface AdminCompanyActionResponse {
  message: string;
  company: AdminCompanyItem;
}

export interface AdminCompanyPostActionResponse {
  message: string;
  post: AdminCompanyPostItem;
}
