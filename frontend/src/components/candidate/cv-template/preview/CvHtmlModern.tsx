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

export default function CvHtmlModern({
  data,
  customization,
}: CvTemplateComponentProps) {
  const profile = resolveCandidateData(data);
  const accent = customization?.accentColor || "#0b2c4a";
  const labels = getCvLabels(customization?.language || "vi");
  const showYears = Boolean(customization?.showSkillYears);
  const dob = formatCvDob(profile.dateOfBirth);

  return (
    <article className="relative bg-white text-slate-800 min-h-[1120px] flex flex-col justify-between text-[13px] leading-relaxed overflow-hidden">
      <div>
        {/* Diagonal Asymmetric Header — Exact ITviec Modern Style */}
        <div className="relative grid grid-cols-12">
          {/* Slanted Grey Backdrop on Right */}
          <div
            className="absolute inset-x-0 top-0 h-44 bg-[#f3f5f8]"
            style={{ clipPath: "polygon(0 0, 100% 0, 100% 90%, 0 100%)" }}
          />

          {/* Slanted Accent Left Block */}
          <div
            className="relative z-10 col-span-5 text-white px-8 pt-8 pb-14"
            style={{
              backgroundColor: accent,
              clipPath: "polygon(0 0, 100% 0, 86% 84%, 14% 92%, 0 100%)",
            }}
          >
            <h1 className="text-2xl font-extrabold tracking-tight leading-snug">
              {profile.candidateName}
            </h1>
            {profile.profession && (
              <p className="text-xs font-medium text-white/80 mt-1 mb-5">
                {profile.profession}
              </p>
            )}
            <div className="space-y-2 text-xs text-white/95">
              {profile.account?.phoneNumber && (
                <p className="flex items-center gap-2.5">
                  <Phone size={13} className="text-white/75 shrink-0" />
                  <span>{profile.account.phoneNumber}</span>
                </p>
              )}
              {profile.account?.email && (
                <p className="flex items-center gap-2.5">
                  <Mail size={13} className="text-white/75 shrink-0" />
                  <span className="break-all">{profile.account.email}</span>
                </p>
              )}
              {dob && (
                <p className="flex items-center gap-2.5">
                  <Cake size={13} className="text-white/75 shrink-0" />
                  <span>{dob}</span>
                </p>
              )}
              {profile.address && (
                <p className="flex items-center gap-2.5">
                  <MapPin size={13} className="text-white/75 shrink-0" />
                  <span>{profile.address}</span>
                </p>
              )}
            </div>
          </div>

          {/* Right Intro + Avatar */}
          <div className="relative z-10 col-span-7 px-7 pt-7 pb-10 flex items-start gap-5">
            <div
              className="flex-1 prose prose-sm max-w-none text-slate-700 text-[12.5px] leading-relaxed"
              dangerouslySetInnerHTML={{
                __html: sanitizeRichHtml(profile.aboutMe || ""),
              }}
            />
            {profile.avatarUrl && (
              <div className="relative w-20 h-20 rounded-md overflow-hidden shrink-0 shadow-sm bg-white border border-slate-200">
                <Image
                  src={profile.avatarUrl}
                  alt={profile.candidateName}
                  fill
                  unoptimized
                  sizes="80px"
                  className="object-cover"
                />
              </div>
            )}
          </div>
        </div>

        {/* 2-Column Body */}
        <div className="grid grid-cols-12 gap-8 px-8 pt-2 pb-10">
          {/* Left Column (Education, Skills, Languages, Certificates) */}
          <div className="col-span-5 space-y-6">
            {profile.educations.length > 0 && (
              <section className="space-y-2">
                <h2
                  className="text-sm font-extrabold uppercase tracking-wide"
                  style={{ color: accent }}
                >
                  {labels.education}
                </h2>
                {profile.educations.map((edu) => (
                  <div key={edu.id} className="space-y-0.5">
                    <p className="font-bold text-slate-900">{edu.schoolName}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {formatCvMonthYear(edu.startDate, labels.present)} –{" "}
                      {formatCvMonthYear(edu.endDate, labels.present)}
                    </p>
                    <p className="text-slate-700">{edu.major}</p>
                    {edu.gpa && (
                      <p className="text-xs text-slate-500">GPA: {edu.gpa}</p>
                    )}
                  </div>
                ))}
              </section>
            )}

            {profile.skills.length > 0 && (
              <section className="space-y-2.5">
                <h2
                  className="text-sm font-extrabold uppercase tracking-wide"
                  style={{ color: accent }}
                >
                  {labels.skills}
                </h2>
                <p className="text-xs font-bold text-slate-700">
                  {labels.coreSkills}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {profile.skills.map((sk) => (
                    <span
                      key={sk.skillId}
                      className="px-2.5 py-1.5 rounded bg-slate-100 text-slate-900 text-xs font-semibold truncate"
                    >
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
                  className="text-sm font-extrabold uppercase tracking-wide"
                  style={{ color: accent }}
                >
                  {labels.languages}
                </h2>
                <div className="space-y-1.5">
                  {profile.languages.map((lang) => (
                    <div
                      key={lang.id}
                      className="px-3 py-2 rounded bg-slate-100"
                    >
                      <p className="text-xs font-bold text-slate-900">
                        {lang.name}
                      </p>
                      {lang.proficiency && (
                        <p className="text-[11px] text-slate-500">
                          {lang.proficiency}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {profile.certificates.length > 0 && (
              <section className="space-y-2.5">
                <h2
                  className="text-sm font-extrabold uppercase tracking-wide"
                  style={{ color: accent }}
                >
                  {labels.certificates}
                </h2>
                {profile.certificates.map((cert) => (
                  <div key={cert.id} className="space-y-0.5">
                    <p className="font-bold text-slate-900">{cert.name}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {formatCvMonthYear(cert.issueDate, "")}
                    </p>
                    <p className="text-xs text-slate-700">{cert.organization}</p>
                  </div>
                ))}
              </section>
            )}
          </div>

          {/* Right Column (Experience, Projects) */}
          <div className="col-span-7 space-y-7">
            {profile.experiences.length > 0 && (
              <section className="space-y-4">
                <h2
                  className="text-sm font-extrabold uppercase tracking-wide"
                  style={{ color: accent }}
                >
                  {labels.experience}
                </h2>
                {profile.experiences.map((exp) => (
                  <div
                    key={exp.id}
                    className="space-y-1.5 pb-4 border-b border-slate-200 last:border-b-0"
                  >
                    <p className="text-xs text-slate-500 tabular-nums">
                      {formatCvMonthYear(exp.startDate, labels.present)} –{" "}
                      {formatCvMonthYear(exp.endDate, labels.present)}
                    </p>
                    <p className="font-bold text-slate-900 text-[13.5px]">
                      {exp.position}{" "}
                      <span className="text-slate-400 font-normal">|</span>{" "}
                      {exp.companyName}
                    </p>
                    {exp.description && (
                      <div
                        className="prose prose-sm max-w-none text-slate-700"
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
                  className="text-sm font-extrabold uppercase tracking-wide"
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
          </div>
        </div>
      </div>

      {/* Footer + Slanted Bottom Accent Bar */}
      <div>
        <div className="px-8 pb-3 text-right text-[11px] text-slate-400">
          © ViecNgon.vn
        </div>
        <div
          className="h-3 w-full"
          style={{
            backgroundColor: accent,
            clipPath: "polygon(0 0, 100% 55%, 100% 100%, 0 100%)",
          }}
        />
      </div>
    </article>
  );
}
