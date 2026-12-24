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
  for (const name of ['README.md','GUIDE.md','SURGE.md','AGENT.md']) {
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

test('both copy controls have a source and the Agent prompt matches the guide', () => {
  const prompt = read('AGENT.md').split('~~~text\n')[1].split('\n~~~')[0];
  assert.equal(html.match(/<pre id="agent-text">([\s\S]+?)<\/pre>/)[1],prompt);
  for (const id of ['agent-text','snippet']) {
    assert.ok(html.includes('data-copy="'+id+'"'));
    assert.ok(html.includes('<pre id="'+id+'">'));
  }
  assert.match(prompt,/只读检查/);
  assert.match(prompt,/不要索取密码或密钥/);
  assert.match(prompt,/不开放公网端口/);
});

const {detectWallet,getOffer,alipayUrl} = require('./pay/pay.js');
test('drink labels match the three shareable amounts, arbitrary amounts are ignored', () => {
  const drinks = [...html.matchAll(/data-tip="([^"]+)".*?<span>(.*?)<\/span><strong>¥(.*?)<\/strong>/g)];
  assert.deepEqual(drinks.map(m=>m.slice(1)), [
    ['9.9','瑞幸中杯','9.9'],['13.9','瑞幸大杯','13.9'],['19.9','霸王茶姬','19.9']
  ]);
  for (const [,amount,name] of drinks) assert.equal(getOffer('#'+amount),name+' · '+amount+' 元');
  for (const fragment of ['','#123','#9.99','#-9.9','#<img>','#constructor']) assert.equal(getOffer(fragment),null);
});
test('scan app detection, generic browser fallback and allowed collection links', () => {
  assert.equal(detectWallet('iPhone MicroMessenger/8.0'),'wechat');
  assert.equal(detectWallet('Android AlipayClient/10'),'alipay');
  assert.equal(detectWallet('Mobile Safari'),null);
  assert.equal(alipayUrl('https://qr.alipay.com/example'),'https://qr.alipay.com/example');
  for (const other of [undefined,'http://qr.alipay.com/a','https://qr.alipay.com.other/a','javascript:alert(1)','https://qr.alipay.com/a?target=elsewhere']) {
    assert.equal(alipayUrl(other),null);
  }
});
test('public checkout is disabled until explicitly provisioned, no external payment scripts',()=>{
  const pay = read('pay/index.html');
  assert.ok(!pay.includes('data-collection="enabled"'));
  assert.ok(!/src="https?:/.test(pay));
  for(const [,id] of read('pay/pay.js').matchAll(/\bget\('([^']+)'\)/g)) assert.ok(pay.includes('id="'+id+'"'),id);
  for(const name of ['pay/pay.js','pay/pay.css','mark.svg','style.css']) assert.ok(existsSync(join(__dirname,name)));
});
