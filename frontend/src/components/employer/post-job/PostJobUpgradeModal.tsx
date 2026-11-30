"use client";

import Link from "next/link";
import { AlertCircle, Crown } from "lucide-react";

interface PostJobUpgradeModalProps {
  onClose: () => void;
}

export default function PostJobUpgradeModal({
  onClose,
}: PostJobUpgradeModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs transition-opacity">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-linear-to-r from-orange-50 to-rose-50 p-6 flex justify-center border-b border-orange-100">
          <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg border border-orange-100">
            <AlertCircle size={40} className="text-orange-500" />
          </div>
        </div>
        <div className="p-6 text-center">
          <h3 className="text-xl font-bold text-slate-800 mb-2">
            Đã hết lượt đăng tin!
          </h3>
          <p className="text-slate-600 mb-6 text-sm">
            Gói dịch vụ hiện tại của công ty bạn đã sử dụng hết lượt đăng tin
            tuyển dụng. Nâng cấp gói ngay để tiếp tục tìm kiếm nhân tài.
          </p>
          <div className="flex flex-col gap-3">
            <Link
              href="/pricing"
              onClick={onClose}
              className="w-full py-3 bg-linear-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold rounded-lg shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer text-sm"
            >
              <Crown size={18} /> Xem các gói dịch vụ
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer text-sm"
            >
              Để sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
