'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const search = require(path.join(ROOT, 'scripts', 'brave-search.js'));

const SECRET = 'BSA_test_secret_value_do_not_leak';

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

function braveWeb(results, extra) {
  return Object.assign(
    {
      type: 'search',
      query: { original: 'test', more_results_available: false },
      web: { type: 'search', results: results || [] },
    },
    extra || {}
  );
}

describe('parseInput', () => {
  it('parses a JSON string object', () => {
    assert.deepEqual(search.parseInput('{"query":"wasm","count":5}'), {
      query: 'wasm',
      count: 5,
    });
  });

  it('accepts an already-parsed object', () => {
    assert.equal(search.parseInput({ query: 'node lts' }).query, 'node lts');
  });

  it('treats a bare string as the query', () => {
    assert.deepEqual(search.parseInput('WebAssembly runtime'), {
      query: 'WebAssembly runtime',
    });
  });

  it('rejects invalid JSON objects', () => {
    assert.throws(() => search.parseInput('{'), /not valid JSON/);
  });
});

describe('intent and freshness', () => {
  it('detects programming questions', () => {
    assert.equal(search.detectIntent('¿Qué es async/await en JavaScript?'), 'programming');
    assert.equal(search.detectIntent('How does useEffect work in React?'), 'programming');
    assert.equal(
      search.detectIntent('PostgreSQL foreign key official documentation'),
      'programming'
    );
    assert.equal(search.detectIntent('Node.js current LTS version'), 'programming');
    assert.equal(search.detectIntent('What is WebAssembly?'), 'programming');
    assert.equal(search.detectIntent('What does the event loop mean?'), 'programming');
    assert.equal(search.detectIntent('middleware in express'), 'programming');
  });

  it('detects news and leaves generic queries alone', () => {
    assert.equal(search.detectIntent('qué pasó hoy con el eclipse'), 'news');
    assert.equal(search.detectIntent('capital of France'), 'general');
  });

  it('honors an explicit intent', () => {
    assert.equal(search.detectIntent('hello', 'programming'), 'programming');
  });

  it('does not force freshness on stable concepts', () => {
    assert.equal(search.chooseFreshness('what is a middleware', 'programming', ''), '');
    assert.equal(search.chooseFreshness('what is WebAssembly', 'programming'), '');
  });

  it('applies freshness for current versions and news', () => {
    assert.equal(search.chooseFreshness('Node.js current LTS version', 'programming'), 'pw');
    assert.equal(search.chooseFreshness('qué pasó hoy con X', 'news'), 'pd');
    assert.equal(search.chooseFreshness('React latest release notes', 'programming'), 'pw');
  });

  it('keeps an explicit Brave freshness value', () => {
    assert.equal(search.chooseFreshness('anything', 'general', 'py'), 'py');
    assert.equal(
      search.chooseFreshness('anything', 'general', '2026-01-01to2026-02-01'),
      '2026-01-01to2026-02-01'
    );
  });
});

describe('official source ranking', () => {
  it('marks MDN, Node.js, and PostgreSQL docs as official', () => {
    assert.equal(search.isOfficialSource('https://developer.mozilla.org/en-US/docs/Web/API/fetch'), true);
    assert.equal(search.isOfficialSource('https://nodejs.org/en/download'), true);
    assert.equal(search.isOfficialSource('https://www.postgresql.org/docs/current/ddl-constraints.html'), true);
    assert.equal(search.isOfficialSource('https://random-seo-blog.example/react-hooks'), false);
  });

  it('ranks official documentation above blogs', () => {
    const mapped = search.mapResults(
      braveWeb([
        {
          title: 'A blog post',
          url: 'https://random-seo-blog.example/useeffect',
          description: 'random blog',
        },
        {
          title: 'Using the Effect Hook',
          url: 'https://react.dev/reference/react/useEffect',
          description: 'official react docs',
        },
      ]),
      'programming'
    );
    assert.equal(mapped[0].url, 'https://react.dev/reference/react/useEffect');
    assert.equal(mapped[0].official, true);
    assert.equal(mapped[0].position, 1);
    assert.equal(mapped[1].position, 2);
  });
});

