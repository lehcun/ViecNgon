"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronRight, Copy, FileText, X } from "lucide-react";
import toast from "react-hot-toast";
import type { CompanyPostItem } from "@viecngon/types";
import { EmptyState } from "@/components/ui/StateViews";
import { formatDateVN } from "@/lib/formatters";

interface CompanyDetailPostsTabProps {
  companyName: string;
  posts: CompanyPostItem[];
  totalPosts: number;
  onBackToAbout: () => void;
}

export function CompanyDetailPostsTab({
  companyName,
  posts,
  totalPosts,
  onBackToAbout,
}: CompanyDetailPostsTabProps) {
  const [selectedPost, setSelectedPost] = useState<CompanyPostItem | null>(null);

  useEffect(() => {
    if (!selectedPost) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedPost(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedPost]);

  const handleCopyPostLink = () => {
    if (typeof window !== "undefined") {
      void navigator.clipboard.writeText(window.location.href);
      toast.success("Đã sao chép liên kết bài viết!");
    }
  };

  return (
    <div className="bg-surface-card rounded-xl border border-border-default p-6 space-y-5">
      <div className="pb-3.5 border-b border-dashed border-border-default">
        <h2 className="border-l-4 border-primary pl-3.5 pr-6 py-1.5 rounded-r-lg bg-linear-to-r from-primary-light via-primary-light/35 to-transparent text-lg sm:text-xl font-bold text-text-primary">
          Bài viết &amp; Tin tức ({totalPosts})
        </h2>
      </div>
      {posts.length === 0 ? (
        <EmptyState
          icon={<FileText size={22} />}
          title="Chưa có bài viết nào"
          description={`${companyName} hiện chưa đăng bài viết chia sẻ nào.`}
          actionLabel="Quay lại Giới thiệu"
          onAction={onBackToAbout}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {posts.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => setSelectedPost(post)}
              className="group text-left rounded-xl border border-border-default bg-surface-page overflow-hidden flex flex-col hover:border-primary/50 hover:shadow-sm transition-all cursor-pointer"
            >
              {post.coverUrl && (
                <div className="relative h-40 w-full bg-surface-muted">
                  <Image
                    src={post.coverUrl}
                    alt={post.title}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, 380px"
                    className="object-cover"
                  />
                </div>
              )}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3 w-full">
                <div>
                  <p className="text-xs text-text-muted mb-1">
                    {formatDateVN(post.publishedAt)}
                  </p>
                  <h3 className="text-base font-bold text-text-primary group-hover:text-primary transition-colors line-clamp-2 mb-2">
                    {post.title}
                  </h3>
                  <p className="text-xs text-text-secondary line-clamp-3 leading-relaxed">
                    {post.content}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                  <span>Đọc bài viết</span>
                  <ChevronRight size={14} />
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedPost.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] bg-surface-card rounded-2xl border border-border-default shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-border-default">
              <div>
                <p className="text-xs font-medium text-text-muted">
                  {companyName} · {formatDateVN(selectedPost.publishedAt)}
                </p>
                <h3 className="text-lg sm:text-xl font-bold text-text-primary mt-1 leading-snug">
                  {selectedPost.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Đóng bài viết"
                onClick={() => setSelectedPost(null)}
                className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-muted transition-colors shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {selectedPost.coverUrl && (
                <div className="relative w-full h-56 rounded-xl overflow-hidden bg-surface-muted border border-border-default">
                  <Image
                    src={selectedPost.coverUrl}
                    alt={selectedPost.title}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, 640px"
                    className="object-cover"
                  />
                </div>
              )}

              <div className="text-sm sm:text-base text-text-secondary leading-relaxed whitespace-pre-line">
                {selectedPost.content}
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-border-default bg-surface-page flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleCopyPostLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border-default bg-surface-card text-xs font-semibold text-text-secondary hover:border-primary hover:text-primary transition-colors"
              >
                <Copy size={14} />
                <span>Sao chép liên kết</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                className="px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
