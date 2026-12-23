/* Google Ads: consented proxy clicks, never a qualified lead or sale. Public IDs only. */
(function () {
  'use strict';
  const pageLocation = location.href;
  const params = new URL(pageLocation).searchParams;
  const fromGoogle = (params.get('utm_source') === 'google' && params.get('utm_medium') === 'cpc') || ['gclid','gbraid','wbraid'].some(key => /^[A-Za-z0-9_-]{8,250}$/.test(params.get(key) || ''));
  if (fromGoogle) {
    document.querySelectorAll('a[href^="https://wa.me/5511925663918"]').forEach(link => {
      const url = new URL(link.href);
      url.searchParams.set('text', "Olá! Vi o anúncio da Metrix no Google. Tenho uma empresa e quero um orçamento da gestão mensal de conteúdo e anúncios.");
      link.href = url.href;
    });
  }
  window.addEventListener('metrix:form-accepted',function(event) {
    const id=event.detail && event.detail.transaction_id;
    const ctx=window.metrixGtmContext;
    if (!ctx || !ctx.consented || typeof id!=='string' || !/^[0-9a-f-]{36}$/.test(id)) return;
    ctx.lastFormId=id;
    window.dataLayer.push({event:'metrix_form_accepted'});
  });
})();
