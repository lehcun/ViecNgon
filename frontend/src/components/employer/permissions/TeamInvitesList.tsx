"use client";

import React from "react";
import { Clock, Loader2, Mail, Trash2 } from "lucide-react";
import type { TeamInviteItem } from "@viecngon/types";
import { useRevokeTeamInvite } from "@/hooks/employer/useEmployerTeamManagement";

interface TeamInvitesListProps {
  invites: TeamInviteItem[];
}

export function TeamInvitesList({ invites }: TeamInvitesListProps) {
  const { mutate: revokeInvite, isPending, variables } = useRevokeTeamInvite();

  if (invites.length === 0) return null;

  return (
    <div className="bg-surface-card border border-border-default rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-text-primary">
          Lời mời HR đang chờ ({invites.length})
        </h3>
        <span className="text-xs text-text-muted">Hiệu lực 24 giờ</span>
      </div>

      <div className="divide-y divide-border-default rounded-xl border border-border-default bg-surface-page">
        {invites.map((invite) => {
          const isExpired = invite.status === "EXPIRED";
          const isRevokingThis = isPending && variables === invite.id;
          return (
            <div
              key={invite.id}
              className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Mail size={14} className="text-primary shrink-0" />
                  <span className="text-sm font-semibold text-text-primary truncate">
                    {invite.email}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                      isExpired
                        ? "bg-danger-soft text-danger-text border-danger-border"
                        : "bg-warning-light text-warning-text border-warning-border"
                    }`}
                  >
                    {isExpired ? "Hết hạn" : "Chờ xác nhận"}
                  </span>
                </div>
                <p className="text-xs text-text-muted mt-0.5 flex items-center gap-1">
                  <Clock size={12} />
                  <span>
                    Hết hạn:{" "}
                    {new Date(invite.expiresAt).toLocaleString("vi-VN", {
                      hour: "2-digit",
                      minute: "2-digit",
                      day: "2-digit",
                      month: "2-digit",
                    })}{" "}
                    · Mời bởi {invite.invitedByName}
                  </span>
                </p>
              </div>

              {!isExpired && (
                <button
                  type="button"
                  disabled={isRevokingThis}
                  onClick={() => revokeInvite(invite.id)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-danger-border bg-danger-soft hover:bg-danger-light text-danger-text text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {isRevokingThis ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Trash2 size={13} />
                  )}
                  <span>Thu hồi</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
