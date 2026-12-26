(() => {
  'use strict';

  // Decimal GB to megabits, divided by the running time in seconds.
  function estimate(gb, minutes, upload) {
    if (![gb, minutes, upload].every(Number.isFinite) ||
        gb < 0.001 || minutes < 0.1 || upload < 0.01) return null;

    const average = gb * 8000 / (minutes * 60);
    const suggested = average * 1.5;
    if (!Number.isFinite(suggested) || average <= 0) return null;
    const state = upload >= suggested ? 'ok' : upload >= average ? 'tight' : 'low';
    return { average, suggested, state };
  }

  function chooseLanguage(requested, saved, browser) {
    for (const value of [requested, saved]) {
      if (value === 'en' || value === 'zh') return value;
    }
    return browser && !/^zh\b/i.test(browser) ? 'en' : 'zh';
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { estimate, chooseLanguage };
  if (typeof document === 'undefined') return;

  const byId = id => document.getElementById(id);
  let english = false;
  const scenes = Array.from(document.querySelectorAll('[data-scene]'));
  const diagram = byId('setup');
  const motion = byId('motion');
  const reduced = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const views = {
    all: [byId('route-note').textContent, '看设备清单', '#gear'],
    save: ['我在 OpenList 里把夸克上的一集剧复制到群晖，再用 File Station 核对文件大小。已有本地影片就跳过这步。', '看存片步骤', '#how-save'],
    home: ['在家，TCL 98Q10K Pro 和 Mac mini M4 各自用 VidHub 读取群晖的 SMB 共享。看电视时，Mac 可以关机。', '看家中设置', '#how-home'],
    away: ['出门后，我让手机和群晖连入同一个 Tailscale 私网。VidHub 用新地址打开原来的共享目录，影片从家里传到手机。', '看外出设置', '#how-away']
  };

  const englishViews = {
    all: ['I only use Quark Drive and OpenList to copy files. Wherever I watch, VidHub plays the same copy from my NAS.', 'See my gear'],
    save: ['I use OpenList to copy an episode from Quark Drive to the NAS, then check its size in File Station. Skip this step if you already have a local copy.', 'How to copy files'],
    home: ['My TCL 98Q10K Pro and Mac mini M4 each use VidHub to read the SMB share on my Synology. I can turn off the Mac while watching TV.', 'Home setup'],
    away: ['My phone and NAS join the same Tailscale network. VidHub opens the same shared folder using the NAS’s Tailscale address and streams the video from home.', 'Remote setup']
  };

  function selectPath(scene) {
    const [note, label] = english ? englishViews[scene] : views[scene];
    const link = views[scene][2];
    diagram.dataset.view = scene;
    for (const button of scenes) {
      button.setAttribute('aria-pressed', String(button.dataset.scene === scene));
    }
    byId('route-note').textContent = note;
    byId('map-more').setAttribute('href', link);
    byId('map-label').textContent = label;
  }
  for (const button of scenes) {
    button.addEventListener('click', () => selectPath(button.dataset.scene));
  }

  for (const jump of document.querySelectorAll('[data-highlight]')) {
    jump.addEventListener('click', () => selectPath(jump.dataset.highlight));
  }

  function pauseMotion(paused) {
    const label = english ? (paused ? 'Play animation' : 'Pause animation') : (paused ? '播放动图' : '暂停动图');
    diagram.toggleAttribute('data-paused', paused);
    motion.setAttribute('aria-label', label);
    motion.title = label;
  }
  if (motion && scenes.length) {
    motion.hidden = false;
    motion.parentElement.hidden = false;
    pauseMotion(!!reduced?.matches);
    motion.addEventListener('click', () => {
      diagram.setAttribute('data-user-motion', '');
      pauseMotion(!diagram.hasAttribute('data-paused'));
    });
    reduced?.addEventListener?.('change', e => {
      diagram.removeAttribute('data-user-motion');
      pauseMotion(e.matches);
    });
    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(([entry]) => {
        diagram.toggleAttribute('data-offscreen', !entry.isIntersecting);
      }).observe(diagram);
    }
  }

  // A scene links to its exact chapter, including on direct page loads.
  function showChapter(hash) {
    if (!['#how-save', '#how-home', '#how-away', '#how-surge'].includes(hash)) return;
    const chapter = byId(hash.slice(1));
    chapter.open = true;
  }
  if (typeof window !== 'undefined') {
    byId('map-more').addEventListener('click', e => showChapter(e.currentTarget.hash));
    window.addEventListener('hashchange', () => showChapter(window.location.hash));
    showChapter(window.location.hash);
  }


  const form = byId('estimate-form');
  const presets = form.querySelectorAll('[data-gb]');
  const result = document.querySelector('.result');
  const messages = {
    ok: [byId('verdict').textContent, byId('advice').textContent],
    tight: ['上行余量偏小', '实测上行达到平均码率，但峰值可能引起缓冲。先试播几分钟，再拖动进度条。'],
    low: ['上行低于平均码率', '原文件可能频繁缓冲。试试较低码率的版本，或出门前下载到手机。'],
    invalid: ['请检查输入', '文件大小至少 0.001 GB，片长至少 0.1 分钟，上传速度至少 0.01 Mbps。']
  };

  const englishMessages = {
    ok: ['Enough headroom', 'Try playing the original file. If it still buffers, check the download speed on your phone and the connection path in Tailscale.'],
    tight: ['Limited headroom', 'Your upload speed covers the average bitrate, but peaks may cause buffering. Play a few minutes and try skipping ahead.'],
    low: ['Upload below average bitrate', 'The original file may buffer frequently. Try a lower-bitrate version or download it to your phone before you leave.'],
    invalid: ['Check your inputs', 'Enter at least 0.001 GB, 0.1 minutes and 0.01 Mbps.']
  };

  function format(value) {
    if (value < 0.05) return '<0.1';
    return value >= 1e6 ? value.toExponential(1) : value.toFixed(1);
  }

  function calculate() {
    const gb = byId('gb').valueAsNumber;
    const minutes = byId('mins').valueAsNumber;
    const upload = byId('up').valueAsNumber;
    const reading = estimate(gb, minutes, upload);
    const state = reading ? reading.state : 'invalid';
    for (const button of presets) {
      const selected = gb === Number(button.dataset.gb) && minutes === Number(button.dataset.min);
      button.setAttribute('aria-pressed', String(selected));
    }
    result.dataset.state = state;
    byId('suggest').textContent = reading ? format(reading.suggested) : '—';
    byId('avg').textContent = reading ? format(reading.average) : '—';
    byId('actual').textContent = reading ? format(upload) : '—';
    const fraction = reading ? Math.min(1, reading.suggested / upload) : 0;
    byId('bar').style.width = (fraction * 100) + '%';
    const [verdict, advice] = english ? englishMessages[state] : messages[state];
    byId('verdict').textContent = verdict;
    byId('advice').textContent = advice;
  }

  for (const button of presets) {
    button.addEventListener('click', () => {
      byId('gb').value = button.dataset.gb;
      byId('mins').value = button.dataset.min;
      calculate();
    });
  }
  form.addEventListener('input', calculate);
  form.addEventListener('submit', event => {
    event.preventDefault();
    calculate();
  });

  for (const copy of document.querySelectorAll('[data-copy]')) {
    const label = copy.querySelector('span');
    const initial = label.textContent;
    const source = byId(copy.dataset.copy);
    let reset;
    copy.addEventListener('click', async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(source.textContent);
        label.firstChild.data = english ? 'Copied' : '已复制';
      } catch {
        label.firstChild.data = english ? 'Copy manually' : '请手动复制';
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(source);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
      reset = setTimeout(() => { label.firstChild.data = english ? label.dataset.en : initial; }, 3000);
    });
  }

  const drinks = document.querySelectorAll('[data-tip]');
  const checkout = byId('tips').dataset.checkout;
  const active = checkout === 'pay/' || checkout === 'https://cinema.heely.org/pay/';
  let selectedDrink;
  function describeDrink() {
    const amount = selectedDrink.dataset.tip;
    const name = selectedDrink.querySelector('span').textContent;
    const selection = name + ' · ' + (english ? 'CNY ' + amount : amount + ' 元');
    const thanks = active ? 'Thanks for your support!' : 'Tips are currently disabled. Thanks for the thought!';
    byId('tip-note').textContent = selection + (english ? '. ' + thanks :
      (active ? '。谢谢你的支持！' : '。暂未开放收款，感谢你的心意。'));
  }
  function selectDrink(choice) {
    for (const drink of drinks) drink.setAttribute('aria-pressed', String(drink === choice));
    const amount = choice.dataset.tip;
    selectedDrink = choice;
    describeDrink();
    if (!active) return;
    const qr = byId('tip-code');
    qr.hidden = false;
    qr.onerror = () => { qr.hidden = true; };
    qr.src = checkout + 'codes/entry-' + amount + '.png';
    byId('tip-link').href = checkout + '#' + amount;
    byId('tip-action').hidden = false;
  }
  for (const choice of drinks) {
    choice.addEventListener('click', () => selectDrink(choice));
    if (choice.getAttribute('aria-pressed') === 'true') selectDrink(choice);
  }

  // Keep the original text nodes so switching languages preserves SVGs, inputs and handlers.
  const translations = [];
  function bindText(element, en) {
    const node = Array.from(element.childNodes).find(n => n.nodeType === 3 && n.data.trim());
    if (node) translations.push([node, 'data', node.data, en]);
  }
  for (const element of document.querySelectorAll('[data-en]')) bindText(element, element.dataset.en);
  for (const [attr, key] of [['aria-label','label'], ['alt','alt'], ['content','content']]) {
    for (const el of document.querySelectorAll('[data-en-' + key + ']')) {
      translations.push([el.getAttributeNode(attr), 'value', el.getAttribute(attr), el.getAttribute('data-en-' + key)]);
    }
  }
  for (const link of document.querySelectorAll('a[href$=".md"]')) {
    translations.push([link, 'href', link.href, link.href.replace(/\.md$/, '.en.md')]);
  }

  // The production checkout verifies this HTML before enabling tips. Only localize its display.
  const coffee = byId('coffee');
  if (coffee) {
    const labels = {
      '#coffee-title': 'Buy me a coffee',
      '.lead p': 'If this guide helped you watch your home library on the go, you can buy me a coffee or share the guide with a friend.',
      '[data-tip="9.9"] span': 'Luckin Medium',
      '[data-tip="13.9"] span': 'Luckin Large',
      '[data-tip="19.9"] span': 'Chagee Tea',
      '#tip-action strong': 'Scan with WeChat or Alipay',
      '#tip-action p': 'On your phone? Open the payment page in Chinese, check the recipient and enter the amount manually. Tips are optional.',
      '#tip-link': 'Open payment page (Chinese)'
    };
    for (const [selector, label] of Object.entries(labels)) bindText(coffee.querySelector(selector), label);
    const group = coffee.querySelector('.drinks').getAttributeNode('aria-label');
    translations.push([group, 'value', group.value, 'Choose a drink']);
    const qr = byId('tip-code');
    translations.push([qr, 'alt', qr.alt, 'Scan to open the NAS Cinema payment page in Chinese']);
  }

  const language = byId('language');
  function setLanguage(lang) {
    english = lang === 'en';
    document.documentElement.lang = english ? 'en' : 'zh-CN';
    for (const [target, key, zh, en] of translations) target[key] = english ? en : zh;
    language.lang = english ? 'zh-CN' : 'en';
    language.querySelector('span').textContent = english ? '中文' : 'English';
    selectPath(diagram.dataset.view || 'all');
    pauseMotion(diagram.hasAttribute('data-paused'));
    calculate();
    if (selectedDrink) describeDrink();
  }

  const storageKey = 'nas-cinema-lang';
  let saved;
  try { saved = window.localStorage.getItem(storageKey); } catch { /* Storage is optional. */ }
  const url = new URL(window.location.href);
  setLanguage(chooseLanguage(url.searchParams.get('lang'), saved, window.navigator.language));
  language.hidden = false;
  language.addEventListener('click', () => {
    const next = english ? 'zh' : 'en';
    setLanguage(next);
    try { window.localStorage.setItem(storageKey, next); } catch { /* Private browsing. */ }
    const current = new URL(window.location.href);
    current.searchParams.set('lang', next);
    try { window.history.replaceState(null, '', current); } catch { /* Some file URLs are read-only. */ }
  });
})();
