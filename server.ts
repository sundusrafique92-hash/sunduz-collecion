import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getAdminAuthStatus,
  handleAdminLogin,
  handleAdminLogout,
  handleAdminMe,
  handleAdminSetup,
  handleAdminVerifyAction,
} from './server-lib/adminAuth.ts';
import { getHealthStatus, handleChatRequest } from './server-lib/chatHandler.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    const result = getHealthStatus();
    res.status(result.status).json(result.body);
  });

  app.post('/api/chat', async (req, res) => {
    const result = await handleChatRequest(req.body);
    res.status(result.status).json(result.body);
  });

  // Admin authentication & protected verification routes (Bearer token in memory)
  app.get('/api/admin/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = getAdminAuthStatus();
    res.status(result.status).json(result.body);
  });

  app.post('/api/admin/setup', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = handleAdminSetup(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/admin/login', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const clientKey = req.ip || req.socket.remoteAddress || 'unknown';
    const result = handleAdminLogin(req.body, clientKey);
    res.status(result.status).json(result.body);
  });

  app.get('/api/admin/me', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = handleAdminMe(req.headers.authorization);
    res.status(result.status).json(result.body);
  });

  app.post('/api/admin/logout', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = handleAdminLogout(req.headers.authorization);
    res.status(result.status).json(result.body);
  });

  app.post('/api/admin/verify-action', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = handleAdminVerifyAction(req.headers.authorization);
    res.status(result.status).json(result.body);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sunduz Collection server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
