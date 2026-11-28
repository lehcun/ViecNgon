"use client";

import React from "react";
import { Phone, Mail, Cake, MapPin } from "lucide-react";
import type { CvTemplateComponentProps } from "../cvTemplateRegistry";
import {
  formatCvDob,
  formatCvMonthYear,
  getCvLabels,
  resolveCandidateData,
} from "../cvPdfHelpers";
import { sanitizeRichHtml } from "@/lib/formatters";

export default function CvHtmlMinimal({
  data,
  customization,
}: CvTemplateComponentProps) {
  const profile = resolveCandidateData(data);
  const accent = customization?.accentColor || "#0f172a";
  const labels = getCvLabels(customization?.language || "vi");
  const showYears = Boolean(customization?.showSkillYears);
  const dob = formatCvDob(profile.dateOfBirth);

  return (
    <article className="bg-white text-slate-900 px-11 py-10 min-h-[1120px] flex flex-col justify-between text-[13px] leading-relaxed">
      <div className="space-y-6">
        {/* Centered Header */}
        <header className="text-center space-y-2 pb-2">
          <h1
            className="text-3xl font-extrabold tracking-tight"
            style={{ color: accent }}
          >
            {profile.candidateName}
          </h1>
          {profile.profession && (
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-600">
              {profile.profession}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 pt-2 text-xs text-slate-700">
            {profile.account?.phoneNumber && (
              <span className="inline-flex items-center gap-1.5">
                <Phone size={12} className="text-slate-500" />
                {profile.account.phoneNumber}
              </span>
            )}
            {profile.account?.email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail size={12} className="text-slate-500" />
                {profile.account.email}
              </span>
            )}
            {dob && (
              <span className="inline-flex items-center gap-1.5">
                <Cake size={12} className="text-slate-500" />
                {dob}
              </span>
            )}
            {profile.address && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={12} className="text-slate-500" />
                {profile.address}
              </span>
            )}
          </div>
        </header>

        {profile.aboutMe && (
          <section className="space-y-2">
            <h2
              className="text-sm font-extrabold uppercase tracking-wide pb-1 border-b-2"
              style={{ color: accent, borderColor: accent }}
            >
              {labels.about}
            </h2>
            <div
              className="prose prose-sm max-w-none text-slate-700"
              dangerouslySetInnerHTML={{
                __html: sanitizeRichHtml(profile.aboutMe),
              }}
            />
          </section>
        )}

        {profile.experiences.length > 0 && (
          <section className="space-y-4">
            <h2
              className="text-sm font-extrabold uppercase tracking-wide pb-1 border-b-2"
              style={{ color: accent, borderColor: accent }}
            >
              {labels.experience}
            </h2>
            {profile.experiences.map((exp) => (
              <div key={exp.id} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-bold text-slate-900">{exp.position}</p>
                  <span className="text-xs font-bold text-slate-700 uppercase tabular-nums shrink-0">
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

        {profile.educations.length > 0 && (
          <section className="space-y-3">
            <h2
              className="text-sm font-extrabold uppercase tracking-wide pb-1 border-b-2"
              style={{ color: accent, borderColor: accent }}
            >
              {labels.education}
            </h2>
            {profile.educations.map((edu) => (
              <div key={edu.id}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-bold text-slate-900">{edu.schoolName}</p>
                  <span className="text-xs font-bold text-slate-700 uppercase tabular-nums shrink-0">
                    {formatCvMonthYear(edu.startDate, labels.present)} –{" "}
                    {formatCvMonthYear(edu.endDate, labels.present)}
                  </span>
                </div>
                <p className="text-slate-700">{edu.major}</p>
                {edu.gpa && (
                  <p className="text-xs text-slate-500">GPA: {edu.gpa}</p>
                )}
              </div>
            ))}
          </section>
        )}

        {profile.skills.length > 0 && (
          <section className="space-y-2">
            <h2
              className="text-sm font-extrabold uppercase tracking-wide pb-1 border-b-2"
              style={{ color: accent, borderColor: accent }}
            >
              {labels.skills}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="font-bold text-slate-800">
                {labels.coreSkills}:
              </span>
              {profile.skills.map((sk) => (
                <span key={sk.skillId} className="font-bold text-slate-900">
                  {sk.skillName}
                  {showYears && sk.level ? ` (${sk.level})` : ""}
                </span>
              ))}
            </div>
          </section>
        )}

        {profile.languages.length > 0 && (
          <section className="space-y-2">
            <h2
              className="text-sm font-extrabold uppercase tracking-wide pb-1 border-b-2"
              style={{ color: accent, borderColor: accent }}
            >
              {labels.languages}
            </h2>
            <div className="flex flex-wrap gap-2">
              {profile.languages.map((lang) => (
                <span
                  key={lang.id}
                  className="px-2.5 py-0.5 rounded bg-slate-100 text-xs font-semibold text-slate-800"
                >
                  {lang.name}
                  {lang.proficiency ? ` (${lang.proficiency})` : ""}
                </span>
              ))}
            </div>
          </section>
        )}

        {profile.portfolios.length > 0 && (
          <section className="space-y-3">
            <h2
              className="text-sm font-extrabold uppercase tracking-wide pb-1 border-b-2"
              style={{ color: accent, borderColor: accent }}
            >
              {labels.projects}
            </h2>
            {profile.portfolios.map((proj) => (
              <div key={proj.id}>
                <p className="font-bold text-slate-900">{proj.title}</p>
                {proj.projectUrl && (
                  <p className="text-xs text-slate-500">{proj.projectUrl}</p>
                )}
                {proj.description && (
                  <div
                    className="prose prose-sm max-w-none text-slate-700 mt-1"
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
          <section className="space-y-2.5">
            <h2
              className="text-sm font-extrabold uppercase tracking-wide pb-1 border-b-2"
              style={{ color: accent, borderColor: accent }}
            >
              {labels.certificates}
            </h2>
            {profile.certificates.map((cert) => (
              <div
                key={cert.id}
                className="flex items-baseline justify-between gap-2"
              >
                <div>
                  <p className="font-bold text-slate-900">{cert.name}</p>
                  <p className="text-xs text-slate-500">{cert.organization}</p>
                </div>
                <span className="text-xs text-slate-500 tabular-nums shrink-0">
                  {formatCvMonthYear(cert.issueDate, "")}
                </span>
              </div>
            ))}
          </section>
        )}
      </div>

      <footer className="pt-8 text-right text-[11px] text-slate-400">
        © ViecNgon.vn
      </footer>
    </article>
  );
}
