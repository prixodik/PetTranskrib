import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import type { ThinkingConfigParam } from '@anthropic-ai/sdk/resources/messages';
import { LLM_MAX_OUTPUT_TOKENS, type AllowedModel } from '../../shared/limits.js';
import { ModelOutput } from '../../shared/schema.js';
import { buildUserMessage, SYSTEM_PROMPT } from './prompt.js';
import { LlmError, type LlmProvider, type SummarizeInput } from './types.js';

export interface AnthropicProviderOptions {
  model: AllowedModel;
  /** Для тестов: подменённый клиент. По умолчанию ключ берётся SDK из ANTHROPIC_API_KEY. */
  client?: Pick<Anthropic, 'messages'>;
  timeoutMs?: number;
}

/**
 * Задача простая (извлечение по схеме), поэтому размышления выключены: это дешевле и не съедает
 * лимит max_tokens. У Haiku 5.5 это `disabled` (допустимо при effort ≤ high), у Sonnet 5.5
 * `disabled` даёт 400, вместо него `between_tools` (справочник Claude API, раздел Thinking & Effort).
 */
function thinkingFor(model: AllowedModel): ThinkingConfigParam {
  return model === 'claude-sonnet-5-5' ? { type: 'between_tools' } : { type: 'disabled' };
}

export function createAnthropicProvider(options: AnthropicProviderOptions): LlmProvider {
  const client = options.client ?? new Anthropic({ timeout: options.timeoutMs ?? 45_000, maxRetries: 2 });

  return {
    name: 'anthropic',
    async summarize(input: SummarizeInput, signal?: AbortSignal) {
      let message;
      try {
        message = await client.messages.parse(
          {
            model: options.model,
            max_tokens: LLM_MAX_OUTPUT_TOKENS,
            system: SYSTEM_PROMPT,
            messages: [{ role: 'user', content: buildUserMessage(input) }],
            thinking: thinkingFor(options.model),
            output_config: { effort: 'low', format: zodOutputFormat(ModelOutput) },
          },
          { signal },
        );
      } catch (error) {
        throw mapSdkError(error);
      }

      if (message.stop_reason === 'refusal') throw new LlmError('llm_refused', 'model refused');
      if (message.stop_reason === 'max_tokens')
        throw new LlmError('llm_bad_response', 'output truncated at max_tokens');
      const parsed = ModelOutput.safeParse(message.parsed_output);
      if (!parsed.success) throw new LlmError('llm_bad_response', 'parsed_output missing or invalid');
      return parsed.data;
    },
  };
}

function mapSdkError(error: unknown): LlmError {
  if (error instanceof LlmError) return error;
  if (error instanceof Anthropic.APIConnectionTimeoutError)
    return new LlmError('timeout', 'anthropic timeout', { cause: error });
  if (error instanceof Anthropic.APIUserAbortError)
    return new LlmError('timeout', 'request aborted', { cause: error });
  if (error instanceof Anthropic.APIConnectionError)
    return new LlmError('llm_unavailable', 'anthropic connection error', { cause: error });
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return new LlmError('config_error', `anthropic auth error ${error.status}`, { cause: error });
  }
  if (error instanceof Anthropic.BadRequestError || error instanceof Anthropic.NotFoundError) {
    return new LlmError('config_error', `anthropic request rejected ${error.status}: ${error.message}`, {
      cause: error,
    });
  }
  // Нет ключа: SDK бросает CredentialsError (не APIError). Это ошибка настройки, а не недоступность модели.
  if (error instanceof Anthropic.CredentialsError)
    return new LlmError('config_error', 'anthropic credentials are not configured', { cause: error });
  if (error instanceof Anthropic.RateLimitError)
    return new LlmError('llm_unavailable', 'anthropic rate limited', { cause: error });
  if (error instanceof Anthropic.APIError)
    return new LlmError('llm_unavailable', `anthropic error ${error.status}`, { cause: error });
  return new LlmError('llm_unavailable', 'unexpected error', { cause: error });
}
