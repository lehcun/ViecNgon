"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Bell, CheckCheck, Loader2, Search, Trash2 } from "lucide-react";
import type {
  EmployerNotificationCategory,
  NotificationItemResponse,
} from "@viecngon/types";
import {
  useEmployerNotifications,
  type EmployerNotificationFilterType,
} from "@/hooks/recruiter/useEmployerNotifications";
import {
  classifyEmployerNotification,
  DATE_GROUP_LABELS,
  getVnDateGroup,
  type VnDateGroupKey,
} from "@/lib/employer-notifications";
import { EmployerNotificationsSkeleton } from "@/components/employer/notifications/EmployerNotificationsSkeleton";
import { EmployerNotificationRow } from "@/components/employer/notifications/EmployerNotificationRow";
import { EmployerNotificationSidebar } from "@/components/employer/notifications/EmployerNotificationSidebar";
import { EmployerNotificationsEmpty } from "@/components/employer/notifications/EmployerNotificationsEmpty";
import { ErrorState } from "@/components/ui/StateViews";

type CategoryFilter = "ALL" | EmployerNotificationCategory | "PERMISSION_SYSTEM";

const CATEGORY_CHIPS: Array<{ key: CategoryFilter; label: string }> = [
  { key: "ALL", label: "Tất cả" },
  { key: "CANDIDATE", label: "Ứng viên" },
  { key: "JOB", label: "Tin tuyển dụng" },
  { key: "INTERVIEW", label: "Phỏng vấn" },
  { key: "CAMPAIGN", label: "Chiến dịch & Gói" },
  { key: "PERMISSION", label: "Phân quyền" },
];

