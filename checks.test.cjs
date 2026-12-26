const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const { estimate, chooseLanguage } = require('./app.js');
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
  for (const name of ['README.md','GUIDE.md','SURGE.md','AGENT.md','GUIDE.en.md','SURGE.en.md','AGENT.en.md']) {
    for (const [,url] of read(name).matchAll(/\]\(([^)]+)\)/g)) {
      if (!url.startsWith('https://')) assert.ok(existsSync(join(__dirname,url)),url);
    }
  }
});

test('public Surge snippets agree and do not contain credentials', () => {
  const clean = s => s.split(/\r?\n/).map(v=>v.trim()).filter(v=>v && !v.startsWith('#')).join('\n');
  const snippet = clean(read('surge-snippet.txt'));
  assert.equal(clean(html.match(/<pre id="snippet">([\s\S]*?)<\/pre>/)[1]), snippet);
  assert.equal(clean(read('SURGE.en.md').match(/~~~ini([\s\S]*?)~~~/)[1]),snippet);
  assert.equal(clean(read('SURGE.md').match(/~~~ini([\s\S]*?)~~~/)[1]),snippet);
  assert.match(snippet,/interactive-login = true/);
  assert.doesNotMatch(snippet,/auth-key|tskey-|exit-node|advertise-routes|allow-peer-access/);
  assert.equal((snippet.match(/\[Proxy\]/g)||[]).length,1);
});

test('both copy controls have a source and the Agent prompt matches the guide', () => {
  const prompt = read('AGENT.md').split('~~~text\n')[1].split('\n~~~')[0];
  const agent = html.match(/<pre id="agent-text" data-en="([^"]+)">([\s\S]+?)<\/pre>/);
  assert.equal(agent[2],prompt);
  const english = read('AGENT.en.md').split('~~~text\n')[1].split('\n~~~')[0];
  assert.equal(agent[1].replaceAll('&#10;', '\n'),english);
  assert.match(english,/read-only/);
  assert.match(english,/open no public ports/);
  for (const id of ['agent-text','snippet']) {
    assert.ok(html.includes('data-copy="'+id+'"'));
    assert.ok(html.includes('<pre id="'+id+'"'));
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

test('the diary separates one-time copying from both routes and explains the extra cost', () => {
  const setup=html.split('<section id="setup"')[1].split('</section>')[0];
  const inventory=html.split('id="gear"')[1].split('</section>')[0];
  for(const value of ['Synology DS218+','TCL 98Q10K Pro','Mac mini M4','iPhone','iPad','OpenList','夸克网盘','SMB','Tailscale','VidHub']) {
    assert.ok(setup.includes(value),value);
    assert.ok(inventory.includes(value),value);
  }
  assert.match(inventory,/这次额外花费[\s\S]*?0 <small data-en="CNY">元/);
  assert.ok(html.indexOf('id="journal"') < html.indexOf('id="guide"'));
  assert.ok(html.indexOf('id="gear"') < html.indexOf('id="agent"'));
  for(const id of ['ingress','local-path','remote-path','mobile-lan','mobile-wan'])
    assert.ok(setup.includes('<use class="pulse" href="#'+id+'"/>'));
  assert.ok(read('style.css').includes('prefers-reduced-motion:reduce'));
  assert.doesNotMatch(setup+inventory,/tskey-|(?:\d+\.){3}\d+|wxp:\/\/|qr\.alipay\.com/);
});

function diagramFixture(reduce=false,hash='',search='') {
  const element=()=>({
    attrs:{},dataset:{},hidden:true,style:{},textContent:'',childNodes:[],
    querySelector:()=>element(),getAttributeNode:()=>({value:''}),
    hasAttribute(k){return k in this.attrs}, removeAttribute(k){delete this.attrs[k]},
    setAttribute(k,v){this.attrs[k]=v}, getAttribute(k){return this.attrs[k]},
    toggleAttribute(k,on){if(on) this.attrs[k]=''; else delete this.attrs[k]},
    addEventListener(k,handler){this[k]=handler},querySelectorAll(){return []}
  });
  const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],element()]));
  const buttons=[...html.matchAll(/data-scene="(\w+)" aria-pressed="(true|false)"/g)].map(m=>{
    const el=element();el.dataset.scene=m[1];el.attrs['aria-pressed']=m[2];return el;
  });
  const jumps=[...html.matchAll(/href="#setup" data-highlight="(\w+)"/g)].map(m=>{
    const link=element();link.dataset.highlight=m[1];return link;
  });
  nodes.motion.parentElement=element();
  nodes['route-note'].textContent=html.match(/id="route-note"[^>]*>(.*?)<\/p>/)[1];
  const pref=Object.assign(element(),{matches:reduce});
  const location=new URL('https://example.org/nas-cinema/'+search+hash);
  const window=Object.assign(element(),{location,matchMedia:()=>pref,navigator:{language:'zh-CN'},
    localStorage:{getItem(){return null},setItem(key,value){this[key]=value}},
    history:{replaceState(state,title,url){location.href=url.href}}});
  const heading=nodes['hero-title'];
  heading.childNodes=[{nodeType:3,data:'一台旧群晖，'},{nodeType:1}];
  heading.dataset.en=html.match(/id="hero-title" data-en="([^"]+)"/)[1];
  const guides=['GUIDE','AGENT','SURGE'].map(name=>({href:'https://github.com/heely/nas-cinema/blob/main/'+name+'.md'}));
  const document={documentElement:{},getElementById:id=>nodes[id],querySelector:element,
    querySelectorAll:selector=>({'[data-scene]':buttons,'[data-highlight]':jumps,
      '[data-en]':[heading],'a[href$=".md"]':guides})[selector] || []};
  let visible;
  class IntersectionObserver {
    constructor(callback){visible=isIntersecting=>callback([{isIntersecting}])}
    observe(el){assert.equal(el,nodes.setup)}
  }
  require('node:vm').runInNewContext(read('app.js'),{window,document,IntersectionObserver,URL});
  return {nodes,buttons,window,pref,visible,jumps,document,guides};
}

