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

  if (typeof module !== 'undefined' && module.exports) module.exports = { estimate };
  if (typeof document === 'undefined') return;

  const byId = id => document.getElementById(id);
  const scenes = document.querySelectorAll('[data-scene]');
  const awayNote = byId('route-note').textContent;

  function setScene(scene) {
    const home = scene === 'home';
    for (const button of scenes) {
      button.setAttribute('aria-pressed', String(button.dataset.scene === scene));
    }
    byId('via').setAttribute('href', home ? '#wifi' : '#ts');
    byId('via-name').textContent = home ? '家庭局域网' : 'Tailscale';
    byId('via-note').textContent = home ? 'Wi-Fi / 网线' : '加密私网';
    byId('player').setAttribute('href', home ? '#screen' : '#phone');
    byId('player-name').textContent = home ? '电视 / Mac' : 'iPhone / iPad';
    byId('route-note').textContent = home
      ? '在家时，VidHub 用 NAS 的局域网地址读取文件。影片在家中网络内传输，不占用宽带上行。'
      : awayNote;
  }
  for (const button of scenes) {
    button.addEventListener('click', () => setScene(button.dataset.scene));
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
    byId('verdict').textContent = messages[state][0];
    byId('advice').textContent = messages[state][1];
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
  calculate();

  for (const copy of document.querySelectorAll('[data-copy]')) {
    const label = copy.querySelector('span');
    const initial = label.textContent;
    const source = byId(copy.dataset.copy);
    let reset;
    copy.addEventListener('click', async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(source.textContent);
        label.textContent = '已复制';
      } catch {
        label.textContent = '请手动复制';
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(source);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
      reset = setTimeout(() => { label.textContent = initial; }, 3000);
    });
  }

  const drinks = document.querySelectorAll('[data-tip]');
  const checkout = byId('tips').dataset.checkout;
  const active = checkout === 'pay/' || checkout === 'https://cinema.heely.org/pay/';
  function selectDrink(choice) {
    for (const drink of drinks) drink.setAttribute('aria-pressed', String(drink === choice));
    const amount = choice.dataset.tip;
    const selection = choice.querySelector('span').textContent + ' · ' + amount + ' 元';
    byId('tip-note').textContent = selection + (active ? '。谢谢你的支持！' : '。暂未开放收款，感谢你的心意。');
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
})();
