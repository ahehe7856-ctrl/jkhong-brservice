import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { handleEvaluateRequest } from './api/evaluate.ts';
import { handleRoleplayRequest } from './api/roleplay.ts';
import { handleVocConvertRequest } from './api/voc-convert.ts';

function loadEnvKeyIfPresent() {
  if (process.env.OPENAI_API_KEY) return;
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function localApiMiddlewarePlugin(): Plugin {
  return {
    name: 'br-local-api-middleware',
    configureServer(server) {
      loadEnvKeyIfPresent();
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/') || req.method !== 'POST') {
          next();
          return;
        }

        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', async () => {
          try {
            const raw = Buffer.concat(chunks).toString('utf-8');
            const body = raw ? JSON.parse(raw) : {};
            let result: unknown = { fallback: true };

            if (req.url === '/api/roleplay') {
              result = await handleRoleplayRequest(body);
            } else if (req.url === '/api/evaluate') {
              result = await handleEvaluateRequest(body);
            } else if (req.url === '/api/voc-convert') {
              result = await handleVocConvertRequest(body);
            }

            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(result));
          } catch {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ fallback: true }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiMiddlewarePlugin()],
});
