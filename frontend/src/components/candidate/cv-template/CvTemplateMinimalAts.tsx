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
    color: "#0f172a",
    paddingTop: 28,
    paddingBottom: 36,
    paddingHorizontal: 34,
    lineHeight: 1.45,
  },
  header: { alignItems: "center", marginBottom: 16 },
  name: { fontSize: 22, fontWeight: 700, color: "#0f172a" },
  role: {
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: 2.2,
    textTransform: "uppercase",
    color: "#334155",
    marginTop: 4,
  },
  contactLine: {
    fontSize: 8.8,
    color: "#334155",
    marginTop: 6,
    textAlign: "center",
  },
  section: { marginBottom: 13 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    textTransform: "uppercase",
    borderBottomWidth: 1.5,
    paddingBottom: 3,
    marginBottom: 7,
    letterSpacing: 0.4,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  bold: { fontWeight: 700, color: "#0f172a" },
  muted: { fontSize: 8.8, color: "#475569" },
  skillRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  skillText: { fontSize: 9.2, fontWeight: 700, color: "#0f172a" },
  footer: {
    position: "absolute",
    bottom: 14,
    right: 34,
    fontSize: 8,
    color: "#94a3b8",
  },
});

export default function CvTemplateMinimalAts({
  data,
  customization,
}: CvTemplateComponentProps) {
  const profile = resolveCandidateData(data);
  const accent = customization?.accentColor || "#0f172a";
  const labels = getCvLabels(customization?.language || "vi");
  const showYears = Boolean(customization?.showSkillYears);
  const dob = formatCvDob(profile.dateOfBirth);

  const contactTop = [
    profile.account?.phoneNumber,
    profile.account?.email,
    dob,
  ]
    .filter(Boolean)
    .join("   •   ");

  return (
    <Document title={`${data?.candidateName || "Ung vien"} - CV`}>
      <Page size="A4" style={s.page}>
        {/* Centered Minimal Header */}
        <View style={s.header}>
          <Text style={[s.name, { color: accent }]}>{profile.candidateName}</Text>
          {profile.profession && (
            <Text style={s.role}>{profile.profession}</Text>
          )}
          {contactTop && <Text style={s.contactLine}>{contactTop}</Text>}
          {profile.address && (
            <Text style={[s.contactLine, { marginTop: 2 }]}>
              {profile.address}
            </Text>
          )}
        </View>

        {/* About */}
        {profile.aboutMe && (
          <View style={s.section}>
            <Text
              style={[
                s.sectionTitle,
                { color: accent, borderBottomColor: accent },
              ]}
            >
              {labels.about}
            </Text>
            <Text>{stripHtmlToPlain(profile.aboutMe)}</Text>
          </View>
        )}

        {/* Experience */}
        {profile.experiences.length > 0 && (
          <View style={s.section}>
            <Text
              style={[
                s.sectionTitle,
                { color: accent, borderBottomColor: accent },
              ]}
            >
              {labels.experience}
            </Text>
            {profile.experiences.map((exp) => (
              <View key={exp.id} style={{ marginBottom: 9 }}>
                <View style={s.rowBetween}>
                  <Text style={[s.bold, { flex: 1 }]}>{exp.position}</Text>
                  <Text style={s.bold}>
                    {formatCvMonthYear(exp.startDate, labels.present)} -{" "}
                    {formatCvMonthYear(exp.endDate, labels.present).toUpperCase()}
                  </Text>
                </View>
                <Text style={[s.bold, { color: "#475569", marginBottom: 3 }]}>
                  {exp.companyName}
                </Text>
                {exp.description && (
                  <Html stylesheet={cvHtmlStyles}>{exp.description}</Html>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Education */}
        {profile.educations.length > 0 && (
          <View style={s.section}>
            <Text
              style={[
                s.sectionTitle,
                { color: accent, borderBottomColor: accent },
              ]}
            >
              {labels.education}
            </Text>
            {profile.educations.map((edu) => (
              <View key={edu.id} style={{ marginBottom: 6 }}>
                <View style={s.rowBetween}>
                  <Text style={[s.bold, { flex: 1 }]}>{edu.schoolName}</Text>
                  <Text style={s.bold}>
                    {formatCvMonthYear(edu.startDate, labels.present)} -{" "}
                    {formatCvMonthYear(edu.endDate, labels.present).toUpperCase()}
                  </Text>
                </View>
                <Text>{edu.major}</Text>
                {edu.gpa && <Text style={s.muted}>GPA: {edu.gpa}</Text>}
              </View>
            ))}
          </View>
        )}

        {/* Skills */}
        {profile.skills.length > 0 && (
          <View style={s.section}>
            <Text
              style={[
                s.sectionTitle,
                { color: accent, borderBottomColor: accent },
              ]}
            >
              {labels.skills}
            </Text>
            <View style={s.skillRow}>
              <Text style={[s.bold, { marginRight: 8 }]}>
                {labels.coreSkills}:
              </Text>
              {profile.skills.map((sk) => (
                <Text key={sk.skillId} style={s.skillText}>
                  {sk.skillName}
                  {showYears && sk.level ? ` (${sk.level})` : ""}
                </Text>
              ))}
            </View>
          </View>
        )}

        {/* Languages */}
        {profile.languages.length > 0 && (
          <View style={s.section}>
            <Text
              style={[
                s.sectionTitle,
                { color: accent, borderBottomColor: accent },
              ]}
            >
              {labels.languages}
            </Text>
            <View style={s.skillRow}>
              {profile.languages.map((lang) => (
                <Text key={lang.id} style={s.skillText}>
                  {lang.name}
                  {lang.proficiency ? ` (${lang.proficiency})` : ""}
                </Text>
              ))}
            </View>
          </View>
        )}

        {/* Projects */}
        {profile.portfolios.length > 0 && (
          <View style={s.section}>
            <Text
              style={[
                s.sectionTitle,
                { color: accent, borderBottomColor: accent },
              ]}
            >
              {labels.projects}
            </Text>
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

        {/* Certificates */}
        {profile.certificates.length > 0 && (
          <View style={s.section}>
            <Text
              style={[
                s.sectionTitle,
                { color: accent, borderBottomColor: accent },
              ]}
            >
              {labels.certificates}
            </Text>
            {profile.certificates.map((cert) => (
              <View key={cert.id} style={{ marginBottom: 6 }}>
                <View style={s.rowBetween}>
                  <Text style={[s.bold, { flex: 1 }]}>{cert.name}</Text>
                  <Text style={s.muted}>
                    {formatCvMonthYear(cert.issueDate, "")}
                  </Text>
                </View>
                <Text style={s.muted}>{cert.organization}</Text>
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
