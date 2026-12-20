import { ConfigError, readConfig } from '../server/config.js';
import { MemoryCounterStore } from '../server/limits/counterStore.js';
import { createProvider } from '../server/llm/index.js';
import { createSummarizeHandler, errorResponse } from '../server/summarize.js';

// Живёт, пока жив экземпляр функции: счётчики не общие между экземплярами (см. README).
const store = new MemoryCounterStore();
let handler: ((request: Request) => Promise<Response>) | null = null;

/** Vercel Function (Node.js runtime, Web-сигнатура `fetch`). */
export default {
  async fetch(request: Request): Promise<Response> {
    try {
      if (!handler) {
        const config = readConfig();
        handler = createSummarizeHandler({ config, provider: createProvider(config), store });
      }
      return await handler(request);
    } catch (error) {
      if (error instanceof ConfigError) {
        console.error('[summarize] config_error', { detail: error.message });
        return errorResponse('config_error');
      }
      console.error('[summarize] internal_error', { error: String(error) });
      return errorResponse('internal_error');
    }
  },
};
