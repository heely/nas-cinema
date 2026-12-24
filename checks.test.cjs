const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const { estimate } = require('./app.js');
const read = name => readFileSync(join(__dirname,name),'utf8');
const html = read('index.html');

test('decimal gigabytes, running time in minutes, and 50% headroom', () => {
  assert.deepEqual(estimate(12, 120, 30), { average: 40/3, suggested: 20, state: 'ok' });
  assert.deepEqual(estimate(4.5, 45, 20), estimate(12, 120, 30));
  assert.equal(estimate(3, 40, 10).state, 'tight');
  assert.equal(estimate(3, 40, 9.99).state, 'low');
  assert.equal(estimate(55, 130, 30).state, 'low');
});

test('empty, negative, nonnumeric and extreme inputs are rejected', () => {
  for (const x of [0, -1, '', undefined, null, NaN, Infinity, '2']) {
    assert.equal(estimate(x, 120, 30), null);
    assert.equal(estimate(1, x, 30), null);
    assert.equal(estimate(1, 120, x), null);
  }
  assert.equal(estimate(Number.MAX_VALUE, 1, 1), null);
});

test('relative links, assets, fragments, and JS targets resolve', () => {
  const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), m=>m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (url.startsWith('#')) assert.ok(ids.includes(url.slice(1)), url);
    else if (!url.startsWith('https://')) assert.ok(existsSync(join(__dirname,url)),url);
  }
  for (const [,id] of read('app.js').matchAll(/byId\('([^']+)'\)/g)) assert.ok(ids.includes(id),id);
  for (const name of ['README.md','GUIDE.md','SURGE.md']) {
    for (const [,url] of read(name).matchAll(/\]\(([^)]+)\)/g)) {
      if (!url.startsWith('https://')) assert.ok(existsSync(join(__dirname,url)),url);
    }
  }
});

test('public Surge snippets agree and do not contain credentials', () => {
  const clean = s => s.split(/\r?\n/).map(v=>v.trim()).filter(v=>v && !v.startsWith('#')).join('\n');
  const snippet = clean(read('surge-snippet.txt'));
  assert.equal(clean(html.match(/<pre id="snippet">([\s\S]*?)<\/pre>/)[1]), snippet);
  assert.equal(clean(read('SURGE.md').match(/~~~ini([\s\S]*?)~~~/)[1]),snippet);
  assert.match(snippet,/interactive-login = true/);
  assert.doesNotMatch(snippet,/auth-key|tskey-|exit-node|advertise-routes|allow-peer-access/);
  assert.equal((snippet.match(/\[Proxy\]/g)||[]).length,1);
});
