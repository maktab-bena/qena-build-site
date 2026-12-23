/*
 * demo-data.js — بيانات تجريبية للمرحلة 2 فقط
 * ------------------------------------------------------------
 * ⚠️ كل الأرقام هنا أمثلة للتجربة وليست أسعارًا أو معدلات معتمدة.
 * شكل هذا الملف مطابق تمامًا لما سيرجعه الخادم (GET ?action=config)
 * في المرحلة 3، فعند الربط يُستبدل هذا الملف بالبيانات الحقيقية من الشيت.
 */
window.QB_DEMO_CONFIG = {
  isDemo: true,
  version: 'DEMO-1',
  publishedAt: '2026-12-14',
  validUntil: { labor: '2027-01-13', materials: '2026-12-21' },

  settings: {
    officeName: 'مكتب بناء',
    tagline: 'لخدمات البناء والتشييد – قنا الجديدة',
    whatsapp: '201065381919',
    phoneDisplay: '01065381919',
    address: 'قنا الجديدة – محافظة قنا',
    facebookUrl: '',
    currency: 'جنيه',
    acceptOrders: true,
    acceptOutside: true,
    defaults: { location: 'inside', model: 'M209', floors: 1, floorArea: 120, preset: 'STRUCT', withMaterials: false },
    minFloorArea: 20,
    maxFloorArea: 5000,
    maxFloorsCustom: 10,
    roundTo: 1000,
    accuracy: { takeoff: 0.05, rates: 0.2 },
    materialsMargin: 0.10,
    privacyVersion: '1.0'
  },

  models: [
    { code: 'M209', name: 'النموذج الأول', landArea: 209, length: 19, width: 11, coverage: 0.6, floorArea: null, maxFloors: 3, roofRoomPct: 0.25, basement: false, sort: 1, status: 'trial', note: 'نسبة البناء والأدوار تجريبية بدون مصدر' },
    { code: 'M276', name: 'النموذج الثاني', landArea: 276, length: 23, width: 12, coverage: 0.6, floorArea: null, maxFloors: 3, roofRoomPct: 0.25, basement: false, sort: 2, status: 'trial', note: 'نسبة البناء والأدوار تجريبية بدون مصدر' }
  ],

  // method: FIXED | PER_M2 | QUOTE      basis: FOOTPRINT | TOTAL | UPPER
  // materialsMode: optional | always | none
  services: [
    { code: 'PERMIT', slug: 'building-permit', name: 'استخراج رخصة البناء', category: 'رخصة', method: 'FIXED', basis: 'FOOTPRINT', fixed: 15000, labor: null, materials: null, minCharge: null, materialsMode: 'none', sort: 1, status: 'trial',
      short: 'اللوحات والمتابعة حتى استلام الرخصة.',
      includes: 'اللوحات المعمارية والإنشائية، التقديم والمتابعة مع جهاز المدينة حتى استلام الرخصة.',
      notes: 'الرسوم الحكومية تُدفع حسب الإيصالات الرسمية.' },
    { code: 'EXCAV', slug: 'excavation', name: 'أعمال الحفر', category: 'هيكل', method: 'PER_M2', basis: 'FOOTPRINT', labor: 120, materials: null, minCharge: 10000, materialsMode: 'none', sort: 2, status: 'trial',
      short: 'حفر الأرض لمنسوب التأسيس ونقل الناتج.',
      includes: 'الحفر حتى منسوب التأسيس في التربة العادية، وتسوية القاع.',
      notes: 'التربة الصخرية أو المياه الجوفية خارج السعر وتُسعّر بعد المعاينة.' },
    { code: 'PLAIN', slug: 'plain-concrete', name: 'الخرسانة العادية للأساسات', category: 'هيكل', method: 'PER_M2', basis: 'FOOTPRINT', labor: 60, materials: null, minCharge: null, materialsMode: 'optional', sort: 3, status: 'trial',
      short: 'طبقة الخرسانة العادية أسفل القواعد.',
      includes: 'الشدة والصب والمعالجة للخرسانة العادية أسفل القواعد والسملات.' },
    { code: 'FOUND', slug: 'reinforced-foundations', name: 'الأساسات المسلحة', category: 'هيكل', method: 'PER_M2', basis: 'FOOTPRINT', labor: 300, materials: null, minCharge: null, materialsMode: 'optional', sort: 4, status: 'trial',
      short: 'القواعد والسملات المسلحة حسب اللوحة الإنشائية.',
      includes: 'النجارة والحدادة والصب للقواعد المسلحة والسملات ورقاب الأعمدة.' },
    { code: 'GFRAME', slug: 'ground-floor-structure', name: 'أعمدة وسقف الدور الأرضي', category: 'هيكل', method: 'PER_M2', basis: 'FOOTPRINT', labor: 380, materials: null, minCharge: null, materialsMode: 'optional', sort: 5, status: 'trial',
      short: 'أعمدة وكمرات وسقف الدور الأرضي والسلم.',
      includes: 'النجارة والحدادة والصب لأعمدة وكمرات وبلاطة الدور الأرضي والسلم.' },
    { code: 'TFRAME', slug: 'typical-floors-structure', name: 'أعمدة وسقف الأدوار المتكررة', category: 'هيكل', method: 'PER_M2', basis: 'UPPER', labor: 380, materials: null, minCharge: null, materialsMode: 'optional', sort: 6, status: 'trial',
      short: 'الهيكل الخرساني لكل دور فوق الأرضي.',
      includes: 'النجارة والحدادة والصب لأعمدة وكمرات وبلاطات الأدوار فوق الأرضي والسلم.' },
    { code: 'MASON', slug: 'masonry', name: 'أعمال المباني', category: 'نصف تشطيب', method: 'PER_M2', basis: 'TOTAL', labor: 90, materials: 150, minCharge: null, materialsMode: 'optional', sort: 7, status: 'trial',
      short: 'مباني الحوائط الخارجية والداخلية بالطوب.',
      includes: 'مباني الحوائط الخارجية والداخلية حسب اللوحة المعمارية.',
      specs: 'طوب أحمر مفرغ، مونة أسمنتية.' },
    { code: 'PLUMB', slug: 'plumbing', name: 'تأسيس السباكة والصرف الصحي', category: 'نصف تشطيب', method: 'PER_M2', basis: 'TOTAL', labor: 50, materials: 80, minCharge: null, materialsMode: 'optional', sort: 8, status: 'trial',
      short: 'مواسير التغذية والصرف داخل الحوائط والأرضيات.',
      includes: 'تأسيس مواسير التغذية والصرف للحمامات والمطابخ حتى نقاط الأجهزة.',
      specs: 'مواسير تغذية وصرف بجودة متوسطة معتمدة.' },
    { code: 'ELEC', slug: 'electrical', name: 'تأسيس الكهرباء', category: 'نصف تشطيب', method: 'PER_M2', basis: 'TOTAL', labor: 40, materials: 80, minCharge: null, materialsMode: 'optional', sort: 9, status: 'trial',
      short: 'خراطيم وعلب وأسلاك الكهرباء.',
      includes: 'تأسيس الخراطيم والعلب وسحب الأسلاك ولوحة التوزيع.',
      specs: 'أسلاك نحاس وخراطيم بجودة متوسطة معتمدة.' },
    { code: 'PLAST', slug: 'plastering', name: 'أعمال المحارة', category: 'نصف تشطيب', method: 'PER_M2', basis: 'TOTAL', labor: 70, materials: 80, minCharge: null, materialsMode: 'optional', sort: 10, status: 'trial',
      short: 'بياض الحوائط والأسقف بالمونة الأسمنتية.',
      includes: 'طرطشة وبؤج وأوتار ومحارة للحوائط والأسقف.' },
    { code: 'INSUL', slug: 'insulation', name: 'أعمال العزل', category: 'نصف تشطيب', method: 'PER_M2', basis: 'FOOTPRINT', labor: 60, materials: 140, minCharge: null, materialsMode: 'optional', sort: 11, status: 'trial',
      short: 'عزل السطح والحمامات ضد الرطوبة والمياه.',
      includes: 'عزل السطح الأخير وأرضيات الحمامات والمطابخ.',
      specs: 'لفائف عزل بيتومينية بجودة متوسطة.' },
    { code: 'FINISH', slug: 'finishing', name: 'أعمال التشطيبات', category: 'تشطيب', method: 'PER_M2', basis: 'TOTAL', labor: 150, materials: 330, minCharge: null, materialsMode: 'always', sort: 12, status: 'trial',
      short: 'أرضيات ودهانات وتكسيات بخامات متوسطة، والترقية متاحة.',
      includes: 'الأرضيات، الدهانات، تكسيات الحمامات والمطابخ.',
      specs: 'سيراميك أرضيات فرز أول متوسط، دهانات بلاستيك 3 أوجه، سيراميك حوائط للحمامات والمطابخ.',
      notes: 'يمكن اختيار خامات أعلى جودة، ويُحدد فرق السعر معك قبل التنفيذ.' }
  ],

  packages: [
    { code: 'STRUCT', name: 'الهيكل الخرساني', items: ['EXCAV', 'PLAIN', 'FOUND', 'GFRAME', 'TFRAME'], sort: 1, status: 'trial', showPrice: false,
      desc: 'من الحفر حتى آخر سقف.' },
    { code: 'HALF', name: 'نصف تشطيب', items: ['MASON', 'PLAST', 'PLUMB', 'ELEC'], sort: 2, status: 'trial', showPrice: true,
      desc: 'مباني + محارة + تأسيس سباكة وكهرباء.' },
    { code: 'STD', name: 'تشطيب استاندر', items: ['MASON', 'PLAST', 'PLUMB', 'ELEC', 'FINISH'], sort: 3, status: 'trial', showPrice: true,
      desc: 'نصف التشطيب + أرضيات ودهانات وتكسيات بخامات متوسطة.' }
  ],

  offers: [
    { model: 'M209', code: 'EXCAV', floor: 'all', labor: 20000, withMaterials: null, includes: 'حفر أرض النموذج الأول كاملة حتى منسوب التأسيس في التربة العادية.', status: 'trial' },
    { model: 'M276', code: 'EXCAV', floor: 'all', labor: 25000, withMaterials: null, includes: 'حفر أرض النموذج الثاني كاملة حتى منسوب التأسيس في التربة العادية.', status: 'trial' },
    { model: 'M209', code: 'PERMIT', floor: 'all', labor: 15000, withMaterials: null, status: 'trial' },
    { model: 'M276', code: 'PERMIT', floor: 'all', labor: 18000, withMaterials: null, status: 'trial' }
  ],

  materials: [
    { code: 'CEMENT', name: 'أسمنت', unit: 'شيكارة', price: 200, sort: 1, status: 'trial' },
    { code: 'STEEL', name: 'حديد تسليح', unit: 'كجم', price: 38, sort: 2, status: 'trial' },
    { code: 'CONC_RC', name: 'خرسانة مسلحة', unit: 'م³', price: 0, sort: 3, status: 'trial', noCost: true },
    { code: 'CONC_PL', name: 'خرسانة عادية', unit: 'م³', price: 0, sort: 4, status: 'trial', noCost: true },
    { code: 'SAND', name: 'رمل', unit: 'م³', price: 250, sort: 5, status: 'trial' },
    { code: 'GRAVEL', name: 'سن (زلط)', unit: 'م³', price: 450, sort: 6, status: 'trial' },
    { code: 'BRICK', name: 'طوب أحمر', unit: 'طوبة', price: 1.9, sort: 7, status: 'trial' },
    { code: 'INSUL_ROLL', name: 'لفائف عزل', unit: 'م²', price: 95, sort: 8, status: 'trial' },
    { code: 'PIPE_W', name: 'مواسير تغذية', unit: 'م.ط', price: 45, sort: 9, status: 'trial' },
    { code: 'PIPE_D', name: 'مواسير صرف', unit: 'م.ط', price: 70, sort: 10, status: 'trial' },
    { code: 'WIRE', name: 'أسلاك كهرباء', unit: 'م.ط', price: 9, sort: 11, status: 'trial' },
    { code: 'CONDUIT', name: 'خراطيم كهرباء', unit: 'م.ط', price: 6, sort: 12, status: 'trial' },
    { code: 'TILE_F', name: 'سيراميك أرضيات', unit: 'م²', price: 220, sort: 13, status: 'trial' },
    { code: 'TILE_W', name: 'سيراميك حوائط', unit: 'م²', price: 200, sort: 14, status: 'trial' },
    { code: 'PAINT', name: 'دهانات (مساحة)', unit: 'م²', price: 35, sort: 15, status: 'trial' }
  ],

  // المستوى 1: كمية كل عنصر لكل م² حسب أساس المساحة
  rates: [
    { element: 'PLAIN_CONC', stage: 'PLAIN', basis: 'FOOTPRINT', unit: 'م³', rate: 0.18, mix: 'MIX_PL', steel: 0, waste: 0.03, status: 'trial' },
    { element: 'FOOTINGS', stage: 'FOUND', basis: 'FOOTPRINT', unit: 'م³', rate: 0.20, mix: 'MIX_RC', steel: 80, waste: 0.03, floorsFrom: 1, floorsTo: 2, status: 'trial' },
    { element: 'FOOTINGS', stage: 'FOUND', basis: 'FOOTPRINT', unit: 'م³', rate: 0.28, mix: 'MIX_RC', steel: 85, waste: 0.03, floorsFrom: 3, floorsTo: 4, status: 'trial' },
    { element: 'FOOTINGS', stage: 'FOUND', basis: 'FOOTPRINT', unit: 'م³', rate: 0.35, mix: 'MIX_RC', steel: 90, waste: 0.03, floorsFrom: 5, floorsTo: null, status: 'trial' },
    { element: 'COLUMNS', stage: 'GFRAME', basis: 'FOOTPRINT', unit: 'م³', rate: 0.035, mix: 'MIX_RC', steel: 150, waste: 0.03, status: 'trial' },
    { element: 'BEAMS', stage: 'GFRAME', basis: 'FOOTPRINT', unit: 'م³', rate: 0.05, mix: 'MIX_RC', steel: 120, waste: 0.03, status: 'trial' },
    { element: 'SLAB', stage: 'GFRAME', basis: 'FOOTPRINT', unit: 'م³', rate: 0.13, mix: 'MIX_RC', steel: 90, waste: 0.03, status: 'trial' },
    { element: 'STAIRS', stage: 'GFRAME', basis: 'FOOTPRINT', unit: 'م³', rate: 0.012, mix: 'MIX_RC', steel: 100, waste: 0.03, status: 'trial' },
    { element: 'COLUMNS', stage: 'TFRAME', basis: 'UPPER', unit: 'م³', rate: 0.035, mix: 'MIX_RC', steel: 150, waste: 0.03, status: 'trial' },
    { element: 'BEAMS', stage: 'TFRAME', basis: 'UPPER', unit: 'م³', rate: 0.05, mix: 'MIX_RC', steel: 120, waste: 0.03, status: 'trial' },
    { element: 'SLAB', stage: 'TFRAME', basis: 'UPPER', unit: 'م³', rate: 0.13, mix: 'MIX_RC', steel: 90, waste: 0.03, status: 'trial' },
    { element: 'STAIRS', stage: 'TFRAME', basis: 'UPPER', unit: 'م³', rate: 0.012, mix: 'MIX_RC', steel: 100, waste: 0.03, status: 'trial' },
    { element: 'WALLS', stage: 'MASON', basis: 'TOTAL', unit: 'م² حوائط', rate: 1.6, mix: 'MIX_WALL', steel: 0, waste: 0.05, status: 'trial' },
    { element: 'PLASTER', stage: 'PLAST', basis: 'TOTAL', unit: 'م² محارة', rate: 3.0, mix: 'MIX_PLASTER', steel: 0, waste: 0.05, status: 'trial' },
    { element: 'ROOF_WET', stage: 'INSUL', basis: 'FOOTPRINT', unit: 'م² عزل', rate: 1.15, mix: 'MIX_INSUL', steel: 0, waste: 0.05, status: 'trial' },
    { element: 'PLUMB_NET', stage: 'PLUMB', basis: 'TOTAL', unit: 'م²', rate: 1, mix: 'MIX_PLUMB', steel: 0, waste: 0.05, status: 'trial' },
    { element: 'ELEC_NET', stage: 'ELEC', basis: 'TOTAL', unit: 'م²', rate: 1, mix: 'MIX_ELEC', steel: 0, waste: 0.05, status: 'trial' },
    { element: 'FLOORS', stage: 'FINISH', basis: 'TOTAL', unit: 'م²', rate: 0.9, mix: 'MIX_TILE_F', steel: 0, waste: 0.10, status: 'trial' },
    { element: 'WALL_TILES', stage: 'FINISH', basis: 'TOTAL', unit: 'م²', rate: 0.35, mix: 'MIX_TILE_W', steel: 0, waste: 0.10, status: 'trial' },
    { element: 'PAINT', stage: 'FINISH', basis: 'TOTAL', unit: 'م²', rate: 2.7, mix: 'MIX_PAINT', steel: 0, waste: 0.05, status: 'trial' }
  ],

  // المستوى 2: الخلطات (لكل وحدة من العنصر)
  mixes: [
    { mix: 'MIX_PL', material: 'CONC_PL', qty: 1, status: 'trial' },
    { mix: 'MIX_PL', material: 'CEMENT', qty: 5, status: 'trial' },
    { mix: 'MIX_PL', material: 'SAND', qty: 0.4, status: 'trial' },
    { mix: 'MIX_PL', material: 'GRAVEL', qty: 0.8, status: 'trial' },
    { mix: 'MIX_RC', material: 'CONC_RC', qty: 1, status: 'trial' },
    { mix: 'MIX_RC', material: 'CEMENT', qty: 7, status: 'trial' },
    { mix: 'MIX_RC', material: 'SAND', qty: 0.4, status: 'trial' },
    { mix: 'MIX_RC', material: 'GRAVEL', qty: 0.8, status: 'trial' },
    { mix: 'MIX_WALL', material: 'BRICK', qty: 75, status: 'trial' },
    { mix: 'MIX_WALL', material: 'CEMENT', qty: 0.3, status: 'trial' },
    { mix: 'MIX_WALL', material: 'SAND', qty: 0.05, status: 'trial' },
    { mix: 'MIX_PLASTER', material: 'CEMENT', qty: 0.14, status: 'trial' },
    { mix: 'MIX_PLASTER', material: 'SAND', qty: 0.025, status: 'trial' },
    { mix: 'MIX_INSUL', material: 'INSUL_ROLL', qty: 1, status: 'trial' },
    { mix: 'MIX_PLUMB', material: 'PIPE_W', qty: 0.5, status: 'trial' },
    { mix: 'MIX_PLUMB', material: 'PIPE_D', qty: 0.3, status: 'trial' },
    { mix: 'MIX_ELEC', material: 'WIRE', qty: 12, status: 'trial' },
    { mix: 'MIX_ELEC', material: 'CONDUIT', qty: 4, status: 'trial' },
    { mix: 'MIX_TILE_F', material: 'TILE_F', qty: 1, status: 'trial' },
    { mix: 'MIX_TILE_W', material: 'TILE_W', qty: 1, status: 'trial' },
    { mix: 'MIX_PAINT', material: 'PAINT', qty: 1, status: 'trial' }
  ],

  takeoff: [],

  faq: [],

  permitDocs: [
    'صورة بطاقة الرقم القومي للمالك',
    'عقد التخصيص أو عقد الملكية',
    'محضر استلام الأرض',
    'إيصال سداد ثمن الأرض أو الأقساط المستحقة'
  ]
};
