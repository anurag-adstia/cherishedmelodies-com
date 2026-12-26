/*
 * Cherished Melodies tracking: one call per event, fanned out to every
 * provider the other Adstia sites use. Same event names, payloads and
 * endpoints as adstia-sites/_shared/tracking (track() and its integrations),
 * written in plain JS because the funnel pages run plain scripts.
 *
 *   cmTrack('cta_click',   { cta_text: 'Create your song' });
 *   cmTrack('quiz_data',   { questionKey, answer, currentStep, previousStep, nextStep });
 *   cmTrack('lead_submit', {});
 *   cmTrack.stepView(3);                       // Clarity quiz_step3_view
 *   cmTrack.saveAnswers({ genre: 'Pop' });     // merged into localStorage.quizValues
 *
 * Providers:
 *   jitsu   window.jitsu (loaded by jitsu-script.js) when cf_variable.JITSU_EVENT_URL is set
 *   gtm     window.dataLayer when cf_variable.GTM_ID is set (ctaButtonClick, quiz, Lead)
 *   clarity window.clarity, queued until GTM loads Clarity (same rule as adstia-sites)
 *   leads   POST server.adstiacms.com/api/save-lead-submit-data on lead_submit
 *   pabbly  POST server.adstiacms.com/v2/api/save-quiz-module-submission on lead_submit,
 *           when cf_variable.PABBLY_WEBHOOK_URL is set
 * Every provider runs in its own try/catch: a failing one never breaks the page or the others.
 */
