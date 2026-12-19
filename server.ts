import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface AnalysisPayload {
  metrics: {
    completionRatePct: number;
    completedTasksCount: number;
    totalTasksCount: number;
    pendingTasksCount: number;
    overdueTasksCount: number;
    activeGoalsCount: number;
    focusMinutesToday: number;
    totalActivityMinutesToday: number;
    focusSessionsToday: number;
    studyMinutesToday: number;
    fitnessMinutesToday: number;
  };
  weeklyStats: {
    tasksDoneWeek: number;
    focusMinutesWeek: number;
    educationMinutesWeek: number;
    fitnessMinutesWeek: number;
    avgGoalProgressPct: number;
    peakHourLabel: string | null;
    bestDayLabelEn: string | null;
  };
  categoryCounts: Record<string, number>;
}

const RECOMMENDATIONS_SCHEMA = {
  type: 'object',
  properties: {
    dailySummaryAr: { type: 'string' },
    dailySummaryEn: { type: 'string' },
    weeklyReportAr: { type: 'string' },
    weeklyReportEn: { type: 'string' },
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: { type: 'string' },
          priority: { type: 'string' },
          titleAr: { type: 'string' },
          titleEn: { type: 'string' },
          bodyAr: { type: 'string' },
          bodyEn: { type: 'string' },
          actionRoute: { type: 'string' },
        },
        required: ['type', 'priority', 'titleAr', 'titleEn', 'bodyAr', 'bodyEn', 'actionRoute'],
      },
    },
  },
  required: ['dailySummaryAr', 'dailySummaryEn', 'weeklyReportAr', 'weeklyReportEn', 'recommendations'],
};

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/recommendations/analyze', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.json({ configured: false, recommendations: [] });
      return;
    }

    const body = req.body as Partial<AnalysisPayload> | undefined;
    if (
      !body ||
      typeof body.metrics !== 'object' ||
      body.metrics === null ||
      typeof body.weeklyStats !== 'object' ||
      body.weeklyStats === null
    ) {
      res.status(400).json({ error: 'Invalid analytics payload' });
      return;
    }

    const clampNum = (v: unknown, max = 100_000): number =>
      typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0;

    const sanitizedPayload: AnalysisPayload = {
      metrics: {
        completionRatePct: clampNum(body.metrics.completionRatePct, 100),
        completedTasksCount: clampNum(body.metrics.completedTasksCount),
        totalTasksCount: clampNum(body.metrics.totalTasksCount),
        pendingTasksCount: clampNum(body.metrics.pendingTasksCount),
        overdueTasksCount: clampNum(body.metrics.overdueTasksCount),
        activeGoalsCount: clampNum(body.metrics.activeGoalsCount),
        focusMinutesToday: clampNum(body.metrics.focusMinutesToday, 1440),
        totalActivityMinutesToday: clampNum(body.metrics.totalActivityMinutesToday, 1440),
        focusSessionsToday: clampNum(body.metrics.focusSessionsToday, 500),
        studyMinutesToday: clampNum(body.metrics.studyMinutesToday, 1440),
        fitnessMinutesToday: clampNum(body.metrics.fitnessMinutesToday, 1440),
      },
      weeklyStats: {
        tasksDoneWeek: clampNum(body.weeklyStats.tasksDoneWeek),
        focusMinutesWeek: clampNum(body.weeklyStats.focusMinutesWeek, 10_080),
        educationMinutesWeek: clampNum(body.weeklyStats.educationMinutesWeek, 10_080),
        fitnessMinutesWeek: clampNum(body.weeklyStats.fitnessMinutesWeek, 10_080),
        avgGoalProgressPct: clampNum(body.weeklyStats.avgGoalProgressPct, 100),
        peakHourLabel:
          typeof body.weeklyStats.peakHourLabel === 'string'
            ? body.weeklyStats.peakHourLabel.slice(0, 32)
            : null,
        bestDayLabelEn:
          typeof body.weeklyStats.bestDayLabelEn === 'string'
            ? body.weeklyStats.bestDayLabelEn.slice(0, 32)
            : null,
      },
      categoryCounts: Object.fromEntries(
        Object.entries(body.categoryCounts || {})
          .slice(0, 30)
          .map(([k, v]) => [String(k).slice(0, 40), clampNum(v)])
      ),
    };

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      let interaction;
      let lastErr: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          interaction = await ai.interactions.create({
            model: 'gemini-4-hydrogen',
            store: false,
            system_instruction:
              'You are ZERO Personal Productivity Assistant. Given strict numeric productivity metrics (no fabricated numbers), produce concise, realistic, actionable bilingual (Arabic and English) daily summary, weekly report, and 2-4 practical recommendations. Never invent numbers not present in the input. Keep type one of [pattern, warning, suggestion, report], priority one of [high, medium, low], and actionRoute one of [tasks, focus, goals, schedule, modules].',
            input: JSON.stringify(sanitizedPayload),
            generation_config: { thinking_level: 'low' },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: RECOMMENDATIONS_SCHEMA,
            },
          });
          break;
        } catch (err) {
          lastErr = err;
          const msg = err instanceof Error ? err.message : '';
          if (attempt === 0 && (msg.includes('503') || msg.includes('429'))) {
            await new Promise((r) => setTimeout(r, 900));
            continue;
          }
          throw err;
        }
      }

      if (!interaction) {
        throw lastErr instanceof Error ? lastErr : new Error('AI service error');
      }

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ configured: true, error: 'Empty model response' });
        return;
      }

      const parsed = JSON.parse(raw);
      res.json({
        configured: true,
        ...parsed,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI service error';
      res.status(502).json({
        configured: true,
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript; charset=utf-8');
      res.send(`const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document
      .querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]')
      .forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    decline: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {
  constructor(err) {
    super();
    if (err?.message) console.error('[vite]', err.message);
  }
}
if (typeof customElements !== 'undefined' && !customElements.get('vite-error-overlay')) {
  customElements.define('vite-error-overlay', ErrorOverlay);
}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZERO server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
