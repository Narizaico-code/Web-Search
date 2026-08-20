'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function exists(rel) {
  return fs.existsSync(path.join(ROOT, rel));
}

function parseSkillMd(mdContent) {
  const parts = mdContent.split('---');
  const errors = [];
  if (parts.length < 3) {
    return { errors: ['Invalid format: Expected at least two --- sections.'] };
  }
  const header = parts[1].trim();
  let name = null;
  let description = null;
  let requireSecret = false;
  let requireSecretDescription = '';
  let homepage = null;
  let startMetadata = false;
  for (const line of header.split(/\r?\n/)) {
    const trimmedLine = line.trim();
    if (trimmedLine === 'metadata:') {
      startMetadata = true;
      continue;
    }
    if (!startMetadata) {
      if (trimmedLine.startsWith('name:')) name = trimmedLine.slice('name:'.length).trim();
      if (trimmedLine.startsWith('description:')) {
        description = trimmedLine.slice('description:'.length).trim();
      }
    } else {
      if (trimmedLine.startsWith('require-secret:')) {
        requireSecret = trimmedLine.slice('require-secret:'.length).trim() === 'true';
      } else if (trimmedLine.startsWith('require-secret-description:')) {
        requireSecretDescription = trimmedLine
          .slice('require-secret-description:'.length)
          .trim();
      } else if (trimmedLine.startsWith('homepage:')) {
        homepage = trimmedLine.slice('homepage:'.length).trim();
      }
    }
  }
  if (!name) errors.push('Missing name');
  if (!description) errors.push('Missing description');
  const instructions = parts.slice(2).join('---').trim();
  return {
    name,
    description,
    requireSecret,
    requireSecretDescription,
    homepage,
    instructions,
    errors,
  };
}

describe('skill package layout', () => {
  it('has the Gallery JS skill files', () => {
    assert.equal(exists('SKILL.md'), true);
    assert.equal(exists('README.md'), true);
    assert.equal(exists('.nojekyll'), true);
    assert.equal(exists('scripts/index.html'), true);
    assert.equal(exists('scripts/brave-search.js'), true);
  });

  it('does not hardcode API keys', () => {
    const files = [
      'SKILL.md',
      'README.md',
      'scripts/index.html',
      'scripts/brave-search.js',
    ];
    for (const rel of files) {
      const text = read(rel);
      assert.equal(/BSA[A-Za-z0-9_-]{12,}/.test(text), false, rel);
      assert.equal(/X-Subscription-Token:\s*[A-Za-z0-9_-]{8,}/.test(text), false, rel);
      assert.equal(/api[_-]?key\s*=\s*['"][^'"]+['"]/i.test(text), false, rel);
    }
  });
});

describe('SKILL.md frontmatter (Gallery line parser)', () => {
  const skill = parseSkillMd(read('SKILL.md'));

  it('parses like AI Edge Gallery', () => {
    assert.deepEqual(skill.errors, []);
    assert.equal(skill.name, 'web-search');
    assert.equal(skill.requireSecret, true);
    assert.match(skill.requireSecretDescription, /Brave Search API/);
    assert.equal(skill.homepage, 'https://github.com/Narizaico-code/Web-Search');
    assert.ok(skill.description.length > 80);
    assert.equal(skill.description.includes('\n'), false);
  });

  it('tells Gemma when to use and when not to use the skill', () => {
    assert.match(skill.description, /programming/i);
    assert.match(skill.description, /Do not use it for every question/i);
    assert.match(skill.instructions, /run_js/);
    assert.match(skill.instructions, /index\.html/);
    assert.match(skill.instructions, /When not to use/i);
    assert.match(skill.instructions, /Unknown concepts/i);
    assert.match(skill.instructions, /foreign key/i);
    assert.match(skill.instructions, /useEffect/);
    assert.match(skill.instructions, /WebAssembly/);
    assert.match(skill.instructions, /event loop/i);
    assert.match(skill.instructions, /Utiliza esta skill cuando necesites realizar una búsqueda web/);
    assert.match(skill.instructions, /No busques absolutamente todo en Internet/);
    assert.match(skill.instructions, /concepto de programaci/);
  });
});

describe('scripts/index.html Gallery contract', () => {
  const html = read('scripts/index.html');
  const js = read('scripts/brave-search.js');

  it('defines the async Gallery entry function with a secret argument', () => {
    assert.match(html, /window\['ai_edge_gallery_get_result'\]\s*=\s*async\s*\(\s*data\s*,\s*secret\s*\)/);
    assert.match(html, /brave-search\.js/);
    assert.match(js, /api\.search\.brave\.com\/res\/v1\/web\/search/);
    assert.match(js, /X-Subscription-Token/);
  });
});

describe('README GitHub Pages guidance', () => {
  const readme = read('README.md');

  it('documents the Pages folder URL, not the git URL', () => {
    assert.match(readme, /narizaico-code\.github\.io\/Web-Search\//);
    assert.match(readme, /AI Edge Gallery Installation/);
    assert.match(readme, /Load skill from URL/);
    assert.match(readme, /\.nojekyll/);
    assert.match(readme, /issue #949|#949/);
    assert.match(readme, /require-secret/);
  });
});

describe('Railway Brave MCP', () => {
  it('documents the Gallery MCP URL Server as the /mcp endpoint', () => {
    const readme = read('README.md');
    assert.match(readme, /up\.railway\.app\/mcp/);
    assert.match(readme, /BRAVE_API_KEY/);
    assert.match(readme, /Settings → Networking/);
    assert.equal(exists('start.mjs'), true);
    assert.equal(exists('railway.toml'), true);
  });
});
