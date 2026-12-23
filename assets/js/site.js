/*
 * site.js — وظائف مشتركة لكل الصفحات
 * ربط بيانات المكتب من الشيت، رابط واتساب، القائمة، أسعار صفحات الخدمات، الموافقة على Analytics.
 */
(function () {
  'use strict';

  var nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var nf1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
  var df = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });

  var UI = {
    money: function (n) { return n === null || n === undefined ? '—' : nf.format(Math.round(n)); },
    num1: function (n) { return nf1.format(n); },
    date: function (s) {
      if (!s) return '—';
      var d = new Date(String(s).length <= 10 ? s + 'T12:00:00' : s);
      return isNaN(d.getTime()) ? String(s) : df.format(d);
    },
    esc: function (s) {
      return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
    },
    kindLabel: { final: 'سعر معلن', starting: 'يبدأ من', indicative: 'استرشادي' },
    trialTag: function (row) { return row && row.status === 'trial' ? '<span class="trial-tag">تجريبي</span>' : ''; },
    waLink: function (cfg, text) {
      var n = (cfg && cfg.settings && cfg.settings.whatsapp) || '201065381919';
      return 'https://wa.me/' + n + (text ? '?text=' + encodeURIComponent(text) : '');
    },
    byCode: function (arr, code) { return (arr || []).filter(function (x) { return x.code === code; })[0] || null; },
    modelLabel: function (m) { return m.name + ' (' + m.landArea + ' م²)'; },

    /** رسم بسيط لقطعة الأرض ومساحة البناء عليها */
    plotSVG: function (m, floorArea) {
      var W = Number(m.width), L = Number(m.length);
      if (!(W > 0 && L > 0)) return '';
      var box = 170, pad = 22;
      var sc = (box - pad * 2) / Math.max(W, L);
      var w = W * sc, l = L * sc, x = (box - w) / 2, y = (box - l) / 2;
      var ratio = floorArea && W * L ? Math.sqrt(Math.min(1, floorArea / (W * L))) : 0.75;
      var bw = w * ratio, bl = l * ratio, bx = x + (w - bw) / 2, by = y + (l - bl) / 2;
      return '<svg viewBox="0 0 ' + box + ' ' + box + '" role="img" aria-label="رسم الأرض ' + W + ' × ' + L + ' متر">' +
        '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + l + '" fill="#fff" stroke="#8fa6bf" stroke-width="1.5" stroke-dasharray="5 4"/>' +
        '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bl + '" fill="#e7eff7" stroke="#1d4f7a" stroke-width="2"/>' +
        '<text x="' + (box / 2) + '" y="' + (y - 7) + '" text-anchor="middle" font-size="11" fill="#5a6a7b" font-family="IBM Plex Sans Arabic, sans-serif">' + W + ' م</text>' +
        '<text x="' + (x + w + 7) + '" y="' + (box / 2) + '" text-anchor="middle" font-size="11" fill="#5a6a7b" font-family="IBM Plex Sans Arabic, sans-serif" transform="rotate(90 ' + (x + w + 7) + ' ' + (box / 2) + ')">' + L + ' م</text>' +
        (floorArea ? '<text x="' + (box / 2) + '" y="' + (box / 2 + 4) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#10233a" font-family="IBM Plex Sans Arabic, sans-serif">≈ ' + Math.round(floorArea) + ' م²</text>' : '') +
        '</svg>';
    }
  };
  window.QBUI = UI;

  // ---------- مصدر الزيارة (أول دخول في الجلسة) ----------
  try {
    if (!sessionStorage.getItem('qb_src')) {
      var q = new URLSearchParams(location.search);
      var src = { landing: location.pathname, ref: document.referrer ? new URL(document.referrer).hostname : '' };
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) { if (q.get(k)) src[k] = q.get(k).slice(0, 80); });
      sessionStorage.setItem('qb_src', JSON.stringify(src));
    }
  } catch (e) { /* تجاهل */ }

  // ---------- القائمة على الموبايل ----------
  var menuBtn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // ---------- الموافقة على Analytics ----------
  var site = window.QB_SITE || {};
  function loadGA() {
    if (!site.gaId || window.gtag) return;
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(site.gaId);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', site.gaId, { anonymize_ip: true });
  }
  var bar = document.getElementById('consentBar');
  var consent = localStorage.getItem('qb_consent');
  if (consent === 'yes') loadGA();
  if (!consent && site.gaId && bar) bar.hidden = false;
  function setConsent(v) { localStorage.setItem('qb_consent', v); if (bar) bar.hidden = true; if (v === 'yes') loadGA(); }
  var cy = document.getElementById('consentYes'), cn = document.getElementById('consentNo');
  if (cy) cy.addEventListener('click', function () { setConsent('yes'); });
  if (cn) cn.addEventListener('click', function () { setConsent('no'); });
  var rc = document.getElementById('resetConsent');
  if (rc) rc.addEventListener('click', function () {
    localStorage.removeItem('qb_consent');
    if (bar && site.gaId) bar.hidden = false;
    else alert('Analytics غير مفعّل حاليًا على الموقع.');
  });

  // ---------- ربط البيانات ----------
  function bindAll(cfg) {
    var s = cfg.settings || {};
    var values = {
      officeName: s.officeName, tagline: s.tagline, phoneDisplay: s.phoneDisplay, address: s.address,
      currency: s.currency || 'جنيه',
      publishedAt: UI.date(cfg.publishedAt),
      validLabor: UI.date(cfg.validUntil && cfg.validUntil.labor),
      validMaterials: UI.date(cfg.validUntil && cfg.validUntil.materials)
    };
    document.querySelectorAll('[data-bind]').forEach(function (el) {
      var v = values[el.getAttribute('data-bind')];
      if (v) el.textContent = v;
    });
    var waDefault = 'السلام عليكم، ' + (s.officeName || '') + '\nأريد الاستفسار عن خدمات البناء.';
    document.querySelectorAll('[data-bind-wa]').forEach(function (el) {
      el.href = UI.waLink(cfg, el.getAttribute('data-wa-text') ? 'السلام عليكم، ' + (s.officeName || '') + '\n' + el.getAttribute('data-wa-text') : waDefault);
    });
    var wf = document.getElementById('waFloat');
    if (wf) wf.href = UI.waLink(cfg, waDefault);
    document.querySelectorAll('[data-bind-tel]').forEach(function (el) { el.href = 'tel:' + (s.phoneDisplay || ''); });

    var mode = window.QBData.mode(cfg);
    (cfg.services || []).forEach(function (svc) {
      document.querySelectorAll('[data-svc-short="' + svc.code + '"]').forEach(function (el) { el.textContent = svc.short || ''; });
      document.querySelectorAll('[data-svc-includes="' + svc.code + '"]').forEach(function (el) { el.textContent = (svc.includes || '') + (svc.specs ? ' المواصفات: ' + svc.specs : ''); });
      document.querySelectorAll('[data-svc-notes="' + svc.code + '"]').forEach(function (el) { el.textContent = svc.notes || ''; });
      document.querySelectorAll('[data-svc-price="' + svc.code + '"]').forEach(function (el) { el.innerHTML = servicePriceHTML(cfg, svc, mode); });
    });
    var docs = document.getElementById('permitDocs');
    if (docs) docs.innerHTML = (cfg.permitDocs || []).map(function (d) { return '<li>' + UI.esc(d) + '</li>'; }).join('');
  }

  function servicePriceHTML(cfg, svc, mode) {
    var C = window.QBCalc;
    if (!C.usable(svc, mode)) return '<p class="muted">السعر قيد الاعتماد.</p>';
    var cur = (cfg.settings || {}).currency || 'جنيه';
    var out = [];
    (cfg.models || []).forEach(function (m) {
      if (!C.usable(m, mode)) return;
      var o = C.offerPrice(cfg, m.code, svc.code, mode);
      if (o && (o.labor !== null || o.withMaterials !== null)) {
        out.push('<p style="margin:0 0 6px"><b>' + UI.esc(UI.modelLabel(m)) + ':</b> <span class="num" style="font-size:20px;font-weight:700">' +
          UI.money(o.labor !== null ? o.labor : o.withMaterials) + '</span> ' + cur + ' <span class="pill final">سعر معلن</span></p>');
      }
    });
    if (svc.method === 'QUOTE') out.push('<p>يحتاج مراجعة فنية للمخططات قبل التسعير.</p>');
    else if (svc.method === 'FIXED' && !out.length && svc.fixed != null) out.push('<p><span class="num" style="font-size:22px;font-weight:700">' + UI.money(svc.fixed) + '</span> ' + cur + '</p>');
    else if (svc.method === 'PER_M2') {
      var basis = svc.basis === 'FOOTPRINT' ? 'لكل م² من مساحة الدور الأرضي' : (svc.basis === 'UPPER' ? 'لكل م² من الأدوار فوق الأرضي' : 'لكل م² من إجمالي مساحة الأدوار');
      if (svc.labor != null && svc.materialsMode !== 'always') out.push('<p style="margin:0 0 6px">المصنعية: <b class="num">' + UI.money(svc.labor) + '</b> ' + cur + ' <span class="small muted">' + basis + '</span></p>');
      if (svc.materials != null) out.push('<p style="margin:0 0 6px">شامل الخامات المتوسطة: يبدأ من <b class="num">' + UI.money(Number(svc.labor || 0) + Number(svc.materials)) + '</b> ' + cur + ' <span class="small muted">' + basis + '</span></p>');
      else if (svc.materialsMode === 'optional') out.push('<p class="small muted" style="margin:0">شامل الخامات: يُحسب تقديريًا في الحاسبة من كميات المواد.</p>');
    }
    if (svc.notes) out.push('<p class="small muted" style="margin:6px 0 0">' + UI.esc(svc.notes) + '</p>');
    return (out.join('') || '<p class="muted">السعر قيد الاعتماد.</p>') + UI.trialTag(svc);
  }

  window.QBData.load().then(function (cfg) {
    bindAll(cfg);
    document.dispatchEvent(new CustomEvent('qb:data', { detail: cfg }));
  }).catch(function (err) {
    console.error('QB data load failed', err);
    document.querySelectorAll('[data-svc-price]').forEach(function (el) { el.textContent = 'تعذر تحميل الأسعار الآن. حاول بعد قليل أو تواصل معنا على واتساب.'; });
    document.dispatchEvent(new CustomEvent('qb:data-error', { detail: err }));
  });
})();

