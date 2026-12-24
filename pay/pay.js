(() => {
  'use strict';
  const offers = new Map([['9.9','瑞幸中杯'], ['13.9','瑞幸大杯'], ['19.9','霸王茶姬']]);
  function detectWallet(ua) {
    if (/AlipayClient/i.test(ua)) return 'alipay';
    if (/MicroMessenger/i.test(ua)) return 'wechat';
    return null;
  }
  function getOffer(fragment) {
    const amount = fragment.slice(1);
    return offers.has(amount) ? offers.get(amount) + ' · ' + amount + ' 元' : null;
  }
  function alipayUrl(value) {
    // Only allow an original HTTPS collection link from the site owner's configuration.
    return typeof value === 'string' && /^https:\/\/qr\.alipay\.com\/[a-zA-Z0-9_-]+$/.test(value) ? value : null;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {detectWallet,getOffer,alipayUrl};
  if (typeof document === 'undefined') return;

  const get = id => document.getElementById(id);
  const offer = getOffer(location.hash);
  if (offer) get('order').textContent = offer;
  const wallet = detectWallet(navigator.userAgent);
  const buttons = document.querySelectorAll('[data-wallet]');
  const names = {wechat:'微信', alipay:'支付宝'};
  const image = get('native-code');
  const status = get('status');
  const cashier = get('cashier');
  const link = alipayUrl(cashier.getAttribute('href'));

  function choose(key) {
    const name = names[key];
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.wallet === key));
    get('payment-code').hidden = true;
    status.textContent = '正在加载' + name + '收款码…';
    cashier.hidden = !(key === 'alipay' && link && wallet !== 'wechat');
    image.alt = name + '收款码';
    image.onload = () => {
      status.textContent = '';
      get('payment-code').hidden = false;
    };
    image.onerror = () => {
      get('payment-code').hidden = true;
      status.textContent = '暂时无法加载' + name + '收款码，请稍后再试。';
    };
    get('instructions').textContent = (wallet === key ?
      '如应用支持，可长按识别' + name + '收款码。' : '请用' + name + '扫一扫上方收款码。') +
      (offer ? '请手动输入上方金额。' : '请自行填写金额。');
    image.src = 'codes/' + key + '.png';
  }
  // An installation without both owner-provided codes stays disabled.
  if (document.body.dataset.collection === 'enabled') {
    get('payment').hidden = false;
    status.textContent = '请选择微信或支付宝。';
    for (const b of buttons) b.addEventListener('click', () => choose(b.dataset.wallet));
    if (wallet) choose(wallet);
  }
})();
