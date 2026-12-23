/*
 * config.js — الإعدادات التقنية للموقع (الملف الوحيد الذي قد تحتاج تعديله يدويًا)
 * كل البيانات التجارية (أسعار، واتساب، خدمات...) تأتي من Google Sheet وليس من هنا.
 */
window.QB_SITE = {
  // رابط Apps Script بعد النشر (المرحلة 3). لو فارغ: يعمل الموقع بالبيانات التجريبية.
  apiUrl: 'https://script.google.com/macros/s/AKfycbztrEI26jEn_ZFM3d4nhXIH_2ea5kcx_EOyk5Tx8zpyRkuSJ5umSnYUQPsFFcTy_iX5/exec',
  siteUrl: 'https://build.mosastore.online',
  // معرف Google Analytics (G-XXXX). لو فارغ: لا يعمل Analytics إطلاقًا.
  gaId: '',
  // مدة الاحتفاظ بالأسعار في المتصفح (ثوانٍ) قبل إعادة طلبها
  cacheSeconds: 60
};
