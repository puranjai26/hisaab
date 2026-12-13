import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { authRouter } from './routes/auth.js';
import { groupsRouter } from './routes/groups.js';
import { requireAuth } from './middleware/requireAuth.js';
import { errorHandler } from './middleware/errorHandler.js';

const clientDist = path.join(import.meta.dirname, '../../client/dist');

// Builds the Express app but does not start it, so tests can import it.
export function createApp() {
  const app = express();

  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/groups', requireAuth, groupsRouter);

  // Any other /api URL gets a JSON 404 instead of an HTML page.
  app.use('/api', (req, res) => {
    res.status(404).json({ error: { message: 'Not found' } });
  });

  // In production, Express also serves the built React app.
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    // Any other GET returns index.html, so React Router can show the right page.
    // Express 5 needs a named wildcard: '/{*splat}'.
    app.get('/{*splat}', (req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
