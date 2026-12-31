/* ==========================================================================
   PREM FOUNDATION — WHOLE-WEBSITE I18N ENGINE (English / Hindi / Marathi)
   Stores original English DOM text automatically, interpolates {pfYears},
   {rajuYears}, and {year}, persists selection in localStorage & <html lang>.
   ========================================================================== */
(function () {
  'use strict';

  const LANG_KEY = 'pf-lang';
  const SUPPORTED = ['en', 'hi', 'mr'];

  // Merged translation maps populated by i18n-pages.js as well
  window.PF_I18N = window.PF_I18N || { hi: {}, mr: {} };

  function getYears() {
    const y = window.PF_YEARS || {
      current: new Date().getFullYear(),
      foundation: Math.max(14, new Date().getFullYear() - 2012),
      raju: Math.max(32, new Date().getFullYear() - 1994)
    };
    return y;
  }

  function interpolate(str) {
    if (typeof str !== 'string') return str;
    const y = getYears();
    return str
      .replace(/\{pfYears\}/g, String(y.foundation))
      .replace(/\{rajuYears\}/g, String(y.raju))
      .replace(/\{year\}/g, String(y.current));
  }

  function getInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('lang');
      if (q && SUPPORTED.includes(q)) return q;
    } catch (e) {}
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved && SUPPORTED.includes(saved)) return saved;
    } catch (e) {}
    return 'en';
  }

  function applyLang(lang) {
    if (!SUPPORTED.includes(lang)) lang = 'en';
    document.documentElement.setAttribute('lang', lang);

    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (e) {}

    // Highlight language buttons
    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      const active = btn.getAttribute('data-lang-btn') === lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    const dict = lang === 'en' ? null : (window.PF_I18N[lang] || {});

    // 1. Plain text nodes
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (el.dataset.pfOrigText === undefined) {
        el.dataset.pfOrigText = el.textContent;
      }
      if (lang === 'en') {
        el.textContent = interpolate(el.dataset.pfOrigText);
      } else if (dict && dict[key] !== undefined) {
        el.textContent = interpolate(dict[key]);
      } else {
        el.textContent = interpolate(el.dataset.pfOrigText);
      }
    });

    // 2. HTML nodes (for strings with <strong>, icons, etc.)
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (el.dataset.pfOrigHtml === undefined) {
        el.dataset.pfOrigHtml = el.innerHTML;
      }
      if (lang === 'en') {
        el.innerHTML = interpolate(el.dataset.pfOrigHtml);
      } else if (dict && dict[key] !== undefined) {
        el.innerHTML = interpolate(dict[key]);
      } else {
        el.innerHTML = interpolate(el.dataset.pfOrigHtml);
      }
    });

    // 3. Placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (el.dataset.pfOrigPh === undefined) {
        el.dataset.pfOrigPh = el.getAttribute('placeholder') || '';
      }
      if (lang === 'en') {
        el.setAttribute('placeholder', interpolate(el.dataset.pfOrigPh));
      } else if (dict && dict[key] !== undefined) {
        el.setAttribute('placeholder', interpolate(dict[key]));
      }
    });

    // 4. Title / ARIA attributes
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      if (el.dataset.pfOrigTitle === undefined) {
        el.dataset.pfOrigTitle = el.getAttribute('title') || '';
      }
      el.setAttribute(
        'title',
        lang === 'en' || !dict || dict[key] === undefined
          ? interpolate(el.dataset.pfOrigTitle)
          : interpolate(dict[key])
      );
    });

    document.dispatchEvent(new CustomEvent('pf:langchange', { detail: { lang } }));
  }

  let pagesPackLoading = null;
  function ensurePagesPackLoaded() {
    if (window.PF_I18N_PAGES_LOADED) return Promise.resolve();
    if (pagesPackLoading) return pagesPackLoading;
    pagesPackLoading = new Promise((resolve) => {
      if (!document.getElementById('pf-fonts-hi')) {
        const lk = document.createElement('link');
        lk.id = 'pf-fonts-hi';
        lk.rel = 'stylesheet';
        lk.href = '/css/fonts-hi.css?v=20261231h';
        document.head.appendChild(lk);
      }
      const s = document.createElement('script');
      s.src = '/js/i18n-pages.js?v=20261231h';
      s.async = true;
      s.onload = () => {
        window.PF_I18N_PAGES_LOADED = true;
        resolve();
      };
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
    return pagesPackLoading;
  }

  window.pfSetLang = function (lang, notify) {
    if (lang === 'hi' || lang === 'mr') {
      ensurePagesPackLoaded().then(() => applyLang(lang));
    }
    applyLang(lang);
    if (notify && window.pfToast) {
      const msgs = {
        en: 'Language: English',
        hi: 'भाषा: हिन्दी',
        mr: 'भाषा: मराठी'
      };
      window.pfToast(msgs[lang] || 'Language updated', 'fas fa-language');
    }
  };

  window.pfGetLang = function () {
    return document.documentElement.getAttribute('lang') || 'en';
  };

  window.pfReapplyLang = function () {
    window.PF_I18N_PAGES_LOADED = true;
    applyLang(getInitialLang());
  };

  function boot() {
    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      if (btn.dataset.pfLangWired) return;
      btn.dataset.pfLangWired = '1';
      btn.addEventListener('click', () => {
        window.pfSetLang(btn.getAttribute('data-lang-btn'), true);
      });
    });
    const initLang = getInitialLang();
    if (initLang === 'hi' || initLang === 'mr') {
      ensurePagesPackLoaded().then(() => applyLang(initLang));
    }
    applyLang(initLang);
  }

  // Always re-apply once DOM + deferred i18n-pages.js finish, and on Safari bfcache restore
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
    document.addEventListener('DOMContentLoaded', boot);
  }
  window.addEventListener('pageshow', () => {
    applyLang(getInitialLang());
  });
})();

/* ==========================================================================
   SHARED & CORE TRANSLATIONS (Navbar, Footer, Home, Donate, Premangan)
   ========================================================================== */
window.PF_I18N = window.PF_I18N || { hi: {}, mr: {} };

