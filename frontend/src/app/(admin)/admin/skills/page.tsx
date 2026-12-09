"use client";

import React, { useEffect, useState } from "react";
import type {
  AdminSkillItem,
  AdminSkillSortBy,
  AdminSkillStatusFilter,
  AdminSkillUsageFilter,
} from "@viecngon/types";
import {
  useAddAdminSkillAlias,
  useAdminSkills,
  useApproveAdminSkill,
  useCreateAdminSkill,
  useDeleteAdminSkill,
  useMergeAdminSkill,
  useRemoveAdminSkillAlias,
  useUpdateAdminSkill,
} from "@/hooks/admin/useAdminSkills";
import AdminSkillsTable from "@/components/admin/skills/AdminSkillsTable";
import AdminSkillModal, {
  type AdminSkillModalMode,
} from "@/components/admin/skills/AdminSkillModal";

export default function AdminSkillsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [usageFilter, setUsageFilter] = useState<AdminSkillUsageFilter>("ALL");
  const [statusFilter, setStatusFilter] =
    useState<AdminSkillStatusFilter>("ALL");
  const [sortBy, setSortBy] = useState<AdminSkillSortBy>("tenKyNang");
  const [page, setPage] = useState(1);

  const [modalState, setModalState] = useState<{
    mode: AdminSkillModalMode;
    skill: AdminSkillItem | null;
  } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(searchInput.trim()),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const sortOrder = sortBy === "tenKyNang" ? "asc" : "desc";

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminSkills({
      q: debouncedSearch || undefined,
      usage: usageFilter,
      status: statusFilter,
      page,
      limit: 15,
      sortBy,
      sortOrder,
    });

  // Danh sách đầy đủ phục vụ dropdown chọn kỹ năng đích trong Modal Gộp
  const allSkillsQuery = useAdminSkills({
    limit: 100,
    sortBy: "tenKyNang",
    sortOrder: "asc",
  });

  const createMutation = useCreateAdminSkill();
  const updateMutation = useUpdateAdminSkill();
  const mergeMutation = useMergeAdminSkill();
  const deleteMutation = useDeleteAdminSkill();
  const approveMutation = useApproveAdminSkill();
  const addAliasMutation = useAddAdminSkillAlias();
  const removeAliasMutation = useRemoveAdminSkillAlias();

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setUsageFilter("ALL");
    setStatusFilter("ALL");
    setSortBy("tenKyNang");
    setPage(1);
  };

  return (
    <div className="pb-8">
      <AdminSkillsTable
        items={data?.items ?? []}
        pagination={data?.pagination}
        summary={data?.summary}
        searchText={searchInput}
        usageFilter={usageFilter}
        statusFilter={statusFilter}
        sortBy={sortBy}
        isLoading={isLoading}
        isFetching={isFetching}
        isApproving={approveMutation.isPending}
        isError={isError}
        errorMessage={error instanceof Error ? error.message : undefined}
        onSearchChange={(val) => {
          setSearchInput(val);
          setPage(1);
        }}
        onUsageFilterChange={(val) => {
          setUsageFilter(val);
          setPage(1);
        }}
        onStatusFilterChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        onSortByChange={(val) => {
          setSortBy(val);
          setPage(1);
        }}
        onResetFilters={handleResetFilters}
        onPageChange={setPage}
        onRetry={() => refetch()}
        onApprove={(skill) => approveMutation.mutate(skill.maKyNang)}
        onRequestCreate={() => setModalState({ mode: "create", skill: null })}
        onRequestEdit={(skill) => setModalState({ mode: "edit", skill })}
        onRequestMerge={(skill) => setModalState({ mode: "merge", skill })}
        onRequestDelete={(skill) => setModalState({ mode: "delete", skill })}
      />

      {modalState && (
        <AdminSkillModal
          key={`${modalState.mode}-${modalState.skill?.maKyNang ?? "new"}`}
          mode={modalState.mode}
          skill={
            modalState.skill
              ? (data?.items.find(
                  (i) => i.maKyNang === modalState.skill?.maKyNang,
                ) ?? modalState.skill)
              : null
          }
          allSkills={allSkillsQuery.data?.items ?? data?.items ?? []}
          isSubmitting={
            createMutation.isPending ||
            updateMutation.isPending ||
            mergeMutation.isPending ||
            deleteMutation.isPending ||
            addAliasMutation.isPending ||
            removeAliasMutation.isPending
          }
          onClose={() => setModalState(null)}
          onAddAlias={(skillId, tenAlias) =>
            addAliasMutation.mutate({ skillId, payload: { tenAlias } })
          }
          onRemoveAlias={(skillId, aliasId) =>
            removeAliasMutation.mutate({ skillId, aliasId })
          }
          onConfirmCreate={(tenKyNang) =>
            createMutation.mutate(
              { tenKyNang },
              { onSuccess: () => setModalState(null) },
            )
          }
          onConfirmEdit={(tenKyNang) => {
            if (!modalState.skill) return;
            updateMutation.mutate(
              { skillId: modalState.skill.maKyNang, payload: { tenKyNang } },
              { onSuccess: () => setModalState(null) },
            );
          }}
          onConfirmMerge={(targetSkillId) => {
            if (!modalState.skill) return;
            mergeMutation.mutate(
              {
                sourceSkillId: modalState.skill.maKyNang,
                payload: { targetSkillId },
              },
              { onSuccess: () => setModalState(null) },
            );
          }}
          onConfirmDelete={() => {
            if (!modalState.skill) return;
            deleteMutation.mutate(modalState.skill.maKyNang, {
              onSuccess: () => setModalState(null),
            });
          }}
        />
      )}
    </div>
  );
}
