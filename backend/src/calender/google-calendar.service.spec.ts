import { google } from 'googleapis';
import { GoogleCalendarService } from './google-calendar.service';

describe('GoogleCalendarService', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  it('trả về cảnh báo khi chưa cấu hình đủ biến môi trường Google Calendar', async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.GOOGLE_REFRESH_TOKEN;

    const service = new GoogleCalendarService();
    const res = await service.createInterviewEvent(
      'PV Backend',
      'Mô tả',
      '2026-12-10T09:00:00',
      'uv@test.com',
      'hr@test.com',
      true,
    );

    expect(res.calendarSynced).toBe(false);
    expect(res.hangoutLink).toBeNull();
    expect(res.warning).toBeDefined();
  });

  it('chuẩn hóa ISO không có múi giờ theo +07:00, truyền timeout 10000ms và requestId UUID', async () => {
    process.env.GOOGLE_CLIENT_ID = 'id';
    process.env.GOOGLE_CLIENT_SECRET = 'secret';
    process.env.GOOGLE_REFRESH_TOKEN = 'refresh';

    const insertMock = jest.fn().mockResolvedValue({
      data: { hangoutLink: 'https://meet.google.com/abc-defg-hij' },
    });
    jest.spyOn(google, 'calendar').mockReturnValue({
      events: { insert: insertMock },
    } as never);

    const service = new GoogleCalendarService();
    const res = await service.createInterviewEvent(
      'PV Backend',
      'Online',
      '2026-12-10T09:00:00',
      'uv@test.com',
      'hr@test.com',
      true,
    );

    expect(res).toEqual({
      hangoutLink: 'https://meet.google.com/abc-defg-hij',
      calendarSynced: true,
    });
    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        calendarId: 'primary',
        conferenceDataVersion: 1,
        requestBody: expect.objectContaining({
          start: {
            dateTime: '2026-12-10T02:00:00.000Z',
            timeZone: 'Asia/Ho_Chi_Minh',
          },
          end: {
            dateTime: '2026-12-10T03:00:00.000Z',
            timeZone: 'Asia/Ho_Chi_Minh',
          },
          conferenceData: {
            createRequest: {
              requestId: expect.stringMatching(
                /^interview-[0-9a-f]{8}-[0-9a-f]{4}-/,
              ),
              conferenceSolutionKey: { type: 'hangoutsMeet' },
            },
          },
        }),
      }),
      { timeout: 10000 },
    );
  });

  it('xử lý chuỗi thời gian lỗi và lỗi invalid_grant an toàn không ném exception', async () => {
    process.env.GOOGLE_CLIENT_ID = 'id';
    process.env.GOOGLE_CLIENT_SECRET = 'secret';
    process.env.GOOGLE_REFRESH_TOKEN = 'refresh';

    const insertMock = jest.fn().mockRejectedValue({
      response: { data: { error: 'invalid_grant' } },
      config: { data: 'secret_refresh_token' },
    });
    jest.spyOn(google, 'calendar').mockReturnValue({
      events: { insert: insertMock },
    } as never);

    const service = new GoogleCalendarService();

    const invalidDateRes = await service.createInterviewEvent(
      'PV',
      '',
      'not-a-date',
      'uv@test.com',
      'hr@test.com',
      false,
    );
    expect(invalidDateRes.calendarSynced).toBe(false);
    expect(insertMock).not.toHaveBeenCalled();

    const grantErrRes = await service.createInterviewEvent(
      'PV',
      '',
      '2026-12-10T09:00:00.000Z',
      'uv@test.com',
      'hr@test.com',
      true,
    );
    expect(grantErrRes.calendarSynced).toBe(false);
    expect(grantErrRes.hangoutLink).toBeNull();
    expect(grantErrRes.warning).toContain('invalid_grant');
  });
});