Object.assign(window.PF_I18N.hi, {
  // Brand & Navigation
  'brand.name': 'प्रेम फाउंडेशन',
  'brand.sub': 'नासिक • वर्ष 2012 से',
  'nav.home': 'होम',
  'nav.about': 'हमारे बारे में',
  'nav.story': 'हमारी कहानी',
  'nav.team': 'हमारी टीम',
  'nav.projects': 'प्रकल्प',
  'nav.initiatives': 'सभी पहल',
  'nav.updates': 'ताज़ा अपडेट्स',
  'nav.premangan': 'प्रेमांगण वृद्धाश्रम',
  'nav.premangan_short': 'प्रेमांगण',
  'nav.share_qr': 'साझा / QR',
  'nav.share_donate_qr': 'दान पृष्ठ साझा करें / QR कोड',
  'donate.rzp_me_btn': 'त्वरित भुगतान (Razorpay.me)',
  'donate.print_80g': '80G सारांश प्रिंट करें',
  'ty.print': 'प्रिंट करें',
  'nav.volunteer': 'स्वयंसेवक बनें',
  'nav.contact': 'संपर्क',
  'nav.donate': 'दान करें',

  // Footer
  'footer.tagline': '2012 से गरिमा, देखभाल और सामुदायिक सेवा के लिए समर्पित।',
  'footer.badge_exp': '{rajuYears}+ वर्षों का नेतृत्व अनुभव',
  'footer.badge_since': '{pfYears}+ वर्षों की सेवा (2012 से)',
  'footer.badge_lives': '10,000+ जीवन प्रभावित',
  'footer.initiatives': 'हमारी पहल',
  'footer.organization': 'संस्था',
  'footer.reports': 'वार्षिक रिपोर्ट',
  'footer.contact_title': 'संपर्क करें',
  'footer.call': 'कॉल करें',
  'footer.whatsapp': 'व्हाट्सएप',
  'footer.email': 'ईमेल',
  'footer.office': 'मुख्य कार्यालय',
  'footer.premangan': 'प्रेमांगण वृद्धाश्रम',
  'footer.terms': 'नियम और शर्तें',
  'footer.privacy': 'गोपनीयता नीति',
  'footer.refunds': 'रद्दीकरण एवं रिफंड नीति',
  'footer.shipping': 'शिपिंग एवं एक्सचेंज',
  'footer.visits': 'कुल पेज विज़िट',
  'footer.rights': '© {year} प्रेम फाउंडेशन। सर्वाधिकार सुरक्षित।',
  'footer.credits': 'मानवता के लिए प्रेम से निर्मित',

  // Common Buttons & Labels
  'common.learn_more': 'अधिक जानें',
  'common.donate_now': 'अभी दान करें',
  'common.view_all': 'सभी देखें',
  'common.close': 'बंद करें',
  'common.download': 'डाउनलोड',
  'common.preview': 'पूर्वावलोकन',
  'common.get_directions': 'दिशा-निर्देश देखें',
  'common.schedule_visit': 'विज़िट तय करें',
  'common.view_google': 'गूगल पर देखें',
  'common.google_rating': 'गूगल पर 4.9/5 स्टार',
  'common.copy': 'कॉपी करें',
  'common.copied': 'कॉपी हो गया!',

  // HOME PAGE
  'home.eyebrow': 'पंजीकृत एनजीओ • नासिक • 2012 से',
  'home.hero_welcome': 'आपका स्वागत है',
  'home.hero_title': 'प्रेम फाउंडेशन नासिक',
  'home.hero_sub': 'वर्ष 2012 से करुणा, सेवा और सतत विकास के माध्यम से समुदायों को सशक्त बना रहा है।',
  'home.btn_explore': 'हमारी यात्रा देखें',
  'home.btn_donate': 'अभी दान करें',
  'home.stat_lives': 'प्रभावित जीवन',
  'home.stat_years': 'सेवा के वर्ष',
  'home.stat_leadership': 'नेतृत्व अनुभव (वर्ष)',
  'home.stat_trees': 'रोपे गए वृक्ष',
  'home.about_eyebrow': 'हम कौन हैं',
  'home.about_title': 'प्रेम फाउंडेशन के बारे में',
  'home.about_sub': 'गरिमा, देखभाल और सामुदायिक सेवा के प्रति समर्पित',
  'home.mission_title': 'हमारा मिशन',
  'home.mission_text': 'शारीरिक, भावनात्मक और सामाजिक आवश्यकताओं को पूरा करने वाले समग्र कार्यक्रमों के माध्यम से वंचित समुदायों को करुणामय देखभाल और सतत समाधान प्रदान करना।',
  'home.vision_title': 'हमारा विज़न',
  'home.vision_text': 'एक ऐसा समाज जहाँ प्रत्येक व्यक्ति सम्मान के साथ जीवन व्यतीत करे और सामाजिक-आर्थिक बाधाओं के कारण कोई भी पीछे न छूटे।',
  'home.journey_eyebrow': 'हमारी विरासत',
  'home.journey_title': 'हमारी यात्रा',
  'home.full_form': 'पार्टिसिपेटरी रिसर्च एंड एनवायरनमेंट मैनेजमेंट ऑर्गेनाइजेशन',
  'home.journey_p': '2012 से प्रेम फाउंडेशन सहभागी दृष्टिकोण के माध्यम से सतत विकास का नेतृत्व कर रहा है। हमारी यात्रा पर्यावरण संरक्षण और सामुदायिक सशक्तिकरण के प्रति हमारी प्रतिबद्धता को दर्शाती है।',
  'home.badge_env': 'पर्यावरण संरक्षण',
  'home.badge_comm': 'सामुदायिक विकास',
  'home.badge_elder': 'वरिष्ठ नागरिक सेवा',
  'home.btn_story': 'हमारी कहानी',
  'home.btn_initiatives': 'हमारी पहल',
  'home.btn_volunteer': 'स्वयंसेवक बनें',
  'home.photos': 'फ़ोटो',
  'home.videos': 'वीडियो',
  'home.rating_eyebrow': 'परिवारों का विश्वास',
  'home.rating_title': 'प्रेमांगण वृद्धाश्रम — गूगल पर 4.9/5 रेटिंग',
  'home.rating_sub': 'नासिक में वरिष्ठ नागरिकों के लिए स्नेह, सुरक्षा और सम्मान से भरा घर। परिवारों और बुज़ुर्गों के भरोसे का प्रतीक।',
  'home.rating_btn_page': 'प्रेमांगण के बारे में जानें',
  'home.impact_eyebrow': 'हमारा प्रभाव',
  'home.impact_title': 'प्रभाव और उपलब्धियाँ',
  'home.impact_sub': '~ एक बेहतर दुनिया संभव है',
  'home.prog1_title': 'महिला आजीविका सशक्तिकरण',
  'home.prog1_desc': 'नासिक और नंदुरबार ज़िलों में 1,800 आदिवासी महिलाओं को सहायता देने वाला व्यापक कार्यक्रम:',
  'home.prog1_li1': 'व्यवसाय उन्नयन सहायता',
  'home.prog1_li2': 'जैविक खेती को बढ़ावा (100+ एकड़)',
  'home.prog1_li3': 'कौशल प्रशिक्षण और क्षमता निर्माण',
  'home.prog1_li4': '"नारी" महिला प्राइवेट लिमिटेड कंपनी की स्थापना',
  'home.prog2_title': 'पर्यावरण संरक्षण',
  'home.prog2_desc': 'प्राकृतिक संसाधनों के संरक्षण पर केंद्रित सतत पहल:',
  'home.prog2_li1': 'जलग्रहण विकास (पॅनलोट) परियोजनाएँ',
  'home.prog2_li2': 'पर्यावरण संरक्षण हेतु 10,000+ वृक्षारोपण',
  'home.prog2_li3': 'जलवायु-अनुकूल कृषि पद्धतियों को बढ़ावा',
  'home.prog2_li4': 'प्राकृतिक संसाधन प्रबंधन प्रशिक्षण',
  'home.core_title': 'प्रमुख संचालित कार्यक्रम',
  'home.core_emp': 'रोज़गार एवं आजीविका',
  'home.core_emp_p': 'महाराष्ट्र ग्रामीण रोज़गार गारंटी योजना (MREGS)',
  'home.core_health': 'स्वास्थ्य पहल',
  'home.core_health_p': 'सामुदायिक स्वास्थ्य शिविर, HIV/AIDS और टीबी रोकथाम व परामर्श',
  'home.core_edu': 'शिक्षा सहयोग',
  'home.core_edu_p': 'सामुदायिक पुस्तकालय और शैक्षिक सहायता कार्यक्रम',
  'home.core_women': 'महिला सशक्तिकरण',
  'home.core_women_p': 'आदिवासी महिलाओं और आजीविका आधारित क्षमता निर्माण कार्यक्रम',
  'home.core_water': 'संसाधन प्रबंधन',
  'home.core_water_p': 'जलग्रहण विकास और प्राकृतिक संसाधन प्रबंधन',
  'home.core_agri': 'सतत कृषि',
  'home.core_agri_p': 'टिकाऊ खेती और जैविक कृषि को बढ़ावा',
  'home.add_title': 'अतिरिक्त सहायक गतिविधियाँ और पहल',
  'home.add_agri': 'कृषि सहायता',
  'home.add_agri_p': 'कृषि उपकरण और किचन गार्डन सामग्री वितरण',
  'home.add_digital': 'डिजिटल साक्षरता',
  'home.add_digital_p': 'आदिवासी महिलाओं के लिए डिजिटल साक्षरता कार्यक्रम',
  'home.add_water': 'जल संरक्षण',
  'home.add_water_p': 'जल संरक्षण और जलग्रहण विकास परियोजनाएँ',
  'home.add_market': 'बाज़ार विकास',
  'home.add_market_p': 'कृषि उत्पादों के लिए बाज़ार संपर्क विकास',
  'home.add_shg': 'सामुदायिक सहयोग',
  'home.add_shg_p': 'महिला स्वयं सहायता समूहों का गठन व सुदृढ़ीकरण',
  'home.add_env': 'पर्यावरणीय पहल',
  'home.add_env_p': 'पर्यावरण संरक्षण और वनीकरण कार्यक्रम',
  'home.add_family': 'परिवार सहायता',
  'home.add_family_p': 'पारिवारिक परामर्श और सहयोग हेतु नियमित गृह भेंट',
  'home.add_covid': 'महामारी राहत',
  'home.add_covid_p': 'COVID-19 के दौरान पारिवारिक परामर्श और आवश्यक सामग्री वितरण',
  'home.areas_title': 'हमारे कार्यक्षेत्र',
  'home.area_nandurbar': 'नंदुरबार ज़िला',
  'home.area_nandurbar_p': 'धड़गाँव और अक्कलकुवा ब्लॉक में 10 ग्राम पंचायतें, 63 पाड़े',
  'home.area_nashik': 'नासिक ज़िला',
  'home.area_nashik_p': 'इगतपुरी ब्लॉक के 5 आदिवासी गाँव तथा नासिक शहर में कार्यरत',
  'home.cta_title': 'बदलाव लाने में हमारा साथ दें',
  'home.cta_sub': 'आपका छोटा-सा सहयोग किसी बुज़ुर्ग की मुस्कान, किसी बच्चे की शिक्षा और किसी परिवार की आत्मनिर्भरता बन सकता है।',
  'home.cta_donate': 'हमारे उद्देश्य का समर्थन करें',
  'home.cta_volunteer': 'स्वयंसेवक बनें',

  // DONATE PAGE
  'donate.eyebrow': '80G कर-मुक्त दान • सुरक्षित रेज़रपे गेटवे',
  'donate.hero_title': 'आपकी करुणा, किसी के जीवन में उजाला',
  'donate.hero_sub': 'नासिक में बुज़ुर्गों की देखभाल, आदिवासी महिलाओं के सशक्तिकरण, शिक्षा और पर्यावरण संरक्षण के लिए आपका हर योगदान सीधे ज़मीन पर असर डालता है।',
  'donate.trust_80g': '80G 50% कर छूट',
  'donate.trust_12a': '12A पंजीकृत',
  'donate.trust_darpan': 'नीति आयोग दर्पण',
  'donate.trust_csr': 'CSR-1 मान्यता प्राप्त',
  'donate.widget_title': 'तुरंत योगदान करें',
  'donate.widget_sub': 'एक राशि चुनें या अपनी इच्छानुसार राशि दर्ज करें (न्यूनतम ₹100)',
  'donate.custom_label': 'या अपनी राशि दर्ज करें (₹)',
  'donate.btn_proceed': 'सुरक्षित दान के लिए आगे बढ़ें',
  'donate.secure_note': 'Razorpay द्वारा 100% सुरक्षित • तत्काल रसीद • 80G कर लाभ',
  'donate.impact_500': 'अत्यावश्यक सामुदायिक और वृद्धाश्रम आवश्यकताओं में सहायता',
  'donate.impact_1000': 'ज़रूरतमंद परिवारों के लिए पौष्टिक भोजन प्रायोजित करता है',
  'donate.impact_2500': 'वंचित बच्चों और परिवारों के लिए वस्त्र व सामग्री सहायता',
  'donate.impact_5000': 'ग्रामीण शिक्षा, स्वास्थ्य शिविरों और वृक्षारोपण में योगदान',
  'donate.impact_10000': 'ग्रामीण क्षेत्रों में बच्चों की शिक्षा को समर्थन देता है',
  'donate.impact_50000': 'प्रेमांगण इगतपुरी में एक कमरे को स्थायी रूप से अपने नाम करें',
  'donate.jump_campaigns': 'अभियान देखें',
  'donate.jump_room': 'कक्ष नामकरण',
  'donate.jump_bank': 'बैंक / UPI',
  'donate.jump_certs': 'प्रमाणपत्र',
  'donate.jump_query': 'दान संबंधी प्रश्न',
  'donate.causes_eyebrow': 'जहाँ आपकी सहायता पहुँचती है',
  'donate.causes_title': 'अपने पसंदीदा अभियान का समर्थन करें',
  'donate.causes_sub': 'प्रत्येक योगदान पारदर्शी रूप से वास्तविक ज़मीनी पहलों तक पहुँचता है।',
  'donate.view_cards': 'कार्ड दृश्य',
  'donate.view_table': 'तालिका दृश्य',
  'donate.c1_title': 'छोटा योगदान',
  'donate.c1_desc': 'हमारी सबसे अत्यावश्यक आवश्यकताओं हेतु सामान्य कोष',
  'donate.c2_title': 'अन्न वितरण',
  'donate.c2_desc': 'ज़रूरतमंद परिवारों के लिए पौष्टिक भोजन प्रायोजित करें',
  'donate.c3_title': 'वस्त्र वितरण',
  'donate.c3_desc': 'वंचित बच्चों और बुज़ुर्गों को वस्त्र उपलब्ध कराएँ',
  'donate.c4_title': 'वृक्षारोपण',
  'donate.c4_desc': 'हम 10,000+ वृक्ष लगा रहे हैं और उनकी देखभाल कर रहे हैं',
  'donate.c5_title': 'शिक्षा कोष',
  'donate.c5_desc': 'ग्रामीण क्षेत्रों में बच्चों की शिक्षा का समर्थन करें',
  'donate.c6_title': 'महिला सशक्तिकरण',
  'donate.c6_desc': 'महिलाओं को आत्मनिर्भर बनाने हेतु कौशल प्रशिक्षण',
  'donate.c7_title': 'पशु कल्याण',
  'donate.c7_desc': 'बेज़ुबान पशुओं की चिकित्सा देखभाल और सुरक्षा',
  'donate.c8_title': 'स्वास्थ्य पहल',
  'donate.c8_desc': 'ग्रामीण क्षेत्रों में निःशुल्क चिकित्सा शिविर और जांच',
  'donate.room_eyebrow': 'स्थायी विरासत',
  'donate.room_title': 'प्रेमांगण इगतपुरी में एक कमरा अपने नाम करें',
  'donate.room_p1': 'हम आंबेवाडी, इगतपुरी (नासिक, महाराष्ट्र) में वरिष्ठ नागरिकों के लिए प्रकृति की गोद में एक शांतिपूर्ण आश्रय बना रहे हैं।',
  'donate.room_p2': '₹50,000 या उससे अधिक का दान देकर किसी कमरे को अपने या अपने प्रियजन के नाम समर्पित करें। आपका नाम स्थायी रूप से प्रदर्शित रहेगा।',
  'donate.room_cta': 'प्रेमांगण में कक्ष नामित करें (₹50,000+)',
  'donate.bank_eyebrow': 'सीधा अंतरण',
  'donate.bank_title': 'बैंक ट्रांसफर और UPI विकल्प',
  'donate.bank_sub': 'सीधे बैंक खाते या UPI से दान करना चाहते हैं? यहाँ हमारी सत्यापित जानकारी है।',
  'donate.qr_hint': 'UPI से तुरंत दान करने के लिए QR कोड स्कैन करें',
  'donate.upi_app_btn': 'UPI ऐप से भुगतान करें',
  'donate.bank_details_title': 'बैंक खाते का विवरण',
  'donate.lbl_acc_name': 'खाताधारक का नाम',
  'donate.lbl_bank_name': 'बैंक का नाम',
  'donate.lbl_acc_no': 'खाता संख्या',
  'donate.lbl_ifsc': 'IFSC कोड',
  'donate.lbl_branch': 'शाखा',
  'donate.lbl_upi': 'UPI आईडी',
  'donate.copy_all': 'संपूर्ण विवरण कॉपी करें',
  'donate.receipt_note': '80G रसीद के लिए: कृपया अपना PAN नंबर और लेन-देन विवरण premfoundation2012@gmail.com पर ईमेल करें या नीचे दिए गए दान पूछताछ फ़ॉर्म को भरें।',
  'donate.steps_eyebrow': 'सरल प्रक्रिया',
  'donate.steps_title': 'दान कैसे काम करता है',
  'donate.step1_title': 'अभियान या राशि चुनें',
  'donate.step1_desc': 'अपनी पसंद का अभियान चुनें या न्यूनतम ₹100 से कोई भी राशि दर्ज करें।',
  'donate.step2_title': 'सुरक्षित भुगतान करें',
  'donate.step2_desc': 'UPI, कार्ड, नेट बैंकिंग या सीधे बैंक ट्रांसफर से भुगतान करें।',
  'donate.step3_title': 'तत्काल रसीद एवं 80G',
  'donate.step3_desc': 'तुरंत चालान डाउनलोड करें और 80G कर कटौती का लाभ पाएँ।',
  'donate.tax_title': '80G कर छूट के लाभ',
  'donate.tax_sub': 'आपके दान आयकर अधिनियम की धारा 80G के अंतर्गत कर छूट के पात्र हैं।',
  'donate.tax1_title': '50% कर कटौती',
  'donate.tax1_desc': 'आयकर अधिनियम की धारा 80G के तहत अपने दान पर कर कटौती का दावा करें।',
  'donate.tax2_title': 'तत्काल रसीद / इनवॉइस',
  'donate.tax2_desc': 'ऑनलाइन दान पूरा होते ही अपनी आधिकारिक भुगतान रसीद डाउनलोड करें।',
  'donate.tax3_title': 'पूर्ण पारदर्शिता',
  'donate.tax3_desc': 'वार्षिक ऑडिट रिपोर्ट और सरकारी पंजीकरण सार्वजनिक रूप से उपलब्ध हैं।',
  'donate.certs_title': 'हमारे सत्यापित प्रमाणपत्र',
  'donate.certs_sub': 'प्रेम फाउंडेशन एक विश्वसनीय, पंजीकृत और पारदर्शी संस्था है।',
  'donate.view_cert': 'प्रमाणपत्र देखें',
  'donate.query_eyebrow': 'सहायता और मार्गदर्शन',
  'donate.query_title': 'दान संबंधी पूछताछ फ़ॉर्म',
  'donate.query_sub': '80G रसीद, बैंक ट्रांसफर पुष्टि, CSR साझेदारी या किसी भी प्रश्न के लिए हमें लिखें — आपका संदेश सीधे हमारे ईमेल पर पहुँचेगा।',
  'donate.q_name': 'पूरा नाम',
  'donate.q_email': 'ईमेल पता',
  'donate.q_phone': 'फ़ोन नंबर',
  'donate.q_type': 'पूछताछ का विषय',
  'donate.q_amount': 'दान राशि / ट्रांज़ैक्शन संदर्भ (वैकल्पिक)',
  'donate.q_message': 'आपका संदेश',
  'donate.q_submit': 'पूछताछ भेजें',
  'donate.faq_title': 'दान से जुड़े सामान्य प्रश्न',
  'donate.modal_title': 'हमारे उद्देश्य का समर्थन करें',
  'donate.modal_sub': 'बदलाव लाने में हमारे सहभागी बनें',
  'donate.modal_pay': 'सुरक्षित भुगतान के लिए आगे बढ़ें',
  'donate.m_name': 'पूरा नाम',
  'donate.m_email': 'ईमेल',
  'donate.m_phone': 'फ़ोन नंबर',
  'donate.m_amount': 'राशि (₹)',
  'donate.m_room': 'कक्ष का नाम (प्रेमांगण के लिए)',
  'donate.m_pan': 'PAN नंबर (80G प्रमाणपत्र हेतु)',

  // PREMANGAN PAGE
  'pm.eyebrow': 'प्रेम फाउंडेशन की पहल • नासिक • 2021 से',
  'pm.hero_title': 'प्रेमांगण वृद्धाश्रम',
  'pm.hero_sub': 'सुनहरे वर्षों के लिए स्नेह, सुरक्षा और सम्मान से भरा घर।',
  'pm.btn_plans': 'आवास योजनाएँ देखें',
  'pm.btn_enquire': 'पूछताछ / प्रवेश',
  'pm.about_title': 'प्रेमांगण के बारे में',
  'pm.about_lead': '2021 से वरिष्ठ नागरिकों की करुणामय देखभाल कर रहा है।',
  'pm.about_p': 'प्रेमांगण सुरक्षित, पारिवारिक और शांत वातावरण में 24/7 देखभाल, पौष्टिक शुद्ध शाकाहारी भोजन और बुज़ुर्गों के अनुकूल गतिविधियाँ प्रदान करता है।',
  'pm.hl1': '45+ बुज़ुर्गों की देखभाल की गई',
  'pm.hl2': 'प्रशिक्षित देखभालकर्ता',
  'pm.hl3': 'शुद्ध शाकाहारी पौष्टिक भोजन',
  'pm.hl4': 'मनोरंजन एवं सांस्कृतिक व्यवस्था',
  'pm.hl5': 'शांत और हरा-भरा वातावरण',
  'pm.fac_eyebrow': 'सुविधाएँ',
  'pm.fac_title': 'हमारी सुविधाएँ',
  'pm.fac_sub': 'आराम, सुरक्षा और खुशहाल जीवन के लिए डिज़ाइन किया गया',
  'pm.gallery_title': 'फ़ोटो गैलरी',
  'pm.gallery_sub': '~ प्रेमांगण में जीवन',
  'pm.view_full_gallery': 'पूरी गैलरी देखें',
  'pm.plans_eyebrow': 'पारदर्शी शुल्क',
  'pm.plans_title': 'आवास योजनाएँ',
  'pm.plans_sub': 'अपने सुनहरे वर्षों के लिए सबसे उपयुक्त विकल्प चुनें',
  'pm.plans_req': '* निवासी का स्वतंत्र रूप से चलने-फिरने में सक्षम होना आवश्यक है',
  'pm.shared_title': 'साझा कक्ष (Shared Room)',
  'pm.private_title': 'निजी कक्ष (Private Room)',
  'pm.per_month_person': '/माह प्रति व्यक्ति',
  'pm.per_month': '/माह',
  'pm.deposit_title': 'वापसी योग्य जमा राशि: ₹30,000',
  'pm.deposit_sub': 'छोड़ते समय पूर्णतः वापसी योग्य (परिस्थितियों के अनुसार चर्चा योग्य)',
  'pm.plan_note': 'दोनों योजनाओं में सभी उपयोगिता सुविधाएँ, बुनियादी चिकित्सा निगरानी और देखभाल शामिल हैं — कोई छिपा हुआ शुल्क नहीं।',
  'pm.enquire_now': 'अभी पूछताछ करें',
  'pm.google_eyebrow': 'गूगल पर सत्यापित रेटिंग',
  'pm.google_title': 'गूगल पर 4.9 / 5 स्टार रेटिंग',
  'pm.google_sub': 'प्रेमांगण वृद्धाश्रम, नासिक को हमारे निवासियों के परिवारों और शुभचिंतकों का अपार प्रेम और विश्वास प्राप्त है।',
  'pm.google_btn': 'गूगल पर देखें',
  'pm.google_reviews_label': 'गूगल समीक्षाएँ',
  'pm.test_title': 'परिवारों और निवासियों के अनुभव',
  'pm.test_sub': 'उन लोगों से सुनें जो हम पर भरोसा करते हैं',
  'pm.adm_title': 'अपनी प्रेमांगण यात्रा शुरू करें',
  'pm.adm_sub': 'चुनें कि आप हमसे कैसे जुड़ना चाहते हैं',
  'pm.quick_title': 'त्वरित पूछताछ',
  'pm.quick_desc': 'क्या आपके मन में प्रश्न हैं? बिना किसी बाध्यता के शीघ्र उत्तर प्राप्त करें।',
  'pm.quick_btn': 'त्वरित पूछताछ शुरू करें',
  'pm.formal_title': 'पक्का प्रवेश (Confirmed Admission)',
  'pm.formal_desc': 'प्रेमांगण परिवार से जुड़ने के लिए तैयार हैं? औपचारिक प्रवेश प्रक्रिया प्रारंभ करें।',
  'pm.formal_btn': 'प्रवेश प्रक्रिया शुरू करें',
  'pm.social_title': 'हमसे जुड़ें',
  'pm.social_sub': 'प्रेमांगण के दैनिक जीवन की झलकियाँ सोशल मीडिया पर देखें',
  'pm.iga_badge': 'जल्द आ रहा है',
  'pm.iga_title': 'प्रेमांगण इगतपुरी',
  'pm.iga_sub': 'प्रकृति की गोद में सुनहरे वर्षों के लिए एक नया आश्रय',
  'pm.loc_title': 'हमारा पता',
  'pm.faq_eyebrow': 'आपके प्रश्न',
  'pm.faq_title': 'अक्सर पूछे जाने वाले प्रश्न (FAQ)',
  'pm.faq_sub': 'प्रेमांगण वृद्धाश्रम, सुविधाओं, शुल्क और प्रवेश से जुड़ी सभी महत्वपूर्ण जानकारी।'
});

