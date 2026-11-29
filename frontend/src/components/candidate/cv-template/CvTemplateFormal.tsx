import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import Html from "react-pdf-html";
import type { CvTemplateComponentProps } from "./cvTemplateRegistry";
import {
  cvHtmlStyles,
  ensureCvFontsRegistered,
  formatCvDob,
  formatCvMonthYear,
  getCvLabels,
  resolveCandidateData,
  stripHtmlToPlain,
} from "./cvPdfHelpers";

ensureCvFontsRegistered();

const s = StyleSheet.create({
  page: {
    fontFamily: "Roboto",
    fontSize: 9.5,
    color: "#1e293b",
    paddingTop: 28,
    paddingBottom: 38,
    paddingHorizontal: 32,
    lineHeight: 1.45,
  },
  topHeader: { marginBottom: 14 },
  name: { fontSize: 22, fontWeight: 700, color: "#1e293b" },
  role: {
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: 2.2,
    textTransform: "uppercase",
    marginTop: 5,
    color: "#475569",
  },
  introBand: {
    flexDirection: "row",
    backgroundColor: "#f3f5f6",
    padding: 14,
    borderRadius: 4,
    marginBottom: 16,
    gap: 16,
  },
  introLeft: { flex: 1.6 },
  introRight: { flex: 1, gap: 4, fontSize: 9, color: "#334155" },
  sectionWrap: { marginBottom: 14 },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 4,
    marginBottom: 8,
    gap: 6,
  },
  sectionIcon: {
    width: 14,
    height: 14,
    borderRadius: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionIconText: { fontSize: 7.5, fontWeight: 700, color: "#ffffff" },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  skillRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  skillLabel: { width: 95, fontSize: 9.5, fontWeight: 700, color: "#475569" },
  skillPills: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 5 },
  skillPill: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 3,
    fontSize: 8.8,
    fontWeight: 700,
    color: "#0f172a",
  },
  expBand: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#edf1f3",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 3,
    marginBottom: 6,
  },
  expPos: { fontWeight: 700, fontSize: 9.8, color: "#0f172a", flex: 1.3 },
  expComp: { fontSize: 9.5, color: "#334155", flex: 1, textAlign: "center" },
  expDate: { fontSize: 9, color: "#475569", flex: 0.8, textAlign: "right" },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  bold: { fontWeight: 700, color: "#0f172a" },
  muted: { fontSize: 8.8, color: "#64748b" },
  footer: {
    position: "absolute",
    bottom: 16,
    right: 32,
    fontSize: 8,
    color: "#94a3b8",
  },
});

