"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  DeleteNotificationResponse,
  NotificationListResponse,
  UnreadCountResponse,
} from "@viecngon/types";
import { API_BASE_URL as API_BASE } from "@/lib/env";
import { employerNotificationKeys } from "@/queries/queryKeys";

export type EmployerNotificationFilterType = "ALL" | "UNREAD" | "READ";

interface UseEmployerNotificationsOptions {
  filter?: EmployerNotificationFilterType;
  q?: string;
  page?: number;
  limit?: number;
}

function normalizeListResponse(
  raw: Partial<NotificationListResponse> & { items?: unknown[] },
  page: number,
  limit: number,
): NotificationListResponse {
  const list = Array.isArray(raw?.data)
    ? raw.data
    : Array.isArray(raw?.items)
      ? (raw.items as NotificationListResponse["data"])
      : [];
  const unreadCount = typeof raw?.unreadCount === "number" ? raw.unreadCount : 0;
  const readCount = typeof raw?.readCount === "number" ? raw.readCount : 0;
  const allCount =
    typeof raw?.allCount === "number" ? raw.allCount : unreadCount + readCount;

  return {
    data: list,
    total: typeof raw?.total === "number" ? raw.total : list.length,
    allCount,
    unreadCount,
    readCount,
    page: typeof raw?.page === "number" ? raw.page : page,
    limit: typeof raw?.limit === "number" ? raw.limit : limit,
    totalPages: typeof raw?.totalPages === "number" ? raw.totalPages : 1,
  };
}

export function useEmployerNotifications(
  options: UseEmployerNotificationsOptions = {},
) {
  const queryClient = useQueryClient();
  const filter = options.filter ?? "ALL";
  const q = options.q?.trim() || "";
  const page = options.page ?? 1;
  const limit = options.limit ?? 20;

  const listQuery = useQuery<NotificationListResponse>({
    queryKey: employerNotificationKeys.list({ filter, q, page, limit }),
    queryFn: async () => {
      const params = new URLSearchParams({
        filter,
        page: String(page),
        limit: String(limit),
      });
      if (q) params.set("q", q);

      const res = await fetch(`${API_BASE}/notifications?${params}`, {
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Không thể tải danh sách thông báo");
      }
      const raw = await res.json();
      return normalizeListResponse(raw, page, limit);
    },
    placeholderData: keepPreviousData,
    refetchInterval: 30000,
    staleTime: 10000,
  });

  const unreadCountQuery = useQuery<UnreadCountResponse>({
    queryKey: employerNotificationKeys.unreadCount(),
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/notifications/unread-count`, {
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Không thể tải số thông báo chưa đọc");
      }
      const raw = await res.json();
      return { count: typeof raw?.count === "number" ? raw.count : 0 };
    },
    refetchInterval: 30000,
    staleTime: 10000,
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`${API_BASE}/notifications/${id}/read`, {
        method: "PATCH",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Không thể cập nhật trạng thái thông báo");
      return res.json();
    },
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: employerNotificationKeys.all });
      queryClient.setQueriesData<NotificationListResponse>(
        { queryKey: employerNotificationKeys.lists() },
        (old) => {
          if (!old) return old;
          const target = old.data.find((n) => n.id === id);
          if (!target || target.status === "DA_DOC") return old;
          return {
            ...old,
            data: old.data.map((n) =>
              n.id === id ? { ...n, status: "DA_DOC" as const } : n,
            ),
            unreadCount: Math.max(0, old.unreadCount - 1),
            readCount: old.readCount + 1,
          };
        },
      );
      queryClient.setQueryData<UnreadCountResponse>(
        employerNotificationKeys.unreadCount(),
        (old) => (old ? { count: Math.max(0, old.count - 1) } : old),
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: employerNotificationKeys.all,
      });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`${API_BASE}/notifications/read-all`, {
        method: "PATCH",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Không thể đánh dấu tất cả đã đọc");
      return res.json();
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: employerNotificationKeys.all,
      });
    },
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: async (id: string): Promise<DeleteNotificationResponse> => {
      const res = await fetch(`${API_BASE}/notifications/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Không thể xóa thông báo");
      return res.json();
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: employerNotificationKeys.all,
      });
    },
  });

  const deleteReadMutation = useMutation({
    mutationFn: async (): Promise<DeleteNotificationResponse> => {
      const res = await fetch(`${API_BASE}/notifications/read`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Không thể xóa các thông báo đã đọc");
      return res.json();
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: employerNotificationKeys.all,
      });
    },
  });

  const data = listQuery.data;

  return {
    notifications: data?.data ?? [],
    total: data?.total ?? 0,
    allCount: data?.allCount ?? 0,
    unreadCount: unreadCountQuery.data?.count ?? data?.unreadCount ?? 0,
    readCount: data?.readCount ?? 0,
    isLoading: listQuery.isLoading,
    isFetching: listQuery.isFetching,
    isError: listQuery.isError,
    refetch: listQuery.refetch,
    markAsRead: markAsReadMutation.mutate,
    markAllAsRead: markAllAsReadMutation.mutate,
    isMarkingAllRead: markAllAsReadMutation.isPending,
    deleteNotification: deleteNotificationMutation.mutate,
    isDeletingNotification: deleteNotificationMutation.isPending,
    deleteReadNotifications: deleteReadMutation.mutate,
    isDeletingRead: deleteReadMutation.isPending,
  };
}
