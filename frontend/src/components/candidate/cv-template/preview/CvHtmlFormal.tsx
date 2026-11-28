"use client";

import React from "react";
import {
  Phone,
  Mail,
  Cake,
  MapPin,
  Wrench,
  Briefcase,
  FolderKanban,
  Globe,
  GraduationCap,
  Award,
} from "lucide-react";
import type { CvTemplateComponentProps } from "../cvTemplateRegistry";
import {
  formatCvDob,
  formatCvMonthYear,
  getCvLabels,
  resolveCandidateData,
} from "../cvPdfHelpers";
import { sanitizeRichHtml } from "@/lib/formatters";

function SectionTitle({
  icon: Icon,
  title,
  accent,
}: {
  icon: typeof Wrench;
  title: string;
  accent: string;
}) {
  return (
    <div className="flex items-center gap-2 pb-1.5 mb-3 border-b border-slate-300">
      <span
        className="w-5 h-5 rounded-xs text-white flex items-center justify-center shrink-0"
        style={{ backgroundColor: accent }}
      >
        <Icon size={12} />
      </span>
      <h3
        className="text-sm font-extrabold uppercase tracking-wider"
        style={{ color: accent }}
      >
        {title}
      </h3>
    </div>
  );
}

export default function CvHtmlFormal({
  data,
  customization,
}: CvTemplateComponentProps) {
  const profile = resolveCandidateData(data);
  const accent = customization?.accentColor || "#334155";
  const labels = getCvLabels(customization?.language || "vi");
  const showYears = Boolean(customization?.showSkillYears);
  const dob = formatCvDob(profile.dateOfBirth);

  return (
    <article className="bg-white text-slate-800 px-10 py-9 min-h-[1120px] flex flex-col justify-between text-[13px] leading-relaxed">
      <div className="space-y-6">
        {/* Header */}
        <header>
          <h1
            className="text-3xl font-extrabold tracking-tight"
            style={{ color: accent }}
          >
            {profile.candidateName}
          </h1>
          {profile.profession && (
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-600 mt-1.5">
              {profile.profession}
            </p>
          )}
        </header>

        {/* Grey Intro + Contact Band */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-[#f3f5f6] p-5 rounded">
          <div
            className="md:col-span-7 prose prose-sm max-w-none text-slate-700"
            dangerouslySetInnerHTML={{
              __html: sanitizeRichHtml(profile.aboutMe || ""),
            }}
          />
          <div className="md:col-span-5 space-y-2 text-xs text-slate-700">
            {profile.account?.phoneNumber && (
              <p className="flex items-center gap-2">
                <Phone size={13} className="text-slate-500 shrink-0" />
                <span>{profile.account.phoneNumber}</span>
              </p>
            )}
            {profile.account?.email && (
              <p className="flex items-center gap-2">
                <Mail size={13} className="text-slate-500 shrink-0" />
                <span className="break-all">{profile.account.email}</span>
              </p>
            )}
            {dob && (
              <p className="flex items-center gap-2">
                <Cake size={13} className="text-slate-500 shrink-0" />
                <span>{dob}</span>
              </p>
            )}
            {profile.address && (
              <p className="flex items-center gap-2">
                <MapPin size={13} className="text-slate-500 shrink-0" />
                <span>{profile.address}</span>
              </p>
            )}
          </div>
        </div>

        {/* Skills */}
        {profile.skills.length > 0 && (
          <section>
            <SectionTitle icon={Wrench} title={labels.skills} accent={accent} />
            <div className="flex flex-col sm:flex-row gap-3">
              <span className="sm:w-32 shrink-0 text-xs font-bold text-slate-600 pt-1">
                {labels.coreSkills}
              </span>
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

        {/* Experience */}
        {profile.experiences.length > 0 && (
          <section>
            <SectionTitle
              icon={Briefcase}
              title={labels.experience}
              accent={accent}
            />
            <div className="space-y-4">
              {profile.experiences.map((exp) => (
                <div key={exp.id} className="space-y-2">
                  <div className="grid grid-cols-12 items-center gap-2 bg-[#edf1f3] px-3.5 py-2 rounded-xs">
                    <span className="col-span-5 font-bold text-slate-900">
                      {exp.position}
                    </span>
                    <span className="col-span-4 text-center font-medium text-slate-700">
                      {exp.companyName}
                    </span>
                    <span className="col-span-3 text-right text-xs text-slate-600 tabular-nums">
                      {formatCvMonthYear(exp.startDate, labels.present)} –{" "}
                      {formatCvMonthYear(exp.endDate, labels.present)}
                    </span>
                  </div>
                  {exp.description && (
                    <div
                      className="prose prose-sm max-w-none text-slate-700 px-1"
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

        {/* Projects */}
        {profile.portfolios.length > 0 && (
          <section>
            <SectionTitle
              icon={FolderKanban}
              title={labels.projects}
              accent={accent}
            />
            <div className="space-y-3">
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
            </div>
          </section>
        )}

        {/* Languages */}
        {profile.languages.length > 0 && (
          <section>
            <SectionTitle
              icon={Globe}
              title={labels.languages}
              accent={accent}
            />
            <div className="flex flex-wrap gap-2">
              {profile.languages.map((lang) => (
                <span
                  key={lang.id}
                  className="px-2.5 py-1 rounded bg-slate-100 text-slate-800 text-xs font-semibold"
                >
                  {lang.name}
                  {lang.proficiency ? ` (${lang.proficiency})` : ""}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Education */}
        {profile.educations.length > 0 && (
          <section>
            <SectionTitle
              icon={GraduationCap}
              title={labels.education}
              accent={accent}
            />
            <div className="space-y-2.5">
              {profile.educations.map((edu) => (
                <div key={edu.id}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-900">{edu.schoolName}</p>
                    <span className="text-xs text-slate-600 tabular-nums">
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
            </div>
          </section>
        )}

        {/* Certificates */}
        {profile.certificates.length > 0 && (
          <section>
            <SectionTitle
              icon={Award}
              title={labels.certificates}
              accent={accent}
            />
            <div className="space-y-2">
              {profile.certificates.map((cert) => (
                <div key={cert.id}>
                  <p className="font-bold text-slate-900">{cert.name}</p>
                  <p className="text-xs text-slate-500">
                    {formatCvMonthYear(cert.issueDate, "")} · {cert.organization}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <footer className="pt-8 text-right text-[11px] text-slate-400">
        © ViecNgon.vn
      </footer>
    </article>
  );
}
