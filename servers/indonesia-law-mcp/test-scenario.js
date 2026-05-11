import { spawn } from 'child_process';

async function runTest(serverPath, requests) {
  const server = spawn('node', [serverPath], {
    env: { ...process.env, PATH: '/Users/nashirwahyudi/.nvm/versions/node/v22.12.0/bin:' + process.env.PATH }
  });

  server.stdout.on('data', (data) => {
    console.log(`[STDOUT] ${data.toString()}`);
  });

  server.stderr.on('data', (data) => {
    console.error(`[STDERR] ${data.toString()}`);
  });

  for (const req of requests) {
    console.log(`[SENDING] ${req.method || 'notification'} ${req.params?.name || req.params?.uri || ''}`);
    server.stdin.write(JSON.stringify(req) + '\n');
    // Wait longer for potential network timeouts in scraper
    await new Promise(resolve => setTimeout(resolve, 8000));
  }

  server.kill();
}

const idPath = './build/index.js';

const idRequests = [
  { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } } },
  { jsonrpc: '2.0', method: 'notifications/initialized' },
  { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'search_laws', arguments: { keyword: 'perdagangan' } } },
  { jsonrpc: '2.0', id: 3, method: 'resources/read', params: { uri: 'indonesia-law://law/1769195' } }
];

console.log('--- Testing Indonesia Law MCP Server ---');
runTest(idPath, idRequests);