test('choose each path, open the correct chapter and return to the complete flow',()=>{
  const {nodes,buttons,window}=diagramFixture(false,'#how-away');
  assert.equal(nodes['how-away'].open,true);
  assert.deepEqual(buttons.map(b=>b.dataset.scene),['all','save','home','away']);
  for(const [index,hash,match] of [[1,'#how-save',/复制/],[2,'#how-home',/Mac 可以关机/],[3,'#how-away',/Tailscale/],[0,'#gear',/存片/]]){
    const button=buttons[index];button.click();
    assert.equal(nodes.setup.dataset.view,button.dataset.scene);
    assert.deepEqual(buttons.filter(b=>b.attrs['aria-pressed']==='true'),[button]);
    assert.match(nodes['route-note'].textContent,match);
    assert.equal(nodes['map-more'].attrs.href,hash);
    const chapter=nodes[hash.slice(1)];
    chapter.open=false;
    nodes['map-more'].click({currentTarget:{hash}});
    assert.equal(chapter.open,index!==0);
  }
  window.location.hash='#how-surge';window.hashchange();
  assert.equal(nodes['how-surge'].open,true);
});

test('motion respects system settings, manual choices and offscreen suspension',()=>{
  const {nodes:{motion,setup},pref,visible}=diagramFixture(true);
  assert.equal(motion.hidden,false);assert.equal(motion.parentElement.hidden,false);
  assert.ok(setup.hasAttribute('data-paused'));assert.equal(motion.title,'播放动图');
  motion.click();assert.ok(!setup.hasAttribute('data-paused'));
  assert.equal(motion.attrs['aria-label'],'暂停动图');
  visible(false);assert.ok(setup.hasAttribute('data-offscreen'));
  visible(true);assert.ok(!setup.hasAttribute('data-offscreen'));
  motion.click();assert.ok(setup.hasAttribute('data-paused'));
  pref.change({matches:false});assert.ok(!setup.hasAttribute('data-paused'));
  pref.change({matches:true});assert.ok(setup.hasAttribute('data-paused'));
});

test('the diary links highlight the right part of the diagram',()=>{
  const {nodes,jumps,buttons}=diagramFixture();
  assert.deepEqual(jumps.map(j=>j.dataset.highlight),['save','home','away']);
  for(const jump of jumps){
    jump.click();
    const scene=jump.dataset.highlight;
    assert.equal(nodes.setup.dataset.view,scene);
    assert.equal(nodes['map-more'].attrs.href,'#how-'+scene);
    assert.equal(buttons.find(b=>b.attrs['aria-pressed']==='true').dataset.scene,scene);
  }
});

test('explicit language links override saved choices and browser defaults',()=>{
  assert.equal(chooseLanguage('en','zh','zh-CN'),'en');
  assert.equal(chooseLanguage('zh','en','en-US'),'zh');
  assert.equal(chooseLanguage(null,'en','zh-TW'),'en');
  assert.equal(chooseLanguage('unknown',null,'zh-Hant'),'zh');
  assert.equal(chooseLanguage(null,null,'fr-FR'),'en');
  assert.equal(chooseLanguage(null,null,undefined),'zh');
});

test('switch languages in place without losing the scene, chapter, motion or upload inputs',()=>{
  const {nodes,buttons,document,window,guides}=diagramFixture(true,'#how-away','?lang=en&ref=share');
  assert.equal(document.documentElement.lang,'en');
  assert.equal(nodes['hero-title'].childNodes[0].data,'My old NAS.');
  assert.equal(nodes.motion.title,'Play animation');
  assert.equal(nodes['how-away'].open,true);
  assert.equal(nodes.language.hidden,false);
  for (const link of guides) {
    assert.ok(existsSync(join(__dirname,link.href.split('/').pop())));
    assert.ok(link.href.endsWith('.en.md'));
  }
  buttons[3].click();
  assert.equal(nodes['map-label'].textContent,'Remote setup');
  nodes.gb.valueAsNumber=12;
  nodes.mins.valueAsNumber=120;
  for (const [speed,verdict] of [[30,'Enough headroom'],[15,'Limited headroom'],[10,'Upload below average bitrate'],[0,'Check your inputs']]) {
    nodes.up.valueAsNumber=speed;
    nodes['estimate-form'].input();
    assert.equal(nodes.verdict.textContent,verdict);
  }
  nodes.language.click();
  assert.equal(document.documentElement.lang,'zh-CN');
  assert.equal(nodes['hero-title'].childNodes[0].data,'一台旧群晖，');
  assert.equal(nodes['map-label'].textContent,'看外出设置');
  assert.equal(nodes.motion.title,'播放动图');
  assert.equal(nodes.verdict.textContent,'请检查输入');
  assert.equal(nodes.gb.valueAsNumber,12);
  assert.equal(window.location.hash,'#how-away');
  assert.equal(window.location.searchParams.get('ref'),'share');
  assert.equal(window.location.searchParams.get('lang'),'zh');
  assert.equal(window.localStorage['nas-cinema-lang'],'zh');
  assert.ok(guides.every(link=>!link.href.endsWith('.en.md')));
  nodes.language.click();
  assert.equal(nodes['map-more'].attrs.href,'#how-away');
  assert.equal(nodes['hero-title'].childNodes[0].data,'My old NAS.');
});
