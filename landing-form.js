/* Regional diagnostic request. Attribution is captured before tracking cleans the URL. */
(function () {
  'use strict';
  const query = new URL(location.href).searchParams;
  const attribution = {};
  const idFields = new Set(['utm_id', 'utm_campaign', 'utm_content', 'ad_id', 'adset_id', 'campaign_id']);
  for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id','ad_id','adset_id','campaign_id']) {
    const value = (query.get(key) || '').slice(0,160);
    if (value && !/[\x00-\x1f@]/.test(value) && !value.includes('://') &&
        (idFields.has(key) && /^\d{10,30}$/.test(value) || !/\+?\d[\d ()-]{8,}\d/.test(value))) attribution[key] = value;
  }
  const fbclid = query.get('fbclid') || '';
  if (!attribution.ad_id && /^\d{10,30}$/.test(attribution.utm_content || '')) attribution.ad_id = attribution.utm_content;
  if (!attribution.campaign_id && /^\d{10,30}$/.test(attribution.utm_id || '')) attribution.campaign_id = attribution.utm_id;
  function consented() {
    try { return localStorage.getItem('metrix_tracking_consent_v1') === 'accepted'; } catch (_) { return false; }
  }
  function cookie(name) {
    const part = document.cookie.split('; ').find(p => p.startsWith(name + '='));
    return part ? decodeURIComponent(part.slice(name.length + 1)) : '';
  }
  function gaGet(field) {
    return new Promise(resolve => {
      if (typeof window.gtag !== 'function') return resolve('');
      let finished = false;
      const finish = value => { if (!finished) { finished = true; resolve(value ? String(value) : ''); } };
      setTimeout(() => finish(''), 1000);
      window.gtag('get','G-1DKPHTCKJR',field,finish);
    });
  }
  const form = document.getElementById('metrix-diagnostic-form');
  if (!form) return;
  const status = document.getElementById('metrix-form-status');
  const button = form.querySelector('button[type="submit"]');
  let submissionId = crypto.randomUUID();
  let sending = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || !form.reportValidity()) return;
    sending = true; button.disabled = true; button.textContent = 'Enviando…';
    status.textContent = '';
    const fields = new FormData(form);
    const analyticsConsent = consented();
    const captured = Object.assign({}, attribution);
    if (analyticsConsent) {
      const [clientId, sessionId] = await Promise.all([gaGet('client_id'),gaGet('session_id')]);
      if (/^\d{1,20}\.\d{1,20}$/.test(clientId)) captured.client_id = clientId;
      if (/^\d{1,20}$/.test(sessionId)) captured.session_id = sessionId;
      const fbp = cookie('_fbp');
      const fbc = cookie('_fbc');
      if (fbp) captured.fbp = fbp;
      if (fbc) captured.fbc = fbc;
      else if (/^[A-Za-z0-9_.-]{1,150}$/.test(fbclid)) captured.fbc = 'fb.1.' + Date.now() + '.' + fbclid;
    }
    const payload = {submission_id:submissionId, name:String(fields.get('name') || '').trim(),
      company:String(fields.get('company') || '').trim(), phone:String(fields.get('phone') || '').trim(),
      city:String(fields.get('city') || '').trim(), email:String(fields.get('email') || '').trim(),
      already_ads:String(fields.get('already_ads') || ''), consent:fields.get('consent') === 'on',
      analytics_consent:analyticsConsent, website:String(fields.get('website') || ''), attribution:captured};
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),15000);
    try {
      const response = await fetch('/leads/vale',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(payload), signal:controller.signal});
      const result = await response.json();
      if (!response.ok || result.accepted !== true) throw new Error('submission_failed');
      const eventId = 'metrix-form-' + submissionId;
      if (analyticsConsent) {
        if (typeof window.gtag === 'function') window.gtag('event','form_submit',{
          form_id:'diagnostico_vale',event_id:eventId,transport_type:'beacon'});
        if (typeof window.fbq === 'function') window.fbq('track','Lead',{}, {eventID:eventId});
      }
      status.textContent = 'Recebemos seu pedido. A Bia, assistente da Metrix, vai falar com você pelo WhatsApp informado.';
      status.setAttribute('tabindex','-1'); status.focus();
      button.textContent = 'Pedido enviado';
      form.querySelectorAll('input,select').forEach(input => { input.disabled = true; });
      submissionId = null;
    } catch (_) {
      status.textContent = 'Não conseguimos confirmar o envio. Tente novamente; seus dados continuam preenchidos.';
      button.disabled = false; button.textContent = 'Pedir diagnóstico gratuito';
    } finally { clearTimeout(timer); sending = false; }
  });
})();
