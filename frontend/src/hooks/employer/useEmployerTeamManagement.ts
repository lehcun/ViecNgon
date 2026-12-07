"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  CreateTeamInvitePayload,
  DeactivateTeamMemberPayload,
  TeamInviteItem,
  UpdateTeamMemberRolePayload,
} from "@viecngon/types";
import toast from "react-hot-toast";
import { recruiterKeys } from "@/queries/queryKeys";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function callTeamApi<T>(
  endpoint: string,
  options: RequestInit,
  fallbackError: string,
): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    credentials: "include",
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const raw = err?.message;
    throw new Error(
      Array.isArray(raw) ? raw[0] : typeof raw === "string" ? raw : fallbackError,
    );
  }
  return response.json();
}

export function useCreateTeamInvite() {
  const queryClient = useQueryClient();
  return useMutation<TeamInviteItem, Error, CreateTeamInvitePayload>({
    mutationFn: (payload) =>
      callTeamApi<TeamInviteItem>(
        "/recruiter/team/invites",
        { method: "POST", body: JSON.stringify(payload) },
        "Không thể gửi lời mời HR.",
      ),
    onSuccess: (invite) => {
      toast.success(`Đã gửi lời mời HR tới ${invite.email} (hiệu lực 24h).`);
      void queryClient.invalidateQueries({ queryKey: recruiterKeys.teamOverview() });
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useRevokeTeamInvite() {
  const queryClient = useQueryClient();
  return useMutation<{ message: string }, Error, string>({
    mutationFn: (inviteId) =>
      callTeamApi<{ message: string }>(
        `/recruiter/team/invites/${inviteId}`,
        { method: "DELETE" },
        "Không thể thu hồi lời mời.",
      ),
    onSuccess: (data) => {
      toast.success(data.message);
      void queryClient.invalidateQueries({ queryKey: recruiterKeys.teamOverview() });
      void queryClient.invalidateQueries({ queryKey: recruiterKeys.profile() });
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useDeactivateTeamMember() {
  const queryClient = useQueryClient();
  return useMutation<
    { message: string; transferredJobsCount: number },
    Error,
    { memberId: string; payload: DeactivateTeamMemberPayload }
  >({
    mutationFn: ({ memberId, payload }) =>
      callTeamApi<{ message: string; transferredJobsCount: number }>(
        `/recruiter/team/${memberId}/deactivate`,
        { method: "POST", body: JSON.stringify(payload) },
        "Không thể vô hiệu hóa tài khoản HR.",
      ),
    onSuccess: (data) => {
      toast.success(data.message);
      void queryClient.invalidateQueries({ queryKey: recruiterKeys.teamOverview() });
      void queryClient.invalidateQueries({ queryKey: recruiterKeys.profile() });
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useReactivateTeamMember() {
  const queryClient = useQueryClient();
  return useMutation<{ message: string }, Error, string>({
    mutationFn: (memberId) =>
      callTeamApi<{ message: string }>(
        `/recruiter/team/${memberId}/reactivate`,
        { method: "POST" },
        "Không thể kích hoạt lại tài khoản HR.",
      ),
    onSuccess: (data) => {
      toast.success(data.message);
      void queryClient.invalidateQueries({ queryKey: recruiterKeys.teamOverview() });
      void queryClient.invalidateQueries({ queryKey: recruiterKeys.profile() });
    },
    onError: (err) => toast.error(err.message),
  });
}

export function useUpdateTeamMemberRole() {
  const queryClient = useQueryClient();
  return useMutation<
    { message: string },
    Error,
    { memberId: string; payload: UpdateTeamMemberRolePayload }
  >({
    mutationFn: ({ memberId, payload }) =>
      callTeamApi<{ message: string }>(
        `/recruiter/team/${memberId}/role`,
        { method: "PATCH", body: JSON.stringify(payload) },
        "Không thể cập nhật vai trò nhân sự.",
      ),
    onSuccess: (data) => {
      toast.success(data.message);
      void queryClient.invalidateQueries({ queryKey: recruiterKeys.teamOverview() });
      void queryClient.invalidateQueries({ queryKey: recruiterKeys.profile() });
    },
    onError: (err) => toast.error(err.message),
  });
}
