#!/usr/bin/env node
/**
 * Railway entrypoint for the official Brave Search MCP server.
 *
 * AI Edge Gallery talks to remote MCP servers with Streamable HTTP.
 * The official Brave endpoint for that transport is /mcp.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';

export function buildServerEnv(env = process.env) {
  const apiKey = String(env.BRAVE_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error(
      'BRAVE_API_KEY is required. Set it in Railway Variables. Do not put it in the MCP URL or in chat.'
    );
  }

  const port = String(env.PORT || env.BRAVE_MCP_PORT || '8080');
  const next = { ...env };
  next.BRAVE_API_KEY = apiKey;
  next.BRAVE_MCP_TRANSPORT = 'http';
  next.BRAVE_MCP_HOST = '0.0.0.0';
  next.BRAVE_MCP_PORT = port;
  next.BRAVE_MCP_STATELESS = env.BRAVE_MCP_STATELESS || 'true';
  if (!next.BRAVE_MCP_ENABLED_TOOLS) {
    next.BRAVE_MCP_ENABLED_TOOLS = 'brave_web_search brave_news_search brave_llm_context';
  }
  return { port, env: next };
}

export function resolveBraveEntry() {
  const require = createRequire(import.meta.url);
  const pkgPath = require.resolve('@brave/brave-search-mcp-server/package.json');
  return path.join(path.dirname(pkgPath), 'dist', 'index.js');
}

function main() {
  const { port, env } = buildServerEnv(process.env);
  const entry = resolveBraveEntry();
  const args = [
    entry,
    '--transport',
    'http',
    '--host',
    '0.0.0.0',
    '--port',
    port,
    '--stateless',
    'true',
  ];

  if (env.BRAVE_MCP_ENABLED_TOOLS) {
    args.push('--enabled-tools', ...String(env.BRAVE_MCP_ENABLED_TOOLS).trim().split(/\s+/));
  }

  console.log(
    JSON.stringify({
      msg: 'starting brave search mcp',
      transport: 'http',
      host: '0.0.0.0',
      port,
      mcp_path: '/mcp',
      health_path: '/ping',
    })
  );

  const child = spawn(process.execPath, args, {
    env,
    stdio: 'inherit',
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code ?? 1);
  });
}

const isDirectRun =
  process.argv[1] &&
  (process.argv[1].endsWith('start.mjs') || process.argv[1].endsWith('/start.mjs'));

if (isDirectRun) {
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
