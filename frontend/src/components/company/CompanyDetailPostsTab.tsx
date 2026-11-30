"use client";

import React from "react";
import Image from "next/image";
import { FileText } from "lucide-react";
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
            <article
              key={post.id}
              className="rounded-xl border border-border-default bg-surface-page overflow-hidden flex flex-col"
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
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <p className="text-xs text-text-muted mb-1">
                    {formatDateVN(post.publishedAt)}
                  </p>
                  <h3 className="text-base font-bold text-text-primary line-clamp-2 mb-2">
                    {post.title}
                  </h3>
                  <p className="text-xs text-text-secondary line-clamp-3 leading-relaxed">
                    {post.content}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
