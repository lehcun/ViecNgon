"use client";

import React from "react";
import { Heart, Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  useSavedJobIds,
  useToggleSaveJob,
} from "@/hooks/candidate/useSavedJobs";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";

interface SaveJobButtonProps {
  jobId: string;
  size?: "sm" | "md";
  className?: string;
}

export function SaveJobButton({
  jobId,
  size = "sm",
  className,
}: SaveJobButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, user } = useAuthStore();
  const { data: savedIds } = useSavedJobIds();
  const { mutate: toggleSave, isPending, variables } = useToggleSaveJob();

  if (isAuthenticated && user?.role && user.role !== "UNGVIEN") {
    return null;
  }

  const isSaved = Boolean(savedIds?.includes(jobId));
  const isTogglingThis = isPending && variables === jobId;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      toast("Vui lòng đăng nhập tài khoản Ứng viên để lưu việc làm.", {
        icon: "🔐",
      });
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname || "/jobs")}`);
      return;
    }

    if (user?.role !== "UNGVIEN") {
      toast("Tính năng Lưu việc làm chỉ dành cho tài khoản Ứng viên.");
      return;
    }

    toggleSave(jobId);
  };

  return (
    <button
      type="button"
      disabled={isTogglingThis}
      onClick={handleClick}
      aria-label={isSaved ? "Bỏ lưu việc làm" : "Lưu việc làm"}
      title={isSaved ? "Bỏ lưu việc làm" : "Lưu việc làm"}
      className={cn(
        "inline-flex items-center justify-center border transition-all cursor-pointer disabled:opacity-60",
        size === "md" ? "p-3.5 rounded-xl" : "w-8 h-8 rounded-lg",
        isSaved
          ? "border-rose-400 bg-rose-50 text-rose-500"
          : "border-border-default bg-surface-card text-text-placeholder hover:border-rose-300 hover:text-rose-500",
        className,
      )}
    >
      {isTogglingThis ? (
        <Loader2 size={size === "md" ? 20 : 15} className="animate-spin" />
      ) : (
        <Heart
          size={size === "md" ? 20 : 16}
          fill={isSaved ? "currentColor" : "none"}
        />
      )}
    </button>
  );
}
