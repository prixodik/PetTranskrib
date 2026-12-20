import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as z from 'zod';
import { ModelOutput } from '../../shared/schema.js';
import { buildUserMessage, SYSTEM_PROMPT } from './prompt.js';
import { LlmError, type LlmProvider, type SummarizeInput } from './types.js';

/**
 * Провайдер для бесплатной локальной разработки: вместо API отвечает подагент Claude Code.
 * Сервер кладёт запрос в `<dir>/requests/<id>.json` и ждёт `<dir>/responses/<id>.json`.
 * Протокол описан в docs/agent-bridge.md. В продакшене запрещён (server/config.ts).
 */
export interface AgentBridgeOptions {
  dir?: string;
  timeoutMs?: number;
  pollMs?: number;
}

export interface BridgeRequestFile {
  id: string;
  createdAt: string;
  system: string;
  user: string;
  /** JSON Schema ответа: подагент обязан вернуть объект строго по ней. */
  responseSchema: unknown;
}

/** Ответ подагента: либо результат, либо ошибка (например, если отвечать нельзя). */
const BridgeResponseFile = z.union([z.object({ output: z.unknown() }), z.object({ error: z.string() })]);

export function createAgentBridgeProvider(options: AgentBridgeOptions = {}): LlmProvider {
  const dir = path.resolve(options.dir ?? process.env.LLM_BRIDGE_DIR ?? '.llm-bridge');
  const timeoutMs = options.timeoutMs ?? Number(process.env.LLM_BRIDGE_TIMEOUT_MS ?? 150_000);
  const pollMs = options.pollMs ?? 500;
  const responseSchema = z.toJSONSchema(ModelOutput);

  return {
    name: 'agent-bridge',
    timeoutMs,
    async summarize(input: SummarizeInput, signal?: AbortSignal) {
      const id = `${new Date().toISOString().replace(/[:.]/g, '-')}_${randomUUID().slice(0, 8)}`;
      const requestsDir = path.join(dir, 'requests');
      const responsesDir = path.join(dir, 'responses');
      await mkdir(requestsDir, { recursive: true });
      await mkdir(responsesDir, { recursive: true });

      const request: BridgeRequestFile = {
        id,
        createdAt: new Date().toISOString(),
        system: SYSTEM_PROMPT,
        user: buildUserMessage(input),
        responseSchema,
      };
      const requestPath = path.join(requestsDir, `${id}.json`);
      // Атомарная запись: подагент не увидит недописанный файл.
      await writeFile(`${requestPath}.tmp`, JSON.stringify(request, null, 2), 'utf8');
      await rename(`${requestPath}.tmp`, requestPath);

      const responsePath = path.join(responsesDir, `${id}.json`);
      const deadline = Date.now() + timeoutMs;
      try {
        while (Date.now() < deadline) {
          if (signal?.aborted) throw new LlmError('timeout', 'request aborted');
          const raw = await readFile(responsePath, 'utf8').catch(() => null);
          if (raw !== null) return parseResponse(raw);
          await sleep(pollMs);
        }
        throw new LlmError('timeout', `no bridge response within ${timeoutMs} ms`);
      } finally {
        await rm(requestPath, { force: true });
        // Ответ тоже убираем: в нём содержимое обработанного разговора, в том числе опоздавший после таймаута.
        await rm(responsePath, { force: true });
      }
    },
  };
}

function parseResponse(raw: string) {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (cause) {
    throw new LlmError('llm_bad_response', 'bridge response is not JSON', { cause });
  }
  const file = BridgeResponseFile.safeParse(json);
  if (!file.success) throw new LlmError('llm_bad_response', 'bridge response has neither output nor error');
  if ('error' in file.data) throw new LlmError('llm_unavailable', `bridge agent error: ${file.data.error}`);
  const out = ModelOutput.safeParse(file.data.output);
  if (!out.success)
    throw new LlmError('llm_bad_response', `bridge output fails schema: ${out.error.message}`);
  return out.data;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
