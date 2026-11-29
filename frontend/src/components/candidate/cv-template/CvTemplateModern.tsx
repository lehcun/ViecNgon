import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  Image,
  Svg,
  Polygon,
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
    fontSize: 9.3,
    color: "#1e293b",
    paddingBottom: 30,
    lineHeight: 1.42,
  },
  topSplit: { position: "relative", flexDirection: "row", minHeight: 162 },
  topBgSvg: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 595,
    height: 175,
  },
  topLeft: {
    width: "40%",
    paddingTop: 22,
    paddingLeft: 24,
    paddingRight: 28,
    paddingBottom: 28,
    justifyContent: "center",
  },
  topRight: {
    width: "60%",
    paddingTop: 20,
    paddingRight: 24,
    paddingLeft: 10,
    paddingBottom: 20,
    flexDirection: "row",
    gap: 14,
    alignItems: "flex-start",
  },
  name: { fontSize: 18, fontWeight: 700, color: "#ffffff" },
  role: { fontSize: 10, color: "#cbd5e1", marginTop: 3, marginBottom: 10 },
  contactLine: { fontSize: 8.4, color: "#f1f5f9", marginBottom: 3 },
  avatar: { width: 58, height: 58, borderRadius: 4, objectFit: "cover" },
  bodySplit: { flexDirection: "row", paddingHorizontal: 22, paddingTop: 18, gap: 20 },
  leftCol: { width: "36%" },
  rightCol: { width: "64%" },
  secTitle: {
    fontSize: 10.5,
    fontWeight: 700,
    textTransform: "uppercase",
    marginBottom: 7,
    letterSpacing: 0.4,
  },
  secBlock: { marginBottom: 14 },
  pillWrap: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  pill: {
    backgroundColor: "#eef2f6",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 3,
    fontSize: 8.5,
    fontWeight: 700,
    color: "#0f172a",
  },
  bold: { fontWeight: 700, color: "#0f172a" },
  muted: { fontSize: 8.5, color: "#64748b" },
  bottomBar: { position: "absolute", bottom: 0, left: 0, right: 0, height: 6 },
  footer: {
    position: "absolute",
    bottom: 12,
    right: 22,
    fontSize: 8,
    color: "#94a3b8",
  },
});

