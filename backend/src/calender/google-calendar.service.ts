import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Auth, google } from 'googleapis';

export interface CalendarEventResult {
  hangoutLink: string | null;
  calendarSynced: boolean;
  warning?: string;
}

@Injectable()
export class GoogleCalendarService {
  private readonly logger = new Logger(GoogleCalendarService.name);
  private oauth2Client: Auth.OAuth2Client;
  private readonly isConfigured: boolean;

  constructor() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

    this.isConfigured = Boolean(clientId && clientSecret && refreshToken);

    // @ts-expect-error: Bỏ qua lỗi xung đột type của google-auth-library trong Monorepo
    this.oauth2Client = new google.auth.OAuth2(clientId, clientSecret);
    if (refreshToken) {
      this.oauth2Client.setCredentials({
        refresh_token: refreshToken,
      });
    }
  }

  async createInterviewEvent(
    summary: string,
    description: string,
    startTime: string, // ISO String từ Frontend
    candidateEmail: string,
    hrEmail: string,
    createMeetLink: boolean,
  ): Promise<CalendarEventResult> {
    if (!this.isConfigured) {
      this.logger.warn(
        'Google Calendar chưa được cấu hình đủ biến môi trường; bỏ qua bước tạo sự kiện Calendar/Meet.',
      );
      return {
        hangoutLink: null,
        calendarSynced: false,
        warning:
          'Lịch phỏng vấn đã được lưu nhưng hệ thống chưa kết nối Google Calendar. Vui lòng gửi link họp trực tiếp cho ứng viên.',
      };
    }

    // @ts-expect-error: Bỏ qua lỗi xung đột type
    const calendar = google.calendar({
      version: 'v3',
      auth: this.oauth2Client,
    });

    try {
      const normalizedStartTime = this.normalizeIsoWithVnOffset(startTime);
      const startDate = new Date(normalizedStartTime);
      if (Number.isNaN(startDate.getTime())) {
        this.logger.warn(
          'Thời gian phỏng vấn không hợp lệ; tiếp tục lưu lịch không kèm Google Meet.',
        );
        return {
          hangoutLink: null,
          calendarSynced: false,
          warning:
            'Lịch phỏng vấn đã được lưu, nhưng thời gian không hợp lệ để đồng bộ Google Calendar.',
        };
      }

      // Mặc định phỏng vấn kéo dài 1 tiếng
      const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);

      const event: Record<string, unknown> = {
        summary,
        description,
        start: { dateTime: startDate.toISOString(), timeZone: 'Asia/Ho_Chi_Minh' },
        end: { dateTime: endDate.toISOString(), timeZone: 'Asia/Ho_Chi_Minh' },
        attendees: [{ email: candidateEmail }, { email: hrEmail }], // Mời cả HR và Ứng viên
      };

      // Yêu cầu Google tự động sinh link Google Meet
      if (createMeetLink) {
        event.conferenceData = {
          createRequest: {
            requestId: `interview-${randomUUID()}`,
            conferenceSolutionKey: { type: 'hangoutsMeet' },
          },
        };
      }

      const res = await calendar.events.insert(
        {
          calendarId: 'primary',
          requestBody: event,
          conferenceDataVersion: createMeetLink ? 1 : 0,
          sendUpdates: 'all', // Tự động gửi email thông báo từ Google đến Ứng viên
        },
        { timeout: 10000 },
      );

      return {
        hangoutLink: res.data.hangoutLink || null,
        calendarSynced: true,
      };
    } catch (error: unknown) {
      // Chỉ ghi log mã lỗi ngắn gọn, tuyệt đối không in raw GaxiosError (tránh lộ refresh_token)
      const safeErrorCode = this.extractSafeErrorCode(error);
      this.logger.warn(
        `Không thể đồng bộ Google Calendar (${safeErrorCode}); tiếp tục lưu lịch phỏng vấn không kèm link Meet.`,
      );

      const isInvalidGrant = safeErrorCode.includes('invalid_grant');
      return {
        hangoutLink: null,
        calendarSynced: false,
        warning: isInvalidGrant
          ? 'Lịch phỏng vấn đã được lưu, nhưng phiên kết nối Google Calendar đã hết hạn (invalid_grant) nên chưa tạo được link Google Meet tự động.'
          : 'Lịch phỏng vấn đã được lưu, nhưng tạm thời không thể đồng bộ Google Calendar để tạo link Google Meet.',
      };
    }
  }

  private normalizeIsoWithVnOffset(rawTime: string): string {
    const trimmed = rawTime.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return `${trimmed}T00:00:00+07:00`;
    }
    if (/(Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
      return trimmed;
    }
    if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(trimmed)) {
      return `${trimmed.replace(' ', 'T')}+07:00`;
    }
    return trimmed;
  }

  private extractSafeErrorCode(error: unknown): string {
    if (error && typeof error === 'object') {
      const errObj = error as {
        response?: { data?: { error?: unknown } };
        message?: unknown;
      };
      const apiErr = errObj.response?.data?.error;
      if (typeof apiErr === 'string' && apiErr.trim()) {
        return apiErr.trim();
      }
      if (typeof errObj.message === 'string' && errObj.message.trim()) {
        return errObj.message.slice(0, 120);
      }
    }
    return 'unknown_error';
  }
}
