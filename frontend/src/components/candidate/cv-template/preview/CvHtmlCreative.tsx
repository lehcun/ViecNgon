"use client";

import React from "react";
import Image from "next/image";
import { Phone, Mail, Cake, MapPin } from "lucide-react";
import type { CvTemplateComponentProps } from "../cvTemplateRegistry";
import {
  formatCvDob,
  formatCvMonthYear,
  getCvLabels,
  resolveCandidateData,
} from "../cvPdfHelpers";
import { sanitizeRichHtml } from "@/lib/formatters";

export default function CvHtmlCreative({
  data,
  customization,
}: CvTemplateComponentProps) {
  const profile = resolveCandidateData(data);
  const accent = customization?.accentColor || "#dc2626";
  const labels = getCvLabels(customization?.language || "vi");
  const showYears = Boolean(customization?.showSkillYears);
  const dob = formatCvDob(profile.dateOfBirth);

  return (
    <article className="bg-white text-slate-800 min-h-[1120px] flex flex-col justify-between text-[13px] leading-relaxed">
      <div>
        {/* Slanted Light Grey Header + Circular Avatar */}
        <header className="relative px-10 pt-8 pb-10 bg-[#f2f3f5] flex items-center justify-between gap-6 border-b border-slate-200">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {profile.candidateName}
            </h1>
            {profile.profession && (
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-700 mt-1.5">
                {profile.profession}
              </p>
            )}
          </div>
          {profile.avatarUrl && (
            <div className="relative w-24 h-24 rounded-full overflow-hidden shrink-0 ring-4 ring-white shadow-md bg-white">
              <Image
                src={profile.avatarUrl}
                alt={profile.candidateName}
                fill
                unoptimized
                sizes="96px"
                className="object-cover"
              />
            </div>
          )}
        </header>

        {/* 2-Column Body with Vertical Divider */}
        <div className="grid grid-cols-12 gap-7 px-10 py-8">
          <div className="col-span-4 pr-5 border-r border-slate-200 space-y-6">
            <section className="space-y-2">
              <h2
                className="text-xs font-extrabold uppercase tracking-wider"
                style={{ color: accent }}
              >
                {labels.contact}
              </h2>
              <div className="space-y-1.5 text-xs text-slate-700">
                {profile.account?.phoneNumber && (
                  <p className="flex items-center gap-2">
                    <Phone size={12} className="text-slate-400 shrink-0" />
                    <span>{profile.account.phoneNumber}</span>
                  </p>
                )}
                {profile.account?.email && (
                  <p className="flex items-center gap-2">
                    <Mail size={12} className="text-slate-400 shrink-0" />
                    <span className="break-all">{profile.account.email}</span>
                  </p>
                )}
                {dob && (
                  <p className="flex items-center gap-2">
                    <Cake size={12} className="text-slate-400 shrink-0" />
                    <span>{dob}</span>
                  </p>
                )}
                {profile.address && (
                  <p className="flex items-center gap-2">
                    <MapPin size={12} className="text-slate-400 shrink-0" />
                    <span>{profile.address}</span>
                  </p>
                )}
              </div>
            </section>

            {profile.aboutMe && (
              <section className="space-y-2">
                <h2
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: accent }}
                >
                  {labels.about}
                </h2>
                <div
                  className="prose prose-sm max-w-none text-slate-700 text-xs"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeRichHtml(profile.aboutMe),
                  }}
                />
              </section>
            )}

            {profile.educations.length > 0 && (
              <section className="space-y-2">
                <h2
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: accent }}
                >
                  {labels.education}
                </h2>
                {profile.educations.map((edu) => (
                  <div key={edu.id} className="space-y-0.5 text-xs">
                    <p className="font-bold text-slate-900">{edu.schoolName}</p>
                    <p className="text-slate-700">{edu.major}</p>
                    <p className="text-slate-500 tabular-nums">
                      {formatCvMonthYear(edu.startDate, labels.present)} –{" "}
                      {formatCvMonthYear(edu.endDate, labels.present)}
                    </p>
                    {edu.gpa && (
                      <p className="text-slate-500">GPA: {edu.gpa}</p>
                    )}
                  </div>
                ))}
              </section>
            )}

            {profile.skills.length > 0 && (
              <section className="space-y-2">
                <h2
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: accent }}
                >
                  {labels.skills}
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.map((sk) => (
                    <span
                      key={sk.skillId}
                      className="px-2 py-1 rounded bg-slate-100 text-slate-900 text-xs font-semibold"
                    >
                      {sk.skillName}
                      {showYears && sk.level ? ` (${sk.level})` : ""}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {profile.languages.length > 0 && (
              <section className="space-y-1.5">
                <h2
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: accent }}
                >
                  {labels.languages}
                </h2>
                {profile.languages.map((lang) => (
                  <p key={lang.id} className="text-xs">
                    <strong className="text-slate-900">{lang.name}</strong>
                    {lang.proficiency ? ` : ${lang.proficiency}` : ""}
                  </p>
                ))}
              </section>
            )}
          </div>

          <div className="col-span-8 space-y-6">
            {profile.experiences.length > 0 && (
              <section className="space-y-4">
                <h2
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: accent }}
                >
                  {labels.experience}
                </h2>
                {profile.experiences.map((exp) => (
                  <div key={exp.id} className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-slate-900 uppercase">
                        {exp.position}
                      </p>
                      <span className="text-xs text-slate-500 tabular-nums shrink-0">
                        {formatCvMonthYear(exp.startDate, labels.present)} –{" "}
                        {formatCvMonthYear(exp.endDate, labels.present)}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-600">
                      {exp.companyName}
                    </p>
                    {exp.description && (
                      <div
                        className="prose prose-sm max-w-none text-slate-700 pt-1"
                        dangerouslySetInnerHTML={{
                          __html: sanitizeRichHtml(exp.description),
                        }}
                      />
                    )}
                  </div>
                ))}
              </section>
            )}

            {profile.portfolios.length > 0 && (
              <section className="space-y-4">
                <h2
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: accent }}
                >
                  {labels.projects}
                </h2>
                {profile.portfolios.map((proj) => (
                  <div key={proj.id} className="space-y-1">
                    <p className="font-bold text-slate-900">{proj.title}</p>
                    {proj.projectUrl && (
                      <p className="text-xs text-slate-500">
                        {proj.projectUrl}
                      </p>
                    )}
                    {proj.description && (
                      <div
                        className="prose prose-sm max-w-none text-slate-700"
                        dangerouslySetInnerHTML={{
                          __html: sanitizeRichHtml(proj.description),
                        }}
                      />
                    )}
                  </div>
                ))}
              </section>
            )}

            {profile.certificates.length > 0 && (
              <section className="space-y-3">
                <h2
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: accent }}
                >
                  {labels.certificates}
                </h2>
                {profile.certificates.map((cert) => (
                  <div
                    key={cert.id}
                    className="flex items-start justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{cert.name}</p>
                      <p className="text-xs text-slate-500">
                        {cert.organization}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500 tabular-nums shrink-0">
                      {formatCvMonthYear(cert.issueDate, "")}
                    </span>
                  </div>
                ))}
              </section>
            )}
          </div>
        </div>
      </div>

      <footer className="px-10 py-5 text-right text-[11px] text-slate-400">
        © ViecNgon.vn
      </footer>
    </article>
  );
}
