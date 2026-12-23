/*
 * calc.js — منطق حساب التكلفة والكميات
 * ------------------------------------------------------------
 * ملف واحد يعمل في مكانين:
 *   1) المتصفح: لعرض النتيجة فورًا أثناء اختيار العميل.
 *   2) Google Apps Script: لإعادة الحساب والتحقق عند إرسال الطلب.
 * لذلك لا يستخدم هذا الملف أي شيء من الصفحة (DOM) ولا من جوجل.
 *
 * المدخلات (inputs):
 *   location   : 'inside' (داخل قنا الجديدة) | 'outside'
 *   model      : كود النموذج مثل 'M209' أو 'custom' (مساحة يكتبها العميل)
 *   floorArea  : مساحة الدور بالمتر المربع (للمساحة المخصصة)
 *   floors     : عدد الأدوار شامل الأرضي (1 = أرضي فقط)
 *   place      : المكان المكتوب (خارج قنا الجديدة)
 *   selections : { كود_الخدمة: { on: true, withMaterials: true|false } }
 *
 * أنواع الأسعار (kind):
 *   final      : سعر معلن
 *   starting   : يبدأ من (خامات متوسطة)
 *   indicative : استرشادي (محسوب من الكميات أو أسعار منتهية الصلاحية)
 */
