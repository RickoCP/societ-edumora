import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeStorage } from './src/server/persistence.ts';
import { apiRouter } from './src/server/api.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const httpServer = http.createServer(app);

  // Body parser
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Security Headers & Request Tracking
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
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
  // Bounded local throttling (use gateway/Redis rate limit for multiple replicas).
  const attempts=new Map<string,{count:number;until:number}>();
  app.use('/api/v1', (req,res,next)=>{
    res.setHeader('Cache-Control','no-store');
    if(req.method==='POST'&&['/auth/login','/saas/register'].includes(req.path)){
      const key=req.ip||'unknown', time=Date.now();
      if(attempts.size>=10000) for(const [k,v] of attempts)if(v.until<time)attempts.delete(k);
      if(attempts.size>=10000&&!attempts.has(key))return res.status(429).json({error:{code:'RATE_LIMIT'}});
      let entry=attempts.get(key);if(!entry||entry.until<time){entry={count:0,until:time+60000};attempts.set(key,entry);}
      if(++entry.count>10)return res.status(429).json({error:{code:'RATE_LIMIT',message:'Coba lagi dalam satu menit.'}});
    }
    next();
  }, storage, apiRouter);
  app.use('/api/v1', (_req,res)=>res.status(404).json({error:{code:'NOT_FOUND'}}));
  app.use('/api/v1', (err:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{
    console.error('[API] Request failed',err instanceof Error?err.name:'unknown');
    if(!res.headersSent)res.status(500).json({error:{code:'INTERNAL_ERROR'}});
  });

  // Serve static assets from public/ (PWA manifest, icons, service worker)
  app.use(express.static(path.resolve(__dirname, 'public')));

  // Development vs Production serving (Cloud Run injects K_SERVICE)
  const isProduction = process.env.NODE_ENV === 'production' || process.env.K_SERVICE !== undefined;

  if (!isProduction) {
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
  } else {
    // Serve static files from dist directory in production
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[Edumora Core] Server listening at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('[Edumora Core] Fatal error starting server:', err);
  process.exit(1);
});