export default function EmployerNotificationsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] =
    useState<EmployerNotificationFilterType>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [limit, setLimit] = useState(15);

  const {
    notifications, total, allCount, unreadCount, readCount,
    isLoading, isFetching, isError, refetch,
    markAsRead, markAllAsRead, isMarkingAllRead,
    deleteNotification, deleteReadNotifications, isDeletingRead,
  } = useEmployerNotifications({ filter: activeTab, q: searchQuery, page: 1, limit });

  const unreadSummary = useMemo(() => {
    const counts = { CANDIDATE: 0, INTERVIEW: 0, JOB: 0, PERMISSION_AND_CAMPAIGN: 0 };
    for (const item of notifications) {
      if (item.status !== "CHUA_DOC") continue;
      const cat = classifyEmployerNotification(item);
      if (cat === "CANDIDATE") counts.CANDIDATE += 1;
      else if (cat === "INTERVIEW") counts.INTERVIEW += 1;
      else if (cat === "JOB") counts.JOB += 1;
      else counts.PERMISSION_AND_CAMPAIGN += 1;
    }
    return counts;
  }, [notifications]);

  const filteredList = useMemo(() => {
    if (categoryFilter === "ALL") return notifications;
    return notifications.filter((item) => {
      const cat = classifyEmployerNotification(item);
      if (categoryFilter === "PERMISSION_SYSTEM") {
        return cat === "PERMISSION" || cat === "CAMPAIGN" || cat === "SYSTEM";
      }
      return cat === categoryFilter;
    });
  }, [notifications, categoryFilter]);

  const groupedSections = useMemo(() => {
    const groups: Record<VnDateGroupKey, NotificationItemResponse[]> = {
      TODAY: [], YESTERDAY: [], EARLIER: [],
    };
    for (const item of filteredList) groups[getVnDateGroup(item.createdAt)].push(item);
    return (["TODAY", "YESTERDAY", "EARLIER"] as const)
      .filter((k) => groups[k].length > 0)
      .map((k) => ({ key: k, label: DATE_GROUP_LABELS[k], items: groups[k] }));
  }, [filteredList]);

  if (isLoading && notifications.length === 0) return <EmployerNotificationsSkeleton />;

  if (isError && notifications.length === 0) {
    return (
      <div className="max-w-7xl mx-auto p-6 md:p-8">
        <ErrorState
          message="Không thể tải danh sách thông báo nhà tuyển dụng. Vui lòng thử lại."
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const handleMarkAll = () => {
    if (unreadCount === 0) return;
    markAllAsRead(undefined, {
      onSuccess: () => toast.success("Đã đánh dấu tất cả thông báo là đã đọc"),
      onError: () => toast.error("Có lỗi xảy ra, vui lòng thử lại"),
    });
  };

  const handleDeleteOne = (id: string) => {
    deleteNotification(id, {
      onSuccess: () => toast.success("Đã xóa thông báo"),
      onError: () => toast.error("Không thể xóa thông báo"),
    });
  };

  const handleDeleteAllRead = () => {
    deleteReadNotifications(undefined, {
      onSuccess: (res) => toast.success(`Đã dọn ${res.deletedCount} thông báo đã đọc`),
      onError: () => toast.error("Không thể xóa các thông báo đã đọc"),
    });
  };

  const handleNavigate = (item: NotificationItemResponse, href: string) => {
    if (item.status === "CHUA_DOC") markAsRead(item.id);
    router.push(href);
  };

  const tabs: Array<{ id: EmployerNotificationFilterType; label: string; count: number }> = [
    { id: "ALL", label: "Tất cả", count: allCount },
    { id: "UNREAD", label: "Chưa đọc", count: unreadCount },
    { id: "READ", label: "Đã đọc", count: readCount },
  ];

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-light text-primary border border-primary-subtle flex items-center justify-center shrink-0 mt-0.5">
            <Bell size={20} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-text-primary tracking-tight">Thông báo</h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-light text-primary border border-primary-subtle tabular-nums">
                {unreadCount} chưa đọc
              </span>
            </div>
            <p className="text-sm text-text-muted mt-1">
              Cập nhật tức thì về hồ sơ ứng tuyển, kiểm duyệt tin, lịch phỏng vấn và chiến dịch.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleMarkAll}
          disabled={isMarkingAllRead || unreadCount === 0}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs font-semibold bg-surface-card border border-border-default text-text-primary hover:bg-surface-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer self-start sm:self-auto"
        >
          {isMarkingAllRead ? (
            <Loader2 size={14} className="animate-spin text-primary" />
          ) : (
            <CheckCheck size={15} className="text-primary" />
          )}
          <span>Đánh dấu tất cả đã đọc</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-surface-card border border-border-default rounded-xl shadow-xs overflow-hidden">
          <div className="px-4 sm:px-5 pt-2 border-b border-border-default flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`pb-3 pt-2 text-sm flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? "border-primary text-primary font-bold"
                        : "border-transparent text-text-secondary hover:text-text-primary font-medium"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded-full tabular-nums ${
                        active ? "bg-primary-light text-primary font-bold" : "bg-surface-muted text-text-muted font-semibold"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 pb-2.5">
              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm trong thông báo..."
                  className="h-8 w-44 sm:w-48 pl-8 pr-2.5 text-xs bg-surface-page border border-border-default rounded-lg outline-none focus:border-primary text-text-primary placeholder:text-text-placeholder"
                />
              </div>

              <select
                aria-label="Lọc theo danh mục"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
                className="h-8 px-2.5 text-xs font-medium bg-surface-page border border-border-default rounded-lg outline-none focus:border-primary text-text-primary cursor-pointer"
              >
                <option value="ALL">Tất cả danh mục</option>
                <option value="CANDIDATE">Ứng viên</option>
                <option value="JOB">Tin tuyển dụng</option>
                <option value="INTERVIEW">Phỏng vấn</option>
                <option value="CAMPAIGN">Chiến dịch &amp; Gói</option>
                <option value="PERMISSION">Phân quyền</option>
              </select>

              {activeTab === "READ" && readCount > 0 && (
                <button
                  type="button"
                  onClick={handleDeleteAllRead}
                  disabled={isDeletingRead}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold text-danger-text bg-danger-soft hover:bg-danger-light border border-danger-border transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Trash2 size={12} />
                  <span>Xóa tin đã đọc</span>
                </button>
              )}
            </div>
          </div>

          <div className="px-4 sm:px-5 py-2.5 bg-surface-page/70 border-b border-border-default flex items-center gap-2 overflow-x-auto no-scrollbar">
            {CATEGORY_CHIPS.map((chip) => {
              const active = categoryFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setCategoryFilter(chip.key)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                    active
                      ? "bg-primary-dark text-white border-primary-dark"
                      : "bg-surface-card text-text-secondary border-border-default hover:border-border-strong"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          {filteredList.length === 0 ? (
            <EmployerNotificationsEmpty
              isEmptyUnread={activeTab === "UNREAD"}
              onReset={() => {
                setActiveTab("ALL");
                setCategoryFilter("ALL");
                setSearchQuery("");
              }}
            />
          ) : (
            <div>
              {groupedSections.map((section) => (
                <div key={section.key}>
                  <div className="px-5 py-2 bg-surface-page border-y first:border-t-0 border-border-default text-[11px] font-bold tracking-wider text-text-muted uppercase">
                    {section.label}
                  </div>
                  <div className="divide-y divide-border-default">
                    {section.items.map((item) => (
                      <EmployerNotificationRow
                        key={item.id}
                        item={item}
                        onNavigate={handleNavigate}
                        onMarkAsRead={(id) => markAsRead(id)}
                        onDelete={handleDeleteOne}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="px-5 py-3.5 border-t border-border-default bg-surface-page/50 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-text-muted tabular-nums">
              Hiển thị {filteredList.length} trên {total} thông báo
            </span>
            {notifications.length < total && (
              <button
                type="button"
                onClick={() => setLimit((prev) => prev + 10)}
                disabled={isFetching}
                className="h-8 px-3.5 rounded-lg text-xs font-semibold bg-surface-card border border-border-default text-text-primary hover:bg-surface-muted transition-colors cursor-pointer disabled:opacity-50"
              >
                {isFetching ? "Đang tải..." : "Tải thêm thông báo"}
              </button>
            )}
          </div>
        </div>

        <EmployerNotificationSidebar
          unreadSummary={unreadSummary}
          onSelectSummaryCategory={(cat) => {
            setActiveTab("UNREAD");
            setCategoryFilter(cat);
          }}
        />
      </div>
    </div>
  );
}
