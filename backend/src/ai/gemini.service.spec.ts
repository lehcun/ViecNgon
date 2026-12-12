import { ServiceUnavailableException } from '@nestjs/common';
import { Type } from '@google/genai';
import { GeminiService } from './gemini.service';

describe('GeminiService', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, GEMINI_API_KEY: 'test-key' };
  });

  afterEach(() => {
    process.env = originalEnv;
    jest.restoreAllMocks();
  });

  const sampleSchema = {
    type: Type.OBJECT,
    properties: { ok: { type: Type.BOOLEAN } },
    required: ['ok'],
  };

  it('ném ServiceUnavailableException khi thiếu GEMINI_API_KEY', async () => {
    delete process.env.GEMINI_API_KEY;
    const service = new GeminiService();

    await expect(
      service.generateStructuredJson({
        systemInstruction: 'sys',
        prompt: 'p',
        responseSchema: sampleSchema,
      }),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('retry khi gặp lỗi 429 và thành công ở lần thử thứ 2', async () => {
    const service = new GeminiService();
    const generateContent = jest
      .fn()
      .mockRejectedValueOnce({ status: 429, message: 'RESOURCE_EXHAUSTED' })
      .mockResolvedValueOnce({ text: '{"ok":true}' });

    (service as unknown as { client: unknown }).client = {
      models: { generateContent },
    };
    (service as unknown as { discoveredModelsCache: string[] }).discoveredModelsCache =
      [];
    jest
      .spyOn(
        service as unknown as { sleep: (ms: number) => Promise<void> },
        'sleep',
      )
      .mockResolvedValue(undefined);

    const res = await service.generateStructuredJson<{ ok: boolean }>({
      systemInstruction: 'sys',
      prompt: 'p',
      responseSchema: sampleSchema,
      model: 'gemini-2.5-flash',
    });

    expect(res).toEqual({ ok: true });
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it('bỏ thinkingConfig và gọi lại ngay nếu model trả 400 khi kèm thinkingConfig', async () => {
    const service = new GeminiService();
    const generateContent = jest
      .fn()
      .mockRejectedValueOnce({ status: 400, message: 'INVALID_ARGUMENT' })
      .mockResolvedValueOnce({ text: '{"ok":true}' });

    (service as unknown as { client: unknown }).client = {
      models: { generateContent },
    };
    (service as unknown as { discoveredModelsCache: string[] }).discoveredModelsCache =
      [];

    const res = await service.generateStructuredJson<{ ok: boolean }>({
      systemInstruction: 'sys',
      prompt: 'p',
      responseSchema: sampleSchema,
      model: 'gemini-2.0-flash',
    });

    expect(res).toEqual({ ok: true });
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[0][0].config).toHaveProperty(
      'thinkingConfig',
    );
    expect(generateContent.mock.calls[1][0].config).not.toHaveProperty(
      'thinkingConfig',
    );
  });

  it('đánh dấu deadModels khi gặp 404 và giới hạn tối đa 3 model fallback', async () => {
    const service = new GeminiService();
    const generateContent = jest.fn().mockImplementation(({ model }) => {
      if (model === 'gemini-dead') {
        return Promise.reject({ status: 404, message: 'NOT_FOUND' });
      }
      return Promise.reject({ status: 429, message: 'rate limit' });
    });

    (service as unknown as { client: unknown }).client = {
      models: { generateContent },
    };
    (service as unknown as { discoveredModelsCache: string[] }).discoveredModelsCache =
      ['gemini-1', 'gemini-2', 'gemini-3', 'gemini-4', 'gemini-5'];
    jest
      .spyOn(
        service as unknown as { sleep: (ms: number) => Promise<void> },
        'sleep',
      )
      .mockResolvedValue(undefined);

    await expect(
      service.generateStructuredJson({
        systemInstruction: 'sys',
        prompt: 'p',
        responseSchema: sampleSchema,
        model: 'gemini-dead',
      }),
    ).rejects.toThrow(ServiceUnavailableException);

    const triedModels = new Set(
      generateContent.mock.calls.map((c) => (c[0] as { model: string }).model),
    );
    expect(triedModels.size).toBeLessThanOrEqual(3);

    generateContent.mockClear();
    generateContent.mockResolvedValue({ text: '{"ok":true}' });
    await service.generateStructuredJson({
      systemInstruction: 'sys',
      prompt: 'p',
      responseSchema: sampleSchema,
      model: 'gemini-dead',
    });
    expect(
      generateContent.mock.calls.some(
        (c) => (c[0] as { model: string }).model === 'gemini-dead',
      ),
    ).toBe(false);
  });
});
