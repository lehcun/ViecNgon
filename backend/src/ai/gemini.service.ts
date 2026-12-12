import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { GoogleGenAI, Schema } from '@google/genai';

const EXCLUDED_MODEL_KEYWORDS = [
  'embedding',
  'image',
  'tts',
  'audio',
  'aqa',
  'veo',
  'imagen',
  'robotics',
  'computer-use',
  'deep-research',
  'thinking',
];

const SAFE_STABLE_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];

@Injectable()
export class GeminiService implements OnModuleInit {
  private readonly logger = new Logger(GeminiService.name);
  private readonly client: GoogleGenAI | null;
  private readonly defaultModel =
    process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  private readonly fallbackModels = (process.env.GEMINI_FALLBACK_MODELS || '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  private discoveredModelsCache: string[] | null = null;
  private activeModel: string | null = null;
  private readonly deadModels = new Set<string>();

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      this.logger.warn(
        'GEMINI_API_KEY chưa được cấu hình trong biến môi trường.',
      );
      this.client = null;
    } else {
      this.client = new GoogleGenAI({ apiKey });
    }
  }

  onModuleInit() {
    void this.getAvailableFallbackModels();
  }

  /**
   * Gọi Google Gemini với Structured Outputs (JSON Schema),
   * tích hợp retry cho lỗi 429/503, tự bỏ thinkingConfig khi model không hỗ trợ và fallback model.
   */
  async generateStructuredJson<T>(options: {
    systemInstruction: string;
    prompt: string;
    responseSchema: Schema;
    model?: string;
    timeoutMs?: number;
    disableThinking?: boolean;
  }): Promise<T> {
    if (!this.client) {
      throw new ServiceUnavailableException(
        'Tính năng AI chưa được cấu hình (thiếu GEMINI_API_KEY).',
      );
    }

    const {
      systemInstruction,
      prompt,
      responseSchema,
      model = this.activeModel || this.defaultModel,
      timeoutMs = 20000,
      disableThinking = true,
    } = options;

    const dynamicFallbacks = await this.getAvailableFallbackModels();
    const candidateModels = Array.from(
      new Set([
        model,
        ...this.fallbackModels,
        ...SAFE_STABLE_MODELS,
        ...dynamicFallbacks,
      ]),
    )
      .filter((m) => !this.deadModels.has(m))
      .slice(0, 3);

    const maxAttemptsPerModel = 2;
    const totalBudgetMs = Math.max(timeoutMs * 2, 45_000);
    const deadlineAt = Date.now() + totalBudgetMs;
    let lastError: unknown;
    let lastModel = model;

    for (const currentModel of candidateModels) {
      if (Date.now() >= deadlineAt) break;
      lastModel = currentModel;
      for (let attempt = 1; attempt <= maxAttemptsPerModel; attempt++) {
        const remainingMs = deadlineAt - Date.now();
        if (remainingMs <= 0) break;

        try {
          const response = await this.callGenerateContent({
            model: currentModel,
            prompt,
            systemInstruction,
            responseSchema,
            timeoutMs: Math.min(timeoutMs, remainingMs),
            disableThinking,
          });

          const rawText = response.text;
          if (!rawText) {
            throw new InternalServerErrorException(
              'AI không trả về dữ liệu hợp lệ.',
            );
          }

          if (this.activeModel !== currentModel) {
            this.activeModel = currentModel;
            this.logger.log(`Sử dụng model Gemini khả dụng: ${currentModel}`);
          }

          return JSON.parse(rawText) as T;
        } catch (error) {
          lastError = error;
          const isRetryable = this.isRetryableError(error);

          if (this.isNotFoundError(error)) {
            this.deadModels.add(currentModel);
            this.logger.warn(
              `Model ${currentModel} không khả dụng (404), bỏ qua cho các lần gọi sau.`,
            );
            break;
          }

          if (
            this.isBadRequestError(error) &&
            !this.isInvalidApiKeyError(error)
          ) {
            this.logger.warn(
              `Model ${currentModel} trả về 400 (không tương thích cấu hình/schema), chuyển sang model dự phòng...`,
            );
            break;
          }

          if (isRetryable && attempt < maxAttemptsPerModel) {
            const delayMs = attempt * 1000;
            if (Date.now() + delayMs >= deadlineAt) {
              break;
            }
            this.logger.warn(
              `Gemini API (${currentModel}) gặp lỗi tạm thời (lần ${attempt}/${maxAttemptsPerModel}), thử lại sau ${delayMs}ms...`,
            );
            await this.sleep(delayMs);
            continue;
          }

          if (isRetryable) {
            this.logger.warn(
              `Model ${currentModel} đang quá tải, chuyển sang model dự phòng nếu có...`,
            );
          }
          break;
        }
      }

      const canFallbackModel =
        this.isRetryableError(lastError) ||
        this.isNotFoundError(lastError) ||
        (this.isBadRequestError(lastError) &&
          !this.isInvalidApiKeyError(lastError));

      if (!canFallbackModel) {
        break;
      }
    }

    this.logger.error(
      `Lỗi khi gọi Gemini API (model=${lastModel}):`,
      lastError,
    );

    if (this.isRetryableError(lastError)) {
      throw new ServiceUnavailableException(
        'Hệ thống AI đang quá tải hoặc vượt giới hạn lượt gọi. Vui lòng thử lại sau ít phút.',
      );
    }

    if (
      lastError instanceof SyntaxError ||
      lastError instanceof InternalServerErrorException
    ) {
      throw new InternalServerErrorException(
        'Không thể phân tích dữ liệu trả về từ AI.',
      );
    }

    throw new ServiceUnavailableException(
      'Không thể kết nối đến dịch vụ AI. Vui lòng thử lại sau.',
    );
  }

  private async getAvailableFallbackModels(): Promise<string[]> {
    if (this.discoveredModelsCache) {
      return this.discoveredModelsCache;
    }
    if (!this.client) return [];

    try {
      const pager = await this.client.models.list();
      const models: string[] = [];
      for await (const m of pager) {
        const name = (m.name || '').replace(/^models\//, '');
        const isExcluded = EXCLUDED_MODEL_KEYWORDS.some((kw) =>
          name.includes(kw),
        );
        if (
          name.startsWith('gemini-') &&
          !isExcluded &&
          (!m.supportedActions ||
            m.supportedActions.includes('generateContent'))
        ) {
          models.push(name);
        }
      }

      models.sort(
        (a, b) => this.rankModelPriority(a) - this.rankModelPriority(b),
      );
      this.discoveredModelsCache = models.slice(0, 6);
      return this.discoveredModelsCache;
    } catch {
      return [];
    }
  }

  private rankModelPriority(name: string): number {
    const isUnstable = name.includes('exp') || name.includes('preview');
    const isFlash = name.includes('flash');
    if (isFlash && !isUnstable) return 0;
    if (!isUnstable) return 1;
    if (isFlash) return 2;
    return 3;
  }

  private getErrorMetadata(error: unknown): {
    status?: number;
    message: string;
  } {
    if (!error || typeof error !== 'object') {
      return { message: '' };
    }
    const err = error as { status?: number; code?: number; message?: string };
    return {
      status: err.status ?? err.code,
      message: (err.message ?? '').toLowerCase(),
    };
  }

  private isNotFoundError(error: unknown): boolean {
    const { status, message } = this.getErrorMetadata(error);
    return status === 404 || message.includes('not_found');
  }

  private isBadRequestError(error: unknown): boolean {
    const { status, message } = this.getErrorMetadata(error);
    return status === 400 || message.includes('invalid_argument');
  }

  private isInvalidApiKeyError(error: unknown): boolean {
    const { message } = this.getErrorMetadata(error);
    return (
      message.includes('api key not valid') ||
      message.includes('api_key_invalid')
    );
  }

  private isRetryableError(error: unknown): boolean {
    const { status, message } = this.getErrorMetadata(error);
    if (status === 429 || status === 503) return true;

    return (
      message.includes('429') ||
      message.includes('rate limit') ||
      message.includes('resource_exhausted') ||
      message.includes('503') ||
      message.includes('timeout')
    );
  }

  private async callGenerateContent(params: {
    model: string;
    prompt: string;
    systemInstruction: string;
    responseSchema: Schema;
    timeoutMs: number;
    disableThinking: boolean;
  }) {
    const {
      model,
      prompt,
      systemInstruction,
      responseSchema,
      timeoutMs,
      disableThinking,
    } = params;

    const baseConfig = {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema,
      temperature: 0.1,
    };

    try {
      return await this.withTimeout(
        this.client!.models.generateContent({
          model,
          contents: prompt,
          config: disableThinking
            ? {
                ...baseConfig,
                thinkingConfig: { thinkingBudget: 0 },
              }
            : baseConfig,
        }),
        timeoutMs,
      );
    } catch (error) {
      if (
        disableThinking &&
        this.isBadRequestError(error) &&
        !this.isInvalidApiKeyError(error)
      ) {
        this.logger.warn(
          `Model ${model} trả về 400 khi kèm thinkingConfig, thử gọi lại không kèm thinkingConfig...`,
        );
        return await this.withTimeout(
          this.client!.models.generateContent({
            model,
            contents: prompt,
            config: baseConfig,
          }),
          timeoutMs,
        );
      }
      throw error;
    }
  }

  private async withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            reject(new Error(`Gemini request timeout after ${ms}ms`));
          }, ms);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
