import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { loadAdminStore } from './api/_adminStore.mjs';
import { runScheduledNotifications } from './api/_notifications.mjs';
import { closePgPool } from './api/_pgStore.mjs';
import { loadSubscriptionStore, resolveEffectiveStatus } from './api/_subscriptionStore.mjs';
import { createApiApp } from './server/app.ts';

const PORT = Number(process.env.PORT || 3000);
const isDev = process.argv.includes('--dev') || process.env.NODE_ENV === 'development';

async function startServer() {
  const app = createApiApp({ mountRootAlias: false });

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    if (!fs.existsSync(indexHtml)) {
      console.error(
        `[HIGH HEELS CLUB] Не найден ${indexHtml}. Сначала выполните "npm run build".`
      );
      process.exit(1);
    }

    app.use(
      '/assets',
      express.static(path.resolve(distDir, 'assets'), {
        maxAge: '30d',
        immutable: true,
      })
    );
    app.use(
      express.static(distDir, {
        setHeaders: (res) => {
          res.setHeader('Cache-Control', 'no-cache');
        },
      })
    );
    app.get('*', (req, res, next) => {
      if (req.path === '/api' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtml);
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `HIGH HEELS CLUB server (${isDev ? 'dev' : 'production'}) listening on http://0.0.0.0:${PORT}`
    );
  });

  const runReminderSweep = async () => {
    try {
      const [subStore, adminStore] = await Promise.all([
        loadSubscriptionStore(),
        loadAdminStore(),
      ]);
      await runScheduledNotifications({
        subscriptions: subStore.records,
        members: adminStore.members,
        adminStore,
        resolveEffectiveStatus: (r, now) =>
          resolveEffectiveStatus(r as Parameters<typeof resolveEffectiveStatus>[0], now),
      });
    } catch {
      // Non-blocking background reminder check
    }
  };
  const reminderTimer = setInterval(() => {
    void runReminderSweep();
  }, 60 * 60 * 1000);
  reminderTimer.unref();

  const shutdown = (signal: string) => {
    console.log(`[HIGH HEELS CLUB] Получен ${signal}, завершаем работу...`);
    clearInterval(reminderTimer);
    server.close(() => {
      void closePgPool().finally(() => {
        process.exit(0);
      });
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[HIGH HEELS CLUB] Ошибка запуска сервера:', err);
  process.exit(1);
});
