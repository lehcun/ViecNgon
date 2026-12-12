"use client";

import EmployerMainContent from "@/components/employer/EmployerMainContent";
import { useRecruiterProfile } from "@/hooks/recruiter/useRecruiterProfile";
import { MetricCardSkeleton } from "@/components/ui/StateViews";

export default function EmployerDashboard() {
  const { recruiterProfile, isLoading, isError } = useRecruiterProfile();

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto p-6 md:p-8 pb-10 space-y-6">
        <div className="h-9 w-64 bg-surface-muted rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <MetricCardSkeleton key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 bg-surface-card border border-border-default rounded-xl animate-pulse" />
          <div className="h-72 bg-surface-card border border-border-default rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError || !recruiterProfile) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-rose-500 font-bold">
        Vui lòng đăng nhập với tài khoản HR.
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 pb-10">
      <EmployerMainContent />
    </div>
  );
}
