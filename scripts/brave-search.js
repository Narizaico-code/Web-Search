/**
 * Brave Web Search helper for the AI Edge Gallery JS skill.
 *
 * This file is loaded by scripts/index.html inside a hidden WebView.
 * The Gallery app calls window.ai_edge_gallery_get_result(data, secret).
 * The subscription token must never be logged, returned, or sent anywhere
 * except https://api.search.brave.com.
 */
(function (root) {
  'use strict';

  var BRAVE_WEB_SEARCH_URL = 'https://api.search.brave.com/res/v1/web/search';
  var REQUEST_TIMEOUT_MS = 20000;
  var DEFAULT_COUNT = 10;
  var MIN_COUNT = 1;
  var MAX_COUNT = 20;
  var MAX_QUERY_CHARS = 400;
  var MAX_QUERY_WORDS = 50;
  var MAX_DESCRIPTION_CHARS = 420;

  var FRESHNESS_PRESETS = { pd: true, pw: true, pm: true, py: true };
  var DATE_RANGE_RE = /^\d{4}-\d{2}-\d{2}to\d{4}-\d{2}-\d{2}$/;
  var COUNTRY_RE = /^[A-Za-z]{2}$/;
  var LANG_RE = /^[A-Za-z]{2,8}(-[A-Za-z]{2,8})?$/;

  var PROGRAMMING_TERMS = [
    'javascript',
    'typescript',
    'python',
    'java',
    'c++',
    'c#',
    'csharp',
    'rust',
    'golang',
    'php',
    'sql',
    'html',
    'css',
    'react',
    'nodejs',
    'node.js',
    'next.js',
    'nextjs',
    'vue',
    'angular',
    'svelte',
    'graphql',
    'postgresql',
    'postgres',
    'mysql',
    'mongodb',
    'sqlite',
    'redis',
    'github',
    'gitlab',
    'docker',
    'kubernetes',
    'k8s',
    'linux',
    'bash',
    'sdk',
    'api',
    'rest',
    'http',
    'json',
    'yaml',
    'compiler',
    'compilador',
    'framework',
    'librer',
    'library',
    'middleware',
    'async',
    'await',
    'promise',
    'webassembly',
    'wasm',
    'useeffect',
    'usestate',
    'foreign key',
    'foreignkey',
    'event loop',
    'eventloop',
    'stackoverflow',
    'stack trace',
    'npm',
    'pip',
    'cargo',
    'gradle',
    'maven',
    'webpack',
    'vite',
    'eslint',
    'prettier',
    'django',
    'flask',
    'fastapi',
    'spring boot',
    'laravel',
    'rails',
    'kotlin',
    'swift',
    'scala',
    'haskell',
    'elixir',
    'erlang',
    'ocaml',
    'zig',
    'llvm',
    'gdb',
    'regex',
    'algoritmo',
    'algorithm',
    'estructura de datos',
    'data structure',
    'oop',
    'programaci',
    'programming',
    'typescript',
    'jsx',
    'tsx',
    'dom',
    'css',
    'html5',
    'tcp',
    'udp',
    'oauth',
    'jwt',
    'openapi',
    'protobuf',
    'grpc',
    'websocket',
    'fetch()',
    'xmlhttprequest',
    'service worker',
    'web worker',
    'indexeddb',
    'localstorage',
    'cors',
    'csp',
    'semver',
    'lts',
    'changelog',
    'breaking change',
    'typeerror',
    'nullpointer',
    'segfault',
    'syntaxerror',
    'traceback',
    'exception',
    'stdlib',
    'bytecode',
    'runtime',
    'garbage collection',
    'memory leak',
    'deadlock',
    'mutex',
    'thread',
    'goroutine',
    'borrow checker',
    'lifetime',
    'trait',
    'macro',
    'decorator',
    'annotation',
    'generics',
    'template',
    'pointer',
    'reference',
    'null safety',
    'optional',
    'result type',
    'enum',
    'struct',
    'interface',
    'protocol',
    'mixin',
    'closure',
    'callback',
    'hoisting',
    'prototype',
    'this binding',
    'strict mode',
    'esm',
    'commonjs',
    'bundler',
    'transpiler',
    'polyfill',
    'shim',
    'tree shaking',
    'hot reload',
    'ssr',
    'csr',
    'isr',
    'hydration',
    'virtual dom',
    'reconciliation',
    'hook',
    'reducer',
    'redux',
    'zustand',
    'pinia',
    'rxjs',
    'observable',
    'stream',
    'buffer',
    'event emitter',
    'worker thread',
    'child_process',
    'fs.promises',
    'path.join',
    'dotenv',
    'orm',
    'prisma',
    'sequelize',
    'hibernate',
    'jpa',
    'jdbc',
    'odbc',
    'migration',
    'schema',
    'index scan',
    'explain analyze',
    'cte',
    'window function',
    'transaction',
    'acid',
    'isolation level',
    'dead letter',
    'message queue',
    'kafka',
    'rabbitmq',
    'pubsub',
    'websocket',
    'sse',
    'webhook',
    'rate limit',
    'idempotency',
    'pagination',
    'cursor',
    'offset',
    'cache-control',
    'etag',
    'cdn',
    'load balancer',
    'reverse proxy',
    'nginx',
    'caddy',
    'apache',
    'systemd',
    'dockerfile',
    'compose.yml',
    'helm chart',
    'ingress',
    'sidecar',
    'service mesh',
    'istio',
    'terraform',
    'ansible',
    'ci/cd',
    'github actions',
    'gitlab ci',
    'git rebase',
    'merge conflict',
    'pull request',
    'commit',
    'branch',
    'tag',
    'semver',
    'monorepo',
    'workspace',
    'pnpm',
    'yarn',
    'pipenv',
    'poetry',
    'conda',
    'virtualenv',
    'requirements.txt',
    'package.json',
    'tsconfig',
    'pyproject',
    'cargo.toml',
    'go.mod',
    'pom.xml',
    'build.gradle',
    'cmake',
    'makefile',
    'clang',
    'gcc',
    'msvc',
    'undefined behavior',
    'segmentation fault',
    'null pointer',
    'buffer overflow',
    'sql injection',
    'xss',
    'csrf',
    'owasp',
    'jwt',
    'oauth2',
    'openid',
    'saml',
    'rbac',
    'acl',
    'encryption',
    'hashing',
    'bcrypt',
    'argon2',
    'tls',
    'https',
    'certificate',
    'mdn',
    'cppreference',
    'man page',
    'rfc',
    'spec',
    'documentation',
    'docs',
    'readme',
    'changelog',
    'release notes',
    'breaking changes',
    'migration guide',
    'getting started',
    'quickstart',
    'tutorial',
    'how to',
    'c\u00f3mo se usa',
    'como se usa',
    'qu\u00e9 significa',
    'que significa',
    'qu\u00e9 es un',
    'que es un',
    'error en',
    'me sale este error',
    'stack overflow',
  ];

  var FRESHNESS_TERMS = [
    'hoy',
    'today',
    'ahora',
    'now',
    'actual',
    'current',
    'latest',
    '\u00faltima',
    'ultima',
    'reciente',
    'recent',
    'reci\u00e9n',
    'version',
    'versi\u00f3n',
    'release',
    'released',
    'changelog',
    'breaking',
    'update',
    'updated',
    'news',
    'noticias',
    'pas\u00f3',
    'paso hoy',
    'what happened',
    'lts',
    'nightly',
    'canary',
    'beta',
    '2024',
    '2025',
    '2026',
    '2027',
    'this week',
    'esta semana',
    'this month',
    'este mes',
    'yesterday',
    'ayer',
  ];

  var NEWS_TERMS = [
    'news',
    'noticias',
    'headline',
    'breaking',
    'what happened',
    'qu\u00e9 pas\u00f3',
    'que paso',
    'today with',
    'hoy con',
  ];

  var OFFICIAL_HOST_SUFFIXES = [
    'developer.mozilla.org',
    'mdn.dev',
    'docs.python.org',
    'peps.python.org',
    'docs.oracle.com',
    'learn.microsoft.com',
    'docs.microsoft.com',
    'dotnet.microsoft.com',
    'learn.microsoft.com',
    'rust-lang.org',
    'doc.rust-lang.org',
    'docs.rs',
    'go.dev',
    'pkg.go.dev',
    'php.net',
    'dev.mysql.com',
    'mariadb.com',
    'postgresql.org',
    'www.postgresql.org',
    'mongodb.com',
    'www.mongodb.com',
    'redis.io',
    'sqlite.org',
    'react.dev',
    'reactjs.org',
    'nodejs.org',
    'nextjs.org',
    'vuejs.org',
    'nuxt.com',
    'angular.dev',
    'angular.io',
    'svelte.dev',
    'kit.svelte.dev',
    'kubernetes.io',
    'docs.docker.com',
    'docs.github.com',
    'git-scm.com',
    'w3.org',
    'www.w3.org',
    'html.spec.whatwg.org',
    'tc39.es',
    'typescriptlang.org',
    'www.typescriptlang.org',
    'kotlinlang.org',
    'developer.android.com',
    'flutter.dev',
    'dart.dev',
    'graphql.org',
    'spec.graphql.org',
    'developer.apple.com',
    'swift.org',
    'ruby-lang.org',
    'ruby-doc.org',
    'cppreference.com',
    'en.cppreference.com',
    'isocpp.org',
    'open-std.org',
    'djangoproject.com',
    'docs.djangoproject.com',
    'flask.palletsprojects.com',
    'fastapi.tiangolo.com',
    'docs.spring.io',
    'spring.io',
    'laravel.com',
    'expressjs.com',
    'webpack.js.org',
    'babeljs.io',
    'eslint.org',
    'prettier.io',
    'vitejs.dev',
    'npmjs.com',
    'www.npmjs.com',
    'pypi.org',
    'crates.io',
    'packagist.org',
    'pytorch.org',
    'tensorflow.org',
    'huggingface.co',
    'ai.google.dev',
    'cloud.google.com',
    'developers.google.com',
    'aws.amazon.com',
    'docs.aws.amazon.com',
    'learn.microsoft.com',
    'nginx.org',
    'httpd.apache.org',
    'caddyserver.com',
    'prometheus.io',
    'grafana.com',
    'helm.sh',
    'istio.io',
    'cncf.io',
    'openssl.org',
    'ietf.org',
    'datatracker.ietf.org',
    'rfc-editor.org',
    'unicode.org',
    'ecma-international.org',
    'whatwg.org',
    'web.dev',
    'chromium.org',
    'webkit.org',
    'caniuse.com',
    'owasp.org',
    'cwe.mitre.org',
    'nvd.nist.gov',
    'man7.org',
    'kernel.org',
    'gnu.org',
    'llvm.org',
    'cmake.org',
    'boost.org',
    'qt.io',
    'doc.qt.io',
    'unity.com',
    'docs.unity3d.com',
    'unrealengine.com',
    'godotengine.org',
    'prisma.io',
    'sequelize.org',
    'typeorm.io',
    'sqlalchemy.org',
    'alembic.sqlalchemy.org',
    'hibernate.org',
    'jakarta.ee',
    'openjdk.org',
    'kotlinlang.org',
    'gradle.org',
    'maven.apache.org',
    'pnpm.io',
    'yarnpkg.com',
    'bun.sh',
    'deno.com',
    'deno.land',
    'jsr.io',
    'readthedocs.io',
    'readthedocs.org',
    'devdocs.io',
  ];

  function SkillError(code, message) {
    var err = new Error(message);
    err.name = 'SkillError';
    err.code = code;
    return err;
  }

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function normalizeWhitespace(text) {
    return String(text || '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stripHtml(text) {
    return normalizeWhitespace(
      String(text || '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
    );
  }

  function truncate(text, maxChars) {
    var value = String(text || '');
    if (value.length <= maxChars) return value;
    return value.slice(0, maxChars - 1).trim() + '\u2026';
  }

  function containsTerm(haystack, term) {
    var needle = String(term || '').toLowerCase();
    if (!needle) return false;
    if (needle.length >= 4 || needle.indexOf(' ') !== -1) {
      return haystack.indexOf(needle) !== -1;
    }
    var escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(^|[^a-z0-9_+])' + escaped + '([^a-z0-9_+]|$)', 'i').test(
      haystack
    );
  }

  function detectIntent(query, explicitIntent) {
    var allowed = { general: true, programming: true, news: true };
    if (explicitIntent && allowed[String(explicitIntent).toLowerCase()]) {
      return String(explicitIntent).toLowerCase();
    }
    var haystack = String(query || '').toLowerCase();
    var news = false;
    var programming = false;
    var i;
    for (i = 0; i < NEWS_TERMS.length; i++) {
      if (containsTerm(haystack, NEWS_TERMS[i])) {
        news = true;
        break;
      }
    }
    for (i = 0; i < PROGRAMMING_TERMS.length; i++) {
      if (containsTerm(haystack, PROGRAMMING_TERMS[i])) {
        programming = true;
        break;
      }
    }
    if (news && !programming) return 'news';
    if (programming) return 'programming';
    return 'general';
  }

  function shouldAutoFreshness(query, intent) {
    var haystack = String(query || '').toLowerCase();
    var i;
    for (i = 0; i < FRESHNESS_TERMS.length; i++) {
      if (containsTerm(haystack, FRESHNESS_TERMS[i])) return true;
    }
    return intent === 'news';
  }

  function chooseFreshness(query, intent, explicit) {
    if (explicit) {
      var value = String(explicit).trim();
      if (FRESHNESS_PRESETS[value] || DATE_RANGE_RE.test(value)) return value;
    }
    if (!shouldAutoFreshness(query, intent)) return '';
    var haystack = String(query || '').toLowerCase();
    if (
      containsTerm(haystack, 'hoy') ||
      containsTerm(haystack, 'today') ||
      containsTerm(haystack, 'ayer') ||
      containsTerm(haystack, 'yesterday') ||
      containsTerm(haystack, 'breaking')
    ) {
      return 'pd';
    }
    if (
      containsTerm(haystack, 'lts') ||
      containsTerm(haystack, 'version') ||
      containsTerm(haystack, 'versi\u00f3n') ||
      containsTerm(haystack, 'release')
    ) {
      return 'pw';
    }
    if (intent === 'news') return 'pw';
    return 'pm';
  }

  function parseInput(data) {
    if (data == null || data === '') return {};
    if (isObject(data)) return data;
    if (typeof data !== 'string') {
      throw SkillError('invalid_input', 'The run_js data value must be a JSON string.');
    }
    var trimmed = data.trim();
    if (!trimmed) return {};
    try {
      var parsed = JSON.parse(trimmed);
      if (isObject(parsed)) return parsed;
      if (typeof parsed === 'string') return { query: parsed };
      throw SkillError('invalid_input', 'The run_js JSON must be an object with a query field.');
    } catch (err) {
      if (err && err.code === 'invalid_input') throw err;
      if (trimmed.charAt(0) === '{' || trimmed.charAt(0) === '[') {
        throw SkillError('invalid_json', 'The run_js data value is not valid JSON.');
      }
      return { query: trimmed };
    }
  }

  function normalizeQuery(raw) {
    var query = normalizeWhitespace(raw);
    if (!query) {
      throw SkillError(
        'invalid_query',
        'A non-empty "query" string is required. Do not invent search results.'
      );
    }
    var words = query.split(' ');
    if (words.length > MAX_QUERY_WORDS) {
      query = words.slice(0, MAX_QUERY_WORDS).join(' ');
    }
    if (query.length > MAX_QUERY_CHARS) {
      query = query.slice(0, MAX_QUERY_CHARS).trim();
    }
    return query;
  }

  function normalizeCount(raw) {
    if (raw == null || raw === '') return DEFAULT_COUNT;
    var value = Number(raw);
    if (!isFinite(value)) {
      throw SkillError('invalid_count', '"count" must be an integer between 1 and 20.');
    }
    value = Math.round(value);
    if (value < MIN_COUNT || value > MAX_COUNT) {
      throw SkillError('invalid_count', '"count" must be an integer between 1 and 20.');
    }
    return value;
  }

  function normalizeCountry(raw) {
    if (raw == null || raw === '') return '';
    var value = String(raw).trim();
    if (!value) return '';
    if (value.toUpperCase() === 'ALL') return 'ALL';
    if (!COUNTRY_RE.test(value)) {
      throw SkillError(
        'invalid_country',
        '"country" must be a 2-letter country code or ALL.'
      );
    }
    return value.toUpperCase();
  }

  function normalizeLang(raw) {
    if (raw == null || raw === '') return '';
    var value = String(raw).trim();
    if (!value) return '';
    if (!LANG_RE.test(value)) {
      throw SkillError(
        'invalid_search_lang',
        '"search_lang" must be a language code such as en or es.'
      );
    }
    return value.toLowerCase();
  }

  function hostnameFromUrl(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch (err) {
      return '';
    }
  }

  function hostMatchesSuffix(hostname, suffix) {
    var host = String(hostname || '').toLowerCase();
    var needle = String(suffix || '').toLowerCase().replace(/^www\./, '');
    return host === needle || host.slice(-(needle.length + 1)) === '.' + needle;
  }

  function isOfficialSource(url, hostname) {
    var host = String(hostname || hostnameFromUrl(url) || '').toLowerCase();
    var i;
    for (i = 0; i < OFFICIAL_HOST_SUFFIXES.length; i++) {
      if (hostMatchesSuffix(host, OFFICIAL_HOST_SUFFIXES[i])) return true;
    }
    return false;
  }

  function sourceScore(item, intent) {
    var score = 0;
    if (item.official) score += 80;
    if (intent === 'programming') {
      if (item.official) score += 40;
      if (containsTerm(item.source, 'github.com')) score += 18;
      if (containsTerm(item.source, 'stackoverflow.com')) score += 8;
      if (containsTerm(item.source, 'wikipedia.org')) score += 12;
    }
    if (intent === 'news' && item.date) score += 6;
    score -= item.originalPosition || 0;
    return score;
  }

  function rankResults(results, intent) {
    var copy = results.slice();
    copy.sort(function (a, b) {
      return sourceScore(b, intent) - sourceScore(a, intent);
    });
    var i;
    for (i = 0; i < copy.length; i++) {
      copy[i].position = i + 1;
    }
    return copy;
  }

  function mapWebItem(item, index) {
    var url = String((item && item.url) || '');
    var hostname =
      (item && item.meta_url && (item.meta_url.hostname || item.meta_url.netloc)) ||
      hostnameFromUrl(url);
    hostname = String(hostname || '').replace(/^www\./, '');
    var profileName = item && item.profile && item.profile.name;
    var extra = '';
    if (item && Array.isArray(item.extra_snippets) && item.extra_snippets.length) {
      extra = stripHtml(item.extra_snippets[0]);
    }
    var description = stripHtml(item && item.description);
    if (extra && extra !== description) {
      description = description ? description + ' ' + extra : extra;
    }
    return {
      position: index + 1,
      originalPosition: index + 1,
      title: stripHtml(item && item.title) || hostname || url,
      url: url,
      description: truncate(description, MAX_DESCRIPTION_CHARS),
      source: stripHtml(profileName) || hostname || '',
      date: (item && (item.page_age || item.age)) || '',
      official: isOfficialSource(url, hostname),
    };
  }

  function mapNewsItem(item, index) {
    return mapWebItem(item, index);
  }

  function mapResults(apiJson, intent) {
    var webItems =
      apiJson && apiJson.web && Array.isArray(apiJson.web.results) ? apiJson.web.results : [];
    var newsItems =
      apiJson && apiJson.news && Array.isArray(apiJson.news.results) ? apiJson.news.results : [];
    var mapped = [];
    var i;
    var seen = {};
    function pushItem(raw, idx) {
      var item = mapWebItem(raw, idx);
      if (!item.url || seen[item.url]) return;
      seen[item.url] = true;
      mapped.push(item);
    }
    if (intent === 'news') {
      for (i = 0; i < newsItems.length; i++) pushItem(newsItems[i], i);
    }
    for (i = 0; i < webItems.length; i++) pushItem(webItems[i], mapped.length);
    if (intent !== 'news') {
      for (i = 0; i < newsItems.length; i++) pushItem(newsItems[i], mapped.length);
    }
    return rankResults(mapped, intent);
  }

  function secretLooksPresent(secret) {
    return typeof secret === 'string' && normalizeWhitespace(secret).length > 0;
  }

  function redactSecret(text, secret) {
    var out = String(text == null ? '' : text);
    var token = typeof secret === 'string' ? secret : '';
    if (token && token.length >= 4) {
      out = out.split(token).join('[redacted]');
    }
    out = out.replace(/BSA[A-Za-z0-9_-]{8,}/g, '[redacted]');
    out = out.replace(/X-Subscription-Token:\s*[^\s,;]+/gi, 'X-Subscription-Token: [redacted]');
    return out;
  }

  function publicErrorMessage(err, secret) {
    if (err && err.name === 'SkillError') {
      return redactSecret(err.message, secret);
    }
    var raw = redactSecret(err && err.message ? err.message : err, secret);
    if (
      err &&
      (err.name === 'AbortError' || /aborted|timeout/i.test(String(err && err.message)))
    ) {
      return 'The search request timed out before Brave Search responded.';
    }
    if (err && (err.name === 'TypeError' || /failed to fetch|networkerror|cors|load failed/i.test(raw))) {
      return (
        'The Brave Search request failed in the WebView (network or CORS). ' +
        'The secret was not returned. Try again, confirm connectivity, and see the README security notes.'
      );
    }
    return 'The search failed. ' + truncate(raw || 'Unknown error.', 180);
  }

  function messageForHttpStatus(status, braveCode) {
    if (status === 401 || status === 403 || braveCode === 'SUBSCRIPTION_TOKEN_INVALID') {
      return 'Brave Search rejected the subscription token. Check the saved secret in AI Edge Gallery. The token was not returned.';
    }
    if (status === 422 && braveCode === 'SUBSCRIPTION_TOKEN_INVALID') {
      return 'Brave Search rejected the subscription token. Check the saved secret in AI Edge Gallery. The token was not returned.';
    }
    if (status === 429) {
      return 'Brave Search rate-limited the request (HTTP 429). Wait and try again.';
    }
    if (status >= 500) {
      return 'Brave Search is temporarily unavailable (HTTP ' + status + '). Try again later.';
    }
    if (status === 400) {
      return 'Brave Search rejected the query parameters (HTTP 400). Try a simpler query.';
    }
    return 'Brave Search returned HTTP ' + status + '.';
  }

  function buildSearchParams(input) {
    var query = normalizeQuery(input.query || input.q);
    var count = normalizeCount(input.count);
    var country = normalizeCountry(input.country);
    var searchLang = normalizeLang(input.search_lang || input.searchLang);
    var intent = detectIntent(query, input.intent);
    var freshness = chooseFreshness(query, intent, input.freshness);
    var params = new URLSearchParams();
    params.set('q', query);
    params.set('count', String(count));
    params.set('text_decorations', 'false');
    params.set('spellcheck', 'true');
    if (country) params.set('country', country);
    if (searchLang) params.set('search_lang', searchLang);
    if (freshness) params.set('freshness', freshness);
    if (intent === 'programming') params.set('extra_snippets', 'true');
    return {
      query: query,
      count: count,
      country: country,
      search_lang: searchLang,
      freshness: freshness,
      intent: intent,
      params: params,
    };
  }

  async function searchWeb(input, secret, deps) {
    if (!secretLooksPresent(secret)) {
      throw SkillError(
        'missing_secret',
        'A Brave Search API subscription token is required. Enter it in the AI Edge Gallery secret dialog. Never put the token in the prompt.'
      );
    }
    var token = normalizeWhitespace(secret);
    var spec = buildSearchParams(input || {});
    var fetchImpl = (deps && deps.fetchImpl) || fetch;
    var now = (deps && deps.now) || function () {
      return Date.now();
    };
    var controller = (deps && deps.abortController) || new AbortController();
    var timeoutId = setTimeout(function () {
      controller.abort();
    }, REQUEST_TIMEOUT_MS);
    var url = BRAVE_WEB_SEARCH_URL + '?' + spec.params.toString();
    var response;
    try {
      response = await fetchImpl(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'X-Subscription-Token': token,
        },
        credentials: 'omit',
        cache: 'no-store',
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timeoutId);
      throw err;
    }
    clearTimeout(timeoutId);

    var rawText = '';
    try {
      rawText = await response.text();
    } catch (err) {
      throw SkillError('invalid_response', 'Brave Search returned an unreadable response.');
    }

    var parsed = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText);
      } catch (err) {
        if (!response.ok) {
          throw SkillError('http_error', messageForHttpStatus(response.status));
        }
        throw SkillError('invalid_json', 'Brave Search returned a non-JSON response.');
      }
    }

    if (!response.ok) {
      var braveCode =
        parsed && parsed.error && (parsed.error.code || parsed.error.error_code);
      throw SkillError('http_error', messageForHttpStatus(response.status, braveCode));
    }

    var results = mapResults(parsed || {}, spec.intent);
    if (results.length > spec.count) {
      results = results.slice(0, spec.count);
      var j;
      for (j = 0; j < results.length; j++) results[j].position = j + 1;
    }

    var queryMeta = (parsed && parsed.query) || {};
    var note = '';
    if (!results.length) {
      note =
        'No web results were found for this query. Do not invent titles, URLs, snippets, or sources.';
    } else if (results.length < spec.count) {
      note =
        'Brave Search returned fewer results than requested. Use only the results below. Do not invent additional sources.';
    }

    var payload = {
      query: spec.query,
      altered_query: queryMeta.altered || '',
      intent: spec.intent,
      freshness: spec.freshness || '',
      country: spec.country || '',
      search_lang: spec.search_lang || '',
      requested_count: spec.count,
      result_count: results.length,
      more_results_available: Boolean(queryMeta.more_results_available),
      note: note,
      retrieved_at: new Date(now()).toISOString(),
      results: results.map(function (item) {
        return {
          position: item.position,
          title: item.title,
          url: item.url,
          description: item.description,
          source: item.source,
          date: item.date,
          official: Boolean(item.official),
        };
      }),
    };
    return payload;
  }

  async function handleGalleryRequest(data, secret, deps) {
    try {
      var input = parseInput(data);
      var payload = await searchWeb(input, secret, deps);
      return JSON.stringify({ result: JSON.stringify(payload) });
    } catch (err) {
      return JSON.stringify({ error: publicErrorMessage(err, secret) });
    }
  }

  var api = {
    BRAVE_WEB_SEARCH_URL: BRAVE_WEB_SEARCH_URL,
    handleGalleryRequest: handleGalleryRequest,
    searchWeb: searchWeb,
    parseInput: parseInput,
    detectIntent: detectIntent,
    chooseFreshness: chooseFreshness,
    buildSearchParams: buildSearchParams,
    mapResults: mapResults,
    rankResults: rankResults,
    isOfficialSource: isOfficialSource,
    publicErrorMessage: publicErrorMessage,
    redactSecret: redactSecret,
    stripHtml: stripHtml,
  };

  root.BraveWebSearch = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