export default function CvTemplateFormal({
  data,
  customization,
}: CvTemplateComponentProps) {
  const profile = resolveCandidateData(data);
  const accent = customization?.accentColor || "#334155";
  const labels = getCvLabels(customization?.language || "vi");
  const showYears = Boolean(customization?.showSkillYears);
  const dob = formatCvDob(profile.dateOfBirth);

  return (
    <Document title={`${data?.candidateName || "Ung vien"} - CV`}>
      <Page size="A4" style={s.page}>
        {/* Header */}
        <View style={s.topHeader}>
          <Text style={[s.name, { color: accent }]}>{profile.candidateName}</Text>
          {profile.profession && (
            <Text style={s.role}>{profile.profession}</Text>
          )}
        </View>

        {/* Grey Intro + Contact Band */}
        <View style={s.introBand}>
          <View style={s.introLeft}>
            <Text>{stripHtmlToPlain(profile.aboutMe)}</Text>
          </View>
          <View style={s.introRight}>
            {profile.account?.phoneNumber && (
              <Text>ĐT: {profile.account.phoneNumber}</Text>
            )}
            {profile.account?.email && <Text>{profile.account.email}</Text>}
            {dob && <Text>NS: {dob}</Text>}
            {profile.address && <Text>{profile.address}</Text>}
          </View>
        </View>

        {/* Skills */}
        {profile.skills.length > 0 && (
          <View style={s.sectionWrap}>
            <View style={s.sectionHead}>
              <View style={[s.sectionIcon, { backgroundColor: accent }]}>
                <Text style={s.sectionIconText}>K</Text>
              </View>
              <Text style={[s.sectionTitle, { color: accent }]}>
                {labels.skills}
              </Text>
            </View>
            <View style={s.skillRow}>
              <Text style={s.skillLabel}>{labels.coreSkills}</Text>
              <View style={s.skillPills}>
                {profile.skills.map((sk) => (
                  <Text key={sk.skillId} style={s.skillPill}>
                    {sk.skillName}
                    {showYears && sk.level ? ` (${sk.level})` : ""}
                  </Text>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* Work Experience */}
        {profile.experiences.length > 0 && (
          <View style={s.sectionWrap}>
            <View style={s.sectionHead}>
              <View style={[s.sectionIcon, { backgroundColor: accent }]}>
                <Text style={s.sectionIconText}>E</Text>
              </View>
              <Text style={[s.sectionTitle, { color: accent }]}>
                {labels.experience}
              </Text>
            </View>
            {profile.experiences.map((exp) => (
              <View key={exp.id} style={{ marginBottom: 10 }}>
                <View style={s.expBand}>
                  <Text style={s.expPos}>{exp.position}</Text>
                  <Text style={s.expComp}>{exp.companyName}</Text>
                  <Text style={s.expDate}>
                    {formatCvMonthYear(exp.startDate, labels.present)} -{" "}
                    {formatCvMonthYear(exp.endDate, labels.present)}
                  </Text>
                </View>
                {exp.description && (
                  <Html stylesheet={cvHtmlStyles}>{exp.description}</Html>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Projects / Portfolios */}
        {profile.portfolios.length > 0 && (
          <View style={s.sectionWrap}>
            <View style={s.sectionHead}>
              <View style={[s.sectionIcon, { backgroundColor: accent }]}>
                <Text style={s.sectionIconText}>P</Text>
              </View>
              <Text style={[s.sectionTitle, { color: accent }]}>
                {labels.projects}
              </Text>
            </View>
            {profile.portfolios.map((proj) => (
              <View key={proj.id} style={{ marginBottom: 8 }}>
                <Text style={s.bold}>{proj.title}</Text>
                {proj.projectUrl && (
                  <Text style={s.muted}>{proj.projectUrl}</Text>
                )}
                {proj.description && (
                  <Text style={{ marginTop: 2 }}>
                    {stripHtmlToPlain(proj.description)}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Languages */}
        {profile.languages.length > 0 && (
          <View style={s.sectionWrap}>
            <View style={s.sectionHead}>
              <View style={[s.sectionIcon, { backgroundColor: accent }]}>
                <Text style={s.sectionIconText}>L</Text>
              </View>
              <Text style={[s.sectionTitle, { color: accent }]}>
                {labels.languages}
              </Text>
            </View>
            <View style={s.skillPills}>
              {profile.languages.map((lang) => (
                <Text key={lang.id} style={s.skillPill}>
                  {lang.name}
                  {lang.proficiency ? ` (${lang.proficiency})` : ""}
                </Text>
              ))}
            </View>
          </View>
        )}

        {/* Education */}
        {profile.educations.length > 0 && (
          <View style={s.sectionWrap}>
            <View style={s.sectionHead}>
              <View style={[s.sectionIcon, { backgroundColor: accent }]}>
                <Text style={s.sectionIconText}>H</Text>
              </View>
              <Text style={[s.sectionTitle, { color: accent }]}>
                {labels.education}
              </Text>
            </View>
            {profile.educations.map((edu) => (
              <View key={edu.id} style={{ marginBottom: 6 }}>
                <View style={s.rowBetween}>
                  <Text style={s.bold}>{edu.schoolName}</Text>
                  <Text style={s.muted}>
                    {formatCvMonthYear(edu.startDate, labels.present)} -{" "}
                    {formatCvMonthYear(edu.endDate, labels.present)}
                  </Text>
                </View>
                <Text>{edu.major}</Text>
                {edu.gpa && <Text style={s.muted}>GPA: {edu.gpa}</Text>}
              </View>
            ))}
          </View>
        )}

        {/* Certificates */}
        {profile.certificates.length > 0 && (
          <View style={s.sectionWrap}>
            <View style={s.sectionHead}>
              <View style={[s.sectionIcon, { backgroundColor: accent }]}>
                <Text style={s.sectionIconText}>C</Text>
              </View>
              <Text style={[s.sectionTitle, { color: accent }]}>
                {labels.certificates}
              </Text>
            </View>
            {profile.certificates.map((cert) => (
              <View key={cert.id} style={{ marginBottom: 6 }}>
                <Text style={s.bold}>{cert.name}</Text>
                <Text style={s.muted}>
                  {formatCvMonthYear(cert.issueDate, "")} · {cert.organization}
                </Text>
              </View>
            ))}
          </View>
        )}

        <Text
          style={s.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `${labels.pageLabel} ${pageNumber} / ${totalPages} - © ViecNgon.vn`
          }
        />
      </Page>
    </Document>
  );
}
