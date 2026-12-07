import React from "react";
import Link from "next/link";
import { Mail, Phone, Scale, ShieldCheck } from "lucide-react";
import { BRAND_CONFIG } from "@/constants/brand";

export interface LegalSection {
  id: string;
  title: string;
  body: React.ReactNode;
}

interface LegalDocumentLayoutProps {
  badge: string;
  title: string;
  subtitle: string;
  sections: LegalSection[];
  siblingLink: {
    href: string;
    label: string;
  };
}

export function LegalDocumentLayout({
  badge,
  title,
  subtitle,
  sections,
  siblingLink,
}: LegalDocumentLayoutProps) {
  return (
    <div className="bg-surface-page py-12 pt-24 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <header className="bg-surface-card border border-border-default rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary-light text-primary border border-primary-subtle">
              <Scale size={13} />
              <span>{badge}</span>
            </span>
            <span className="text-xs text-text-muted">
              Cập nhật lần cuối: <strong>{BRAND_CONFIG.legalUpdatedAt}</strong>
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-text-primary tracking-tight">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-text-secondary mt-2 max-w-3xl leading-relaxed">
            {subtitle}
          </p>

          <div className="mt-5 pt-4 border-t border-border-default flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-4 text-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <Mail size={13} className="text-primary" />
                <span>{BRAND_CONFIG.supportEmail}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone size={13} className="text-primary" />
                <span>Hotline: {BRAND_CONFIG.hotline}</span>
              </span>
            </div>
            <Link
              href={siblingLink.href}
              className="font-semibold text-primary hover:underline"
            >
              Xem {siblingLink.label} →
            </Link>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-surface-card border border-border-default rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-muted">
              <ShieldCheck size={14} className="text-primary" />
              <span>Mục lục tài liệu</span>
            </div>
            <nav aria-label="Mục lục văn bản pháp lý">
              <ul className="space-y-1.5 text-sm">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="block px-3 py-2 rounded-lg text-text-secondary hover:text-primary hover:bg-primary-light/60 transition-colors font-medium"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          <article className="lg:col-span-8 space-y-5">
            {sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-24 bg-surface-card border border-border-default rounded-2xl p-6 shadow-xs space-y-3"
              >
                <h2 className="text-lg font-bold text-text-primary">
                  {section.title}
                </h2>
                <div className="text-sm text-text-secondary leading-relaxed space-y-2.5">
                  {section.body}
                </div>
              </section>
            ))}
          </article>
        </div>
      </div>
    </div>
  );
}