/* عداد الزوار: يسجل فتح الصفحة برقم زائر عشوائي بدون بيانات شخصية. لاستبعاد جهازك افتح الموقع مرة بـ ?notrack=1 (وللرجوع ?notrack=0). */
(function () {
  function hit() {
    try {
      var api = (window.QB_SITE || {}).apiUrl, q = new URLSearchParams(location.search), nt = q.get("notrack"), LS = localStorage;
      if (nt === "1") LS.setItem("visit_off", "1");
      if (nt === "0") LS.removeItem("visit_off");
      if (LS.getItem("visit_off") || navigator.webdriver || !api || !window.fetch || /^(localhost|127\.)/.test(location.hostname)) return;
      var id = LS.getItem("visit_id"), isNew = !id;
      if (isNew) {
        id = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
        LS.setItem("visit_id", id);
      }
      var ref = "";
      try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) { ref = ""; }
      if (ref === location.hostname) ref = "";
      var src = q.get("src") || q.get("utm_source") || (/facebook|fb\.com/.test(ref) ? "facebook" : /google/.test(ref) ? "google" : ref);
      if (src) sessionStorage.setItem("visit_src", src); else src = sessionStorage.getItem("visit_src") || "";
      var page = location.pathname.replace(/^\/+|\/+$/g, "").replace(/(^|\/)index\.html$|\.html$/, "") || "index";
      fetch(api, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "hit", v: id, p: page, s: src, r: ref, m: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 1 : 0, n: isNew ? 1 : 0 }) }).catch(function () {});
    } catch (e) { /* العداد لا يعطل الصفحة */ }
  }
  if (document.readyState === "complete") hit(); else window.addEventListener("load", hit);
})();
