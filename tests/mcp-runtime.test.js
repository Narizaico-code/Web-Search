'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

describe('Railway MCP runtime config', () => {
  it('requires BRAVE_API_KEY', async () => {
    const { buildServerEnv } = await import('../start.mjs');
    assert.throws(() => buildServerEnv({}), /BRAVE_API_KEY is required/);
  });

  it('maps Railway PORT to Brave HTTP host 0.0.0.0', async () => {
    const { buildServerEnv } = await import('../start.mjs');
    const { port, env } = buildServerEnv({
      BRAVE_API_KEY: 'test-key',
      PORT: '4173',
    });
    assert.equal(port, '4173');
    assert.equal(env.BRAVE_MCP_TRANSPORT, 'http');
    assert.equal(env.BRAVE_MCP_HOST, '0.0.0.0');
    assert.equal(env.BRAVE_MCP_PORT, '4173');
    assert.equal(env.BRAVE_MCP_STATELESS, 'true');
    assert.match(env.BRAVE_MCP_ENABLED_TOOLS, /brave_web_search/);
  });

  it('resolves the official Brave MCP entrypoint', async () => {
    const { resolveBraveEntry } = await import('../start.mjs');
    const entry = resolveBraveEntry();
    assert.match(entry, /@brave[/\\]brave-search-mcp-server[/\\]dist[/\\]index\.js$/);
    assert.equal(fs.existsSync(entry), true);
  });
});

describe('Railway deploy files', () => {
  it('ships start, Railway, and Docker config', () => {
    for (const rel of ['start.mjs', 'railway.toml', 'Dockerfile', 'package.json', 'package-lock.json']) {
      assert.equal(fs.existsSync(path.join(ROOT, rel)), true, rel);
    }
  });

  it('health-checks Streamable HTTP on /ping and documents /mcp', () => {
    const railway = fs.readFileSync(path.join(ROOT, 'railway.toml'), 'utf8');
    const start = fs.readFileSync(path.join(ROOT, 'start.mjs'), 'utf8');
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    assert.match(railway, /healthcheckPath\s*=\s*"\/ping"/);
    assert.match(start, /mcp_path: '\/mcp'/);
    assert.match(readme, /\/mcp/);
    assert.match(readme, /MCP URL Server/);
  });
});