(function () {
  if (window.cmTrack) return;

  var LEADS_URL = 'https://server.adstiacms.com/api/save-lead-submit-data';
  var PABBLY_URL = 'https://server.adstiacms.com/v2/api/save-quiz-module-submission';
  var QUIZ_KEY = 'quizValues';
  var QA_KEY = 'traffic_qa';
  var ANON_COOKIE = '__eventn_id';

  function cfg() { return window.cf_variable || {}; }
  function set(v) { return !!v && v !== 'undefined' && v !== 'null'; }

  function getCookie(name) {
    var parts = document.cookie.split(';');
    for (var i = 0; i < parts.length; i++) {
      var c = parts[i].replace(/^\s+/, '');
      if (c.indexOf(name + '=') === 0) return c.substring(name.length + 1);
    }
    return null;
  }

  function ls(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function ss(key) { try { return sessionStorage.getItem(key); } catch (e) { return null; } }

  function storedQuizValues() {
    try { return JSON.parse(ls(QUIZ_KEY) || '{}') || {}; } catch (e) { return {}; }
  }

  function saveAnswers(values) {
    try {
      var merged = storedQuizValues();
      Object.keys(values || {}).forEach(function (k) {
        var v = values[k];
        if (v === undefined || v === null || v === '') delete merged[k];
        else merged[k] = v;
      });
      localStorage.setItem(QUIZ_KEY, JSON.stringify(merged));
    } catch (e) { /* storage blocked: events still go out */ }
  }

  function visitorIds() {
    return { user_id: ls('user_id') || '', session_id: ss('session_id') || '' };
  }

  // ---- the five standard keys (adstia-sites _shared/tracking/standard.ts) ----
  function isQaHost(h) {
    h = (h || '').toLowerCase();
    return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || /\.localhost$/.test(h) ||
      /\.netlify\.app$/.test(h) || /\.p\.markup\.io$/.test(h);
  }
  function traffic() {
    try {
      if (isQaHost(location.hostname)) return 'qa';
      if (new URLSearchParams(location.search).get('qa') === '1') {
        try { sessionStorage.setItem(QA_KEY, '1'); } catch (e) {}
        return 'qa';
      }
      if (ss(QA_KEY) === '1') return 'qa';
    } catch (e) {}
    return 'live';
  }
  function pageType() {
    var p = location.pathname.toLowerCase();
    if (p === '/' || p.indexOf('/landers/') === 0) return 'lander';
    if (/^\/cherished-musical-memories\/[^/]+\/?$/.test(p)) return 'quiz';
    return 'other';
  }
  function standardProps() {
    return { company: cfg().COMPANY || '', page_type: pageType(), traffic: traffic(), test_id: '', test_variant: '' };
  }

  function assign(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i] || {};
      for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
    }
    return target;
  }

  function connectionType() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    return c ? c.effectiveType || 'unknown' : 'unknown';
  }

  /** The lead payload Jitsu lead_submit and the lead store share (adstia-sites leadPayload()). */
  function leadPayload() {
    var data = storedQuizValues();
    var out = assign({}, data, {
      domainName: location.host,
      domainSlug: location.pathname,
      finalUrl: location.href,
      screenResolution: screen.width + 'x' + screen.height,
      connectionType: connectionType(),
      leadId: ls('leadId') || '',
      userId: ls('user_id') || '',
      session_id: ss('session_id'),
    });
    if (data.phoneNumber) out.phoneNumber = String(data.phoneNumber).replace(/\D/g, '').slice(-10);
    return out;
  }

  // ---- providers ----
  function jitsuSend(event, props) {
    if (window.jitsu && typeof window.jitsu.track === 'function') {
      window.jitsu.track(event, assign({}, props, standardProps()));
    }
  }

  function dataLayerPush(event, data) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ data: null });
    window.dataLayer.push({ event: event, data: data });
  }

  /** gtmUtils.pushLocalDataToDataLayer: stored answers + ids, names and email lower-cased. */
  function pushLocalData(event, extra) {
    var ids = visitorIds();
    var payload = assign({}, storedQuizValues(), extra, {
      user_id: ids.user_id,
      session_id: ids.session_id,
      anonymous_id: getCookie(ANON_COOKIE) || '',
      leadId: ls('leadId') || '',
    });
    ['email', 'fname', 'lname'].forEach(function (k) {
      if (typeof payload[k] === 'string') payload[k] = payload[k].toLowerCase();
    });
    dataLayerPush(event, payload);
  }

  function clarity() {
    try {
      if (!window.clarity) {
        var stub = function () { (stub.q = stub.q || []).push(arguments); };
        window.clarity = stub;
      }
      window.clarity.apply(null, arguments);
    } catch (e) {}
  }

  var lastQuizSnapshot = '';

  var PROVIDERS = [
    {
      name: 'jitsu',
      on: function () { return set(cfg().JITSU_EVENT_URL); },
      cta_click: function (d) {
        jitsuSend('cta_click', { cta_text: d.cta_text, session_id: ss('session_id'), userId: ls('user_id') || '' });
      },
      quiz_data: function (d) {
        var userId = ls('user_id');
        if (!userId && window.crypto && crypto.randomUUID) {
          userId = 'user_id_' + crypto.randomUUID();
          try { localStorage.setItem('user_id', userId); } catch (e) {}
        }
        jitsuSend('quiz_data', {
          user_id: userId || '',
          session_id: ss('session_id') || '',
          question_key: d.questionKey,
          question_type: d.questionType,
          answer_value: d.answer,
          current_step: d.currentStep,
          previous_step: d.previousStep,
          next_step: d.nextStep,
        });
      },
      lead_submit: function () {
        jitsuSend('lead_submit', assign({ userId: ls('user_id') || '', session_id: ss('session_id') || '' }, leadPayload()));
      },
    },
    {
      name: 'gtm',
      on: function () { return set(cfg().GTM_ID); },
      cta_click: function (d) {
        var ids = visitorIds();
        dataLayerPush('ctaButtonClick', { cta_text: d.cta_text, session_id: ids.session_id, user_id: ids.user_id, anonymous_id: getCookie(ANON_COOKIE) || '' });
      },
      quiz_data: function () {
        var snap = ls(QUIZ_KEY) || '';
        if (snap && snap === lastQuizSnapshot) return;
        lastQuizSnapshot = snap;
        pushLocalData('quiz');
      },
      lead_submit: function () { pushLocalData('Lead'); },
    },
    {
      name: 'clarity',
      on: function () { return set(cfg().GTM_ID); },
      cta_click: function () { clarity('event', 'cta_click'); },
      lead_submit: function () { clarity('event', 'quiz_submit'); },
    },
    {
      name: 'leads',
      on: function () { return true; },
      lead_submit: function () {
        var p = leadPayload();
        var sessionId = p.session_id;
        delete p.session_id;
        fetch(LEADS_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify(assign({ anonymousId: getCookie(ANON_COOKIE) || '', sessionId: sessionId }, p)),
        }).catch(function () { console.error('Failed to save leads data'); });
      },
    },
    {
      name: 'pabbly',
      on: function (event) { return event === 'lead_submit' && set(cfg().PABBLY_WEBHOOK_URL); },
      lead_submit: function () {
        var stored = storedQuizValues();
        var phone = stored.phoneNumber;
        delete stored.phoneNumber;
        var params = {};
        try { new URLSearchParams(location.search).forEach(function (v, k) { params[k] = v; }); } catch (e) {}
        var data = assign({}, params, stored, {
          phoneNumber: phone ? String(phone).replace(/\D/g, '').slice(-10) : undefined,
          domainName: location.host,
          domainSlug: location.pathname,
          finalUrl: location.href,
          screenResolution: screen.width + 'x' + screen.height,
          connectionType: connectionType(),
          leadId: ls('leadId') || '',
          sessionId: ss('session_id'),
          anonymousId: getCookie(ANON_COOKIE),
          _fbp: getCookie('_fbp') || '',
          _fbc: getCookie('_fbc') || '',
        });
        fetch(PABBLY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({ pabblyUrl: cfg().PABBLY_WEBHOOK_URL, userId: ls('user_id') || '', data: data }),
        }).catch(function (e) { console.error('Error while Submitting formData', e); });
      },
    },
  ];

  // The page's tracking settings (window.cf_variable) are written by an inline script that can run after the
  // funnel scripts. Events sent before then wait (up to 10 s) instead of going out without their providers.
  var waiting = [];
  var waitTimer = null;
  function flushWhenReady() {
    var tries = 0;
    waitTimer = setInterval(function () {
      tries++;
      if (window.cf_variable || tries >= 40) {
        clearInterval(waitTimer);
        waitTimer = null;
        var queued = waiting;
        waiting = [];
        queued.forEach(function (q) { q[0].apply(null, q[1]); });
      }
    }, 250);
  }
  function whenReady(fn, args) {
    if (window.cf_variable) return fn.apply(null, args);
    waiting.push([fn, args]);
    if (!waitTimer) flushWhenReady();
  }

  function cmTrack(event, data) {
    whenReady(send, [event, data]);
  }

  function send(event, data) {
    data = data || {};
    try { saveAnswers({ traffic: traffic() }); } catch (e) {}
    PROVIDERS.forEach(function (p) {
      if (typeof p[event] !== 'function') return;
      var on = false;
      try { on = p.on(event, data); } catch (e) { on = false; }
      if (!on) return;
      try { p[event](data); } catch (e) { console.error('tracking: ' + p.name + ' failed on ' + event, e); }
    });
  }

  /** Clarity step view, as the quiz builders send it: quiz_step<N>_view. */
  cmTrack.stepView = function (step) {
    whenReady(function () {
      var s = String(step == null ? '' : step).replace(/[^a-zA-Z0-9_]/g, '');
      if (s && set(cfg().GTM_ID)) clarity('event', 'quiz_step' + s + '_view');
    }, []);
  };
  cmTrack.saveAnswers = saveAnswers;

  /** Session tags for filtering Clarity recordings (adstia-sites tagClarityWithTestKeys). */
  cmTrack.tagClarity = function () {
    whenReady(function () {
      if (set(cfg().GTM_ID)) clarity('set', 'traffic', traffic());
    }, []);
  };

  // Lander call-to-action buttons: any link from a landing page into the song form.
  // The click is recorded, then the visitor moves on after a short delay so the events can leave.
  document.addEventListener('click', function (e) {
    try {
      if (pageType() !== 'lander') return;
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var url = new URL(a.getAttribute('href'), location.href);
      if (url.origin !== location.origin || url.pathname.indexOf('/cherished-musical-memories/') !== 0) return;
      cmTrack('cta_click', { cta_text: (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 100) });
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
      e.preventDefault();
      setTimeout(function () { location.href = url.href; }, 300);
    } catch (err) { /* never block the link */ }
  }, true);

  window.cmTrack = cmTrack;
})();
