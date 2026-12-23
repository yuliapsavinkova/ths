import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { handleBookingSubmit } from './server/routes/booking.ts';
import { handleSubscribe } from './server/routes/subscribe.ts';
import { handleFeedbackSubmit } from './server/routes/feedback.ts';
import { STALE_ASSET_RECOVERY_JS } from './server/utils/staleAsset.ts';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '50kb' }));
app.use(
  (
    err: SyntaxError & { status?: number; body?: unknown },
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ success: false, message: 'Invalid JSON payload.' });
    }
    return next(err);
  },
);
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;


// ----------------------------------------------------
// API & MANIFEST ENDPOINTS
// ----------------------------------------------------

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Explicitly serve ARD AI Catalog manifests with correct application/json headers
const serveAiCatalog = (_req: express.Request, res: express.Response) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  const catalogPath = path.join(process.cwd(), 'public', '.well-known', 'ai-catalog.json');
  res.sendFile(catalogPath);
};

app.get('/.well-known/ai-catalog.json', serveAiCatalog);
app.get('/ai-catalog.json', serveAiCatalog);
app.get('/.well-known/ard.json', serveAiCatalog);

// Explicitly serve A2A Agent Card with correct application/agent-card+json header
const serveAgentCard = (_req: express.Request, res: express.Response) => {
  res.setHeader('Content-Type', 'application/agent-card+json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  const agentCardPath = path.join(process.cwd(), 'public', 'agent-card.json');
  res.sendFile(agentCardPath);
};

app.get('/.well-known/agent-card.json', serveAgentCard);
app.get('/agent-card.json', serveAgentCard);

// OpenAPI specification endpoint
app.get('/openapi.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.sendFile(path.join(process.cwd(), 'public', 'openapi.json'));
});

// 1. Submit Booking Request via Resend Email Service
app.post('/api/submit-booking', handleBookingSubmit);

// 2. Submit Newsletter Subscription via JSON file & optional Resend alert
app.post('/api/subscribe', handleSubscribe);

// 3. Submit Visitor Feedback / Thoughts via JSON storage & Resend alert
app.post('/api/submit-feedback', handleFeedbackSubmit);


// ----------------------------------------------------
// VITE AND STATIC ASSETS SERVING
// ----------------------------------------------------
const setHtmlCacheHeaders = (res: express.Response) => {
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
};

async function startServer() {
  // Always serve public static assets reliably (enable dotfiles for .well-known)
  app.use(
    express.static(path.join(process.cwd(), 'public'), {
      dotfiles: 'allow',
      setHeaders: (res, filePath) => {
        if (path.basename(filePath) === 'sw.js') {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
          res.setHeader('Pragma', 'no-cache');
          res.setHeader('Expires', '0');
        }
      },
    }),
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');

    // Serve hashed static assets with long immutable cache
    app.use(
      '/assets',
      express.static(path.join(distPath, 'assets'), {
        maxAge: '1y',
        immutable: true,
      }),
    );

    // Self-heal old browsers whose cached index.html requests a deleted JS bundle
    app.get(/^\/assets\/.+\.m?js$/i, (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.status(200).send(STALE_ASSET_RECOVERY_JS);
    });

    // Serve other static files (allowing .well-known dotfiles)
    app.use(
      express.static(distPath, {
        dotfiles: 'allow',
        setHeaders: (res, filePath) => {
          if (path.basename(filePath) === 'sw.js') {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          } else if (filePath.endsWith('.html')) {
            setHtmlCacheHeaders(res);
          } else if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
          }
        },
      }),
    );

    // Prevent soft-404 for missing static or well-known files before the SPA fallback
    app.use((req, res, next) => {
      const isStaticOrWellKnown =
        req.path.startsWith('/.well-known/') ||
        req.path.startsWith('/assets/') ||
        /\.(json|xml|txt|ico|png|jpe?g|webp|svg|css|js|map|woff2?|ttf|eot|webmanifest)$/i.test(
          req.path,
        );

      if (isStaticOrWellKnown) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
        return res.status(404).type('text/plain').send('404 Not Found');
      }
      next();
    });

    // SPA fallback: always revalidate index.html (fast 304 when unchanged, fresh on deploy)
    app.get('*', (_req, res) => {
      setHtmlCacheHeaders(res);
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Yulia's Sitting Service running on http://localhost:${PORT}`);
  });
}

startServer();