describe('searchWeb', () => {
  it('calls the Brave web search endpoint with the subscription header', async () => {
    let seenUrl = '';
    let seenHeaders = null;
    const payload = await search.searchWeb(
      { query: 'async await javascript official documentation', count: 5, intent: 'programming' },
      SECRET,
      {
        fetchImpl: async (url, options) => {
          seenUrl = url;
          seenHeaders = options.headers;
          assert.equal(options.credentials, 'omit');
          return jsonResponse(
            200,
            braveWeb([
              {
                title: 'async function',
                url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function',
                description: 'The async function declaration',
                meta_url: { hostname: 'developer.mozilla.org' },
                page_age: '2026-01-10T00:00:00',
              },
            ])
          );
        },
        now: () => Date.parse('2026-08-20T18:00:00.000Z'),
      }
    );

    assert.match(seenUrl, /^https:\/\/api\.search\.brave\.com\/res\/v1\/web\/search\?/);
    assert.match(seenUrl, /q=async/);
    assert.match(seenUrl, /text_decorations=false/);
    assert.match(seenUrl, /extra_snippets=true/);
    assert.equal(seenHeaders['X-Subscription-Token'], SECRET);
    assert.equal(seenHeaders.Accept, 'application/json');
    assert.equal(payload.result_count, 1);
    assert.equal(payload.intent, 'programming');
    assert.equal(payload.results[0].source, 'developer.mozilla.org');
    assert.equal(payload.results[0].official, true);
    assert.equal(payload.results[0].date, '2026-01-10T00:00:00');
    assert.equal(JSON.stringify(payload).includes(SECRET), false);
  });

  it('returns a structured empty result instead of inventing hits', async () => {
    const payload = await search.searchWeb(
      { query: 'zzzxxyyzz unlikely query' },
      SECRET,
      {
        fetchImpl: async () => jsonResponse(200, braveWeb([])),
      }
    );
    assert.equal(payload.result_count, 0);
    assert.deepEqual(payload.results, []);
    assert.match(payload.note, /Do not invent/);
  });

  it('notes when fewer results than requested are returned', async () => {
    const payload = await search.searchWeb(
      { query: 'event loop javascript', count: 10 },
      SECRET,
      {
        fetchImpl: async () =>
          jsonResponse(
            200,
            braveWeb([
              {
                title: 'The Node.js Event Loop',
                url: 'https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick',
                description: 'What is the Event Loop?',
              },
            ])
          ),
      }
    );
    assert.equal(payload.result_count, 1);
    assert.match(payload.note, /fewer results/);
  });

  it('rejects a missing secret without calling fetch', async () => {
    let called = false;
    await assert.rejects(
      () =>
        search.searchWeb({ query: 'test' }, '', {
          fetchImpl: async () => {
            called = true;
            return jsonResponse(200, braveWeb([]));
          },
        }),
      /subscription token is required/
    );
    assert.equal(called, false);
  });

  it('maps invalid tokens, rate limits, and 5xx errors', async () => {
    await assert.rejects(
      () =>
        search.searchWeb({ query: 'test' }, SECRET, {
          fetchImpl: async () =>
            jsonResponse(422, {
              type: 'ErrorResponse',
              error: { code: 'SUBSCRIPTION_TOKEN_INVALID', status: 422 },
            }),
        }),
      /rejected the subscription token/
    );
    await assert.rejects(
      () =>
        search.searchWeb({ query: 'test' }, SECRET, {
          fetchImpl: async () => jsonResponse(429, { error: { code: 'RATE' } }),
        }),
      /429/
    );
    await assert.rejects(
      () =>
        search.searchWeb({ query: 'test' }, SECRET, {
          fetchImpl: async () => jsonResponse(503, 'unavailable'),
        }),
      /503/
    );
  });

  it('rejects invalid parameters before fetching', async () => {
    await assert.rejects(() => search.searchWeb({ query: '' }, SECRET), /query/);
    await assert.rejects(() => search.searchWeb({ query: 'ok', count: 99 }, SECRET), /count/);
    await assert.rejects(
      () => search.searchWeb({ query: 'ok', country: 'USA' }, SECRET),
      /country/
    );
  });
});

describe('handleGalleryRequest', () => {
  it('returns stringified Gallery JSON with a string result payload', async () => {
    const raw = await search.handleGalleryRequest(
      JSON.stringify({ query: 'useEffect react official documentation', intent: 'programming' }),
      SECRET,
      {
        fetchImpl: async () =>
          jsonResponse(
            200,
            braveWeb([
              {
                title: 'useEffect',
                url: 'https://react.dev/reference/react/useEffect',
                description: 'useEffect is a React Hook',
              },
            ])
          ),
      }
    );
    const envelope = JSON.parse(raw);
    assert.equal(typeof envelope.result, 'string');
    assert.equal(envelope.error, undefined);
    const payload = JSON.parse(envelope.result);
    assert.equal(payload.results[0].url, 'https://react.dev/reference/react/useEffect');
    assert.equal(raw.includes(SECRET), false);
  });

  it('returns a safe error object and never echoes the secret', async () => {
    const raw = await search.handleGalleryRequest(
      JSON.stringify({ query: 'test' }),
      SECRET,
      {
        fetchImpl: async () => {
          const err = new Error('Failed to fetch');
          err.name = 'TypeError';
          throw err;
        },
      }
    );
    const envelope = JSON.parse(raw);
    assert.equal(typeof envelope.error, 'string');
    assert.match(envelope.error, /CORS|network/i);
    assert.equal(raw.includes(SECRET), false);
  });

  it('returns a controlled timeout error', async () => {
    const raw = await search.handleGalleryRequest('{"query":"test"}', SECRET, {
      fetchImpl: async () => {
        const err = new Error('The operation was aborted.');
        err.name = 'AbortError';
        throw err;
      },
    });
    const envelope = JSON.parse(raw);
    assert.match(envelope.error, /timed out/i);
    assert.equal(raw.includes(SECRET), false);
  });

  it('redacts a secret if an upstream error message includes it', async () => {
    const raw = await search.handleGalleryRequest('{"query":"test"}', SECRET, {
      fetchImpl: async () => {
        throw new Error('upstream failed token=' + SECRET);
      },
    });
    assert.equal(raw.includes(SECRET), false);
    assert.match(raw, /\[redacted\]/);
  });
});

describe('HTML cleanup', () => {
  it('strips decorations from snippets', () => {
    assert.equal(search.stripHtml('Hello <strong>world</strong> &amp; friends'), 'Hello world & friends');
  });
});
