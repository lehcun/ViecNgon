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

export default function CvHtmlClassic({
  data,
  customization,
}: CvTemplateComponentProps) {
  const profile = resolveCandidateData(data);
  const accent = customization?.accentColor || "#373e47";
  const labels = getCvLabels(customization?.language || "vi");
  const showYears = Boolean(customization?.showSkillYears);
  const dob = formatCvDob(profile.dateOfBirth);

  return (
    <article className="bg-white text-slate-800 min-h-[1120px] flex flex-col justify-between text-[13px] leading-relaxed">
      <div>
        {/* Dark Banner Header */}
        <header
          className="px-10 py-8 text-white flex items-center gap-6"
          style={{ backgroundColor: accent }}
        >
          {profile.avatarUrl && (
            <div className="relative w-20 h-20 rounded overflow-hidden shrink-0 border-2 border-white/25 bg-white">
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
          <div className="flex-1 min-w-0">
            <h1 className="text-3xl font-extrabold tracking-tight">
              {profile.candidateName}
            </h1>
            {profile.profession && (
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80 mt-1">
                {profile.profession}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 mt-4 text-xs text-white/90">
              {profile.account?.phoneNumber && (
                <p className="flex items-center gap-2">
                  <Phone size={13} className="text-white/70 shrink-0" />
                  <span>{profile.account.phoneNumber}</span>
                </p>
              )}
              {dob && (
                <p className="flex items-center gap-2">
                  <Cake size={13} className="text-white/70 shrink-0" />
                  <span>{dob}</span>
                </p>
              )}
              {profile.account?.email && (
                <p className="flex items-center gap-2">
                  <Mail size={13} className="text-white/70 shrink-0" />
                  <span className="truncate">{profile.account.email}</span>
                </p>
              )}
              {profile.address && (
                <p className="flex items-center gap-2">
                  <MapPin size={13} className="text-white/70 shrink-0" />
                  <span>{profile.address}</span>
                </p>
              )}
            </div>
          </div>
        </header>

        {/* 2-Column Editorial Rows */}
        <div className="px-10 py-4 divide-y divide-slate-200">
          {profile.aboutMe && (
            <section className="grid grid-cols-12 gap-6 py-5">
              <h2 className="col-span-3 text-sm font-bold text-slate-900">
                {labels.about}
              </h2>
              <div
                className="col-span-9 prose prose-sm max-w-none text-slate-700"
                dangerouslySetInnerHTML={{
                  __html: sanitizeRichHtml(profile.aboutMe),
                }}
              />
            </section>
          )}

          {profile.educations.length > 0 && (
            <section className="grid grid-cols-12 gap-6 py-5">
              <h2 className="col-span-3 text-sm font-bold text-slate-900">
                {labels.education}
              </h2>
              <div className="col-span-9 space-y-3">
                {profile.educations.map((edu) => (
                  <div key={edu.id}>
                    <p className="font-bold text-slate-900">{edu.schoolName}</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {formatCvMonthYear(edu.startDate, labels.present)} –{" "}
                      {formatCvMonthYear(edu.endDate, labels.present)} |{" "}
                      {edu.major}
                    </p>
                    {edu.gpa && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        GPA: {edu.gpa}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {profile.skills.length > 0 && (
            <section className="grid grid-cols-12 gap-6 py-5">
              <h2 className="col-span-3 text-sm font-bold text-slate-900">
                {labels.skills}
              </h2>
              <div className="col-span-9 space-y-2">
                <p className="text-xs font-bold text-slate-700">
                  {labels.coreSkills}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.map((sk) => (
                    <span
                      key={sk.skillId}
                      className="px-2.5 py-1 rounded bg-slate-100 text-slate-900 text-xs font-bold"
                    >
                      {sk.skillName}
                      {showYears && sk.level ? ` (${sk.level})` : ""}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          )}

          {profile.experiences.length > 0 && (
            <section className="grid grid-cols-12 gap-6 py-5">
              <h2 className="col-span-3 text-sm font-bold text-slate-900">
                {labels.experience}
              </h2>
              <div className="col-span-9 space-y-5">
                {profile.experiences.map((exp) => (
                  <div key={exp.id} className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-500 tabular-nums">
                      {formatCvMonthYear(exp.startDate, labels.present)} –{" "}
                      {formatCvMonthYear(exp.endDate, labels.present)}
                    </p>
                    <p className="font-bold text-slate-900">
                      <span className="uppercase">{exp.position}</span>{" "}
                      <span className="text-slate-400 mx-1">|</span>{" "}
                      <span>{exp.companyName}</span>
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
              </div>
            </section>
          )}

          {profile.languages.length > 0 && (
            <section className="grid grid-cols-12 gap-6 py-5">
              <h2 className="col-span-3 text-sm font-bold text-slate-900">
                {labels.languages}
              </h2>
              <div className="col-span-9 space-y-1">
                {profile.languages.map((lang) => (
                  <p key={lang.id}>
                    <strong className="text-slate-900">{lang.name}</strong>
                    {lang.proficiency ? ` : ${lang.proficiency}` : ""}
                  </p>
                ))}
              </div>
            </section>
          )}

          {profile.portfolios.length > 0 && (
            <section className="grid grid-cols-12 gap-6 py-5">
              <h2 className="col-span-3 text-sm font-bold text-slate-900">
                {labels.projects}
              </h2>
              <div className="col-span-9 space-y-4">
                {profile.portfolios.map((proj) => (
                  <div key={proj.id}>
                    <p className="font-bold text-slate-900">{proj.title}</p>
                    {proj.projectUrl && (
                      <p className="text-xs text-slate-500">
                        {proj.projectUrl}
                      </p>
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
              </div>
            </section>
          )}

          {profile.certificates.length > 0 && (
            <section className="grid grid-cols-12 gap-6 py-5">
              <h2 className="col-span-3 text-sm font-bold text-slate-900">
                {labels.certificates}
              </h2>
              <div className="col-span-9 space-y-3">
                {profile.certificates.map((cert) => (
                  <div key={cert.id}>
                    <p className="font-bold text-slate-900">{cert.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatCvMonthYear(cert.issueDate, "")} |{" "}
                      {cert.organization}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <footer className="px-10 py-5 text-right text-[11px] text-slate-400">
        © ViecNgon.vn
      </footer>
    </article>
  );
}