(function (root) {
  'use strict';

  var KIND_RANK = { final: 0, starting: 1, indicative: 2 };

  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }

  function list(x) { return Array.isArray(x) ? x : []; }

  function byCode(arr, code) {
    arr = list(arr);
    for (var i = 0; i < arr.length; i++) if (arr[i].code === code) return arr[i];
    return null;
  }

  /** هل يمكن استخدام هذا الصف؟ القيم "التجريبية" تُستخدم في وضع المعاينة فقط */
  function usable(row, mode) {
    if (!row) return false;
    if (row.status === 'disabled') return false;
    if (row.status === 'trial' && mode !== 'preview') return false;
    return true;
  }

  function worstKind(a, b) {
    if (!a) return b;
    if (!b) return a;
    return KIND_RANK[a] >= KIND_RANK[b] ? a : b;
  }

  function roundUp(v, step) {
    step = num(step) || 0;
    return step > 0 ? Math.ceil(v / step) * step : Math.round(v);
  }

  function floorsLabel(n) {
    n = parseInt(n, 10);
    if (!(n >= 1)) return '';
    if (n === 1) return 'أرضي فقط';
    return 'أرضي + ' + (n - 1);
  }

  function isExpired(dateStr, now) {
    if (!dateStr) return false;
    var d = new Date(String(dateStr) + (String(dateStr).length <= 10 ? 'T23:59:59' : ''));
    if (isNaN(d.getTime())) return false;
    return (now || new Date()).getTime() > d.getTime();
  }

  // ------------------------------------------------------------------
  // 1) المساحة
  // ------------------------------------------------------------------
  function resolveArea(cfg, inp, mode) {
    var s = cfg.settings || {};
    var r = { ok: false, floorArea: null, floors: null, model: null, source: null, trial: false, errors: [] };
    var maxFloors = num(s.maxFloorsCustom) || 10;

    if (inp.location === 'inside' && inp.model && inp.model !== 'custom') {
      var m = byCode(cfg.models, inp.model);
      if (!m || !usable(m, mode)) { r.errors.push('النموذج غير متاح'); return r; }
      var fa = num(m.floorArea);
      if (!fa && num(m.landArea) && num(m.coverage)) fa = m.landArea * m.coverage;
      if (!fa) { r.errors.push('مساحة الدور لهذا النموذج غير محددة'); return r; }
      r.model = m;
      r.trial = m.status === 'trial';
      r.floorArea = Math.round(fa * 10) / 10;
      r.source = 'model';
      maxFloors = num(m.maxFloors) || maxFloors;
    } else {
      var a = num(inp.floorArea);
      var minA = num(s.minFloorArea) || 20;
      var maxA = num(s.maxFloorArea) || 5000;
      if (!a) { r.errors.push('اكتب مساحة الدور بالمتر المربع'); return r; }
      if (a < minA || a > maxA) { r.errors.push('مساحة الدور يجب أن تكون بين ' + minA + ' و' + maxA + ' م²'); return r; }
      r.floorArea = Math.round(a * 10) / 10;
      r.source = 'custom';
    }

    var f = parseInt(inp.floors, 10);
    if (!(f >= 1)) { r.errors.push('اختر عدد الأدوار'); return r; }
    if (f > maxFloors) { r.errors.push('أقصى عدد أدوار مسموح: ' + floorsLabel(maxFloors)); return r; }
    r.floors = f;
    r.maxFloors = maxFloors;
    r.totalArea = Math.round(r.floorArea * f * 10) / 10;
    r.ok = true;
    return r;
  }

  /** المساحة التي يُحسب عليها البند حسب أساسه */
  function basisArea(basis, area) {
    switch (basis) {
      case 'FOOTPRINT': return area.floorArea;
      case 'UPPER': return area.floorArea * (area.floors - 1);
      case 'TOTAL':
      default: return area.floorArea * area.floors;
    }
  }

  // ------------------------------------------------------------------
  // 2) الكميات
  // ------------------------------------------------------------------
  function computeQuantities(cfg, area, stageCodes, mode, location) {
    var s = cfg.settings || {};
    var acc = s.accuracy || {};
    var accTakeoff = num(acc.takeoff); if (accTakeoff === null) accTakeoff = 0.05;
    var accRates = num(acc.rates); if (accRates === null) accRates = 0.2;

    var totals = {};      // material -> {qty, min, max}
    var byStage = {};     // stage -> material -> qty
    var missingStages = [];
    var sources = {};

    function add(stage, mat, qty, accuracy) {
      if (!(qty > 0)) return;
      if (!totals[mat]) totals[mat] = { qty: 0, min: 0, max: 0 };
      totals[mat].qty += qty;
      totals[mat].min += qty * (1 - accuracy);
      totals[mat].max += qty * (1 + accuracy);
      if (!byStage[stage]) byStage[stage] = {};
      byStage[stage][mat] = (byStage[stage][mat] || 0) + qty;
    }

    stageCodes.forEach(function (stage) {
      // أ) الحصر الفعلي للنموذج له الأولوية
      if (location === 'inside' && area.model) {
        var tk = list(cfg.takeoff).filter(function (t) {
          return t.model === area.model.code && Number(t.floors) === area.floors && t.stage === stage;
        });
        if (tk.length) {
          if (tk.every(function (t) { return usable(t, mode); })) {
            tk.forEach(function (t) { add(stage, t.material, num(t.qty) || 0, accTakeoff); });
            sources.takeoff = true;
          } else {
            missingStages.push(stage);
          }
          return;
        }
      }

      // ب) المعدلات العامة
      var rates = list(cfg.rates).filter(function (r) {
        if (r.stage !== stage) return false;
        var from = num(r.floorsFrom), to = num(r.floorsTo);
        if (from !== null && area.floors < from) return false;
        if (to !== null && area.floors > to) return false;
        return true;
      });
      if (!rates.length) return; // مرحلة بلا مواد (مثل الرخصة)

      var ok = true;
      var pending = [];
      rates.forEach(function (r) {
        if (!usable(r, mode)) { ok = false; return; }
        var ba = basisArea(r.basis, area);
        var elQty = ba * (num(r.rate) || 0);
        if (!(elQty > 0)) return;
        var waste = 1 + (num(r.waste) || 0);
        if (r.mix) {
          var mixRows = list(cfg.mixes).filter(function (m) { return m.mix === r.mix; });
          if (!mixRows.length) { ok = false; return; }
          mixRows.forEach(function (m) {
            if (!usable(m, mode)) { ok = false; return; }
            pending.push([m.material, elQty * (num(m.qty) || 0) * waste]);
          });
        }
        var steel = num(r.steel);
        if (steel) pending.push(['STEEL', elQty * steel * waste]);
      });

      if (!ok) { missingStages.push(stage); return; }
      pending.forEach(function (p) { add(stage, p[0], p[1], accRates); });
      if (pending.length) sources.rates = true;
    });

    var items = Object.keys(totals).map(function (code) {
      var mat = byCode(cfg.materials, code) || { code: code, name: code, unit: '' };
      var t = totals[code];
      return {
        code: code, name: mat.name, unit: mat.unit, sort: num(mat.sort) || 999,
        qty: t.qty, min: t.min, max: t.max,
        group: mat.group || ''
      };
    }).sort(function (a, b) { return a.sort - b.sort; });

    return {
      items: items,
      byStage: byStage,
      missingStages: missingStages,
      source: sources.takeoff && sources.rates ? 'mixed' : (sources.takeoff ? 'takeoff' : (sources.rates ? 'rates' : 'none'))
    };
  }

  /** تكلفة خامات مرحلة محسوبة من الكميات × أسعار الخامات × (1 + نسبة الربح) */
  function stageMaterialsCost(cfg, quantities, stage, mode) {
    var mats = quantities.byStage[stage];
    if (!mats) return null;
    var margin = num((cfg.settings || {}).materialsMargin) || 0;
    var total = 0;
    var keys = Object.keys(mats);
    for (var i = 0; i < keys.length; i++) {
      var mp = byCode(cfg.materials, keys[i]);
      if (!mp || !usable(mp, mode) || num(mp.price) === null) return null;
      total += mats[keys[i]] * mp.price;
    }
    return total * (1 + margin);
  }

  // ------------------------------------------------------------------
  // 3) تسعير البنود
  // ------------------------------------------------------------------
  function findOffer(cfg, modelCode, code, mode) {
    var arr = list(cfg.offers);
    for (var i = 0; i < arr.length; i++) {
      var o = arr[i];
      if (o.model === modelCode && o.code === code && (!o.floor || o.floor === 'all') && usable(o, mode)) return o;
    }
    return null;
  }

  function wantsMaterials(svc, sel) {
    if (svc.materialsMode === 'none') return false;
    if (svc.materialsMode === 'always') return true;
    return !!(sel && sel.withMaterials);
  }

  function priceLine(cfg, svc, sel, ctx) {
    var withMat = wantsMaterials(svc, sel);
    var line = {
      code: svc.code, name: svc.name, category: svc.category,
      withMaterials: withMat, materialsMode: svc.materialsMode || 'optional',
      basisArea: null, parts: [], total: null, kind: null,
      status: 'priced', note: '', includes: svc.includes || '', specs: svc.specs || '', notes: svc.notes || ''
    };

    if (ctx.location === 'outside') {
      line.status = 'needs_pricing';
      line.note = 'تحتاج تسعيرًا خاصًا حسب موقعك';
      return line;
    }
    if (!usable(svc, ctx.mode)) {
      line.status = 'unavailable';
      line.note = 'السعر قيد الاعتماد';
      return line;
    }
    if (svc.method === 'QUOTE') {
      line.status = 'quote';
      line.note = 'تحتاج مراجعة فنية للمخططات قبل التسعير';
      return line;
    }

    var area = ctx.area;
    var offer = area.model ? findOffer(cfg, area.model.code, svc.code, ctx.mode) : null;

    if (offer) {
      line.offer = true;
      if (offer.includes) line.includes = offer.includes;
      var ol = num(offer.labor), ow = num(offer.withMaterials);
      if (withMat && ow !== null) {
        line.parts.push({ label: 'شامل الخامات', amount: ow, kind: 'final' });
      } else {
        if (ol !== null) line.parts.push({ label: 'مصنعية', amount: ol, kind: 'final' });
        if (withMat) addMaterialsPart(cfg, svc, line, ctx, basisArea(svc.basis, area));
      }
    } else if (svc.method === 'FIXED') {
      var fx = num(svc.fixed);
      if (fx === null) { line.status = 'unavailable'; line.note = 'السعر قيد الاعتماد'; return line; }
      line.parts.push({ label: 'السعر', amount: fx, kind: 'final' });
    } else { // PER_M2
      var ba = basisArea(svc.basis, area);
      line.basisArea = Math.round(ba * 10) / 10;
      if (!(ba > 0)) {
        line.status = 'na';
        line.note = svc.basis === 'UPPER' ? 'لا ينطبق: المبنى دور أرضي فقط' : 'لا ينطبق';
        return line;
      }
      var lab = num(svc.labor);
      if (lab !== null) {
        var labAmount = Math.max(num(svc.minCharge) || 0, ba * lab);
        line.parts.push({ label: 'مصنعية', amount: labAmount, kind: 'final' });
      }
      if (withMat) addMaterialsPart(cfg, svc, line, ctx, ba);
      if (!line.parts.length) { line.status = 'unavailable'; line.note = 'السعر قيد الاعتماد'; return line; }
    }

    // الصلاحية
    line.parts.forEach(function (p) {
      if (ctx.laborExpired) p.kind = 'indicative';
      else if (ctx.materialsExpired && p.isMaterials) p.kind = 'indicative';
    });

    var total = 0, kind = null, unknown = false;
    line.parts.forEach(function (p) {
      if (p.amount === null) { unknown = true; return; }
      p.amount = Math.round(p.amount);
      total += p.amount;
      kind = worstKind(kind, p.kind);
    });
    line.total = total;
    line.kind = kind;
    if (unknown) line.note = 'تكلفة الخامات غير متاحة حاليًا';
    return line;
  }

  function addMaterialsPart(cfg, svc, line, ctx, ba) {
    var perM2 = num(svc.materials);
    if (perM2 !== null && ba > 0) {
      line.parts.push({ label: 'خامات متوسطة', amount: ba * perM2, kind: 'starting', isMaterials: true });
      return;
    }
    var cost = stageMaterialsCost(cfg, ctx.quantities, svc.code, ctx.mode);
    line.parts.push({ label: 'خامات (تقديري)', amount: cost, kind: 'indicative', isMaterials: true });
  }

  // ------------------------------------------------------------------
  // 4) الحساب الكامل
  // ------------------------------------------------------------------
  function calculate(cfg, inp, opts) {
    cfg = cfg || {}; inp = inp || {};
    opts = opts || {};
    var mode = opts.mode || 'public';
    var now = opts.now || new Date();
    var s = cfg.settings || {};

    var res = {
      ok: false, errors: [], version: cfg.version || null,
      publishedAt: cfg.publishedAt || null, validUntil: cfg.validUntil || {},
      location: inp.location === 'outside' ? 'outside' : 'inside',
      place: inp.place || '', area: null, lines: [], quantities: null,
      totals: null, flags: {}, notes: []
    };

    if (res.location === 'outside' && s.acceptOutside === false) {
      res.errors.push('لا نستقبل طلبات من خارج قنا الجديدة حاليًا');
      return res;
    }

    var area = resolveArea(cfg, { location: res.location, model: res.location === 'outside' ? 'custom' : inp.model, floorArea: inp.floorArea, floors: inp.floors }, mode);
    res.area = area;
    if (!area.ok) { res.errors = area.errors; return res; }

    var sel = inp.selections || {};
    var services = list(cfg.services)
      .filter(function (sv) { return sv.status !== 'disabled' && sel[sv.code] && sel[sv.code].on; })
      .sort(function (a, b) { return (num(a.sort) || 0) - (num(b.sort) || 0); });
    if (!services.length) { res.errors.push('اختر مرحلة واحدة على الأقل'); return res; }

    var laborExpired = isExpired(res.validUntil.labor, now);
    var materialsExpired = isExpired(res.validUntil.materials, now);

    var quantities = computeQuantities(cfg, area, services.map(function (x) { return x.code; }), mode, res.location);
    res.quantities = quantities;

    var ctx = { area: area, mode: mode, location: res.location, quantities: quantities, laborExpired: laborExpired, materialsExpired: materialsExpired };
    res.lines = services.map(function (svc) { return priceLine(cfg, svc, sel[svc.code], ctx); });

    var t = { total: 0, kind: null, final: 0, starting: 0, indicative: 0, pricedCount: 0 };
    res.lines.forEach(function (l) {
      if (l.status !== 'priced' || l.total === null) return;
      t.pricedCount++;
      t.total += l.total;
      l.parts.forEach(function (p) { if (p.amount !== null) t[p.kind] += p.amount; });
      t.kind = worstKind(t.kind, l.kind);
    });
    res.totals = t;

    res.flags = {
      laborExpired: laborExpired,
      materialsExpired: materialsExpired,
      hasQuote: res.lines.some(function (l) { return l.status === 'quote'; }),
      needsPricing: res.lines.some(function (l) { return l.status === 'needs_pricing'; }),
      hasUnavailable: res.lines.some(function (l) { return l.status === 'unavailable'; }),
      quantitiesMissing: quantities.missingStages.length > 0,
      trialData: area.trial
    };

    if (laborExpired) res.notes.push('انتهت صلاحية الأسعار المعلنة وهي قيد التحديث، لذا كل الأرقام استرشادية. يمكنك إرسال طلب معاينة وتسعير.');
    else if (materialsExpired) res.notes.push('أسعار الخامات قيد التحديث، لذا تكلفة الخامات استرشادية.');
    if (res.flags.needsPricing) res.notes.push('التكلفة لمنطقتك تحتاج تسعيرًا خاصًا، وستجد الكميات التقديرية أدناه.');
    if (quantities.items.length) res.notes.push('الكميات استرشادية حتى اعتماد اللوحات الإنشائية والمعمارية والحصر الفعلي.');

    res.ok = true;
    return res;
  }

  // ------------------------------------------------------------------
  // 5) سعر الباقة لدور واحد من نموذج
  // ------------------------------------------------------------------
  function packagePrice(cfg, pkgCode, modelCode, mode) {
    mode = mode || 'public';
    var pkg = byCode(cfg.packages, pkgCode);
    var model = byCode(cfg.models, modelCode);
    if (!pkg || !usable(pkg, mode) || !model || !usable(model, mode)) return null;
    var area = resolveArea(cfg, { location: 'inside', model: modelCode, floors: 1 }, mode);
    if (!area.ok) return null;

    var offer = null;
    list(cfg.offers).forEach(function (o) {
      if (!offer && o.model === modelCode && o.code === pkgCode && usable(o, mode)) offer = o;
    });
    if (offer && num(offer.withMaterials) !== null) {
      return { amount: num(offer.withMaterials), kind: 'starting', manual: true, floorArea: area.floorArea, pkg: pkg, model: model };
    }

    var perM2 = 0;
    var items = list(pkg.items);
    for (var i = 0; i < items.length; i++) {
      var svc = byCode(cfg.services, items[i]);
      if (!svc || !usable(svc, mode)) return null;
      var lab = num(svc.labor), mat = num(svc.materials);
      if (lab === null || mat === null) return null;
      perM2 += lab + mat;
    }
    var step = num((cfg.settings || {}).roundTo) || 1000;
    return { amount: roundUp(area.floorArea * perM2, step), kind: 'starting', manual: false, floorArea: area.floorArea, pkg: pkg, model: model };
  }

  /** سعر عرض معلن لخدمة على نموذج (للإعلانات مثل: احفر أرضك 209 م² بـ ...) */
  function offerPrice(cfg, modelCode, code, mode) {
    var o = findOffer(cfg, modelCode, code, mode || 'public');
    if (!o) return null;
    return { labor: num(o.labor), withMaterials: num(o.withMaterials), includes: o.includes || '' };
  }

  var api = {
    resolveArea: resolveArea,
    calculate: calculate,
    packagePrice: packagePrice,
    offerPrice: offerPrice,
    floorsLabel: floorsLabel,
    isExpired: isExpired,
    usable: usable
  };

  root.QBCalc = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
