import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'tests/browser',fullyParallel:false,workers:1,timeout:45000,
 use:{baseURL:'http://127.0.0.1:31699',viewport:{width:1440,height:900},serviceWorkers:'block',launchOptions:process.env.EDUMORA_BROWSER_PATH?{executablePath:process.env.EDUMORA_BROWSER_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{}},
 webServer:{command:'env -u DATABASE_URL EDUMORA_DEMO_MODE=true NODE_ENV=production PORT=31699 node server.ts',url:'http://127.0.0.1:31699/api/health',timeout:30000,reuseExistingServer:false},
});
