/* Metrix LinkedIn Insight Tag: load only after the site's cookie consent. */
(function () {
  'use strict';
  const consentKey = 'metrix_tracking_consent_v1';
  const partnerId = '11334697';
  let loaded = false;
  let timer = null;
  let attempts = 0;

  function consented() {
    try { return localStorage.getItem(consentKey) === 'accepted'; }
    catch (_) { return false; }
  }

  function load() {
    if (loaded || !consented()) return;
    // tracking.js removes arbitrary URL parameters before advertising tags load.
    if (location.search || location.hash) {
      if (!timer && attempts < 50) {
        timer = setTimeout(function () {
          timer = null;
          attempts += 1;
          load();
        }, 100);
      }
      return;
    }
    if (timer) { clearTimeout(timer); timer = null; }
    loaded = true;
    window._linkedin_partner_id = partnerId;
    window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
    if (!window._linkedin_data_partner_ids.includes(partnerId)) {
      window._linkedin_data_partner_ids.push(partnerId);
    }
    if (!window.lintrk) {
      window.lintrk = function (action, data) { window.lintrk.q.push([action, data]); };
      window.lintrk.q = [];
    }
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://snap.licdn.com/li.lms-analytics/insight.min.js';
    document.head.appendChild(script);
  }

  load();
  // The existing banner saves consent on its button click before bubbling here.
  document.addEventListener('click', load);
})();
