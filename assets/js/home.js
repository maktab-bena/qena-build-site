/*
 * home.js — النماذج والباقات والعروض المعلنة (الرئيسية + صفحتي النماذج والباقات)
 * كل الأرقام تُحسب من البيانات (الشيت) بنفس ملف calc.js.
 */
(function () {
  'use strict';

  function render(cfg) {
    var C = window.QBCalc, UI = window.QBUI;
    var mode = window.QBData.mode(cfg);
    var cur = (cfg.settings || {}).currency || 'جنيه';
    var models = (cfg.models || []).filter(function (m) { return C.usable(m, mode); });
    var pkgs = (cfg.packages || []).filter(function (p) { return p.showPrice && C.usable(p, mode); });

    // ----- العروض في الواجهة -----
    var hero = document.getElementById('heroOffers');
    if (hero) {
      var rows = [];
      var m0 = models[0];
      if (m0) {
        var ex = C.offerPrice(cfg, m0.code, 'EXCAV', mode);
        if (ex && ex.labor !== null) rows.push(['احفر أرضك ' + m0.landArea + ' م² في قنا الجديدة', 'سعر ثابت للأرض كاملة', ex.labor, '']);
        pkgs.forEach(function (p) {
          var pp = C.packagePrice(cfg, p.code, m0.code, mode);
          if (pp) rows.push([p.name + ' للدور – ' + m0.landArea + ' م²', p.desc || '', pp.amount, 'يبدأ من ']);
        });
      }
      hero.innerHTML = rows.length ? rows.map(function (r) {
        return '<div class="offer-row"><span class="offer-label">' + UI.esc(r[0]) + '<small>' + UI.esc(r[1]) + '</small></span><b><small style="font-size:13px;font-weight:600;color:var(--muted)">' + r[3] + '</small><span class="num">' + UI.money(r[2]) + '</span></b></div>';
      }).join('') + '<p class="small muted" style="margin:8px 0 0">' + cur + ' · الأسعار حتى ' + UI.date(cfg.validUntil && cfg.validUntil.labor) + (cfg.isDemo ? ' <span class="trial-tag">تجريبي</span>' : '') + '</p>'
        : '<div class="offer-row"><span class="offer-label">الأسعار قيد الاعتماد</span></div>';
    }

    // ----- النماذج -----
    var mg = document.getElementById('modelsGrid');
    if (mg) {
      mg.innerHTML = models.length ? models.map(function (m) {
        var area = C.resolveArea(cfg, { location: 'inside', model: m.code, floors: 1 }, mode);
        var fa = area.ok ? area.floorArea : null;
        var offers = [];
        (cfg.services || []).forEach(function (s) {
          var o = C.offerPrice(cfg, m.code, s.code, mode);
          if (o && o.labor !== null && C.usable(s, mode)) offers.push('<li>' + UI.esc(s.name) + ': <b class="num">' + UI.money(o.labor) + '</b> ' + cur + '</li>');
        });
        pkgs.forEach(function (p) {
          var pp = C.packagePrice(cfg, p.code, m.code, mode);
          if (pp) offers.push('<li>' + UI.esc(p.name) + ' للدور: يبدأ من <b class="num">' + UI.money(pp.amount) + '</b> ' + cur + '</li>');
        });
        return '<article class="card model-card"><div class="plot">' + UI.plotSVG(m, fa) + '</div><div>' +
          '<h3>' + UI.esc(m.name) + ' – <span class="num">' + m.landArea + '</span> م² ' + UI.trialTag(m) + '</h3>' +
          '<ul class="model-facts">' +
          '<li>مساحة الأرض: <b class="num">' + m.landArea + '</b> م²</li>' +
          (m.width && m.length ? '<li>الأبعاد: <b class="num">' + m.width + ' × ' + m.length + '</b> م</li>' : '') +
          (fa ? '<li>مساحة الدور: <b class="num">' + UI.num1(fa) + '</b> م²</li>' : '') +
          (m.maxFloors ? '<li>أقصى ارتفاع: <b>' + C.floorsLabel(m.maxFloors) + '</b></li>' : '') +
          '</ul>' +
          (offers.length ? '<ul style="padding-inline-start:18px;margin:0 0 12px">' + offers.join('') + '</ul>' : '') +
          '<a class="btn btn-cta" href="/calculator/?m=' + encodeURIComponent(m.code) + '">احسب لهذا النموذج</a>' +
          '</div></article>';
      }).join('') : '<p class="center muted">النماذج قيد الاعتماد.</p>';
    }

    // ----- الباقات -----
    var pg = document.getElementById('packagesGrid');
    if (pg) {
      pg.innerHTML = pkgs.length ? pkgs.map(function (p, i) {
        var items = (p.items || []).map(function (c) { var s = UI.byCode(cfg.services, c); return s ? '<li>' + UI.esc(s.name) + '</li>' : ''; }).join('');
        var prices = models.map(function (m) {
          var pp = C.packagePrice(cfg, p.code, m.code, mode);
          return pp ? '<div style="margin-bottom:6px">' + UI.esc(UI.modelLabel(m)) + ' – للدور<b class="num">' + UI.money(pp.amount) + ' <small style="font-size:15px">' + cur + '</small></b></div>' : '';
        }).join('');
        var featured = i === pkgs.length - 1;
        return '<article class="card pkg' + (featured ? ' featured' : '') + '">' + (featured ? '<span class="badge">الأشمل</span>' : '') +
          '<h3>' + UI.esc(p.name) + ' ' + UI.trialTag(p) + '</h3><p>' + UI.esc(p.desc || '') + '</p>' +
          '<div class="pkg-price">يبدأ من' + prices + '</div>' +
          '<ul>' + items + '</ul>' +
          '<a class="btn ' + (featured ? 'btn-cta' : 'btn-dark') + '" href="/calculator/?p=' + encodeURIComponent(p.code) + '">احسب الباقة لبيتك</a></article>';
      }).join('') : '<p class="center muted">الباقات قيد الاعتماد.</p>';
    }
  }

  window.QBData.load().then(render).catch(function () {
    ['heroOffers', 'modelsGrid', 'packagesGrid'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.innerHTML = '<p class="center muted">تعذر تحميل الأسعار الآن. حاول بعد قليل أو تواصل معنا على واتساب.</p>';
    });
  });
})();
