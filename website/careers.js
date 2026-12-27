// Shared by careers.html, job.html and test.html.
(function () {
  var cfg = window.SITE_CONFIG || {};

  // ── Language (English, Hindi, Marathi) ─────────────────────────────────────
  var STR = {
    en: {
      careers: 'Careers', backHome: '← A P Technovation', openings: 'Work with us',
      openingsLead: 'We make GFRP rebars in Panvel and Kolhapur. Small team, real ownership, and work that matters on every site we supply.',
      noOpenings: 'No openings right now. Send your CV on WhatsApp and we will contact you when something opens up.',
      view: 'See the job and apply →', loading: 'Loading…', loadFail: 'Could not load. Please check your internet and try again.',
      whatYouDo: 'What you will do', whatYouNeed: 'What you need', incentive: 'Incentive', applyTitle: 'Apply',
      applyLead: 'Takes 3 minutes. After this there is a 30-minute online test about how you work.',
      name: 'Full name', phone: 'Mobile number', phoneHint: '10 digits. We will contact you on this number and WhatsApp.',
      email: 'Email (optional)', city: 'City / town', experience: 'Work experience', experienced: 'I have experience', fresher: 'Fresher',
      years: 'Years of experience', current: 'Current or last job', currentHint: 'Company and role, e.g. "XYZ Steels, sales executive"',
      currentPay: 'Current pay per month (₹)', expectedPay: 'Expected pay per month (₹)', notice: 'Notice period (days)',
      note: 'Anything you want us to know (optional)', cv: 'CV (optional)', cvHint: 'PDF, Word or a photo. Up to 5 MB.',
      consent: 'A P Technovation may contact me by phone and WhatsApp about this job.', submit: 'Send application',
      sending: 'Sending…', cvSending: 'Uploading your CV…', errName: 'Enter your full name.', errPhone: 'Enter a valid 10-digit mobile number.',
      errCity: 'Enter your city or town.', errConsent: 'Please tick the box to agree.', errCv: 'The CV must be a PDF, Word file or photo under 5 MB.',
      cvFailed: 'Your application is saved, but the CV did not upload. You can send it to us on WhatsApp.',
      sent: 'Application received', step2: 'Last step: a 30-minute values test about how you work. There are no right or wrong answers, so just be honest.',
      startNow: 'Start the test now', later: 'Not now? Save this link and open it when you have 30 quiet minutes:', copy: 'Copy', copied: 'Copied',
      already: 'You have already applied for this job.', alreadyDone: 'We have your application and your test. We will contact you soon.',
      closed: 'This opening is closed.',
      // Test
      testTitle: 'Values test', hello: 'Hello', forRole: 'for the role of', chooseLang: 'Choose your language',
      rulesTitle: 'Before you start', rule1: '10 quick questions. For each one, pick the statement that is MOST like you and the one that is LEAST like you. 90 seconds each.',
      rule2: '3 short written answers, 4 minutes each. Write in your own words; real examples matter more than good language.',
      rule3: 'You cannot go back. When the timer ends, the test moves on by itself.',
      rule4: 'Stay on this screen. If you leave it once you get a warning; if you leave it again, the test ends.',
      rule5: 'Pasting is switched off. Please type your answers.', rule6: 'Find a quiet place, charge your phone, and keep 30 minutes free.',
      understand: 'I understand and I am ready.', begin: 'Begin the test',
      qOf: 'Question {n} of {t}', mostLike: 'Most like me', leastLike: 'Least like me',
      how: 'Pick one MOST like you and one LEAST like you.', next: 'Next', finish: 'Finish', minChars: 'Write at least 40 characters to continue.',
      chars: '{n} characters', saving: 'Saving your answers… please do not close this page.',
      thanks: 'Thank you', thanksText: 'Your answers are saved. We read every test ourselves and will contact you on WhatsApp within 2 working days.',
      doneBefore: 'You have already completed this test. Thank you, we will contact you soon.',
      interrupted: 'Your test was interrupted. Please message us on WhatsApp and we will reopen it for you.',
      badLink: 'This test link is not valid. Please check the link we sent you.',
      warnTitle: 'You left the test screen', warnText: 'This is your only warning. If you leave the screen again, the test will end.', backToTest: 'Back to the test',
      endedTitle: 'The test has ended', endedText: 'You left the test screen twice, so the test has ended. Your answers so far are saved.',
      pasteOff: 'Pasting is switched off. Please type your answer.', saveFail: 'We could not save your answers. Please message us on WhatsApp.',
      whatsapp: 'Message us on WhatsApp'
    },
    hi: {
      careers: 'करियर', backHome: '← A P Technovation', openings: 'हमारे साथ काम करें',
      openingsLead: 'हम पनवेल और कोल्हापुर में GFRP सरिया बनाते हैं। छोटी टीम, असली ज़िम्मेदारी, और ऐसा काम जो हर साइट पर मायने रखता है।',
      noOpenings: 'अभी कोई जगह खाली नहीं है। अपना CV WhatsApp पर भेजें, जगह खुलते ही हम संपर्क करेंगे।',
      view: 'नौकरी देखें और आवेदन करें →', loading: 'लोड हो रहा है…', loadFail: 'लोड नहीं हो पाया। इंटरनेट जाँचकर फिर कोशिश करें।',
      whatYouDo: 'आपका काम', whatYouNeed: 'आपमें क्या होना चाहिए', incentive: 'इंसेंटिव', applyTitle: 'आवेदन करें',
      applyLead: '3 मिनट लगेंगे। इसके बाद आपके काम करने के तरीके पर 30 मिनट का ऑनलाइन टेस्ट है।',
      name: 'पूरा नाम', phone: 'मोबाइल नंबर', phoneHint: '10 अंक। हम इसी नंबर और WhatsApp पर संपर्क करेंगे।',
      email: 'ईमेल (ज़रूरी नहीं)', city: 'शहर / गाँव', experience: 'काम का अनुभव', experienced: 'मुझे अनुभव है', fresher: 'फ़्रेशर',
      years: 'अनुभव के साल', current: 'अभी की या पिछली नौकरी', currentHint: 'कंपनी और पद, जैसे "XYZ Steels, सेल्स एग्ज़िक्यूटिव"',
      currentPay: 'अभी की मासिक तनख़्वाह (₹)', expectedPay: 'अपेक्षित मासिक तनख़्वाह (₹)', notice: 'नोटिस पीरियड (दिन)',
      note: 'कुछ और बताना चाहें (ज़रूरी नहीं)', cv: 'CV (ज़रूरी नहीं)', cvHint: 'PDF, Word या फ़ोटो। 5 MB तक।',
      consent: 'A P Technovation इस नौकरी के बारे में मुझसे फ़ोन और WhatsApp पर संपर्क कर सकती है।', submit: 'आवेदन भेजें',
      sending: 'भेजा जा रहा है…', cvSending: 'CV अपलोड हो रहा है…', errName: 'अपना पूरा नाम लिखें।', errPhone: 'सही 10 अंकों का मोबाइल नंबर लिखें।',
      errCity: 'अपना शहर या गाँव लिखें।', errConsent: 'सहमति के लिए बॉक्स पर टिक करें।', errCv: 'CV 5 MB से छोटी PDF, Word फ़ाइल या फ़ोटो होनी चाहिए।',
      cvFailed: 'आपका आवेदन सेव हो गया, पर CV अपलोड नहीं हुआ। आप उसे WhatsApp पर भेज सकते हैं।',
      sent: 'आवेदन मिल गया', step2: 'आख़िरी कदम: आपके काम करने के तरीके पर 30 मिनट का टेस्ट। कोई जवाब सही या ग़लत नहीं है, बस ईमानदारी से जवाब दें।',
      startNow: 'अभी टेस्ट शुरू करें', later: 'अभी नहीं? यह लिंक सेव करें और 30 मिनट शांति से मिलें तब खोलें:', copy: 'कॉपी', copied: 'कॉपी हुआ',
      already: 'आप इस नौकरी के लिए पहले ही आवेदन कर चुके हैं।', alreadyDone: 'आपका आवेदन और टेस्ट हमारे पास है। हम जल्द संपर्क करेंगे।',
      closed: 'यह जगह अब खाली नहीं है।',
      testTitle: 'वैल्यूज़ टेस्ट', hello: 'नमस्ते', forRole: 'पद:', chooseLang: 'अपनी भाषा चुनें',
      rulesTitle: 'शुरू करने से पहले', rule1: '10 छोटे सवाल। हर सवाल में वह बात चुनें जो आपसे सबसे ज़्यादा मिलती है, और वह जो सबसे कम मिलती है। हर सवाल के लिए 90 सेकंड।',
      rule2: '3 छोटे लिखित जवाब, हर एक के लिए 4 मिनट। अपने शब्दों में लिखें; अच्छी भाषा से ज़्यादा असली उदाहरण मायने रखते हैं।',
      rule3: 'आप पीछे नहीं जा सकते। समय ख़त्म होते ही टेस्ट अपने-आप आगे बढ़ जाता है।',
      rule4: 'इसी स्क्रीन पर रहें। एक बार स्क्रीन छोड़ने पर चेतावनी मिलेगी; दूसरी बार छोड़ने पर टेस्ट ख़त्म हो जाएगा।',
      rule5: 'पेस्ट करना बंद है। कृपया जवाब टाइप करें।', rule6: 'शांत जगह चुनें, फ़ोन चार्ज रखें और 30 मिनट ख़ाली रखें।',
      understand: 'मैं समझ गया/गई और तैयार हूँ।', begin: 'टेस्ट शुरू करें',
      qOf: 'सवाल {n} / {t}', mostLike: 'सबसे ज़्यादा मेरे जैसा', leastLike: 'सबसे कम मेरे जैसा',
      how: 'एक "सबसे ज़्यादा मेरे जैसा" और एक "सबसे कम मेरे जैसा" चुनें।', next: 'आगे', finish: 'पूरा करें', minChars: 'आगे बढ़ने के लिए कम से कम 40 अक्षर लिखें।',
      chars: '{n} अक्षर', saving: 'आपके जवाब सेव हो रहे हैं… कृपया यह पेज बंद न करें।',
      thanks: 'धन्यवाद', thanksText: 'आपके जवाब सेव हो गए। हर टेस्ट हम ख़ुद पढ़ते हैं और 2 कामकाजी दिनों में WhatsApp पर संपर्क करेंगे।',
      doneBefore: 'आप यह टेस्ट पहले ही पूरा कर चुके हैं। धन्यवाद, हम जल्द संपर्क करेंगे।',
      interrupted: 'आपका टेस्ट बीच में रुक गया। हमें WhatsApp पर मैसेज करें, हम इसे फिर से खोल देंगे।',
      badLink: 'यह टेस्ट लिंक सही नहीं है। कृपया हमारा भेजा हुआ लिंक जाँचें।',
      warnTitle: 'आपने टेस्ट स्क्रीन छोड़ी', warnText: 'यह आपकी इकलौती चेतावनी है। दोबारा स्क्रीन छोड़ने पर टेस्ट ख़त्म हो जाएगा।', backToTest: 'टेस्ट पर वापस जाएँ',
      endedTitle: 'टेस्ट ख़त्म हो गया', endedText: 'आपने दो बार टेस्ट स्क्रीन छोड़ी, इसलिए टेस्ट ख़त्म हो गया। अब तक के जवाब सेव हैं।',
      pasteOff: 'पेस्ट करना बंद है। कृपया जवाब टाइप करें।', saveFail: 'हम आपके जवाब सेव नहीं कर पाए। कृपया WhatsApp पर मैसेज करें।',
      whatsapp: 'WhatsApp पर मैसेज करें'
    },
    mr: {
      careers: 'करिअर', backHome: '← A P Technovation', openings: 'आमच्यासोबत काम करा',
      openingsLead: 'आम्ही पनवेल आणि कोल्हापूरमध्ये GFRP सळ्या बनवतो. छोटी टीम, खरी जबाबदारी, आणि प्रत्येक साइटवर महत्त्वाचे ठरणारे काम.',
      noOpenings: 'सध्या कोणतीही जागा रिकामी नाही. तुमचा CV WhatsApp वर पाठवा, जागा निघताच आम्ही संपर्क करू.',
      view: 'नोकरी पहा आणि अर्ज करा →', loading: 'लोड होत आहे…', loadFail: 'लोड झाले नाही. इंटरनेट तपासून पुन्हा प्रयत्न करा.',
      whatYouDo: 'तुमचे काम', whatYouNeed: 'तुमच्याकडे काय हवे', incentive: 'इन्सेंटिव्ह', applyTitle: 'अर्ज करा',
      applyLead: '3 मिनिटे लागतील. त्यानंतर तुमच्या कामाच्या पद्धतीवर 30 मिनिटांची ऑनलाइन चाचणी आहे.',
      name: 'पूर्ण नाव', phone: 'मोबाइल नंबर', phoneHint: '10 अंक. आम्ही याच नंबरवर आणि WhatsApp वर संपर्क करू.',
      email: 'ईमेल (गरजेचे नाही)', city: 'शहर / गाव', experience: 'कामाचा अनुभव', experienced: 'मला अनुभव आहे', fresher: 'फ्रेशर',
      years: 'अनुभवाची वर्षे', current: 'सध्याची किंवा मागची नोकरी', currentHint: 'कंपनी आणि पद, उदा. "XYZ Steels, सेल्स एक्झिक्युटिव्ह"',
      currentPay: 'सध्याचा मासिक पगार (₹)', expectedPay: 'अपेक्षित मासिक पगार (₹)', notice: 'नोटीस पीरियड (दिवस)',
      note: 'आणखी काही सांगायचे असल्यास (गरजेचे नाही)', cv: 'CV (गरजेचे नाही)', cvHint: 'PDF, Word किंवा फोटो. 5 MB पर्यंत.',
      consent: 'A P Technovation या नोकरीबद्दल माझ्याशी फोन आणि WhatsApp वर संपर्क करू शकते.', submit: 'अर्ज पाठवा',
      sending: 'पाठवत आहे…', cvSending: 'CV अपलोड होत आहे…', errName: 'तुमचे पूर्ण नाव लिहा.', errPhone: 'योग्य 10 अंकी मोबाइल नंबर लिहा.',
      errCity: 'तुमचे शहर किंवा गाव लिहा.', errConsent: 'संमतीसाठी बॉक्सवर टिक करा.', errCv: 'CV 5 MB पेक्षा लहान PDF, Word फाइल किंवा फोटो असावा.',
      cvFailed: 'तुमचा अर्ज सेव झाला, पण CV अपलोड झाला नाही. तुम्ही तो WhatsApp वर पाठवू शकता.',
      sent: 'अर्ज मिळाला', step2: 'शेवटची पायरी: तुमच्या कामाच्या पद्धतीवर 30 मिनिटांची चाचणी. कोणतेही उत्तर बरोबर किंवा चूक नाही, फक्त प्रामाणिकपणे उत्तर द्या.',
      startNow: 'आत्ता चाचणी सुरू करा', later: 'आत्ता नाही? ही लिंक सेव करा आणि 30 मिनिटे शांत वेळ मिळेल तेव्हा उघडा:', copy: 'कॉपी', copied: 'कॉपी झाले',
      already: 'तुम्ही या नोकरीसाठी आधीच अर्ज केला आहे.', alreadyDone: 'तुमचा अर्ज आणि चाचणी आमच्याकडे आहे. आम्ही लवकरच संपर्क करू.',
      closed: 'ही जागा आता रिकामी नाही.',
      testTitle: 'व्हॅल्यूज चाचणी', hello: 'नमस्कार', forRole: 'पद:', chooseLang: 'तुमची भाषा निवडा',
      rulesTitle: 'सुरू करण्यापूर्वी', rule1: '10 छोटे प्रश्न. प्रत्येक प्रश्नात तुमच्याशी सर्वात जास्त जुळणारे आणि सर्वात कमी जुळणारे विधान निवडा. प्रत्येकासाठी 90 सेकंद.',
      rule2: '3 छोटी लेखी उत्तरे, प्रत्येकासाठी 4 मिनिटे. तुमच्या शब्दांत लिहा; चांगल्या भाषेपेक्षा खरी उदाहरणे जास्त महत्त्वाची.',
      rule3: 'तुम्ही मागे जाऊ शकत नाही. वेळ संपताच चाचणी आपोआप पुढे जाते.',
      rule4: 'याच स्क्रीनवर रहा. एकदा स्क्रीन सोडल्यास इशारा मिळेल; पुन्हा सोडल्यास चाचणी संपेल.',
      rule5: 'पेस्ट करणे बंद आहे. कृपया उत्तरे टाइप करा.', rule6: 'शांत जागा निवडा, फोन चार्ज ठेवा आणि 30 मिनिटे मोकळी ठेवा.',
      understand: 'मला समजले आणि मी तयार आहे.', begin: 'चाचणी सुरू करा',
      qOf: 'प्रश्न {n} / {t}', mostLike: 'माझ्याशी सर्वात जास्त जुळते', leastLike: 'माझ्याशी सर्वात कमी जुळते',
      how: 'एक "सर्वात जास्त जुळते" आणि एक "सर्वात कमी जुळते" निवडा.', next: 'पुढे', finish: 'पूर्ण करा', minChars: 'पुढे जाण्यासाठी किमान 40 अक्षरे लिहा.',
      chars: '{n} अक्षरे', saving: 'तुमची उत्तरे सेव होत आहेत… कृपया हे पेज बंद करू नका.',
      thanks: 'धन्यवाद', thanksText: 'तुमची उत्तरे सेव झाली. प्रत्येक चाचणी आम्ही स्वतः वाचतो आणि 2 कामकाजाच्या दिवसांत WhatsApp वर संपर्क करू.',
      doneBefore: 'तुम्ही ही चाचणी आधीच पूर्ण केली आहे. धन्यवाद, आम्ही लवकरच संपर्क करू.',
      interrupted: 'तुमची चाचणी मध्येच थांबली. आम्हाला WhatsApp वर मेसेज करा, आम्ही ती पुन्हा उघडून देऊ.',
      badLink: 'ही चाचणी लिंक योग्य नाही. कृपया आम्ही पाठवलेली लिंक तपासा.',
      warnTitle: 'तुम्ही चाचणीची स्क्रीन सोडली', warnText: 'हा तुमचा एकमेव इशारा आहे. पुन्हा स्क्रीन सोडल्यास चाचणी संपेल.', backToTest: 'चाचणीकडे परत जा',
      endedTitle: 'चाचणी संपली', endedText: 'तुम्ही दोनदा चाचणीची स्क्रीन सोडली, म्हणून चाचणी संपली. आतापर्यंतची उत्तरे सेव आहेत.',
      pasteOff: 'पेस्ट करणे बंद आहे. कृपया उत्तर टाइप करा.', saveFail: 'आम्ही तुमची उत्तरे सेव करू शकलो नाही. कृपया WhatsApp वर मेसेज करा.',
      whatsapp: 'WhatsApp वर मेसेज करा'
    }
  };

  function readLang() {
    var q = new URLSearchParams(location.search).get('lang');
    if (q && STR[q]) return q;
    try { var s = localStorage.getItem('apt-lang'); if (s && STR[s]) return s; } catch (e) { /* private mode */ }
    return 'en';
  }
  var lang = readLang();

  function t(key, vars) {
    var s = (STR[lang] && STR[lang][key]) || STR.en[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.replace('{' + k + '}', vars[k]); });
    return s;
  }

  function setLang(l) {
    if (!STR[l]) return;
    lang = l;
    try { localStorage.setItem('apt-lang', l); } catch (e) { /* ignore */ }
    document.documentElement.lang = l === 'en' ? 'en' : l;
    applyText();
    document.querySelectorAll('.langs button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
    document.dispatchEvent(new CustomEvent('langchange'));
  }

  /** Fills every element marked data-t="key" (text) or data-tp="key" (placeholder). */
  function applyText(root) {
    (root || document).querySelectorAll('[data-t]').forEach(function (el) { el.textContent = t(el.dataset.t); });
    (root || document).querySelectorAll('[data-tp]').forEach(function (el) { el.placeholder = t(el.dataset.tp); });
  }

  function langSwitch(el) {
    el.className = 'langs';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Language');
    [['en', 'English'], ['hi', 'हिन्दी'], ['mr', 'मराठी']].forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.lang = p[0]; b.textContent = p[1];
      b.setAttribute('aria-pressed', String(p[0] === lang));
      b.addEventListener('click', function () { setLang(p[0]); });
      el.appendChild(b);
    });
  }

  // ── Server ────────────────────────────────────────────────────────────────
  function api(action, body) {
    var payload = Object.assign({ action: action }, body || {});
    return fetch(cfg.hiringUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: cfg.enquiryKey },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) { var e = new Error(data.error || 'Request failed'); e.status = r.status; e.data = data; throw e; }
        return data;
      });
    });
  }

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }

  function waLink(text) {
    return 'https://wa.me/' + (cfg.whatsappNumber || '') + '?text=' + encodeURIComponent(text || '');
  }

  window.CAREERS = { t: t, setLang: setLang, applyText: applyText, langSwitch: langSwitch, api: api, el: el, waLink: waLink, lang: function () { return lang; } };
  document.addEventListener('DOMContentLoaded', function () { document.documentElement.lang = lang; applyText(); });
})();
