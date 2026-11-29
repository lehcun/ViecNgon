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
    fontSize: 9.3,
    color: "#1e293b",
    paddingBottom: 34,
    lineHeight: 1.44,
  },
  headerBand: {
    backgroundColor: "#f2f3f5",
    paddingHorizontal: 28,
    paddingVertical: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  name: { fontSize: 22, fontWeight: 700, color: "#0f172a" },
  role: {
    fontSize: 9.8,
    fontWeight: 700,
    letterSpacing: 2.2,
    textTransform: "uppercase",
    color: "#334155",
    marginTop: 5,
  },
  avatar: {
    width: 66,
    height: 66,
    borderRadius: 999,
    objectFit: "cover",
    borderWidth: 2,
    borderColor: "#ffffff",
  },
  body: {
    flexDirection: "row",
    paddingHorizontal: 28,
    paddingTop: 18,
    gap: 18,
  },
  leftCol: {
    width: "34%",
    paddingRight: 14,
    borderRightWidth: 1,
    borderRightColor: "#e2e8f0",
  },
  rightCol: { width: "66%" },
  secBlock: { marginBottom: 14 },
  secTitle: {
    fontSize: 10.5,
    fontWeight: 700,
    textTransform: "uppercase",
    marginBottom: 6,
    letterSpacing: 0.4,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  pillWrap: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 4 },
  pill: {
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 3,
    fontSize: 8.5,
    fontWeight: 700,
    color: "#0f172a",
  },
  bold: { fontWeight: 700, color: "#0f172a" },
  muted: { fontSize: 8.5, color: "#64748b" },
  footer: {
    position: "absolute",
    bottom: 14,
    right: 28,
    fontSize: 8,
    color: "#94a3b8",
  },
});

export default function CvTemplateCreative({
  data,
  customization,
}: CvTemplateComponentProps) {
  const profile = resolveCandidateData(data);
  const accent = customization?.accentColor || "#dc2626";
  const labels = getCvLabels(customization?.language || "vi");
  const showYears = Boolean(customization?.showSkillYears);
  const dob = formatCvDob(profile.dateOfBirth);

  return (
    <Document title={`${data?.candidateName || "Ung vien"} - CV`}>
      <Page size="A4" style={s.page}>
        {/* Light Grey Header with Circular Avatar */}
        <View style={s.headerBand}>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{profile.candidateName}</Text>
            {profile.profession && (
              <Text style={s.role}>{profile.profession}</Text>
            )}
          </View>
          {profile.avatarUrl && (
            <Image src={profile.avatarUrl} style={s.avatar} />
          )}
        </View>

        {/* 2-Column Body with Vertical Divider */}
        <View style={s.body}>
          {/* Left Column */}
          <View style={s.leftCol}>
            <View style={s.secBlock}>
              <Text style={[s.secTitle, { color: accent }]}>
                {labels.contact}
              </Text>
              {profile.account?.phoneNumber && (
                <Text style={{ marginBottom: 2 }}>
                  ĐT: {profile.account.phoneNumber}
                </Text>
              )}
              {profile.account?.email && (
                <Text style={{ marginBottom: 2 }}>{profile.account.email}</Text>
              )}
              {dob && <Text style={{ marginBottom: 2 }}>NS: {dob}</Text>}
              {profile.address && <Text>{profile.address}</Text>}
            </View>

            {profile.aboutMe && (
              <View style={s.secBlock}>
                <Text style={[s.secTitle, { color: accent }]}>
                  {labels.about}
                </Text>
                <Text>{stripHtmlToPlain(profile.aboutMe)}</Text>
              </View>
            )}

            {profile.educations.length > 0 && (
              <View style={s.secBlock}>
                <Text style={[s.secTitle, { color: accent }]}>
                  {labels.education}
                </Text>
                {profile.educations.map((edu) => (
                  <View key={edu.id} style={{ marginBottom: 6 }}>
                    <Text style={s.bold}>{edu.schoolName}</Text>
                    <Text>{edu.major}</Text>
                    <Text style={s.muted}>
                      {formatCvMonthYear(edu.startDate, labels.present)} -{" "}
                      {formatCvMonthYear(edu.endDate, labels.present)}
                    </Text>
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
            )}

            {profile.languages.length > 0 && (
              <View style={s.secBlock}>
                <Text style={[s.secTitle, { color: accent }]}>
                  {labels.languages}
                </Text>
                {profile.languages.map((lang) => (
                  <Text key={lang.id}>
                    <Text style={s.bold}>{lang.name}</Text>
                    {lang.proficiency ? ` : ${lang.proficiency}` : ""}
                  </Text>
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
                  <View key={exp.id} style={{ marginBottom: 10 }}>
                    <View style={s.rowBetween}>
                      <Text style={[s.bold, { flex: 1 }]}>
                        {exp.position.toUpperCase()}
                      </Text>
                      <Text style={s.muted}>
                        {formatCvMonthYear(exp.startDate, labels.present)} -{" "}
                        {formatCvMonthYear(exp.endDate, labels.present)}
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

            {profile.certificates.length > 0 && (
              <View style={s.secBlock}>
                <Text style={[s.secTitle, { color: accent }]}>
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
          </View>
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
