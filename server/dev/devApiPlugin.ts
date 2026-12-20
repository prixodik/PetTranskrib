import type { IncomingMessage, ServerResponse } from 'node:http';
import { loadEnv, type Plugin, type ViteDevServer } from 'vite';

/**
 * Локальная разработка без Vercel CLI: Vite отдаёт запросы `/api/summarize`
 * тому же обработчику `fetch`, который Vercel запускает в продакшене.
 * В продакшене плагин не участвует (только `vite dev`).
 */
export function devApiPlugin(): Plugin {
  return {
    name: 'protocolist-dev-api',
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      // Серверные переменные из .env.local и т. п. (Vite сам кладёт их только в import.meta.env с префиксом VITE_).
      // Переменные, уже заданные в окружении процесса, имеют приоритет.
      const fileEnv = loadEnv(server.config.mode, server.config.envDir || server.config.root, '');
      for (const [key, value] of Object.entries(fileEnv)) process.env[key] ??= value;
      server.middlewares.use('/api/summarize', (req, res, next) => {
        handle(server, req, res).catch(next);
      });
    },
  };
}

async function handle(server: ViteDevServer, req: IncomingMessage, res: ServerResponse) {
  // ssrLoadModule подхватывает правки обработчика без перезапуска dev-сервера.
  const mod = (await server.ssrLoadModule('/api/summarize.ts')) as {
    default: { fetch: (request: Request) => Promise<Response> };
  };
  const request = await toWebRequest(req);
  const response = await mod.default.fetch(request);
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.end(Buffer.from(await response.arrayBuffer()));
}

async function toWebRequest(req: IncomingMessage): Promise<Request> {
  const url = new URL(req.originalUrl ?? req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) value.forEach((v) => headers.append(key, v));
    else if (value !== undefined) headers.set(key, value);
  }
  if (!headers.has('x-forwarded-for') && req.socket.remoteAddress) {
    headers.set('x-forwarded-for', req.socket.remoteAddress);
  }
  const method = req.method ?? 'GET';
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const body = hasBody ? await readBody(req) : undefined;
  return new Request(url, { method, headers, body: body ? new Uint8Array(body) : undefined });
}

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

declare module 'node:http' {
  interface IncomingMessage {
    originalUrl?: string;
  }
}
