import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {observeRequests,prometheusMetrics} from './src/server/monitoring.ts';
import { initializeStorage,storageReady } from './src/server/persistence.ts';
import {createRateLimiter} from './src/server/rate-limit.ts';
import {inboxStream,signalInbox} from './src/server/inbox-stream.ts';
import { apiRouter } from './src/server/api.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const httpServer = http.createServer(app);

  app.use(observeRequests);
  app.get('/api/metrics',prometheusMetrics);
  app.get('/api/ready',async (_req,res)=>{const ready=await storageReady();res.status(ready?200:503).json({status:ready?'ready':'unavailable'});});

  // Body parser
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Security Headers & Request Tracking
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'Edumora Education Operating System',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // Mount API Router under /api/v1
  const storage=await initializeStorage();
  const rateLimiter=await createRateLimiter();
  const proxyHops=Number(process.env.EDUMORA_TRUST_PROXY_HOPS||0);
  if(Number.isInteger(proxyHops)&&proxyHops>0&&proxyHops<=3)app.set('trust proxy',proxyHops);
  app.get('/api/v1/schools/:schoolId/workspace/inbox/stream',rateLimiter,inboxStream);
  app.use('/api/v1',(req,res,next)=>{if(req.method!=='GET'&&/\/(announcements|broadcasts|workspace\/inbox|transport\/move|data-tools\/bulk)/.test(req.path))res.once('finish',()=>{if(res.statusCode<400)signalInbox((req as any).auth?.tenantId);});next();});
  app.use('/api/v1', (_req,res,next)=>{res.setHeader('Cache-Control','no-store');next();},rateLimiter,storage,apiRouter);
  app.use('/api/v1', (_req,res)=>res.status(404).json({error:{code:'NOT_FOUND'}}));
  app.use('/api/v1', (err:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{
    console.error('[API] Request failed',err instanceof Error?err.name:'unknown');
    if(!res.headersSent)res.status(500).json({error:{code:'INTERNAL_ERROR'}});
  });

  // Optional routing of verified custom domains; TLS must be managed by the proxy.
  app.get('/',(req,res,next)=>{
    const platformHost=process.env.EDUMORA_PLATFORM_HOST?.toLowerCase(),host=req.hostname.toLowerCase();
    if(process.env.EDUMORA_CUSTOM_DOMAIN_ROUTING!=='true'||!platformHost||host===platformHost)return next();
    if(!/^(?:[a-z0-9-]+\.)+[a-z]{2,63}$/.test(host))return res.sendStatus(404);
    return res.redirect(302,'/api/v1/public/domain/'+encodeURIComponent(host));
  });
  const distPath = path.resolve(__dirname, 'dist');
  const distIndexPath = path.resolve(distPath, 'index.html');
  const publicPath = path.resolve(__dirname, 'public');
  const hasDist = fs.existsSync(distIndexPath);

  // Serve static dist only when NODE_ENV is production AND dist/index.html actually exists
  const isProduction = process.env.NODE_ENV === 'production' && hasDist;

  const setStaticCacheHeaders = (res: express.Response, filePath: string) => {
    const base = path.basename(filePath);
    if (
      base === 'index.html' ||
      base === 'sw.js' ||
      base === 'registerSW.js' ||
      base === 'manifest.webmanifest' ||
      filePath.endsWith('.html')
    ) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  };

  if (isProduction) {
    // Serve built dist/ FIRST so VitePWA's generated sw.js, manifest, and hashed bundles take precedence
    app.use(express.static(distPath, { setHeaders: setStaticCacheHeaders }));
    app.use(express.static(publicPath, { setHeaders: setStaticCacheHeaders }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(distIndexPath);
    });
  } else {
    // Serve static assets from public/ in development mode
    app.use(express.static(publicPath, { setHeaders: setStaticCacheHeaders }));
    // Development mode or fallback: mount Vite middleware with HMR disabled.
    // Intercept /@vite/client so Vite never opens a failing HMR WebSocket in proxied preview environments,
    // while preserving CSS style injection (updateStyle/removeStyle) and hot-context exports.
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(`const sheetsMap = new Map();
const dataMap = new Map();
let lastInsertedStyle;

export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle || !lastInsertedStyle.isConnected) {
      document.head.appendChild(style);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}

export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}

export function createHotContext(ownerPath) {
  if (!dataMap.has(ownerPath)) dataMap.set(ownerPath, {});
  const noop = () => {};
  return {
    get data() {
      return dataMap.get(ownerPath);
    },
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
    decline: noop,
  };
}

export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return \`\${pathname}?\${queryToInject}\${search ? '&' + search.slice(1) : ''}\${hash || ''}\`;
}

export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[Edumora Core] Server listening at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('[Edumora Core] Fatal error starting server:', err);
  process.exit(1);
});