Object.assign(window.PF_I18N.mr, {
  // Brand & Navigation
  'brand.name': 'प्रेम फाउंडेशन',
  'brand.sub': 'नाशिक • २०१२ पासून',
  'nav.home': 'मुख्यपृष्ठ',
  'nav.about': 'आमच्याबद्दल',
  'nav.story': 'आमची कहाणी',
  'nav.team': 'आमची टीम',
  'nav.projects': 'प्रकल्प',
  'nav.initiatives': 'सर्व उपक्रम',
  'nav.updates': 'ताज्या घडामोडी',
  'nav.premangan': 'प्रेमांगण वृद्धाश्रम',
  'nav.premangan_short': 'प्रेमांगण',
  'nav.share_qr': 'शेअर / QR',
  'nav.share_donate_qr': 'देणगी पृष्ठ शेअर करा / QR कोड',
  'donate.rzp_me_btn': 'त्वरित पेमेंट (Razorpay.me)',
  'donate.print_80g': '80G सारांश प्रिंट करा',
  'ty.print': 'प्रिंट करा',
  'nav.volunteer': 'स्वयंसेवक व्हा',
  'nav.contact': 'संपर्क',
  'nav.donate': 'देणगी द्या',

  // Footer
  'footer.tagline': '२०१२ पासून सन्मान, काळजी आणि समाजसेवेसाठी समर्पित.',
  'footer.badge_exp': '{rajuYears}+ वर्षांचा नेतृत्व अनुभव',
  'footer.badge_since': '{pfYears}+ वर्षांची सेवा (२०१२ पासून)',
  'footer.badge_lives': '१०,०००+ जीवनांवर सकारात्मक परिणाम',
  'footer.initiatives': 'आमचे उपक्रम',
  'footer.organization': 'संस्था',
  'footer.reports': 'वार्षिक अहवाल',
  'footer.contact_title': 'संपर्क साधा',
  'footer.call': 'कॉल करा',
  'footer.whatsapp': 'व्हॉट्सअॅप',
  'footer.email': 'ईमेल',
  'footer.office': 'मुख्य कार्यालय',
  'footer.premangan': 'प्रेमांगण वृद्धाश्रम',
  'footer.terms': 'नियम आणि अटी',
  'footer.privacy': 'गोपनीयता धोरण',
  'footer.refunds': 'रद्द करणे व परतावा धोरण',
  'footer.shipping': 'शिपिंग आणि एक्सचेंज',
  'footer.visits': 'एकूण पेज भेटी',
  'footer.rights': '© {year} प्रेम फाउंडेशन. सर्व हक्क राखीव.',
  'footer.credits': 'मानवतेसाठी प्रेमाने तयार केले',

  // Common
  'common.learn_more': 'अधिक जाणून घ्या',
  'common.donate_now': 'आत्ताच देणगी द्या',
  'common.view_all': 'सर्व पहा',
  'common.close': 'बंद करा',
  'common.download': 'डाउनलोड',
  'common.preview': 'पूर्वावलोकन',
  'common.get_directions': 'दिशा-निर्देश पहा',
  'common.schedule_visit': 'भेट निश्चित करा',
  'common.view_google': 'गुगलवर पहा',
  'common.google_rating': 'गुगलवर 4.9/5 स्टार्स',
  'common.copy': 'कॉपी करा',
  'common.copied': 'कॉपी झाले!',

  // HOME PAGE
  'home.eyebrow': 'नोंदणीकृत स्वयंसेवी संस्था • नाशिक • २०१२ पासून',
  'home.hero_welcome': 'स्वागत आहे',
  'home.hero_title': 'प्रेम फाउंडेशन नाशिक',
  'home.hero_sub': '२०१२ पासून करुणा, सेवा आणि शाश्वत विकासाच्या माध्यमातून समाजाला सक्षम बनवत आहे.',
  'home.btn_explore': 'आमचा प्रवास पहा',
  'home.btn_donate': 'आत्ताच देणगी द्या',
  'home.stat_lives': 'प्रभावित जीवने',
  'home.stat_years': 'सेवेची वर्षे',
  'home.stat_leadership': 'नेतृत्व अनुभव (वर्षे)',
  'home.stat_trees': 'लावलेली झाडे',
  'home.about_eyebrow': 'आम्ही कोण आहोत',
  'home.about_title': 'प्रेम फाउंडेशनबद्दल',
  'home.about_sub': 'सन्मान, काळजी आणि समाजसेवेसाठी वचनबद्ध',
  'home.mission_title': 'आमचे ध्येय (Mission)',
  'home.mission_text': 'शारीरिक, भावनिक आणि सामाजिक गरजा पूर्ण करणाऱ्या सर्वांगीण उपक्रमांद्वारे वंचित समाजाला प्रेमळ काळजी व शाश्वत उपाय देणे.',
  'home.vision_title': 'आमची दृष्टी (Vision)',
  'home.vision_text': 'असा समाज जिथे प्रत्येक व्यक्ती सन्मानाने आयुष्य जगेल आणि सामाजिक-आर्थिक अडचणींमुळे कोणीही मागे राहणार नाही.',
  'home.journey_eyebrow': 'आमचा वारसा',
  'home.journey_title': 'आमचा प्रवास',
  'home.full_form': 'पार्टिसिपेटरी रिसर्च अँड एन्व्हायर्नमेंट मॅनेजमेंट ऑर्गनायझेशन',
  'home.journey_p': '२०१२ पासून प्रेम फाउंडेशन लोकसहभागातून शाश्वत विकासाचे नेतृत्व करत आहे. पर्यावरण संवर्धन आणि समाज सक्षमीकरण ही आमची ओळख आहे.',
  'home.badge_env': 'पर्यावरण संवर्धन',
  'home.badge_comm': 'समाज विकास',
  'home.badge_elder': 'ज्येष्ठ नागरिक सेवा',
  'home.btn_story': 'आमची कहाणी',
  'home.btn_initiatives': 'आमचे उपक्रम',
  'home.btn_volunteer': 'स्वयंसेवक व्हा',
  'home.photos': 'छायाचित्रे',
  'home.videos': 'व्हिडिओ',
  'home.rating_eyebrow': 'कुटुंबांचा विश्वास',
  'home.rating_title': 'प्रेमांगण वृद्धाश्रम — गुगलवर 4.9/5 रेटिंग',
  'home.rating_sub': 'नाशिकमधील ज्येष्ठ नागरिकांसाठी प्रेम, सुरक्षितता आणि सन्मानाचे घर. असंख्य कुटुंबांच्या विश्वासाचे प्रतीक.',
  'home.rating_btn_page': 'प्रेमांगणबद्दल अधिक जाणून घ्या',
  'home.impact_eyebrow': 'आमचा प्रभाव',
  'home.impact_title': 'प्रभाव आणि कामगिरी',
  'home.impact_sub': '~ एक सुंदर जग शक्य आहे',
  'home.prog1_title': 'महिला उपजीविका सक्षमीकरण',
  'home.prog1_desc': 'नाशिक आणि नंदुरबार जिल्ह्यांतील १,८०० आदिवासी महिलांना पाठबळ देणारा उपक्रम:',
  'home.prog1_li1': 'व्यवसाय वृद्धीसाठी मार्गदर्शन व मदत',
  'home.prog1_li2': 'सेंद्रिय शेतीला प्रोत्साहन (१००+ एकर)',
  'home.prog1_li3': 'कौशल्य प्रशिक्षण व क्षमता बांधणी',
  'home.prog1_li4': '"नारी" महिला प्रायव्हेट लिमिटेड कंपनीची स्थापना',
  'home.prog2_title': 'पर्यावरण संवर्धन',
  'home.prog2_desc': 'नैसर्गिक संसाधनांच्या संरक्षणावर आधारित शाश्वत उपक्रम:',
  'home.prog2_li1': 'पाणलोट क्षेत्र विकास प्रकल्प',
  'home.prog2_li2': 'पर्यावरण संवर्धनासाठी १०,०००+ वृक्षारोपण',
  'home.prog2_li3': 'हवामान-सुसंगत शेती पद्धतींना चालना',
  'home.prog2_li4': 'नैसर्गिक संसाधन व्यवस्थापन प्रशिक्षण',
  'home.core_title': 'प्रमुख राबवलेले कार्यक्रम',
  'home.core_emp': 'रोजगार व उपजीविका',
  'home.core_emp_p': 'महाराष्ट्र ग्रामीण रोजगार हमी योजना (MREGS)',
  'home.core_health': 'आरोग्य उपक्रम',
  'home.core_health_p': 'आरोग्य शिबिरे, HIV/AIDS व क्षयरोग प्रतिबंध आणि समुपदेशन',
  'home.core_edu': 'शिक्षण सहाय्य',
  'home.core_edu_p': 'सामुदायिक ग्रंथालये आणि शैक्षणिक सहाय्य कार्यक्रम',
  'home.core_women': 'महिला सक्षमीकरण',
  'home.core_women_p': 'आदिवासी महिलांसाठी उपजीविका आधारित क्षमता बांधणी कार्यक्रम',
  'home.core_water': 'संसाधन व्यवस्थापन',
  'home.core_water_p': 'पाणलोट विकास व नैसर्गिक संसाधन व्यवस्थापन',
  'home.core_agri': 'शाश्वत शेती',
  'home.core_agri_p': 'शाश्वत व सेंद्रिय शेतीला प्रोत्साहन',
  'home.add_title': 'अतिरिक्त उपक्रम आणि सहाय्य कार्यक्रम',
  'home.add_agri': 'कृषी सहाय्य',
  'home.add_agri_p': 'कृषी अवजारे आणि परसबाग साहित्याचे वाटप',
  'home.add_digital': 'डिजिटल साक्षरता',
  'home.add_digital_p': 'आदिवासी महिलांसाठी डिजिटल साक्षरता उपक्रम',
  'home.add_water': 'जल संवर्धन',
  'home.add_water_p': 'पाणी अडवा पाणी जिरवा आणि पाणलोट प्रकल्प',
  'home.add_market': 'बाजारपेठ विकास',
  'home.add_market_p': 'शेतमाल विक्रीसाठी बाजारपेठ जोडणी',
  'home.add_shg': 'सामुदायिक पाठबळ',
  'home.add_shg_p': 'महिला बचत गटांची स्थापना व सक्षमीकरण',
  'home.add_env': 'पर्यावरणीय उपक्रम',
  'home.add_env_p': 'वृक्षारोपण व पर्यावरण संवर्धन मोहीम',
  'home.add_family': 'कौटुंबिक सहाय्य',
  'home.add_family_p': 'समुपदेशनासाठी नियमित गृहभेटी',
  'home.add_covid': 'महामारी मदतकार्य',
  'home.add_covid_p': 'COVID-19 काळात समुपदेशन आणि जीवनावश्यक साहित्य वाटप',
  'home.areas_title': 'आमचे कार्यक्षेत्र',
  'home.area_nandurbar': 'नंदुरबार जिल्हा',
  'home.area_nandurbar_p': 'धडगाव आणि अक्कलकुवा तालुक्यातील १० ग्रामपंचायती, ६३ पाडे',
  'home.area_nashik': 'नाशिक जिल्हा',
  'home.area_nashik_p': 'इगतपुरी तालुक्यातील ५ आदिवासी गावे आणि नाशिक शहरात कार्यरत',
  'home.cta_title': 'बदलाचा एक भाग व्हा',
  'home.cta_sub': 'तुमची छोटीशी मदत एखाद्या ज्येष्ठ नागरिकाच्या चेहऱ्यावर हसू, एका मुलाचे शिक्षण आणि एका कुटुंबाचा आत्मविश्वास बनू शकते.',
  'home.cta_donate': 'आमच्या कार्याला हातभार लावा',
  'home.cta_volunteer': 'स्वयंसेवक व्हा',

  // DONATE PAGE
  'donate.eyebrow': '80G कर-मुक्त देणगी • सुरक्षित Razorpay गेटवे',
  'donate.hero_title': 'तुमची करुणा, कोणाच्या तरी आयुष्यात प्रकाश',
  'donate.hero_sub': 'नाशिकमधील वृद्धसेवा, आदिवासी महिला सक्षमीकरण, शिक्षण आणि पर्यावरण संवर्धनासाठी तुमची प्रत्येक देणगी थेट समाजापर्यंत पोहोचते.',
  'donate.trust_80g': '80G ५०% कर सवलत',
  'donate.trust_12a': '12A नोंदणीकृत',
  'donate.trust_darpan': 'नीती आयोग दर्पण',
  'donate.trust_csr': 'CSR-1 मान्यताप्राप्त',
  'donate.widget_title': 'तत्काळ देणगी द्या',
  'donate.widget_sub': 'रक्कम निवडा किंवा तुमच्या इच्छेनुसार रक्कम लिहा (किमान ₹१००)',
  'donate.custom_label': 'किंवा इतर रक्कम प्रविष्ट करा (₹)',
  'donate.btn_proceed': 'सुरक्षित देणगीसाठी पुढे जा',
  'donate.secure_note': 'Razorpay द्वारे १००% सुरक्षित • तत्काळ पावती • 80G कर लाभ',
  'donate.impact_500': 'अत्यावश्यक सामाजिक व वृद्धाश्रम गरजांसाठी मदत',
  'donate.impact_1000': 'गरजू कुटुंबांसाठी पौष्टिक भोजनाचे प्रायोजकत्व',
  'donate.impact_2500': 'वंचित मुले व कुटुंबांसाठी कपडे व साहित्य मदत',
  'donate.impact_5000': 'ग्रामीण शिक्षण, आरोग्य शिबिरे व वृक्षारोपणास मदत',
  'donate.impact_10000': 'ग्रामीण भागातील मुलांच्या शिक्षणासाठी सहाय्य',
  'donate.impact_50000': 'प्रेमांगण इगतपुरी येथील एका खोलीला कायमस्वरूपी तुमचे नाव द्या',
  'donate.jump_campaigns': 'उपक्रम पहा',
  'donate.jump_room': 'खोली नामकरण',
  'donate.jump_bank': 'बँक / UPI',
  'donate.jump_certs': 'प्रमाणपत्रे',
  'donate.jump_query': 'देणगी चौकशी',
  'donate.causes_eyebrow': 'तुमची मदत कुठे पोहोचते',
  'donate.causes_title': 'तुमच्या आवडीच्या उपक्रमाला मदत करा',
  'donate.causes_sub': 'प्रत्येक देणगी पारदर्शकपणे प्रत्यक्ष सामाजिक कामांसाठी वापरली जाते.',
  'donate.view_cards': 'कार्ड व्ह्यू',
  'donate.view_table': 'तक्ता व्ह्यू',
  'donate.c1_title': 'छोटी देणगी',
  'donate.c1_desc': 'आमच्या अत्यंत तातडीच्या गरजांसाठी सामान्य निधी',
  'donate.c2_title': 'अन्नदान',
  'donate.c2_desc': 'गरजू कुटुंबांसाठी पौष्टिक भोजनाची व्यवस्था',
  'donate.c3_title': 'वस्त्रदान',
  'donate.c3_desc': 'वंचित मुले व ज्येष्ठांना कपड्यांची मदत',
  'donate.c4_title': 'वृक्षारोपण',
  'donate.c4_desc': 'आम्ही १०,०००+ झाडे लावून त्यांचे संगोपन करत आहोत',
  'donate.c5_title': 'शिक्षण निधी',
  'donate.c5_desc': 'ग्रामीण भागातील मुलांच्या शिक्षणास मदत करा',
  'donate.c6_title': 'महिला सक्षमीकरण',
  'donate.c6_desc': 'महिलांना स्वावलंबी करण्यासाठी कौशल्य प्रशिक्षण',
  'donate.c7_title': 'प्राणी कल्याण',
  'donate.c7_desc': 'प्राण्यांची वैद्यकीय देखभाल व संरक्षण',
  'donate.c8_title': 'आरोग्य उपक्रम',
  'donate.c8_desc': 'ग्रामीण भागात आरोग्य शिबिरे आणि तपासणी',
  'donate.room_eyebrow': 'कायमस्वरूपी वारसा',
  'donate.room_title': 'प्रेमांगण इगतपुरीमध्ये एका खोलीला तुमचे नाव द्या',
  'donate.room_p1': 'आंबेवाडी, इगतपुरी (नाशिक, महाराष्ट्र) येथे निसर्गरम्य परिसरात ज्येष्ठ नागरिकांसाठी एक प्रेमळ निवारा उभारला जात आहे.',
  'donate.room_p2': '₹५०,००० किंवा अधिक देणगी देऊन एका खोलीला तुमचे किंवा तुमच्या प्रियजनाचे नाव द्या. हे नाव कायमस्वरूपी प्रदर्शित केले जाईल.',
  'donate.room_cta': 'प्रेमांगणमध्ये खोली नामित करा (₹50,000+)',
  'donate.bank_eyebrow': 'थेट बँक हस्तांतरण',
  'donate.bank_title': 'बँक ट्रान्सफर व UPI पर्याय',
  'donate.bank_sub': 'थेट बँकेतून किंवा UPI द्वारे देणगी देऊ इच्छिता? येथे आमचा अधिकृत तपशील आहे.',
  'donate.qr_hint': 'UPI ने त्वरित देणगी देण्यासाठी QR कोड स्कॅन करा',
  'donate.upi_app_btn': 'UPI अॅपद्वारे पैसे पाठवा',
  'donate.bank_details_title': 'बँक खात्याचा तपशील',
  'donate.lbl_acc_name': 'खात्याचे नाव',
  'donate.lbl_bank_name': 'बँकेचे नाव',
  'donate.lbl_acc_no': 'खाते क्रमांक',
  'donate.lbl_ifsc': 'IFSC कोड',
  'donate.lbl_branch': 'शाखा',
  'donate.lbl_upi': 'UPI आयडी',
  'donate.copy_all': 'सर्व तपशील कॉपी करा',
  'donate.receipt_note': '80G पावतीसाठी: कृपया तुमचा PAN क्रमांक आणि व्यवहाराचा तपशील premfoundation2012@gmail.com वर ईमेल करा किंवा खालील देणगी चौकशी फॉर्म भरा.',
  'donate.steps_eyebrow': 'सोपी प्रक्रिया',
  'donate.steps_title': 'देणगी कशी कार्य करते',
  'donate.step1_title': 'उपक्रम किंवा रक्कम निवडा',
  'donate.step1_desc': 'आवडीचा उपक्रम निवडा किंवा किमान ₹१०० पासून कोणतीही रक्कम लिहा.',
  'donate.step2_title': 'सुरक्षित पेमेंट करा',
  'donate.step2_desc': 'UPI, कार्ड, नेट बँकिंग किंवा थेट बँक ट्रान्सफरने पेमेंट करा.',
  'donate.step3_title': 'तात्काळ पावती व 80G',
  'donate.step3_desc': 'लगेच पावती डाउनलोड करा आणि 80G कर सवलतीचा लाभ घ्या.',
  'donate.tax_title': '80G कर सवलतीचे फायदे',
  'donate.tax_sub': 'तुमची देणगी आयकर कायद्याच्या कलम 80G अंतर्गत कर सवलतीस पात्र आहे.',
  'donate.tax1_title': '५०% कर सवलत',
  'donate.tax1_desc': 'कलम 80G अंतर्गत देणगी रकमेवर आयकर सवलतीचा लाभ घ्या.',
  'donate.tax2_title': 'तात्काळ इनव्हॉइस / पावती',
  'donate.tax2_desc': 'ऑनलाइन देणगीनंतर लगेच अधिकृत पावती डाउनलोड करा.',
  'donate.tax3_title': 'संपूर्ण पारदर्शकता',
  'donate.tax3_desc': 'वार्षिक ऑडिट अहवाल व सरकारी नोंदणी प्रमाणपत्रे सर्वांसाठी उपलब्ध आहेत.',
  'donate.certs_title': 'आमची अधिकृत प्रमाणपत्रे',
  'donate.certs_sub': 'प्रेम फाउंडेशन ही विश्वासार्ह, नोंदणीकृत आणि पारदर्शक संस्था आहे.',
  'donate.view_cert': 'प्रमाणपत्र पहा',
  'donate.query_eyebrow': 'मदत व मार्गदर्शन',
  'donate.query_title': 'देणगी चौकशी फॉर्म',
  'donate.query_sub': '80G पावती, बँक ट्रान्सफर खात्री, CSR भागीदारी किंवा कोणत्याही प्रश्नासाठी आम्हाला लिहा — संदेश थेट आमच्या ईमेलवर पाठवला जाईल.',
  'donate.q_name': 'पूर्ण नाव',
  'donate.q_email': 'ईमेल पत्ता',
  'donate.q_phone': 'फोन नंबर',
  'donate.q_type': 'चौकशीचा विषय',
  'donate.q_amount': 'देणगी रक्कम / व्यवहार संदर्भ (ऐच्छिक)',
  'donate.q_message': 'तुमचा संदेश',
  'donate.q_submit': 'चौकशी पाठवा',
  'donate.faq_title': 'देणगीविषयी वारंवार विचारले जाणारे प्रश्न',
  'donate.modal_title': 'आमच्या कार्याला हातभार लावा',
  'donate.modal_sub': 'सकारात्मक बदलामध्ये सहभागी व्हा',
  'donate.modal_pay': 'सुरक्षित पेमेंटसाठी पुढे जा',
  'donate.m_name': 'पूर्ण नाव',
  'donate.m_email': 'ईमेल',
  'donate.m_phone': 'फोन नंबर',
  'donate.m_amount': 'रक्कम (₹)',
  'donate.m_room': 'खोलीचे नाव (प्रेमांगणसाठी)',
  'donate.m_pan': 'PAN क्रमांक (80G प्रमाणपत्रासाठी)',

  // PREMANGAN PAGE
  'pm.eyebrow': 'प्रेम फाउंडेशनचा उपक्रम • नाशिक • २०२१ पासून',
  'pm.hero_title': 'प्रेमांगण वृद्धाश्रम',
  'pm.hero_sub': 'उतारवयातील सुवर्णक्षणांसाठी प्रेमळ, सुरक्षित आणि सन्मानजनक घर.',
  'pm.btn_plans': 'निवास योजना पहा',
  'pm.btn_enquire': 'चौकशी / प्रवेश',
  'pm.about_title': 'प्रेमांगणबद्दल',
  'pm.about_lead': '२०२१ पासून ज्येष्ठ नागरिकांची प्रेमळ काळजी घेत आहोत.',
  'pm.about_p': 'प्रेमांगणमध्ये सुरक्षित, कौटुंबिक व शांत वातावरणात २४/७ काळजी, शुद्ध शाकाहारी पौष्टिक भोजन आणि ज्येष्ठांसाठी आनंदी उपक्रम राबवले जातात.',
  'pm.hl1': '४५+ ज्येष्ठांची काळजी घेतली',
  'pm.hl2': 'प्रशिक्षित सेवा कर्मचारी',
  'pm.hl3': 'शुद्ध शाकाहारी पौष्टिक भोजन',
  'pm.hl4': 'मनोरंजन व सांस्कृतिक उपक्रम',
  'pm.hl5': 'शांत व निसर्गरम्य परिसर',
  'pm.fac_eyebrow': 'सुविधा',
  'pm.fac_title': 'आमच्या सुविधा',
  'pm.fac_sub': 'आराम, सुरक्षितता आणि आरोग्यासाठी खास सोयी',
  'pm.gallery_title': 'फोटो गॅलरी',
  'pm.gallery_sub': '~ प्रेमांगणमधील जीवन',
  'pm.view_full_gallery': 'संपूर्ण गॅलरी पहा',
  'pm.plans_eyebrow': 'पारदर्शक शुल्क',
  'pm.plans_title': 'निवास योजना',
  'pm.plans_sub': 'तुमच्या सुवर्णक्षणांसाठी योग्य पर्याय निवडा',
  'pm.plans_req': '* रहिवासी स्वतःच्या पायावर स्वतंत्रपणे चालण्यास सक्षम असावा',
  'pm.shared_title': 'शेअर्ड रूम (Shared Room)',
  'pm.private_title': 'प्रायव्हेट रूम (Private Room)',
  'pm.per_month_person': '/महिना प्रति व्यक्ती',
  'pm.per_month': '/महिना',
  'pm.deposit_title': 'परत मिळणारी अनामत रक्कम: ₹30,000',
  'pm.deposit_sub': 'बाहेर पडताना पूर्ण परत (परिस्थितीनुसार चर्चा शक्य)',
  'pm.plan_note': 'दोन्ही योजनांमध्ये सर्व सेवा, भोजन व प्राथमिक वैद्यकीय देखरेख समाविष्ट आहे — कोणतेही छुपे शुल्क नाही.',
  'pm.enquire_now': 'आत्ताच चौकशी करा',
  'pm.google_eyebrow': 'गुगलवरील सत्यापित रेटिंग',
  'pm.google_title': 'गुगलवर 4.9 / 5 स्टार्स रेटिंग',
  'pm.google_sub': 'प्रेमांगण वृद्धाश्रम, नाशिकवर रहिवाशांच्या कुटुंबीयांचा व नातेवाईकांचा अतूट विश्वास आहे.',
  'pm.google_btn': 'गुगलवर पहा',
  'pm.google_reviews_label': 'गुगल रिव्ह्यूज',
  'pm.test_title': 'कुटुंबीय व रहिवाशांचे अनुभव',
  'pm.test_sub': 'जे आमच्यावर विश्वास ठेवतात त्यांचे विचार',
  'pm.adm_title': 'तुमचा प्रेमांगण प्रवास सुरू करा',
  'pm.adm_sub': 'तुम्ही आमच्याशी कसे जोडू इच्छिता ते निवडा',
  'pm.quick_title': 'त्वरित चौकशी',
  'pm.quick_desc': 'काही प्रश्न आहेत का? कोणतीही अट नसताना त्वरित माहिती मिळवा.',
  'pm.quick_btn': 'त्वरित चौकशी सुरू करा',
  'pm.formal_title': 'निश्चित प्रवेश (Confirmed Admission)',
  'pm.formal_desc': 'प्रेमांगणमध्ये सामील होण्यास तयार आहात? औपचारिक प्रवेश प्रक्रिया सुरू करा.',
  'pm.formal_btn': 'प्रवेश प्रक्रिया सुरू करा',
  'pm.social_title': 'आमच्याशी जोडून राहा',
  'pm.social_sub': 'प्रेमांगणमधील दैनंदिन क्षणांची माहिती सोशल मीडियावर पहा',
  'pm.iga_badge': 'लवकरच येत आहे',
  'pm.iga_title': 'प्रेमांगण इगतपुरी',
  'pm.iga_sub': 'निसर्गाच्या सान्निध्यात ज्येष्ठांसाठी एक नवा निवारा',
  'pm.loc_title': 'आमचा पत्ता',
  'pm.faq_eyebrow': 'तुमचे प्रश्न',
  'pm.faq_title': 'वारंवार विचारले जाणारे प्रश्न (FAQ)',
  'pm.faq_sub': 'प्रेमांगण वृद्धाश्रम, सुविधा, शुल्क आणि प्रवेश प्रक्रियेबद्दलची सर्व आवश्यक माहिती.'
});
