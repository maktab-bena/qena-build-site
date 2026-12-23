/*
 * whatsapp.js — رسالة واتساب جاهزة بملخص نتيجة الحاسبة
 */
(function () {
  'use strict';
  var UI = window.QBUI;

  function summary(cfg, res, orderNo) {
    var s = cfg.settings || {};
    var cur = s.currency || 'جنيه';
    var a = res.area || {};
    var L = [];
    L.push('السلام عليكم، ' + (s.officeName || ''));
    L.push(orderNo ? 'بخصوص طلبي رقم: ' + orderNo : 'أريد الاستفسار عن تنفيذ هذه الأعمال:');
    L.push('');
    if (res.location === 'outside') {
      L.push('الموقع: خارج قنا الجديدة' + (res.place ? ' – ' + res.place : ''));
    } else {
      L.push('الموقع: داخل قنا الجديدة' + (a.model ? ' – ' + a.model.name + ' (' + a.model.landArea + ' م²)' : ' – مساحة مخصصة'));
    }
    if (a.ok) L.push('مساحة الدور: ' + UI.num1(a.floorArea) + ' م² · الأدوار: ' + window.QBCalc.floorsLabel(a.floors));
    L.push('');
    L.push('المراحل المطلوبة:');
    (res.lines || []).filter(function (l) { return l.status !== 'na'; }).forEach(function (l) {
      var v;
      if (l.status === 'priced' && l.total !== null) v = UI.money(l.total) + ' ' + cur + ' (' + UI.kindLabel[l.kind] + (l.withMaterials ? '، شامل الخامات' : '، مصنعية') + ')';
      else v = l.note || '—';
      L.push('- ' + l.name + ': ' + v);
    });
    if (res.totals && res.totals.pricedCount) {
      L.push('');
      L.push('الإجمالي التقديري: ' + UI.money(res.totals.total) + ' ' + cur);
    }
    if (res.version) L.push('نسخة الأسعار: ' + res.version);
    if (cfg.isDemo) L.push('(من النسخة التجريبية للموقع)');
    return L.join('\n');
  }

  window.QBWhatsApp = { summary: summary };
})();