export default function CvTemplateModern({
  data,
  customization,
}: CvTemplateComponentProps) {
  const profile = resolveCandidateData(data);
  const accent = customization?.accentColor || "#0b2c4a";
  const labels = getCvLabels(customization?.language || "vi");
  const showYears = Boolean(customization?.showSkillYears);
  const dob = formatCvDob(profile.dateOfBirth);

  return (
    <Document title={`${data?.candidateName || "Ung vien"} - CV`}>
      <Page size="A4" style={s.page}>
        {/* Asymmetric Diagonal Polygon Header */}
        <View style={s.topSplit}>
          <Svg style={s.topBgSvg} viewBox="0 0 595 175">
            <Polygon points="0,0 595,0 595,126 0,145" fill="#f3f5f8" />
            <Polygon points="0,0 245,0 212,146 32,162 0,175" fill={accent} />
          </Svg>
          <View style={s.topLeft}>
            <Text style={s.name}>{profile.candidateName}</Text>
            {profile.profession && (
              <Text style={s.role}>{profile.profession}</Text>
            )}
            {profile.account?.phoneNumber && (
              <Text style={s.contactLine}>ĐT: {profile.account.phoneNumber}</Text>
            )}
            {profile.account?.email && (
              <Text style={s.contactLine}>{profile.account.email}</Text>
            )}
            {dob && <Text style={s.contactLine}>NS: {dob}</Text>}
            {profile.address && (
              <Text style={s.contactLine}>{profile.address}</Text>
            )}
          </View>

          <View style={s.topRight}>
            <View style={{ flex: 1 }}>
              <Text>{stripHtmlToPlain(profile.aboutMe)}</Text>
            </View>
            {profile.avatarUrl && (
              <Image src={profile.avatarUrl} style={s.avatar} />
            )}
          </View>
        </View>

        {/* 2-Column Body */}
        <View style={s.bodySplit}>
          {/* Left Column */}
          <View style={s.leftCol}>
            {profile.educations.length > 0 && (
              <View style={s.secBlock}>
                <Text style={[s.secTitle, { color: accent }]}>
                  {labels.education}
                </Text>
                {profile.educations.map((edu) => (
                  <View key={edu.id} style={{ marginBottom: 6 }}>
                    <Text style={s.bold}>{edu.schoolName}</Text>
                    <Text style={s.muted}>
                      {formatCvMonthYear(edu.startDate, labels.present)} -{" "}
                      {formatCvMonthYear(edu.endDate, labels.present)}
                    </Text>
                    <Text>{edu.major}</Text>
                    {edu.gpa && <Text style={s.muted}>GPA: {edu.gpa}</Text>}
                  </View>
                ))}
              </View>
            )}

            {profile.skills.length > 0 && (
              <View style={s.secBlock}>
                <Text style={[s.secTitle, { color: accent }]}>
                  {labels.skills}
                </Text>
                <View style={s.pillWrap}>
                  {profile.skills.map((sk) => (
                    <Text key={sk.skillId} style={s.pill}>
                      {sk.skillName}
                      {showYears && sk.level ? ` (${sk.level})` : ""}
                    </Text>
                  ))}
                </View>
              </View>
            )}

            {profile.languages.length > 0 && (
              <View style={s.secBlock}>
                <Text style={[s.secTitle, { color: accent }]}>
                  {labels.languages}
                </Text>
                {profile.languages.map((lang) => (
                  <View
                    key={lang.id}
                    style={{
                      backgroundColor: "#eef2f6",
                      padding: 6,
                      borderRadius: 3,
                      marginBottom: 4,
                    }}
                  >
                    <Text style={s.bold}>{lang.name}</Text>
                    {lang.proficiency && (
                      <Text style={s.muted}>{lang.proficiency}</Text>
                    )}
                  </View>
                ))}
              </View>
            )}

            {profile.certificates.length > 0 && (
              <View style={s.secBlock}>
                <Text style={[s.secTitle, { color: accent }]}>
                  {labels.certificates}
                </Text>
                {profile.certificates.map((cert) => (
                  <View key={cert.id} style={{ marginBottom: 6 }}>
                    <Text style={s.bold}>{cert.name}</Text>
                    <Text style={s.muted}>
                      {formatCvMonthYear(cert.issueDate, "")}
                    </Text>
                    <Text style={{ fontSize: 8.6 }}>{cert.organization}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* Right Column */}
          <View style={s.rightCol}>
            {profile.experiences.length > 0 && (
              <View style={s.secBlock}>
                <Text style={[s.secTitle, { color: accent }]}>
                  {labels.experience}
                </Text>
                {profile.experiences.map((exp) => (
                  <View
                    key={exp.id}
                    style={{
                      marginBottom: 10,
                      paddingBottom: 6,
                      borderBottomWidth: 0.6,
                      borderBottomColor: "#e2e8f0",
                    }}
                  >
                    <Text style={s.muted}>
                      {formatCvMonthYear(exp.startDate, labels.present)} -{" "}
                      {formatCvMonthYear(exp.endDate, labels.present)}
                    </Text>
                    <Text style={[s.bold, { marginVertical: 2 }]}>
                      {exp.position} | {exp.companyName}
                    </Text>
                    {exp.description && (
                      <Html stylesheet={cvHtmlStyles}>{exp.description}</Html>
                    )}
                  </View>
                ))}
              </View>
            )}

            {profile.portfolios.length > 0 && (
              <View style={s.secBlock}>
                <Text style={[s.secTitle, { color: accent }]}>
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
          </View>
        </View>

        <Text
          style={s.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `${labels.pageLabel} ${pageNumber} / ${totalPages} - © ViecNgon.vn`
          }
        />
        <View style={[s.bottomBar, { backgroundColor: accent }]} fixed />
      </Page>
    </Document>
  );
}
