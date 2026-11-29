import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
} from "@react-pdf/renderer";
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
    paddingBottom: 34,
    lineHeight: 1.45,
  },
  header: {
    flexDirection: "row",
    paddingVertical: 22,
    paddingHorizontal: 30,
    gap: 18,
    alignItems: "center",
  },
  avatar: { width: 66, height: 66, borderRadius: 4, objectFit: "cover" },
  headerInfo: { flex: 1 },
  name: { fontSize: 21, fontWeight: 700, color: "#ffffff" },
  role: {
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: "#e2e8f0",
    marginTop: 4,
  },
  contactGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 10,
    gap: 6,
  },
  contactItem: { width: "48%", fontSize: 8.8, color: "#f1f5f9" },
  body: { paddingHorizontal: 30, paddingTop: 16 },
  sectionRow: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    gap: 16,
  },
  leftCol: { width: "22%" },
  rightCol: { width: "78%" },
  sectionLabel: { fontSize: 10.5, fontWeight: 700, color: "#0f172a" },
  pillWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  pill: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 3,
    fontSize: 8.8,
    fontWeight: 700,
    color: "#0f172a",
  },
  bold: { fontWeight: 700, color: "#0f172a" },
  muted: { fontSize: 8.8, color: "#64748b" },
  footer: {
    position: "absolute",
    bottom: 14,
    right: 30,
    fontSize: 8,
    color: "#94a3b8",
  },
});

export default function CvTemplateClassic({
  data,
  customization,
}: CvTemplateComponentProps) {
  const profile = resolveCandidateData(data);
  const accent = customization?.accentColor || "#373e47";
  const labels = getCvLabels(customization?.language || "vi");
  const showYears = Boolean(customization?.showSkillYears);
  const dob = formatCvDob(profile.dateOfBirth);

  return (
    <Document title={`${data?.candidateName || "Ung vien"} - CV`}>
      <Page size="A4" style={s.page}>
        {/* Full-width dark banner header */}
        <View style={[s.header, { backgroundColor: accent }]}>
          {profile.avatarUrl && (
            <Image src={profile.avatarUrl} style={s.avatar} />
          )}
          <View style={s.headerInfo}>
            <Text style={s.name}>{profile.candidateName}</Text>
            {profile.profession && (
              <Text style={s.role}>{profile.profession}</Text>
            )}
            <View style={s.contactGrid}>
              {profile.account?.phoneNumber && (
                <Text style={s.contactItem}>
                  ĐT: {profile.account.phoneNumber}
                </Text>
              )}
              {dob && <Text style={s.contactItem}>NS: {dob}</Text>}
              {profile.account?.email && (
                <Text style={s.contactItem}>{profile.account.email}</Text>
              )}
              {profile.address && (
                <Text style={s.contactItem}>{profile.address}</Text>
              )}
            </View>
          </View>
        </View>

        <View style={s.body}>
          {/* About me */}
          {profile.aboutMe && (
            <View style={s.sectionRow}>
              <View style={s.leftCol}>
                <Text style={s.sectionLabel}>{labels.about}</Text>
              </View>
              <View style={s.rightCol}>
                <Text>{stripHtmlToPlain(profile.aboutMe)}</Text>
              </View>
            </View>
          )}

          {/* Education */}
          {profile.educations.length > 0 && (
            <View style={s.sectionRow}>
              <View style={s.leftCol}>
                <Text style={s.sectionLabel}>{labels.education}</Text>
              </View>
              <View style={s.rightCol}>
                {profile.educations.map((edu) => (
                  <View key={edu.id} style={{ marginBottom: 6 }}>
                    <Text style={s.bold}>{edu.schoolName}</Text>
                    <Text style={s.muted}>
                      {formatCvMonthYear(edu.startDate, labels.present)} -{" "}
                      {formatCvMonthYear(edu.endDate, labels.present)} |{" "}
                      {edu.major}
                    </Text>
                    {edu.gpa && <Text style={s.muted}>GPA: {edu.gpa}</Text>}
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Skills */}
          {profile.skills.length > 0 && (
            <View style={s.sectionRow}>
              <View style={s.leftCol}>
                <Text style={s.sectionLabel}>{labels.skills}</Text>
              </View>
              <View style={s.rightCol}>
                <Text style={s.bold}>{labels.coreSkills}</Text>
                <View style={s.pillWrap}>
                  {profile.skills.map((sk) => (
                    <Text key={sk.skillId} style={s.pill}>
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
            <View style={s.sectionRow}>
              <View style={s.leftCol}>
                <Text style={s.sectionLabel}>{labels.experience}</Text>
              </View>
              <View style={s.rightCol}>
                {profile.experiences.map((exp) => (
                  <View key={exp.id} style={{ marginBottom: 10 }}>
                    <Text style={s.muted}>
                      {formatCvMonthYear(exp.startDate, labels.present)} -{" "}
                      {formatCvMonthYear(exp.endDate, labels.present)}
                    </Text>
                    <Text style={[s.bold, { marginVertical: 2 }]}>
                      {exp.position.toUpperCase()} | {exp.companyName}
                    </Text>
                    {exp.description && (
                      <Html stylesheet={cvHtmlStyles}>{exp.description}</Html>
                    )}
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Languages */}
          {profile.languages.length > 0 && (
            <View style={s.sectionRow}>
              <View style={s.leftCol}>
                <Text style={s.sectionLabel}>{labels.languages}</Text>
              </View>
              <View style={s.rightCol}>
                {profile.languages.map((lang) => (
                  <Text key={lang.id}>
                    <Text style={s.bold}>{lang.name}</Text>
                    {lang.proficiency ? ` : ${lang.proficiency}` : ""}
                  </Text>
                ))}
              </View>
            </View>
          )}

          {/* Projects */}
          {profile.portfolios.length > 0 && (
            <View style={s.sectionRow}>
              <View style={s.leftCol}>
                <Text style={s.sectionLabel}>{labels.projects}</Text>
              </View>
              <View style={s.rightCol}>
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
            </View>
          )}

          {/* Certificates */}
          {profile.certificates.length > 0 && (
            <View style={[s.sectionRow, { borderBottomWidth: 0 }]}>
              <View style={s.leftCol}>
                <Text style={s.sectionLabel}>{labels.certificates}</Text>
              </View>
              <View style={s.rightCol}>
                {profile.certificates.map((cert) => (
                  <View key={cert.id} style={{ marginBottom: 6 }}>
                    <Text style={s.bold}>{cert.name}</Text>
                    <Text style={s.muted}>
                      {formatCvMonthYear(cert.issueDate, "")} |{" "}
                      {cert.organization}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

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
