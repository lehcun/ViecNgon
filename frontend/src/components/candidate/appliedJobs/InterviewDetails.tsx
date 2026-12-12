"use client";

import React from "react";
import toast from "react-hot-toast";
import {
  Calendar,
  CalendarPlus,
  Download,
  Hourglass,
  Clock,
  MonitorPlay,
  MapPin,
  LinkIcon,
  Copy,
  Lightbulb,
  User,
  Mail,
} from "lucide-react";
import type { InterviewScheduleItem } from "@viecngon/types";
import { buildGoogleCalendarUrl, downloadIcsFile } from "@/lib/calendar";
import { formatDateVN, toSafeHttpUrl } from "@/lib/formatters";
import { InterviewResponseActions } from "./InterviewResponseActions";

interface InterviewDetailsProps {
  applicationId?: string;
  jobTitle?: string;
  companyName?: string;
  interviews?: InterviewScheduleItem[];
}

export default function InterviewDetails({
  applicationId,
  jobTitle,
  companyName,
  interviews = [],
}: InterviewDetailsProps) {
  const latestInterview = interviews[0] ?? null;
  const scheduledDate = latestInterview?.scheduledAt
    ? new Date(latestInterview.scheduledAt)
    : null;
  const hasValidDate = Boolean(
    scheduledDate && !Number.isNaN(scheduledDate.getTime()),
  );
  const formattedTime = hasValidDate && scheduledDate
    ? `${scheduledDate.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      })} · ${formatDateVN(scheduledDate.toISOString())}`
    : "Đang chờ xác nhận từ HR";

  const isOffline = latestInterview?.mode === "OFFLINE";
  const meetingLink = !isOffline ? latestInterview?.meetingLink || null : null;

  const copyLink = async () => {
    if (!meetingLink) return;
    try {
      await navigator.clipboard.writeText(meetingLink);
      toast.success("Đã sao chép liên kết phòng họp!");
    } catch {
      toast.error("Không thể sao chép liên kết.");
    }
  };

  const calendarPayload =
    hasValidDate && scheduledDate
      ? {
          title: `Phỏng vấn ${jobTitle || "IT"} - ${companyName || "ViecNgon"}`,
          start: scheduledDate,
          durationMinutes: 60,
          details: latestInterview?.note || meetingLink || undefined,
          location: isOffline
            ? latestInterview?.location || undefined
            : meetingLink || undefined,
        }
      : null;

  return (
    <div className="mt-5 max-w-2xl mx-auto bg-surface-card rounded-xl border border-primary/25 shadow-xs relative overflow-hidden">
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />

      <div className="p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
              <Calendar size={18} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-text-main leading-snug">
                  {isOffline
                    ? "Lịch hẹn phỏng vấn trực tiếp"
                    : "Lịch hẹn phỏng vấn trực tuyến"}
                </h3>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-light text-success-text font-semibold text-[11px] border border-success-border">
                  <span className="w-1.5 h-1.5 rounded-full bg-success" />
                  {latestInterview?.status || "Đã lên lịch"}
                </span>
              </div>
              <p className="text-xs text-text-muted mt-0.5">
                Phỏng vấn cùng bộ phận tuyển dụng{" "}
                {companyName ? `tại ${companyName}` : ""}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 self-start md:self-auto bg-warning-light border border-warning-border text-warning-text px-3 py-1 rounded-full text-xs font-semibold">
            <Hourglass size={13} />
            <span>{latestInterview ? "Sắp diễn ra" : "Chờ cập nhật"}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-surface-subtle/70 p-3.5 rounded-xl flex items-start gap-2.5 border border-border-subtle">
            <div className="w-8 h-8 rounded-lg bg-primary-light flex items-center justify-center text-primary shrink-0">
              <Clock size={15} />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] text-text-muted uppercase font-semibold tracking-wider">
                Thời gian
              </span>
              <span className="text-sm font-bold text-text-main mt-0.5 tabular-nums">
                {formattedTime}
              </span>
              <span className="text-xs text-text-muted">GMT+7 (Việt Nam)</span>
            </div>
          </div>

          <div className="bg-surface-subtle/70 p-3.5 rounded-xl flex items-start gap-2.5 border border-border-subtle">
            <div className="w-8 h-8 rounded-lg bg-success-light flex items-center justify-center text-success-text shrink-0">
              {isOffline ? <MapPin size={15} /> : <MonitorPlay size={15} />}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] text-text-muted uppercase font-semibold tracking-wider">
                Hình thức
              </span>
              <span className="text-sm font-bold text-text-main mt-0.5">
                {isOffline ? "Trực tiếp" : "Google Meet"}
              </span>
              <span className="text-xs text-text-muted">
                {isOffline ? "Tại văn phòng" : "Phòng họp online"}
              </span>
            </div>
          </div>

          <div className="bg-surface-subtle/70 p-3.5 rounded-xl flex items-start gap-2.5 border border-border-subtle">
            <div className="w-8 h-8 rounded-lg bg-surface-card border border-border-default flex items-center justify-center text-text-secondary shrink-0">
              {isOffline ? <MapPin size={15} /> : <LinkIcon size={15} />}
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-[11px] text-text-muted uppercase font-semibold tracking-wider">
                {isOffline ? "Địa điểm" : "Đường dẫn"}
              </span>
              {isOffline ? (
                <span className="text-xs font-semibold text-text-main mt-0.5 wrap-break-word">
                  {latestInterview?.location || "Theo hướng dẫn trong email từ HR"}
                </span>
              ) : meetingLink ? (
                <>
                  <span className="text-xs font-semibold text-primary truncate mt-0.5">
                    {meetingLink}
                  </span>
                  <button
                    type="button"
                    onClick={copyLink}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline w-fit cursor-pointer"
                  >
                    <Copy size={12} /> Sao chép link
                  </button>
                </>
              ) : (
                <span className="text-xs text-text-muted mt-0.5">
                  HR sẽ gửi link họp qua email
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="bg-warning-light/60 p-3.5 rounded-xl flex items-start gap-3 border border-warning-border">
          <div className="w-7 h-7 rounded-full bg-surface-card text-warning-text flex items-center justify-center shrink-0 mt-0.5 border border-warning-border">
            <Lightbulb size={15} />
          </div>
          <div className="flex flex-col gap-0.5 text-xs text-text-secondary leading-relaxed">
            <span className="font-bold text-text-main">
              {latestInterview?.note
                ? "Lời nhắn & lưu ý từ Nhà tuyển dụng:"
                : "Lưu ý chuẩn bị trước buổi phỏng vấn:"}
            </span>
            <p className="whitespace-pre-line">
              {latestInterview?.note ||
                "Vui lòng kiểm tra email chi tiết lịch hẹn từ nhà tuyển dụng và chuẩn bị trước 5 phút để đảm bảo buổi phỏng vấn diễn ra thuận lợi."}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-surface-subtle/60 rounded-xl border border-border-subtle">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-info-light text-info-text flex items-center justify-center shrink-0 border border-info-border">
              <User size={16} />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-text-main">
                Bộ phận Tuyển dụng {companyName || "ViecNgon"}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-text-muted mt-0.5">
                <Mail size={12} /> Chi tiết lịch hẹn đã được gửi về email đăng ký của bạn
              </span>
            </div>
          </div>
        </div>

        {(() => {
          const safeMeetingUrl = toSafeHttpUrl(meetingLink);
          if (!safeMeetingUrl && !calendarPayload) return null;
          return (
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {safeMeetingUrl && (
                <a
                  href={safeMeetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors"
                >
                  <MonitorPlay size={15} /> Tham gia Google Meet
                </a>
              )}
            {calendarPayload && (
              <>
                <a
                  href={buildGoogleCalendarUrl(calendarPayload)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-border-default bg-surface-card hover:border-primary hover:text-primary text-xs font-semibold text-text-secondary transition-colors"
                >
                  <CalendarPlus size={14} />
                  <span>Thêm vào Google Calendar</span>
                </a>
                <button
                  type="button"
                  onClick={() => downloadIcsFile(calendarPayload)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-border-default bg-surface-card hover:border-primary hover:text-primary text-xs font-semibold text-text-secondary transition-colors cursor-pointer"
                >
                  <Download size={14} />
                  <span>Tải file .ics</span>
                </button>
              </>
            )}
            </div>
          );
        })()}

        {applicationId && latestInterview && (
          <InterviewResponseActions
            applicationId={applicationId}
            interview={latestInterview}
          />
        )}
      </div>
    </div>
  );
}
