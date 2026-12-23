/* Public IDs only. CRM credentials never belong in this bundle. */
(async function () {
  'use strict';
  const consentKey = 'metrix_tracking_consent_v1';
  let config;
  try {
    const response = await fetch('/tracking-config.json', {cache: 'no-cache'});
    if (!response.ok) return;
    config = await response.json();
    if (!/^G-[A-Z0-9]+$/.test(config.measurement_id) || !/^\d+$/.test(config.pixel_id)) return;
  } catch (_) { return; }
  let enabled = false;
  function savedConsent() { try { return localStorage.getItem(consentKey); } catch (_) { return null; } }
  function saveConsent(value) { try { localStorage.setItem(consentKey, value); } catch (_) {} }
  const landing = new URL(location.href);
  const attribution = {};
  ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id'].forEach(key => {
    const value = (landing.searchParams.get(key) || '').slice(0,160);
    const metaId = ['utm_campaign','utm_content','utm_id'].includes(key) && /^\d{10,30}$/.test(value);
    if (value && !/@|:\/\//.test(value) && (metaId || !/\+?\d[\d ()-]{8,}\d/.test(value)) && !/[\x00-\x1f]/.test(value)) attribution[key] = value;
  });
  function cookie(name) {
    const value = document.cookie.split('; ').find(part => part.startsWith(name + '='));
    return value ? decodeURIComponent(value.slice(name.length + 1)).slice(0, 200) : '';
  }
  function start() {
    if (enabled) return;
    enabled = true;
    const fbclid = landing.searchParams.get('fbclid');
    if (fbclid && /^[A-Za-z0-9_.-]{1,150}$/.test(fbclid)) {
      document.cookie = '_fbc=fb.1.' + Date.now() + '.' + fbclid + '; Max-Age=7776000; Path=/; SameSite=Lax; Secure';
    }
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag('consent','default', {analytics_storage:'granted',ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted'});
    gtag('js', new Date());
    const gaConfig = {page_location:location.origin + location.pathname,send_page_view:true};
    const campaignFields = {utm_source:'campaign_source',utm_medium:'campaign_medium',utm_campaign:'campaign_name',utm_content:'campaign_content',utm_term:'campaign_term',utm_id:'campaign_id'};
    Object.keys(campaignFields).forEach(key => { if (attribution[key]) gaConfig[campaignFields[key]] = attribution[key]; });
    const googleLocation = new URL(location.origin + location.pathname);
    Object.entries(attribution).forEach(([key,value]) => googleLocation.searchParams.set(key,value));
    ['gclid','gbraid','wbraid'].forEach(key => {
      const value=landing.searchParams.get(key) || '';
      if (/^[A-Za-z0-9_-]{8,250}$/.test(value)) googleLocation.searchParams.set(key,value);
    });
    window.metrixGtmContext = {consented:true,gaConfig,googlePageLocation:googleLocation.href};
    // Drop arbitrary query/hash before loading Meta or Google via the container.
    history.replaceState(history.state, '', location.pathname);
    const fbq = window.fbq = function () { fbq.callMethod ? fbq.callMethod.apply(fbq,arguments) : fbq.queue.push(arguments); };
    fbq.push=fbq;fbq.loaded=true;fbq.version='2.0';fbq.queue=[];window._fbq=fbq;
    window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
    const gtm=document.createElement('script');gtm.async=true;
    gtm.src='https://www.googletagmanager.com/gtm.js?id=GTM-5DXXFJG5';
    document.head.appendChild(gtm);
    window.dataLayer.push({event:'metrix_consent_granted'});
  }
  function gaValue(field) {
    return new Promise(resolve => {
      let done = false;
      const finish = value => { if (!done) { done = true; resolve(value ? String(value) : ''); } };
      setTimeout(() => finish(''), 700);
      gtag('get',config.measurement_id,field,finish);
    });
  }
  document.addEventListener('click', async function (event) {
    const anchor = event.target.closest && event.target.closest('a[href]');
    if (!anchor || !enabled || event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const url = new URL(anchor.href, location.href);
    if (url.hostname !== 'wa.me' || url.pathname !== '/5511925663918') return;
    event.preventDefault();
    // Never send href, phone number, message, anchor text, or contact details to GA4.
    window.dataLayer.push({event:'metrix_whatsapp_click'});
    const original = url.href;
    try {
      const token = crypto.randomUUID();
      const [client_id,session_id] = await Promise.all([gaValue('client_id'),gaValue('session_id')]);
      // The legacy session endpoint accepts these five UTM labels; form intake also stores utm_id.
      const sessionAttribution = Object.fromEntries(Object.entries(attribution).filter(([key]) => key !== 'utm_id'));
      const payload = Object.assign({token,client_id,session_id,fbp:cookie('_fbp'),fbc:cookie('_fbc')},sessionAttribution);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(),800);
      let response;
      try {
        response = await fetch('/tracking/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal});
      } finally { clearTimeout(timer); }
      if (response.ok) {
        const reference = token.replace(/-/g,'').slice(0,16);
        url.searchParams.set('text', ((url.searchParams.get('text') || '') + '\n[ref:' + reference + ']').trim());
        location.assign(url.href);
        return;
      }
    } catch (_) {}
    location.assign(original);
  });
  if (savedConsent() === 'accepted') start();
  else if (savedConsent() !== 'essential') {
    const banner = document.createElement('div');
    banner.setAttribute('role','region'); banner.setAttribute('aria-label','Preferências de cookies');
    banner.style.cssText = 'position:fixed;bottom:16px;left:16px;right:16px;z-index:9999;padding:16px;background:#111;color:#fff;border-radius:12px;box-shadow:0 4px 20px #0005;font:14px/1.5 sans-serif;display:flex;gap:12px;align-items:center;flex-wrap:wrap';
    const copy = document.createElement('span'); copy.textContent = 'Usamos cookies para medir visitas e campanhas. Você pode aceitar ou usar só os essenciais.'; banner.appendChild(copy);
    [['Aceitar cookies','accepted'],['Só essenciais','essential']].forEach(([label,value]) => {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
      button.style.cssText = 'cursor:pointer;padding:8px 12px;border:1px solid #aaa;border-radius:6px;background:#fff;color:#111';
      button.addEventListener('click',() => { saveConsent(value); banner.remove(); if (value === 'accepted') start(); });
      banner.appendChild(button);
    });
    document.body.appendChild(banner);
  }
})();
