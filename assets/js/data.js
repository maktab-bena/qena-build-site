/*
 * data.js — تحميل البيانات (الأسعار والخدمات والإعدادات)
 * - لو apiUrl فارغ: البيانات التجريبية من demo-data.js
 * - غير ذلك: من Apps Script مع تخزين قصير في المتصفح
 * وضع المعاينة (القيم التجريبية تظهر): ?preview=<رمز> في الرابط، أو أي بيانات تجريبية.
 */
(function () {
  'use strict';
  var site = window.QB_SITE || {};
  var params = new URLSearchParams(location.search);
  var previewToken = params.get('preview') || sessionStorage.getItem('qb_preview') || '';
  if (params.get('preview')) sessionStorage.setItem('qb_preview', previewToken);

  var promise = null;

  function fromApi() {
    var key = 'qb_cfg' + (previewToken ? '_p' : '');
    try {
      var cached = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (cached && Date.now() - cached.t < (site.cacheSeconds || 60) * 1000) return Promise.resolve(cached.cfg);
    } catch (e) { /* تجاهل */ }
    var url = site.apiUrl + '?action=config' + (previewToken ? '&preview=' + encodeURIComponent(previewToken) : '');
    return fetch(url, { method: 'GET' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || 'config_failed');
        try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), cfg: j })); } catch (e) { /* تجاهل */ }
        return j;
      });
  }

  window.QBData = {
    load: function () {
      if (!promise) {
        promise = site.apiUrl ? fromApi() : Promise.resolve(window.QB_DEMO_CONFIG);
      }
      return promise;
    },
    mode: function (cfg) { return (cfg && cfg.isDemo) || previewToken ? 'preview' : 'public'; },
    previewToken: previewToken
  };
})();
