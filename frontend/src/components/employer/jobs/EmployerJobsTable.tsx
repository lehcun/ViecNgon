"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRightLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  MapPin,
  Pencil,
  RotateCcw,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { formatDateVN } from "@/lib/formatters";
import type { EmployerJobListItem } from "@viecngon/types";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface EmployerJobsTableProps {
  jobList: EmployerJobListItem[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
  isOwner?: boolean;
  showOwnerBadge?: boolean;
  onPageChange: (page: number) => void;
  onToggleVisibility: (jobId: string) => void;
  onOpenRepostModal: (job: EmployerJobListItem) => void;
  onOpenDeleteModal: (job: EmployerJobListItem) => void;
  onOpenReassignModal?: (job: EmployerJobListItem) => void;
}

export default function EmployerJobsTable({
  jobList,
  currentPage,
  totalPages,
  totalCount,
  isOwner = false,
  showOwnerBadge = false,
  onPageChange,
  onToggleVisibility,
  onOpenRepostModal,
  onOpenDeleteModal,
  onOpenReassignModal,
}: EmployerJobsTableProps) {
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-220">
          <thead>
            <tr className="bg-surface-subtle/80 border-b border-border-default text-text-muted text-[11px] font-bold uppercase tracking-wider">
              <th className="py-3.5 px-5">Vị trí tuyển dụng</th>
              <th className="py-3.5 px-4">Thời gian &amp; Hạn nộp</th>
              <th className="py-3.5 px-4 text-center">Hồ sơ ứng tuyển</th>
              <th className="py-3.5 px-4 text-center">Trạng thái</th>
              <th className="py-3.5 px-5 text-right">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle text-xs">
            {jobList.map((job) => {
              const isApproved =
                job.status === "DA_DUYET" || job.status === "Đang tuyển";
              const isPending =
                job.status === "CHO_DUYET" || job.status === "Chờ duyệt";
              const isExpired = job.isExpired || job.status === "HET_HAN";
              const isHidden =
                job.status === "DA_AN" || job.status === "Đã ẩn";
              const isReadOnly = job.isOwnedByCurrentHr === false;

              return (
                <tr
                  key={job.id}
                  className="hover:bg-surface-subtle/60 transition-colors group"
                >
                  <td className="py-4 px-5 align-top">
                    <div className="flex flex-col gap-1.5 max-w-sm">
                      <Link
                        href={`/jobs/${job.slug}`}
                        target="_blank"
                        className="text-sm font-bold text-text-main hover:text-primary transition-colors line-clamp-2 leading-snug inline-flex items-center gap-1"
                      >
                        <span>{job.title}</span>
                        <ExternalLink
                          size={12}
                          className="opacity-0 group-hover:opacity-70 transition-opacity shrink-0"
                        />
                      </Link>

                      <div className="flex flex-wrap items-center gap-2 text-text-muted text-[11px]">
                        <span className="flex items-center gap-1">
                          <MapPin size={12} />
                          {job.branch?.city || job.city || "Toàn quốc"}
                        </span>
                        <span>•</span>
                        <span className="font-semibold text-success-text">
                          {job.salaryDisplay}
                        </span>
                        <span>•</span>
                        <span>{job.jobType}</span>
                      </div>

                      {showOwnerBadge && job.ownerHrName && (
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              isReadOnly
                                ? "bg-info-light text-info-text"
                                : "bg-primary-light text-primary"
                            }`}
                          >
                            <UserCheck size={11} />
                            Phụ trách:{" "}
                            {isReadOnly ? job.ownerHrName : "Tôi"}
                          </span>
                        </div>
                      )}

                      {job.skills && job.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-0.5">
                          {job.skills.slice(0, 4).map((s) => (
                            <span
                              key={s.id}
                              className="bg-surface-subtle text-text-secondary text-[10px] font-medium px-2 py-0.5 rounded-full border border-border-subtle"
                            >
                              {s.name}
                            </span>
                          ))}
                          {job.skills.length > 4 && (
                            <span className="text-[10px] text-text-muted font-medium px-1">
                              +{job.skills.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </td>

                  <td className="py-4 px-4 align-top text-text-secondary">
                    <div className="flex flex-col gap-1 leading-snug">
                      <span className="text-[11px] text-text-muted">
                        Đăng: {formatDateVN(job.postedAt)}
                      </span>
                      <span
                        className={`font-semibold flex items-center gap-1 ${
                          isExpired ? "text-danger-text" : "text-text-main"
                        }`}
                      >
                        <Calendar size={13} />
                        Hạn:{" "}
                        {job.deadline
                          ? formatDateVN(job.deadline)
                          : "Không giới hạn"}
                      </span>
                    </div>
                  </td>

                  <td className="py-4 px-4 align-top text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Link
                        href={`/applications?jobId=${job.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-primary-light hover:bg-primary/15 text-primary font-semibold rounded-lg transition-colors"
                        title="Xem danh sách ứng viên đã nộp"
                      >
                        <Users size={13} />
                        <span>{job.applicationsCount} CV</span>
                      </Link>
                      <span className="text-[11px] text-text-muted flex items-center gap-1">
                        <Eye size={12} /> {job.views} lượt xem
                      </span>
                    </div>
                  </td>

                  <td className="py-4 px-4 align-top text-center">
                    <StatusBadge
                      type="job"
                      status={
                        isExpired
                          ? "HET_HAN"
                          : isApproved
                            ? "ACTIVE"
                            : isPending
                              ? "CHO_DUYET"
                              : isHidden
                                ? "TAM_DUNG"
                                : job.status
                      }
                    />
                  </td>

                  <td className="py-4 px-5 align-top text-right">
                    {isReadOnly ? (
                      <div className="flex items-center justify-end gap-2">
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-subtle text-text-muted text-[11px] font-semibold border border-border-default"
                          title={`Tin này đang do ${job.ownerHrName || "HR khác"} phụ trách`}
                        >
                          <Lock size={12} />
                          Chỉ đọc
                        </span>
                        {isOwner && onOpenReassignModal && (
                          <button
                            type="button"
                            onClick={() => onOpenReassignModal(job)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary-light hover:bg-primary/15 text-primary text-[11px] font-semibold transition-colors cursor-pointer"
                            title="Chuyển người phụ trách tin này"
                          >
                            <ArrowRightLeft size={13} />
                            <span>Bàn giao</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-1.5">
                        {job.hiddenByAdmin && (
                          <span
                            className="px-2 py-1 rounded-md bg-danger-soft text-danger-text border border-danger-border text-[10px] font-semibold"
                            title="Tin bị Quản trị viên ẩn do vi phạm chính sách"
                          >
                            Admin đã ẩn
                          </span>
                        )}

                        {(isExpired || isHidden) && !job.hiddenByAdmin && (
                          <button
                            type="button"
                            onClick={() => onOpenRepostModal(job)}
                            className="px-2.5 py-1.5 rounded-lg bg-success hover:bg-success/90 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Gia hạn hoặc đăng lại tin này"
                          >
                            <RotateCcw size={13} />
                            <span>Đăng lại</span>
                          </button>
                        )}

                        {isOwner && onOpenReassignModal && (
                          <button
                            type="button"
                            onClick={() => onOpenReassignModal(job)}
                            className="p-1.5 text-text-muted hover:text-primary hover:bg-primary-light rounded-lg transition-colors cursor-pointer"
                            title="Chuyển người phụ trách"
                          >
                            <ArrowRightLeft size={15} />
                          </button>
                        )}

                        <Link
                          href={`/employer-jobs/${job.id}/edit`}
                          className="p-1.5 text-text-muted hover:text-primary hover:bg-primary-light rounded-lg transition-colors"
                          title="Chỉnh sửa tin tuyển dụng"
                        >
                          <Pencil size={15} />
                        </Link>

                        {(isApproved || isHidden) && !job.hiddenByAdmin && (
                          <button
                            type="button"
                            onClick={() => onToggleVisibility(job.id)}
                            className="p-1.5 text-text-muted hover:text-text-main hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer"
                            title={
                              isHidden ? "Hiện lại tin" : "Tạm dừng hiển thị"
                            }
                          >
                            {isHidden ? <Eye size={15} /> : <EyeOff size={15} />}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onOpenDeleteModal(job)}
                          className="p-1.5 text-text-subtle hover:text-danger-text hover:bg-danger-soft rounded-lg transition-colors cursor-pointer"
                          title="Xóa tin tuyển dụng"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 bg-surface-subtle/60 border-t border-border-subtle gap-4">
        <div className="text-xs text-text-muted">
          Trang <strong className="text-text-main">{currentPage}</strong> /{" "}
          {totalPages} • Tổng cộng{" "}
          <strong className="text-text-main">{totalCount}</strong> tin tuyển dụng
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            className="w-8 h-8 rounded-lg flex items-center justify-center border border-border-default bg-surface-card text-text-secondary hover:bg-surface-subtle transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter(
              (p) =>
                p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1,
            )
            .map((p, idx, arr) => {
              const showEllipsisBefore = idx > 0 && p - arr[idx - 1] > 1;
              return (
                <React.Fragment key={p}>
                  {showEllipsisBefore && (
                    <span className="px-1 text-text-subtle">...</span>
                  )}
                  <button
                    type="button"
                    onClick={() => onPageChange(p)}
                    className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      currentPage === p
                        ? "bg-primary text-white"
                        : "bg-surface-card border border-border-default text-text-main hover:bg-surface-subtle"
                    }`}
                  >
                    {p}
                  </button>
                </React.Fragment>
              );
            })}

          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="w-8 h-8 rounded-lg flex items-center justify-center border border-border-default bg-surface-card text-text-secondary hover:bg-surface-subtle transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </>
  );
}
