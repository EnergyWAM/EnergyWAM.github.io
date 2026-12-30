import {defineConfig} from '@playwright/test';
const {CHROMIUM_BIN,EDGE_BIN,WEBKIT_BIN}=process.env;
const baseURL='http://127.0.0.1:4330';
export default defineConfig({
  testDir:'tests',testMatch:'**/*.spec.ts',timeout:40000,workers:3,
  expect:{timeout:9000},
  use:{baseURL,viewport:{width:1360,height:920},screenshot:'only-on-failure'},
  webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4330',url:baseURL,reuseExistingServer:!process.env.CI},
  projects:[
    {name:'chromium',use:{browserName:'chromium',launchOptions:{executablePath:CHROMIUM_BIN}}},
    {name:'msedge',use:{browserName:'chromium',channel:EDGE_BIN?undefined:'msedge',launchOptions:{executablePath:EDGE_BIN}}},
    {name:'firefox',use:{browserName:'firefox'}},
    {name:'webkit',use:{browserName:'webkit',launchOptions:{executablePath:WEBKIT_BIN}}}
  ]
});
