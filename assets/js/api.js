/*
 * api.js — إرسال الطلبات للخادم (Apps Script) بدون فقد وبدون تكرار
 * - الطلب يُحفظ في المتصفح قبل الإرسال، ولا يُحذف إلا بعد تأكيد الخادم.
 * - requestId ثابت لنفس الطلب، فلو أُعيد الإرسال يسجله الخادم مرة واحدة.
 * - لو apiUrl فارغ (النسخة التجريبية): لا يُرسل شيء، ونوضح ذلك للعميل.
 */
(function () {
  'use strict';
  var site = window.QB_SITE || {};
  var PENDING = 'qb_pending_order';

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function post(body) {
    return fetch(site.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // يتجنب طلب CORS المسبق مع Apps Script
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); });
  }

  function submitOrder(payload) {
    try { localStorage.setItem(PENDING, JSON.stringify({ t: Date.now(), payload: payload })); } catch (e) { /* تجاهل */ }
    if (!site.apiUrl) {
      return new Promise(function (resolve) {
        setTimeout(function () {
          localStorage.removeItem(PENDING);
          resolve({ ok: true, demo: true, orderNo: 'QB-تجريبي' });
        }, 700);
      });
    }
    return post(Object.assign({ action: 'order' }, payload)).then(function (res) {
      if (res && res.ok) localStorage.removeItem(PENDING);
      return res;
    });
  }

  /** إعادة إرسال طلب معلّق من زيارة سابقة (لو الإرسال فشل وقتها) */
  function retryPending() {
    if (!site.apiUrl) return Promise.resolve(null);
    var p = null;
    try { p = JSON.parse(localStorage.getItem(PENDING) || 'null'); } catch (e) { p = null; }
    if (!p || !p.payload) return Promise.resolve(null);
    if (Date.now() - p.t > 7 * 24 * 3600 * 1000) { localStorage.removeItem(PENDING); return Promise.resolve(null); }
    return post(Object.assign({ action: 'order' }, p.payload)).then(function (res) {
      if (res && res.ok) localStorage.removeItem(PENDING);
      return res;
    }).catch(function () { return null; });
  }

  function source() {
    try { return JSON.parse(sessionStorage.getItem('qb_src') || 'null') || {}; } catch (e) { return {}; }
  }

  window.QBApi = { uuid: uuid, submitOrder: submitOrder, retryPending: retryPending, source: source, isDemo: !site.apiUrl };
})();
