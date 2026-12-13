import express from 'express';

// Builds the Express app but does not start it, so tests can import it.
export function createApp() {
  const app = express();

  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Any other /api URL gets a JSON 404 instead of an HTML page.
  app.use('/api', (req, res) => {
    res.status(404).json({ error: { message: 'Not found' } });
  });

  return app;
}
