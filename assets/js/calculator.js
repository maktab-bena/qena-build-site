/*
 * calculator.js — واجهة حاسبة التكلفة
 * الحاسبة تفتح بنتيجة جاهزة من القيم الافتراضية (من الشيت)، وتتحدث فورًا مع كل تغيير.
 * الحساب نفسه في calc.js (نفس الملف الذي يتحقق به الخادم عند إرسال الطلب).
 */
(function () {
  'use strict';
  var C = window.QBCalc, UI = window.QBUI;
  var $ = function (id) { return document.getElementById(id); };

  var cfg = null, mode = 'public', state = null, lastRes = null, requestId = null;

  // ------------------------------------------------------------
  // الحالة الابتدائية: القيم الافتراضية + الرابط (?m=&p=&s=&f=)
  // ------------------------------------------------------------
  function initialState() {
    var d = (cfg.settings && cfg.settings.defaults) || {};
    var q = new URLSearchParams(location.search);
    var st = {
      location: q.get('loc') === 'out' ? 'outside' : (d.location || 'inside'),
      model: q.get('m') || d.model || 'custom',
      floorArea: q.get('a') || d.floorArea || 120, // الحاسبة لا تفتح بخانة فارغة
      floors: parseInt(q.get('f'), 10) || d.floors || 1,
      place: '',
      selections: {}
    };
    if (st.model !== 'custom' && !usableModel(st.model)) st.model = firstModel() || 'custom';
    if (q.get('s')) {
      q.get('s').split(',').forEach(function (tok) {
        var parts = tok.split(':');
        if (UI.byCode(cfg.services, parts[0])) st.selections[parts[0]] = { on: true, withMaterials: parts[1] === 'm' };
      });
    } else {
      applyPreset(st, q.get('p') || d.preset || 'STRUCT', !!d.withMaterials);
    }
    return st;
  }

  function usableModel(code) { var m = UI.byCode(cfg.models, code); return m && C.usable(m, mode); }
  function firstModel() { var m = (cfg.models || []).filter(function (x) { return C.usable(x, mode); })[0]; return m ? m.code : null; }
  function services() {
    return (cfg.services || []).filter(function (s) { return s.status !== 'disabled' && (s.status !== 'trial' || mode === 'preview'); })
      .sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
  }

  function applyPreset(st, code, withMat) {
    st.selections = {};
    var items;
    if (code === 'ALL') items = services().map(function (s) { return s.code; });
    else if (code === 'NONE') items = [];
    else {
      var p = UI.byCode(cfg.packages, code);
      if (!p) return;
      items = p.items || [];
      withMat = p.showPrice ? true : withMat; // باقات التشطيب بخامات متوسطة
    }
    items.forEach(function (c) { st.selections[c] = { on: true, withMaterials: !!withMat }; });
  }

  // ------------------------------------------------------------
  // رسم المدخلات
  // ------------------------------------------------------------
  function renderInputs() {
    var s = cfg.settings || {};
    // الموقع
    document.querySelectorAll('input[name=location]').forEach(function (r) { r.checked = r.value === state.location; });
    $('outsideChoice').hidden = s.acceptOutside === false;
    $('placeField').hidden = state.location !== 'outside';
    $('place').value = state.place;

    // النماذج
    var mc = $('modelChoices');
    if (state.location === 'outside') {
      mc.hidden = true;
      $('areaField').hidden = false;
    } else {
      mc.hidden = false;
      var html = (cfg.models || []).filter(function (m) { return C.usable(m, mode); }).map(function (m) {
        var a = C.resolveArea(cfg, { location: 'inside', model: m.code, floors: 1 }, mode);
        return '<label class="choice"><input type="radio" name="model" value="' + UI.esc(m.code) + '"' + (state.model === m.code ? ' checked' : '') + '><span>' +
          UI.esc(m.name) + ' – <span class="num">' + m.landArea + '</span> م²' + UI.trialTag(m) +
          '<small>مساحة الدور ≈ <span class="num">' + (a.ok ? UI.num1(a.floorArea) : '—') + '</span> م²</small></span></label>';
      }).join('');
      html += '<label class="choice"><input type="radio" name="model" value="custom"' + (state.model === 'custom' ? ' checked' : '') + '><span>مساحة أخرى<small>اكتب مساحة الدور بنفسك</small></span></label>';
      mc.innerHTML = html;
      $('areaField').hidden = state.model !== 'custom';
    }
    $('floorArea').value = state.floorArea;
    renderFloors();
    renderServices();
  }

  function maxFloors() {
    var s = cfg.settings || {};
    if (state.location === 'inside' && state.model !== 'custom') {
      var m = UI.byCode(cfg.models, state.model);
      if (m && m.maxFloors) return m.maxFloors;
    }
    return s.maxFloorsCustom || 10;
  }

  function renderFloors() {
    var max = maxFloors();
    if (state.floors > max) state.floors = max;
    var html = '';
    for (var i = 1; i <= max; i++) {
      html += '<label class="choice"><input type="radio" name="floors" value="' + i + '"' + (state.floors === i ? ' checked' : '') + '><span>' + C.floorsLabel(i) + '</span></label>';
    }
    $('floorChoices').innerHTML = html;
  }

  function renderServices() {
    var pk = (cfg.packages || []).filter(function (p) { return C.usable(p, mode); });
    var pres = pk.map(function (p) { return '<button type="button" data-preset="' + UI.esc(p.code) + '">' + UI.esc(p.name) + '</button>'; });
    pres.push('<button type="button" data-preset="ALL">كل المراحل</button>');
    pres.push('<button type="button" data-preset="NONE">مسح الاختيار</button>');
    $('presets').innerHTML = pres.join('');
    markPresets();

    $('svcList').innerHTML = services().map(function (s) {
      var sel = state.selections[s.code] || {};
      var on = !!sel.on;
      var ctl;
      if (s.materialsMode === 'always') ctl = '<span class="fixed-tag">شامل خامات متوسطة</span>';
      else if (s.materialsMode === 'none') ctl = '<span class="fixed-tag">' + (s.method === 'FIXED' ? 'سعر الخدمة' : 'مصنعية') + '</span>';
      else ctl = '<div class="seg" role="group" aria-label="نوع السعر لـ ' + UI.esc(s.name) + '">' +
        '<button type="button" data-mat="0" data-code="' + s.code + '" class="' + (!sel.withMaterials ? 'on' : '') + '"' + (on ? '' : ' disabled') + '>مصنعية</button>' +
        '<button type="button" data-mat="1" data-code="' + s.code + '" class="' + (sel.withMaterials ? 'on' : '') + '"' + (on ? '' : ' disabled') + '>بالخامات</button></div>';
      return '<div class="svc-row' + (on ? ' on' : '') + '"><label class="check"><input type="checkbox" data-svc="' + s.code + '"' + (on ? ' checked' : '') + '><span>' +
        UI.esc(s.name) + UI.trialTag(s) + '<small>' + UI.esc(s.short || '') + '</small></span></label>' + ctl + '</div>';
    }).join('');
  }

  function markPresets() {
    var onCodes = Object.keys(state.selections).filter(function (k) { return state.selections[k].on; }).sort().join(',');
    document.querySelectorAll('#presets [data-preset]').forEach(function (b) {
      var code = b.getAttribute('data-preset'), items;
      if (code === 'ALL') items = services().map(function (s) { return s.code; });
      else if (code === 'NONE') items = null;
      else { var p = UI.byCode(cfg.packages, code); items = p ? p.items : null; }
      b.classList.toggle('on', !!items && items.slice().sort().join(',') === onCodes);
    });
  }

  // ------------------------------------------------------------
  // الحساب والنتائج
  // ------------------------------------------------------------
  function recalc() {
    var res = C.calculate(cfg, state, { mode: mode });
    lastRes = res;
    renderResults(res);
    syncUrl();
  }

  function fmtQty(it) {
    var u = it.unit;
    var r = function (v) {
      if (it.code === 'CEMENT' || u === 'طوبة') return UI.money(Math.ceil(v / (u === 'طوبة' ? 100 : 1)) * (u === 'طوبة' ? 100 : 1));
      if (u === 'م³') return UI.num1(v);
      return UI.money(v);
    };
    if (it.code === 'STEEL') {
      return { q: UI.num1(it.qty / 1000) + ' طن', sub: UI.money(Math.round(it.qty / 10) * 10) + ' كجم', range: UI.num1(it.min / 1000) + ' – ' + UI.num1(it.max / 1000) + ' طن' };
    }
    return { q: r(it.qty) + ' ' + u, sub: '', range: r(it.min) + ' – ' + r(it.max) };
  }

  function renderResults(res) {
    var cur = (cfg.settings || {}).currency || 'جنيه';
    var a = res.area || {};
    $('resError').hidden = res.ok;
    if (!res.ok) {
      $('resError').textContent = res.errors.join(' · ');
      $('resTotal').textContent = '—'; $('mbTotal').textContent = '—';
      $('resKind').textContent = '';
      $('resLines').innerHTML = ''; $('resNotes').innerHTML = '';
      $('qtySection').hidden = true; $('termsSection').hidden = true;
      $('resSummary').innerHTML = '';
      $('orderBtn').disabled = true;
      $('waResult').href = UI.waLink(cfg, 'السلام عليكم، ' + ((cfg.settings || {}).officeName || '') + '\nأريد الاستفسار عن تكلفة البناء.');
      $('areaInfo').textContent = '';
      return;
    }

    // الملخص
    var where = res.location === 'outside' ? 'خارج قنا الجديدة' + (res.place ? ' – ' + UI.esc(res.place) : '') :
      'داخل قنا الجديدة · ' + (a.model ? UI.esc(UI.modelLabel(a.model)) + UI.trialTag(a.model) : 'مساحة مخصصة');
    $('resSummary').innerHTML = where + '<br>مساحة الدور <b class="num">' + UI.num1(a.floorArea) + '</b> م² · ' + C.floorsLabel(a.floors) +
      ' · إجمالي المسطحات <b class="num">' + UI.num1(a.totalArea) + '</b> م²';
    $('areaInfo').innerHTML = a.model ? 'مساحة الدور محسوبة من نسبة البناء: <span class="num">' + a.model.landArea + ' × ' + Math.round((a.model.coverage || 0) * 100) + '%</span> ≈ <b class="num">' + UI.num1(a.floorArea) + '</b> م²' + UI.trialTag(a.model) : '';

    // الإجمالي
    var t = res.totals;
    var hasTotal = t.pricedCount > 0;
    $('resTotal').textContent = hasTotal ? UI.money(t.total) : '—';
    $('mbTotal').textContent = hasTotal ? UI.money(t.total) + ' ' + cur : '—';
    var kindTxt = !hasTotal ? (res.flags.needsPricing ? 'يحتاج تسعيرًا خاصًا' : '') :
      t.kind === 'final' ? 'كل الأسعار معلنة' : t.kind === 'starting' ? 'يشمل أسعارًا «تبدأ من»' : 'يشمل أرقامًا استرشادية';
    $('resKind').textContent = kindTxt;
    $('resKind').hidden = !kindTxt;

    // البنود
    $('resLines').innerHTML = res.lines.map(function (l) {
      var right, sub = '';
      if (l.status === 'priced') {
        right = '<span class="num">' + UI.money(l.total) + '</span><br><span class="pill ' + l.kind + '">' + UI.kindLabel[l.kind] + '</span>';
        if (l.parts.length > 1 || l.withMaterials) {
          sub = l.parts.map(function (p) { return p.label + ' <span class="num">' + UI.money(p.amount) + '</span>'; }).join(' + ');
        }
        if (l.basisArea) sub += (sub ? ' · ' : '') + 'على <span class="num">' + UI.num1(l.basisArea) + '</span> م²';
        if (l.offer) sub += (sub ? ' · ' : '') + 'عرض معلن للنموذج';
        if (l.note) sub += (sub ? ' · ' : '') + UI.esc(l.note);
      } else {
        var cls = l.status === 'quote' ? 'quote' : l.status === 'na' ? 'na' : 'needs';
        var lbl = l.status === 'quote' ? 'مراجعة فنية' : l.status === 'na' ? 'لا ينطبق' : l.status === 'needs_pricing' ? 'تسعير خاص' : 'قيد الاعتماد';
        right = '<span class="pill ' + cls + '">' + lbl + '</span>';
        sub = UI.esc(l.note);
      }
      return '<tr><td>' + UI.esc(l.name) + (sub ? '<span class="sub">' + sub + '</span>' : '') + '</td><td>' + right + '</td></tr>';
    }).join('');

    // الملاحظات
    var notes = res.notes.slice();
    if (res.flags.hasQuote) notes.push('بعض الخدمات تحتاج مراجعة فنية للمخططات قبل تسعيرها.');
    if (cfg.isDemo) notes.unshift('هذه أرقام تجريبية للمراجعة وليست أسعارًا معتمدة.');
    $('resNotes').innerHTML = notes.map(function (n) { return '<li>' + UI.esc(n) + '</li>'; }).join('');

    // الكميات
    var q = res.quantities;
    $('qtySection').hidden = !q.items.length && !q.missingStages.length;
    $('qtySource').textContent = q.source === 'takeoff' ? 'من الحصر الفعلي للنموذج.' : q.source === 'mixed' ? 'جزء من الحصر الفعلي وجزء تقديري من معدلات الاستهلاك.' : q.items.length ? 'تقدير من معدلات الاستهلاك وتشمل نسبة الهالك. النطاق يوضح الحد الأدنى والأقصى المتوقع.' : '';
    $('qtyBody').innerHTML = q.items.map(function (it) {
      var f = fmtQty(it);
      return '<tr><td>' + UI.esc(it.name) + (f.sub ? '<span class="sub small muted" style="display:block">' + f.sub + '</span>' : '') + '</td><td class="q">' + f.q + '</td><td class="r">' + f.range + '</td></tr>';
    }).join('') + (q.missingStages.length ? '<tr><td colspan="3" class="small muted">كميات بعض المراحل غير متاحة حاليًا (المعدلات قيد الاعتماد).</td></tr>' : '');

    // الشروط
    var terms = res.lines.filter(function (l) { return l.includes || l.notes || l.specs; }).map(function (l) {
      return '<li><b>' + UI.esc(l.name) + ':</b> ' + UI.esc(l.includes || '') + (l.specs && l.withMaterials ? ' المواصفات: ' + UI.esc(l.specs) : '') + (l.notes ? ' <span class="muted">' + UI.esc(l.notes) + '</span>' : '') + '</li>';
    });
    $('termsSection').hidden = !terms.length;
    $('termsList').innerHTML = terms.join('');

    var vu = res.validUntil || {};
    $('resDates').innerHTML = 'آخر تحديث للأسعار: ' + UI.date(res.publishedAt) + ' · المصنعيات سارية حتى ' + UI.date(vu.labor) + ' · الخامات حتى ' + UI.date(vu.materials) +
      (res.version ? ' · نسخة الأسعار <span class="num">' + UI.esc(res.version) + '</span>' : '');

    // الأزرار
    var s = cfg.settings || {};
    var ob = $('orderBtn');
    ob.hidden = s.acceptOrders === false;
    ob.disabled = false;
    ob.textContent = res.location === 'outside' || res.flags.laborExpired || !hasTotal ? 'أريد طلب معاينة وتسعير' : 'أريد طلب تنفيذ هذه الأعمال';
    $('waResult').href = UI.waLink(cfg, window.QBWhatsApp.summary(cfg, res));
  }

  function syncUrl() {
    var q = new URLSearchParams();
    if (state.location === 'outside') q.set('loc', 'out');
    else q.set('m', state.model);
    if (state.model === 'custom' || state.location === 'outside') { if (state.floorArea) q.set('a', state.floorArea); }
    q.set('f', state.floors);
    var s = Object.keys(state.selections).filter(function (k) { return state.selections[k].on; })
      .map(function (k) { return k + (state.selections[k].withMaterials ? ':m' : ''); });
    if (s.length) q.set('s', s.join(','));
    try { history.replaceState(null, '', location.pathname + '?' + q.toString()); } catch (e) { /* تجاهل */ }
  }

  // ------------------------------------------------------------
  // الأحداث
  // ------------------------------------------------------------
  function changed(rerenderInputs) {
    requestId = null; // أي تغيير = طلب جديد
    if (rerenderInputs) renderInputs();
    recalc();
  }

  function bind() {
    $('calcInputs').addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'location') { state.location = t.value; if (t.value === 'inside' && state.model === 'custom' && firstModel() && !state.floorArea) state.model = firstModel(); changed(true); }
      else if (t.name === 'model') { state.model = t.value; changed(true); }
      else if (t.name === 'floors') { state.floors = parseInt(t.value, 10); changed(false); }
      else if (t.hasAttribute('data-svc')) {
        var c = t.getAttribute('data-svc');
        var prev = state.selections[c] || { withMaterials: !!((cfg.settings.defaults || {}).withMaterials) };
        state.selections[c] = { on: t.checked, withMaterials: prev.withMaterials };
        renderServices(); changed(false);
      }
    });
    $('floorArea').addEventListener('input', function () { state.floorArea = this.value; changed(false); });
    $('place').addEventListener('input', function () { state.place = this.value.slice(0, 80); changed(false); });
    $('calcInputs').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-preset')) {
        applyPreset(state, b.getAttribute('data-preset'), !!((cfg.settings.defaults || {}).withMaterials));
        renderServices(); changed(false);
      } else if (b.hasAttribute('data-mat')) {
        var c = b.getAttribute('data-code');
        state.selections[c] = { on: true, withMaterials: b.getAttribute('data-mat') === '1' };
        renderServices(); changed(false);
      }
    });

    $('printBtn').addEventListener('click', function () {
      $('printDate').textContent = UI.date(new Date().toISOString().slice(0, 10));
      window.print();
    });
    $('orderBtn').addEventListener('click', function () {
      $('orderBox').hidden = false;
      $('orderForm').hidden = false;
      $('orderDone').hidden = true;
      $('orderBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(function () { $('oName').focus(); }, 400);
    });
    $('oSameWa').addEventListener('change', function () { $('oWaField').hidden = this.checked; });
    $('orderForm').addEventListener('submit', onSubmit);
  }

  // ------------------------------------------------------------
  // إرسال الطلب
  // ------------------------------------------------------------
  function normPhone(v) {
    v = String(v || '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[^\d]/g, '');
    if (v.indexOf('20') === 0 && v.length === 12) v = '0' + v.slice(2);
    return v;
  }
  function validPhone(v) { return /^01[0125]\d{8}$/.test(v); }

  function onSubmit(e) {
    e.preventDefault();
    var err = $('orderErr');
    err.textContent = '';
    if (!lastRes || !lastRes.ok) { err.textContent = 'أكمل اختيارات الحاسبة أولًا.'; return; }
    var name = $('oName').value.trim();
    var phone = normPhone($('oPhone').value);
    var wa = $('oSameWa').checked ? phone : normPhone($('oWa').value);
    if (name.length < 3) { err.textContent = 'اكتب الاسم (3 أحرف على الأقل).'; $('oName').focus(); return; }
    if (!validPhone(phone)) { err.textContent = 'رقم الهاتف غير صحيح. اكتبه 11 رقم يبدأ بـ 01.'; $('oPhone').focus(); return; }
    if (!validPhone(wa)) { err.textContent = 'رقم الواتساب غير صحيح.'; $('oWa').focus(); return; }
    if (!$('oPrivacy').checked) { err.textContent = 'يلزم الموافقة على سياسة الخصوصية لإرسال الطلب.'; return; }

    if (!requestId) requestId = window.QBApi.uuid();
    var payload = {
      requestId: requestId,
      inputs: JSON.parse(JSON.stringify(state)),
      contact: { name: name, phone: phone, whatsapp: wa, startDate: $('oStart').value, notes: $('oNotes').value.trim().slice(0, 600) },
      consents: { privacy: true, marketing: $('oMarketing').checked, policyVersion: (cfg.settings || {}).privacyVersion || '' },
      clientVersion: cfg.version || '',
      clientTotal: lastRes.totals ? lastRes.totals.total : null,
      source: window.QBApi.source(),
      previewToken: window.QBData.previewToken || '',
      hp: $('oWebsite').value
    };

    var btn = $('orderSubmit');
    btn.disabled = true; btn.textContent = 'جاري الإرسال…';
    window.QBApi.submitOrder(payload).then(function (r) {
      btn.disabled = false; btn.textContent = 'إرسال الطلب';
      if (r && r.ok) { showDone(r); requestId = null; return; }
      if (r && r.reason === 'repriced' && r.result) {
        renderResults(r.result); lastRes = r.result;
        err.textContent = 'تم تحديث الأسعار منذ فتحت الصفحة. راجع التكلفة الجديدة ثم اضغط إرسال للتأكيد.';
        btn.textContent = 'تأكيد وإرسال بالسعر الجديد';
        return;
      }
      err.textContent = (r && r.message) || 'تعذر إرسال الطلب الآن.';
      showFallback();
    }).catch(function () {
      btn.disabled = false; btn.textContent = 'إعادة المحاولة';
      err.textContent = 'تعذر الاتصال. طلبك محفوظ في جهازك وسيُرسل تلقائيًا، أو أرسله الآن على واتساب.';
      showFallback();
    });
  }

  function showFallback() {
    var err = $('orderErr');
    var a = document.createElement('a');
    a.className = 'btn btn-wa'; a.target = '_blank'; a.rel = 'noopener'; a.style.marginTop = '8px'; a.style.width = '100%';
    a.href = UI.waLink(cfg, window.QBWhatsApp.summary(cfg, lastRes));
    a.textContent = 'أرسل الطلب على واتساب';
    err.appendChild(document.createElement('br'));
    err.appendChild(a);
  }

  function showDone(r) {
    $('orderForm').hidden = true;
    var d = $('orderDone');
    d.hidden = false;
    d.innerHTML = (r.demo ? '<p class="err-box" style="text-align:right">نسخة تجريبية: الطلب لم يُرسل فعليًا ولم يُسجل في أي مكان. الربط بالشيت في المرحلة 3.</p>' : '') +
      '<h3>' + (r.demo ? 'هكذا ستظهر رسالة التأكيد للعميل' : 'تم استلام طلبك') + '</h3><p>رقم طلبك</p><div class="rid">' + UI.esc(r.orderNo) + '</div>' +
      '<p class="muted">احتفظ بالرقم. سنتواصل معك لتحديد موعد المعاينة.' + (r.duplicate ? ' (هذا الطلب مسجل من قبل.)' : '') + '</p>' +
      '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + UI.waLink(cfg, window.QBWhatsApp.summary(cfg, lastRes, r.orderNo)) + '">تابع طلبك على واتساب</a>';
  }

  // ------------------------------------------------------------
  // البدء
  // ------------------------------------------------------------
  window.QBData.load().then(function (c) {
    cfg = c;
    mode = window.QBData.mode(cfg);
    if (!services().length) { // لا توجد أي خدمة معتمدة بعد
      $('calcInputs').innerHTML = '<section class="calc-step"><h2>الأسعار قيد المراجعة والاعتماد</h2>' +
        '<p>نراجع أسعار هذا الموسم الآن، وستظهر الحاسبة بالأسعار المعتمدة قريبًا. تواصل معنا على واتساب لتسعير أعمالك مباشرة.</p>' +
        '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + UI.esc(UI.waLink(cfg, 'السلام عليكم، ' + ((cfg.settings || {}).officeName || '') + '\nأريد تسعير أعمال بناء.')) + '">تواصل على واتساب</a></section>';
      $('results').hidden = true;
      if ($('mobileBar')) $('mobileBar').hidden = true;
      return;
    }
    state = initialState();
    renderInputs();
    bind();
    recalc();
    window.QBApi.retryPending().then(function (r) {
      if (r && r.ok) {
        var n = $('resNotes');
        n.insertAdjacentHTML('afterbegin', '<li style="background:var(--ok-l)">تم إرسال طلبك السابق المعلّق، رقمه: <b class="num">' + UI.esc(r.orderNo) + '</b></li>');
      }
    });
  }).catch(function () {
    $('resError').hidden = false;
    $('resError').textContent = 'تعذر تحميل الأسعار الآن. حاول بعد قليل أو تواصل معنا على واتساب.';
  });
})();
