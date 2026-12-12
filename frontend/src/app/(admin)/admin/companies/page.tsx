"use client";

import React, { useEffect, useState } from "react";
import { Building2 } from "lucide-react";
import type { CompanyKybStatus } from "@viecngon/types";
import {
  useAdminCompanies,
  useModerateCompanyKyb,
  useModerateCompanyPost,
  useSuspendCompany,
  useUnsuspendCompany,
} from "@/hooks/admin/useAdminCompanies";
import AdminCompaniesTable from "@/components/admin/companies/AdminCompaniesTable";
import AdminCompanyDetailDrawer from "@/components/admin/companies/AdminCompanyDetailDrawer";
import AdminCompanyActionModal, {
  type AdminCompanyModalState,
} from "@/components/admin/companies/AdminCompanyActionModal";

export default function AdminCompaniesPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [kybStatus, setKybStatus] = useState<CompanyKybStatus | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [drawerCompanyId, setDrawerCompanyId] = useState<string | null>(null);
  const [modalState, setModalState] =
    useState<AdminCompanyModalState | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQ(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminCompanies({
      page,
      limit: 12,
      q: debouncedQ || undefined,
      kybStatus,
    });

  const kybMutation = useModerateCompanyKyb();
  const suspendMutation = useSuspendCompany();
  const unsuspendMutation = useUnsuspendCompany();
  const postMutation = useModerateCompanyPost();

  const isMutating =
    kybMutation.isPending ||
    suspendMutation.isPending ||
    unsuspendMutation.isPending ||
    postMutation.isPending;

  const handleConfirmModal = (reason: string) => {
    if (!modalState) return;
    if (modalState.type === "reject_kyb") {
      kybMutation.mutate(
        {
          companyId: modalState.companyId,
          payload: { action: "REJECT", reason },
        },
        { onSuccess: () => setModalState(null) },
      );
      return;
    }
    if (modalState.type === "revoke_kyb") {
      kybMutation.mutate(
        {
          companyId: modalState.companyId,
          payload: { action: "REVOKE", reason },
        },
        { onSuccess: () => setModalState(null) },
      );
      return;
    }
    if (modalState.type === "suspend") {
      suspendMutation.mutate(
        { companyId: modalState.companyId, payload: { reason } },
        { onSuccess: () => setModalState(null) },
      );
      return;
    }
    if (modalState.type === "hide_post") {
      postMutation.mutate(
        {
          companyId: modalState.companyId,
          postId: modalState.postId,
          payload: { action: "HIDE", reason },
        },
        { onSuccess: () => setModalState(null) },
      );
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-primary-light text-primary border border-primary-subtle flex items-center justify-center shrink-0">
          <Building2 size={22} />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">
            Quản lý Doanh nghiệp &amp; Duyệt KYB
          </h1>
          <p className="text-xs sm:text-sm text-text-muted mt-0.5">
            Xác thực MST/GPKD, cấp tick xanh, kiểm duyệt bài viết và đình chỉ
            doanh nghiệp vi phạm.
          </p>
        </div>
      </div>

      <AdminCompaniesTable
        items={data?.items ?? []}
        summary={data?.summary}
        pagination={data?.pagination}
        searchText={searchInput}
        kybStatus={kybStatus}
        isLoading={isLoading}
        isFetching={isFetching}
        isSubmitting={isMutating}
        isError={isError}
        errorMessage={error instanceof Error ? error.message : undefined}
        onSearchChange={(val) => {
          setSearchInput(val);
          setPage(1);
        }}
        onStatusChange={(st) => {
          setKybStatus(st);
          setPage(1);
        }}
        onPageChange={setPage}
        onRetry={() => void refetch()}
        onInspect={(company) => setDrawerCompanyId(company.maCongTy)}
        onApproveKyb={(company) =>
          kybMutation.mutate({
            companyId: company.maCongTy,
            payload: { action: "APPROVE" },
          })
        }
        onOpenSuspend={(company) =>
          setModalState({
            type: "suspend",
            companyId: company.maCongTy,
            companyName: company.tenCongTy,
          })
        }
      />

      <AdminCompanyDetailDrawer
        companyId={drawerCompanyId}
        isSubmitting={isMutating}
        onClose={() => setDrawerCompanyId(null)}
        onApproveKyb={(companyId) =>
          kybMutation.mutate({ companyId, payload: { action: "APPROVE" } })
        }
        onRequestRejectKyb={(companyId, companyName) =>
          setModalState({ type: "reject_kyb", companyId, companyName })
        }
        onRequestRevokeKyb={(companyId, companyName) =>
          setModalState({ type: "revoke_kyb", companyId, companyName })
        }
        onRequestSuspend={(companyId, companyName) =>
          setModalState({ type: "suspend", companyId, companyName })
        }
        onUnsuspend={(companyId) => unsuspendMutation.mutate({ companyId })}
        onRequestHidePost={(companyId, post) =>
          setModalState({
            type: "hide_post",
            companyId,
            postId: post.maBaiViet,
            postTitle: post.tieuDe,
          })
        }
        onShowPost={(companyId, post) =>
          postMutation.mutate({
            companyId,
            postId: post.maBaiViet,
            payload: { action: "SHOW" },
          })
        }
      />

      {modalState && (
        <AdminCompanyActionModal
          key={`${modalState.type}-${modalState.companyId}`}
          modal={modalState}
          isSubmitting={isMutating}
          onClose={() => setModalState(null)}
          onConfirm={handleConfirmModal}
        />
      )}
    </div>
  );
}
