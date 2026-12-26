/*
 * Song form for Cherished Melodies, wired to the song API (server/, same origin).
 *
 * Step 7 submit -> POST /api/auth/guest (a guest session named after the sender)
 *   -> POST /api/songs (the answers, plus this funnel's preview path for the email link)
 *   -> POST /api/songs/:id/lyrics (first lyric version) -> review step.
 * "Fix this" -> POST /api/songs/:id/lyrics { note } (a new version, up to CM_MAX_VERSIONS).
 * "Looks good" -> POST /api/songs/:id/generate -> /cherished-musical-memories/<code>/preview?songOrderId=<id>.
 */
var CM_FUNNEL = (function () {
  var CM_QUIZ_SLUG = 'cherished-musical-memories'; // same as QUIZ_SLUG in app/lib/funnels.ts
  var m = window.location.pathname.match(new RegExp('^/' + CM_QUIZ_SLUG + '/([a-z0-9]+)'));
  var code = m ? m[1] : '';
  return {
    code: code,
    lander: code ? '/landers/' + code : '/',
    preview: code ? '/' + CM_QUIZ_SLUG + '/' + code + '/preview' : '',
  };
})();
var CM_MAX_VERSIONS = 4; // server MAX_LYRIC_VERSIONS
var CM_TOKEN_PREFIX = 'cm_song_token_';

function cmApi(method, path, body, token) {
  var headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  return fetch(path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined })
    .then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var e = data && data.error;
          var msg = (e && typeof e === 'object' ? e.message : e) || data.message;
          if (res.status === 429 && !msg) msg = 'Too many requests. Please wait a minute and try again.';
          throw new Error(msg || 'Something went wrong. Please try again.');
        }
        return data;
      });
    });
}

/* The form offers more choices than the song service's option sets; the exact
 * choice is always written into the story too, so the lyrics still reflect it. */
var CM_RELATIONSHIP = {
  Husband: 'husband', Wife: 'wife', Boyfriend: 'boyfriend', Girlfriend: 'girlfriend',
  Son: 'children', Daughter: 'children', Friend: 'friend', Partner: 'other', Other: 'other',
};
var CM_GENRE = {
  Pop: 'pop', Country: 'country', Rock: 'rock', 'R&B': 'rnb', Soul: 'rnb', Rap: 'rap',
  'Hip-Hop': 'hiphop', Acoustic: 'country', 'Piano Ballad': 'pop', 'Indie/Chill': 'pop',
};
var CM_OCCASION = { Birthday: 'birthday', Anniversary: 'anniversary', Wedding: 'wedding', 'Just Because': 'just_because' };
var CM_PARTNERS = ['Husband', 'Wife', 'Boyfriend', 'Girlfriend', 'Partner'];

function cmMood(relationship, occasion) {
  if (occasion === 'Birthday' || occasion === 'Graduation') return 'happy';
  if (CM_PARTNERS.indexOf(relationship) !== -1 || occasion === 'Wedding' || occasion === 'Anniversary') return 'romantic';
  return 'emotional';
}

var CM_SECTION_LABELS = { intro: 'Intro', verse: 'Verse', pre_chorus: 'Pre-Chorus', chorus: 'Chorus', bridge: 'Bridge', outro: 'Outro' };
function cmFormatLyrics(content) {
  var verse = 0;
  return ((content && content.sections) || []).map(function (sec) {
    var label = CM_SECTION_LABELS[sec.type] || 'Verse';
    if (sec.type === 'verse') label += ' ' + (++verse);
    return '[' + label + ']\n' + sec.lines.join('\n');
  }).join('\n\n');
}

  (function () {
    var root = document.getElementById('SongFormEmbed-template--30352217080182__song-form');
    if (!root) return;

    var TOTAL_STEPS = 8;
    var QUESTION_STEPS = 7; // TOTAL_STEPS minus the review screen, which isn't a question
    var STORY_STEP = 7; // last guided-question step before the review step
    // 2026-09-19: the percent bar should read 100% once the customer
    // reaches the LAST question step (7, email), not just once they finish
    // it - pct is computed from (currentStep - 1), so PROGRESS_STEPS must
    // be QUESTION_STEPS - 1 (6) for step 7 to land exactly on (7-1)/6 = 100%.
    // Using QUESTION_STEPS (7) itself here was a bug: it left the email
    // step reading 86%, not 100%.
    var PROGRESS_STEPS = 6;
    var currentStep = 1;

    // 2026-08-24: funnel tracking (see the funnel-tracking plan). Reuses
    // the GA4 tag Shopify's own native Google & YouTube channel already
    // installs sitewide (confirmed live, gtag/gtag.js present) rather than
    // installing a second one, so our own step-by-step events land on the
    // SAME visitor timeline GA4 already tracks, joinable against whatever
    // Shopify's native integration fires later at actual checkout.
    var STEP_NAMES = {
      1: 'relationship_and_name', 2: 'occasion_and_voice', 3: 'genre',
      4: 'qualities', 5: 'memories', 6: 'message', 7: 'email_capture', 8: 'review',
      // 2026-12-01: optional Christmas-only step between 6 and 7.
      xmas: 'christmas_details',
    };
    // 2026-09-19: email capture is now the LAST question step (right before
    // the /api/lyrics submission itself), not a mid-form step anymore, so
    // this fires from inside submitStoryForm() (guarded by
    // emailCapturedSent below) rather than a dedicated step-number branch
    // in the form submit handler.
    var emailCapturedSent = false;

    // 2026-08-25: step 1 fires from the bottom of this script's own IIFE the
    // instant the page parses it, before Shopify's separately-loaded gtag.js
    // has necessarily finished defining window.gtag, so it was silently
    // dropped for every visitor (confirmed live: GA4 never had a single
    // step_number=1 event, while every later step, which only ever fires
    // after a real click, well after gtag.js has had time to load, worked
    // correctly). Retrying briefly instead of giving up outright covers that
    // race without changing behavior for the already-working steps, since
    // gtag is already present by the time those fire and the retry path
    // never triggers for them.
    function fireStepView(step, attempt) {
      attempt = attempt || 0;
      if (typeof window.gtag !== 'function') {
        if (attempt < 20) setTimeout(function () { fireStepView(step, attempt + 1); }, 250);
        return;
      }
      window.gtag('event', 'funnel_step_view', {
        step_number: step,
        step_name: STEP_NAMES[step] || ('step_' + step),
      });
    }

    // GA4's `_ga` cookie value is prefixed with a version identifier
    // (e.g. "GA1.1.XXXXXXXXXX.XXXXXXXXXX"), the real client_id GA4's own
    // Measurement Protocol expects is just the last two dot-separated
    // segments, not the raw cookie value.
    function getGaClientId() {
      var match = document.cookie.match(/(?:^|;\s*)_ga=([^;]+)/);
      if (!match) return null;
      var parts = match[1].split('.');
      if (parts.length >= 4) return parts.slice(-2).join('.');
      return null;
    }

    // Same practical (not full RFC 5322) shape Zod's .email() checks,
    // good enough to catch typos client-side; the backend is still the
    // real source of truth.
    function isValidEmail(email) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    var relationship = null;
    var occasion = null;
    var genre = null;
    var voice = null;
    // 2026-12-01: "on" / "off", only for the Christmas occasion (step 3).
    var christmasSounds = null;

    var relationshipOtherInput = root.querySelector('.sfe-relationship-other');
    var occasionOtherInput = root.querySelector('.sfe-occasion-other');
    var styleReferenceInput = root.querySelector('.sfe-style-reference');

    // 2026-09-22: grows the box to fit exactly what's typed, per explicit
    // request - never bigger than the text actually requires. Reset to
    // 'auto' first so shrinking (e.g. after deleting text) is measured
    // correctly too, not just growing.
    function autosizeStyleReferenceInput() {
      if (!styleReferenceInput) return;
      styleReferenceInput.style.height = 'auto';
      styleReferenceInput.style.height = styleReferenceInput.scrollHeight + 'px';
    }
    // 2026-09-22: real bug fix - the empty/placeholder state has no
    // 'value' for scrollHeight to measure, so a hand-picked CSS min-height
    // was used instead, and it was wrong twice in a row (once too tall,
    // once too short) because it has to match the placeholder's actual
    // wrapped height at the real font-size AND viewport width, both of
    // which vary (responsive font-size setting, mobile vs desktop
    // wrapping). Measuring it directly removes the guesswork entirely:
    // temporarily fill the box with its own placeholder text, measure the
    // real scrollHeight that produces, apply it, then clear back to
    // empty - the box is now provably exactly as tall as the placeholder
    // needs, on any device, at any font size, with nothing to re-tune by
    // hand again.
    function sizeStyleReferenceToContent() {
      if (!styleReferenceInput) return;
      if (styleReferenceInput.value) {
        autosizeStyleReferenceInput();
        return;
      }
      var placeholderText = styleReferenceInput.placeholder;
      styleReferenceInput.value = placeholderText;
      autosizeStyleReferenceInput();
      styleReferenceInput.value = '';
    }
    if (styleReferenceInput) {
      // 2026-09-24: also re-checks step validity and saves the draft on
      // every keystroke now, same as every other free-text input (see the
      // shared array below) - now that typing here alone can satisfy step
      // 3 (see isStepValid case 3), the Next button has to react live to
      // typing, not just to pill clicks.
      styleReferenceInput.addEventListener('input', function () {
        autosizeStyleReferenceInput();
        updateNavState();
        saveDraftDebounced();
      });
      // Re-measure on resize (debounced) - wrapping changes between mobile
      // and desktop widths, so a size computed at one width can be wrong
      // at another - and typed content re-wraps on resize too (a phone
      // rotated mid-answer), so this isn't skipped just because there's
      // already real text in the box.
      var styleReferenceResizeTimeout;
      window.addEventListener('resize', function () {
        clearTimeout(styleReferenceResizeTimeout);
        styleReferenceResizeTimeout = setTimeout(sizeStyleReferenceToContent, 150);
      });
      // NOT called here at script-init time deliberately - this step is
      // still display:none at page load (step 1 is the one shown first),
      // and scrollHeight on a display:none element measures as 0, which
      // would apply a 0px height instead of sizing it correctly. See
      // goToStep() below instead, which calls this the moment step 3
      // actually becomes visible (display:block), when it's genuinely
      // measurable.
    }

    var errorMsg = root.querySelector('.sfe-error-box');
    var navBtn = root.querySelector('.sfe-submit-btn');
    var navBtnText = root.querySelector('.sfe-nav-btn-text');
    var backBtn = root.querySelector('.sfe-back-btn');
    var stepLabel = root.querySelector('.sfe-step-label');
    var stepPercent = root.querySelector('.sfe-step-percent');
    var progressFill = root.querySelector('.sfe-progress-fill');
    var form = root.querySelector('.sfe-song-form');
    var fieldsWrap = root.querySelector('.sfe-fields');
    var stepEls = root.querySelectorAll('.sfe-step');
    var loadingOverlay = root.querySelector('.sfe-loading-overlay');
    var loadingTitleEl = root.querySelector('.sfe-loading-title');
    var loadingSubEl = root.querySelector('.sfe-loading-sub');
    var DEFAULT_LOADING_TITLE = loadingTitleEl.textContent;
    var DEFAULT_LOADING_SUB = loadingSubEl.textContent;

    var recipientNameInput = root.querySelector('[name="recipientName"]');
    var yourNameInput = root.querySelector('[name="yourName"]');
    var yourEmailInput = root.querySelector('[name="yourEmail"]');
    var qualitiesInput = root.querySelector('[name="qualities"]');
    var memoriesInput = root.querySelector('[name="memories"]');
    var messageInput = root.querySelector('[name="message"]');
    var christmasStoryInput = root.querySelector('[name="christmasStory"]');
    var christmasSoundsBlock = root.querySelector('.sfe-christmas-sounds-block');

    // 2026-12-01 (Anja): the Christmas occasion gets one extra, optional
    // step ('xmas') between step 6 and step 7. Steps are NOT renumbered
    // (tracking + saved drafts depend on 1..8); Next/Previous walk this
    // ordered list instead of +1/-1.
    function stepOrder() {
      return occasion === 'Christmas'
        ? [1, 2, 3, 4, 5, 6, 'xmas', 7, 8]
        : [1, 2, 3, 4, 5, 6, 7, 8];
    }
    function stepIndex(step) {
      var order = stepOrder();
      for (var i = 0; i < order.length; i++) {
        if (String(order[i]) === String(step)) return i;
      }
      return -1;
    }
    var emailErrorEl = root.querySelector('.sfe-email-error');
    var emailRecipientNameEl = root.querySelector('.sfe-email-recipient-name');
    var reviewTitleEl = root.querySelector('.sfe-review-title');
    var lyricsDisplayEl = root.querySelector('.sfe-lyrics-display');
    var correctionInput = root.querySelector('.sfe-correction-input');
    var fixBtn = root.querySelector('.sfe-fix-btn');
    var lyricsFixingOverlay = root.querySelector('.sfe-lyrics-fixing-overlay');
    var fixSuccessEl = root.querySelector('.sfe-fix-success');
    var regenerationsRemainingEl = root.querySelector('.sfe-regenerations-remaining');
    var currentOrderId = null;
    var currentLyrics = '';
    var regenerationsRemaining = CM_MAX_VERSIONS - 1; // first version is free, the rest are fixes
    var currentVersion = 0;
    var songToken = null;

    // 2026-08-28: auto-save the in-progress form to localStorage so a
    // visitor who clicks Home and comes back, or returns a day later on the
    // same browser, doesn't lose what they've already answered. Deliberately
    // client-side only (no backend/order row involved) - doesn't survive a
    // switch to a different device, that would need a real draft saved
    // against their email, a much bigger build. Cleared the moment the form
    // is actually submitted (see submitStoryForm's success handler below),
    // since from that point on the real source of truth is the Order row,
    // not this draft.
    var DRAFT_STORAGE_KEY = 'sfe_form_draft_v1_' + (CM_FUNNEL.code || 'default');
    var DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
    var draftBannerEl = root.querySelector('.sfe-draft-banner');
    var draftStartOverBtn = root.querySelector('.sfe-draft-start-over');
    var draftDismissBtn = root.querySelector('.sfe-draft-dismiss');
    var draftSaveTimeout = null;

    function draftHasContent(d) {
      return !!(d.relationship || d.occasion || d.genre || d.voice ||
        (d.styleReference && d.styleReference.trim()) ||
        (d.recipientName && d.recipientName.trim()) || (d.yourName && d.yourName.trim()) || (d.yourEmail && d.yourEmail.trim()) ||
        (d.qualities && d.qualities.trim()) || (d.memories && d.memories.trim()) || (d.message && d.message.trim()) ||
        d.christmasSounds || (d.christmasStory && d.christmasStory.trim()));
    }

    function saveDraft() {
      try {
        var draft = {
          v: 1,
          savedAt: Date.now(),
          step: currentStep,
          relationship: relationship,
          relationshipOther: relationshipOtherInput.value,
          occasion: occasion,
          occasionOther: occasionOtherInput.value,
          genre: genre,
          voice: voice,
          styleReference: styleReferenceInput.value,
          recipientName: recipientNameInput.value,
          yourName: yourNameInput.value,
          yourEmail: yourEmailInput.value,
          qualities: qualitiesInput.value,
          memories: memoriesInput.value,
          message: messageInput.value,
          christmasSounds: christmasSounds,
          christmasStory: christmasStoryInput ? christmasStoryInput.value : '',
        };
        // Skip writing an empty draft (e.g. the very first goToStep(1) call
        // on a fresh visit) - a "Welcome back" banner with nothing actually
        // restored would just be confusing.
        if (!draftHasContent(draft)) return;
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
      } catch (err) {
        // Private browsing / storage disabled / quota exceeded - saving
        // progress is a nice-to-have, never worth breaking the form over.
        console.error('saveDraft failed', err);
      }
    }

    function saveDraftDebounced() {
      if (draftSaveTimeout) clearTimeout(draftSaveTimeout);
      draftSaveTimeout = setTimeout(saveDraft, 400);
    }

    function clearDraft() {
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch (err) {
        console.error('clearDraft failed', err);
      }
    }

    function readSavedDraft() {
      try {
        var raw = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (!raw) return null;
        var draft = JSON.parse(raw);
        if (!draft || draft.v !== 1) return null;
        if (!draft.savedAt || Date.now() - draft.savedAt > DRAFT_MAX_AGE_MS) return null;
        if (!draftHasContent(draft)) return null;
        // Defense in depth against the review-step bug above: a draft
        // already sitting in someone's browser from before this fix could
        // still have the old review step number saved in it. Never resume into it - clear it
        // and start fresh rather than walking back into the same dead end.
        if (draft.step !== 'xmas' && draft.step >= TOTAL_STEPS) {
          clearDraft();
          return null;
        }
        return draft;
      } catch (err) {
        console.error('readSavedDraft failed', err);
        return null;
      }
    }

    function clickPillIfExists(group, value) {
      if (!value) return;
      var btn = root.querySelector('.sfe-pill[data-group="' + group + '"][data-value="' + value + '"]');
      if (btn) btn.click();
    }

    // Repopulates every field/pill from a saved draft, reusing the real
    // pill click handler (via .click()) rather than duplicating its
    // selection/CSS logic, so restoring can never drift out of sync with
    // what a real click does.
    function applyDraft(draft) {
      clickPillIfExists('relationship', draft.relationship);
      if (draft.relationship === 'Other') relationshipOtherInput.value = draft.relationshipOther || '';

      clickPillIfExists('occasion', draft.occasion);
      if (draft.occasion === 'Other') occasionOtherInput.value = draft.occasionOther || '';

      clickPillIfExists('genre', draft.genre);
      clickPillIfExists('voice', draft.voice);
      styleReferenceInput.value = draft.styleReference || '';
      sizeStyleReferenceToContent();

      recipientNameInput.value = draft.recipientName || '';
      yourNameInput.value = draft.yourName || '';
      yourEmailInput.value = draft.yourEmail || '';
      qualitiesInput.value = draft.qualities || '';
      memoriesInput.value = draft.memories || '';
      messageInput.value = draft.message || '';
      // 2026-12-01: Christmas choices (pill only counts while the occasion
      // is still Christmas; the occasion pill click above shows the block).
      if (draft.occasion === 'Christmas') clickPillIfExists('christmasSounds', draft.christmasSounds);
      if (christmasStoryInput) christmasStoryInput.value = draft.christmasStory || '';

      updateEmailRecipientName();
      updateEmailError();
      updateNavState();

      if (draftBannerEl) draftBannerEl.classList.add('visible');
    }

    if (draftDismissBtn) {
      draftDismissBtn.addEventListener('click', function () {
        if (draftBannerEl) draftBannerEl.classList.remove('visible');
      });
    }

    if (draftStartOverBtn) {
      draftStartOverBtn.addEventListener('click', function () {
        clearDraft();
        location.reload();
      });
    }

    function isStepValid(step) {
      switch (step) {
        case 1:
          if (!relationship) return false;
          if (relationship === 'Other' && relationshipOtherInput.value.trim().length === 0) return false;
          return recipientNameInput.value.trim().length > 0;
        case 2:
          if (!occasion) return false;
          if (occasion === 'Other' && occasionOtherInput.value.trim().length === 0) return false;
          // 2026-12-01 (Anja): Christmas is a normal occasion now and needs
          // a voice like any other (the old redirect exemption is gone).
          return !!voice;
        case 3:
          // 2026-12-01: Christmas must answer "Add Christmas sounds?".
          if (occasion === 'Christmas' && !christmasSounds) return false;
          // 2026-09-24: genre is no longer required on its own - either a
          // genre pill is picked, or the style-reference box has text in
          // it (describing a genre/artist/mood in their own words makes a
          // separate genre pick redundant), or both. Only blocks when
          // NEITHER is present.
          return !!genre || (!!styleReferenceInput && styleReferenceInput.value.trim().length > 0);
        // 2026-08-14: steps 4-6 (qualities/memories/message) don't require a
        // minimum word count before letting the customer move on. To
        // revert: restore the wordCount()-based minimums (see git history
        // of this file from before 2026-08-14) and the corresponding
        // .sfe-word-counter markup/CSS.
        case 4:
        case 5:
        case 6:
          return true;
        case 'xmas':
          return true; // optional, can be skipped
        case 7:
          return yourNameInput.value.trim().length > 0 && isValidEmail(yourEmailInput.value.trim());
        case 8:
          return currentLyrics.trim().length >= 20;
        default:
          return false;
      }
    }

    function updateNavState() {
      navBtn.disabled = !isStepValid(currentStep);
    }

    // 2026-12-01: progress label/percent, also refreshed when the occasion
    // changes (Christmas adds a step, so "of 7" becomes "of 8").
    function updateProgressLabel() {
      // 2026-12-01: "Step X of N" uses the position in stepOrder(), so the
      // Christmas order reads "of 8" (N = 7 otherwise) and the email step
      // still lands on 100% (pct = (X - 1) / (N - 1)).
      if (currentStep !== TOTAL_STEPS) {
        var questionCount = stepOrder().length - 1; // minus the review step
        var stepPos = stepIndex(currentStep) + 1;
        stepLabel.textContent = 'Step ' + stepPos + ' of ' + questionCount;
        // currentStep counts the step they're ON, not steps completed.
        // Step 1 should read 0%, only advancing once a step is finished.
        var pct = Math.round(((stepPos - 1) / (questionCount - 1)) * 100);
        stepPercent.textContent = pct + '% Complete';
        progressFill.style.width = pct + '%';
      } else {
        stepLabel.textContent = 'Review';
        stepPercent.textContent = '100% Complete';
        progressFill.style.width = '100%';
      }
    }

    // Adstia tracking (public/js/cm-tracking.js): the same per-step events as
    // the other Adstia funnels. Short answers are stored in quizValues and sent
    // as the answer; the free-text story steps (qualities, memories, message,
    // Christmas story) are tracked as answered, without their text.
    function cmt() { return window.cmTrack || null; }
    var leadSubmitSent = false; // once per form, even if the lyrics step is retried
    var STORY_TEXT_STEPS = { 4: 'qualities', 5: 'memories', 6: 'message', xmas: 'christmasStory' };
    function stepAnswers(step) {
      var other = function (value, input) { return value === 'Other' && input && input.value.trim() ? input.value.trim() : value; };
      if (String(step) === '1') return { relationship: other(relationship, relationshipOtherInput), recipientName: recipientNameInput.value.trim() };
      if (String(step) === '2') return { occasion: other(occasion, occasionOtherInput), voice: voice };
      if (String(step) === '3') {
        var a3 = { genre: genre, styleReference: styleReferenceInput ? styleReferenceInput.value.trim().slice(0, 100) : '' };
        if (occasion === 'Christmas') a3.christmasSounds = christmasSounds === 'on' ? 'on' : 'off';
        return a3;
      }
      if (String(step) === '7') {
        var full = yourNameInput.value.trim();
        var space = full.indexOf(' ');
        return { fname: space > 0 ? full.slice(0, space) : full, lname: space > 0 ? full.slice(space + 1).trim() : '', email: yourEmailInput.value.trim() };
      }
      return {};
    }
    function trackStepAnswered(step) {
      var t = cmt();
      if (!t) return;
      try {
        var idx = stepIndex(step);
        var order = stepOrder();
        var prev = idx > 0 ? String(order[idx - 1]) : '';
        var next = idx >= 0 && idx < order.length - 1 ? String(order[idx + 1]) : '';
        var textKey = STORY_TEXT_STEPS[step];
        var answers = stepAnswers(step);
        t.saveAnswers(answers);
        var keys = textKey ? [textKey] : Object.keys(answers);
        keys.forEach(function (key) {
          t('quiz_data', {
            questionKey: key,
            questionType: textKey ? 'textarea' : (key === 'recipientName' || key === 'fname' || key === 'lname' || key === 'email' || key === 'styleReference' ? 'text' : 'choice'),
            answer: textKey ? 'answered' : answers[key],
            currentStep: String(step),
            previousStep: prev,
            nextStep: next,
          });
        });
      } catch (e) { /* tracking never blocks the form */ }
    }

    function goToStep(step) {
      // 2026-12-01: valid steps come from stepOrder() (adds 'xmas' for
      // Christmas); data-step is compared as a string for the same reason.
      if (stepIndex(step) === -1) return;
      currentStep = step;
      fireStepView(step);
      if (cmt()) cmt().stepView(step);

      stepEls.forEach(function (el) {
        el.classList.toggle('active', String(el.dataset.step) === String(currentStep));
      });

      // 2026-09-22: only measurable once step 3 actually has
      // display:block (the toggle immediately above just made that true,
      // if this is the step being navigated to) - see the comment on
      // sizeStyleReferenceToContent's resize listener for why this can't
      // run any earlier than this exact point.
      if (currentStep === 3 && styleReferenceInput) {
        sizeStyleReferenceToContent();
      }

      // 2026-08-13: the review screen (last step) isn't one of the questions
      // the customer answers, it's a results screen, so it shouldn't count
      // toward "Step X of Y". QUESTION_STEPS still drives that label text
      // for the real question steps (kept in the DOM even though hidden,
      // see the .sfe-step-label CSS rule); the review step gets its own
      // fixed "Review" / 100% display instead.
      updateProgressLabel();

      // 2026-09-19: visible on every question step, including step 1 - it
      // now doubles as the way to leave the form entirely (see its click
      // handler below), replacing the removed sitewide "Home" link's job.
      // Still hidden on the review step: no back-navigation from the
      // lyrics review, going back to the last story step and resubmitting
      // would call /api/lyrics again and create a second, separate order
      // rather than editing this one.
      backBtn.classList.toggle('visible', currentStep !== TOTAL_STEPS);
      navBtnText.textContent = currentStep === TOTAL_STEPS ? 'Looks good, continue →' : 'Next →';

      errorMsg.textContent = '';
      errorMsg.classList.remove('visible');

      // 2026-09-19: the email step's copy names the recipient by name
      // ("so Jorge's song reaches the right inbox"), and recipientName is
      // only known once step 1 is filled in - refresh it every time any
      // step becomes active rather than trying to catch every input event
      // that could change it.
      updateEmailRecipientName();
      updateNavState();
      // Real bug, found live: the review step has no lyrics/orderId in
      // the draft at all (that only exists in memory as currentLyrics/
      // currentOrderId, deliberately never persisted here), so saving a
      // draft at this step created a resume target with nothing real
      // behind it - a visitor who left from here and came back landed on
      // a "Review your song" screen with blank lyrics and no way forward
      // or back. Never save (or, on restore, ever resume into) this step.
      if (currentStep !== TOTAL_STEPS) saveDraft();
    }

    backBtn.addEventListener('click', function () {
      // 2026-09-19: step 1 has nowhere to go back TO within the form (there
      // is no step 0) - this is where the removed sitewide "Home" link's
      // job now lives instead, since the plan was for Back to be the only
      // navigation control in the form, on every step including the first.
      if (currentStep === 1) {
        window.location.href = root.dataset.lander || CM_FUNNEL.lander;
        return;
      }
      // 2026-12-01: previous step in stepOrder() (Christmas has 'xmas').
      var prevIdx = stepIndex(currentStep) - 1;
      goToStep(prevIdx >= 0 ? stepOrder()[prevIdx] : 1);
    });

    [
      recipientNameInput, yourNameInput, yourEmailInput, occasionOtherInput, relationshipOtherInput,
      qualitiesInput, memoriesInput, messageInput, christmasStoryInput,
    ].forEach(function (input) {
      if (!input) return;
      input.addEventListener('input', function () {
        updateNavState();
        saveDraftDebounced();
      });
    });

    function updateEmailError() {
      if (!emailErrorEl) return;
      var value = yourEmailInput.value.trim();
      // Only complain once they've typed something and it's wrong, not
      // while the field is still empty/untouched.
      emailErrorEl.classList.toggle('visible', value.length > 0 && !isValidEmail(value));
    }

    yourEmailInput.addEventListener('input', updateEmailError);

    // 2026-09-19: the email step (now the last question step) names the
    // recipient by name in its copy - "their" as a plain fallback (grammar
    // stays correct with no name yet), "Jorge's" (possessive already baked
    // in) once step 1 has been filled in. recipientNameInput also updates
    // this directly so it's current even before the customer reaches this
    // step (goToStep calls this too, for the same reason from the other
    // direction - reaching the step after typing the name on step 1).
    function updateEmailRecipientName() {
      if (!emailRecipientNameEl) return;
      var name = recipientNameInput.value.trim();
      emailRecipientNameEl.textContent = name ? name + "'s" : 'their';
    }

    recipientNameInput.addEventListener('input', updateEmailRecipientName);

    root.querySelectorAll('.sfe-pill').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var group = btn.dataset.group;
        var value = btn.dataset.value;

        if (group === 'relationship') {
          root.querySelectorAll('[data-group="relationship"]').forEach(function (b) {
            b.classList.remove('selected');
          });
          btn.classList.add('selected');
          relationship = value;
          if (value === 'Other') {
            relationshipOtherInput.classList.add('visible');
          } else {
            relationshipOtherInput.classList.remove('visible');
            relationshipOtherInput.value = '';
          }

        } else if (group === 'occasion') {
          root.querySelectorAll('[data-group="occasion"]').forEach(function (b) {
            b.classList.remove('selected');
          });
          btn.classList.add('selected');
          occasion = value;
          if (value === 'Other') {
            occasionOtherInput.classList.add('visible');
          } else {
            occasionOtherInput.classList.remove('visible');
            occasionOtherInput.value = '';
          }
          // 2026-12-01 (Anja): Christmas no longer redirects to the
          // separate Christmas form or hides the voice question. It shows
          // the "Add Christmas sounds?" choice on the genre step instead;
          // any other occasion hides it and clears the choice.
          if (christmasSoundsBlock) christmasSoundsBlock.style.display = value === 'Christmas' ? '' : 'none';
          updateProgressLabel();
          if (value !== 'Christmas') {
            christmasSounds = null;
            root.querySelectorAll('[data-group="christmasSounds"]').forEach(function (b) {
              b.classList.remove('selected');
            });
          }

        } else if (group === 'genre') {
          root.querySelectorAll('[data-group="genre"]').forEach(function (b) {
            b.classList.remove('selected');
          });
          btn.classList.add('selected');
          genre = value;

        } else if (group === 'voice') {
          root.querySelectorAll('[data-group="voice"]').forEach(function (b) {
            b.classList.remove('selected');
          });
          btn.classList.add('selected');
          voice = value;

        } else if (group === 'christmasSounds') {
          root.querySelectorAll('[data-group="christmasSounds"]').forEach(function (b) {
            b.classList.remove('selected');
          });
          btn.classList.add('selected');
          christmasSounds = value;
        }

        updateNavState();
        saveDraft();
      });
    });

    function handleFetchError(res) {
      if (!res.ok) {
        return res.json()
          .catch(function () { return {}; })
          .then(function (data) {
            // message is the human-friendly copy (e.g. rate-limit responses);
            // error is a fallback for endpoints that only send a short code/string.
            throw new Error(data.message || data.error || ('request failed with status ' + res.status));
          });
      }
      return res.json();
    }

    // 2026-08-13: the single "Their story" field (min 100 words) was
    // replaced with several separately-labeled guided questions; the
    // backend's Order model still only has one `story` column though, so
    // this assembles all of them into one clearly labeled, sectioned block
    // of text rather than adding new DB columns. Each section header
    // doubles as a signal to the lyrics prompt about which kind of detail
    // follows (see formatStoryDetails() in src/lib/claude.ts).
    // 2026-09-19: form redesign dropped the funny-moments/special-places/
    // anything-else guided steps entirely - only qualities, memories, and
    // message remain, each still only added if it actually has content, so
    // Claude never sees an empty section with nothing under the label.
    function buildStoryText() {
      var relationshipValue = relationship === 'Other'
        ? relationshipOtherInput.value.trim()
        : relationship;

      var sections = [];
      if (relationshipValue) sections.push('Relationship: ' + relationshipValue);

      var qualities = qualitiesInput.value.trim();
      if (qualities) sections.push('Their beautiful qualities:\n' + qualities);

      var memories = memoriesInput.value.trim();
      if (memories) sections.push('Favorite memories together:\n' + memories);

      var message = messageInput.value.trim();
      if (message) sections.push('A message from the heart:\n' + message);

      // 2026-12-01: optional Christmas step, only for the Christmas occasion.
      var christmasStory = christmasStoryInput ? christmasStoryInput.value.trim() : '';
      if (occasion === 'Christmas' && christmasStory) sections.push('Their Christmas:\n' + christmasStory);

      return sections.join('\n\n');
    }

    function submitStoryForm() {
      var recipientName = recipientNameInput.value.trim();
      var yourName = yourNameInput.value.trim();
      var yourEmail = yourEmailInput.value.trim();
      var story = buildStoryText();
      var occasionValue = occasion === 'Other'
        ? occasionOtherInput.value.trim()
        : occasion;
      var variantId = root.dataset.variantId;

      errorMsg.textContent = '';
      errorMsg.classList.remove('visible');

      if (!variantId) {
        errorMsg.textContent = 'Something went wrong loading this product. Please refresh and try again.';
        errorMsg.classList.add('visible');
        return;
      }

      navBtn.disabled = true;
      backBtn.classList.remove('visible');
      fieldsWrap.querySelectorAll('.sfe-step').forEach(function (el) { el.classList.remove('active'); });
      loadingOverlay.classList.add('visible');
      stepLabel.textContent = 'Almost done';
      stepPercent.textContent = '100% Complete';
      progressFill.style.width = '100%';

      var details = ['Occasion: ' + (occasionValue || 'Just because'), 'Music style: ' + genre + ', ' + voice + ' voice'];
      var styleRef = styleReferenceInput.value.trim();
      if (styleRef) details.push('Sounds like: ' + styleRef);
      if (occasion === 'Christmas' && christmasSounds === 'on') details.push('Add Christmas sounds (sleigh bells, festive feel)');
      var fullStory = (details.join('\n') + '\n\n' + story).slice(0, 1500);

      var songRequest = {
        relationship: CM_RELATIONSHIP[relationship] || 'other',
        recipientName: recipientName,
        genre: CM_GENRE[genre] || 'pop',
        vocals: voice === 'Male' ? 'male' : voice === 'Female' ? 'female' : 'surprise',
        story: fullStory,
        contactEmail: yourEmail,
        occasion: CM_OCCASION[occasion] || 'just_because',
        mood: cmMood(relationship, occasion),
        language: 'english',
        duration: 'standard',
        returnPath: CM_FUNNEL.preview || undefined,
      };

      // A retry after a lyrics failure reuses the song already created.
      var ready = currentOrderId
        ? Promise.resolve()
        : cmApi('POST', '/api/auth/guest', { name: yourName })
          .then(function (session) {
            songToken = session.token;
            return cmApi('POST', '/api/songs', songRequest, songToken);
          })
          .then(function (song) {
            currentOrderId = song.id;
            try { localStorage.setItem(CM_TOKEN_PREFIX + song.id, songToken); } catch (e) {}
          });

      ready
        .then(function () { return cmApi('POST', '/api/songs/' + currentOrderId + '/lyrics', {}, songToken); })
        .then(function (lyrics) {
          currentVersion = lyrics.version;
          currentLyrics = cmFormatLyrics(lyrics.content);
          regenerationsRemaining = Math.max(0, CM_MAX_VERSIONS - lyrics.version);
          updateRegenerationsRemainingText();
          if (reviewTitleEl) reviewTitleEl.textContent = 'Review "' + lyrics.content.title + '"';
          if (lyricsDisplayEl) lyricsDisplayEl.textContent = currentLyrics;
          loadingOverlay.classList.remove('visible');
          // 2026-09-06: real bug fix - this used to be deliberately left
          // uncleared here so a visitor who left before confirming could
          // resume with everything filled in. In practice that meant: the
          // real Order row already exists at this point (this fetch is
          // what created it), but the draft still sitting in localStorage
          // survives a reload untouched (saveDraft() skips saving once on
          // this final review step, so it stays frozen one step short of
          // the "already at the end" guard in readSavedDraft()). Reopening
          // the page silently restores the exact same answers with no
          // indication an order already exists, and clicking through
          // submits /api/lyrics again - a second, real, near-identical
          // order. Clearing here, the moment an order genuinely exists,
          // closes that gap. The tradeoff (a visitor who reloads before
          // confirming now starts a fresh draft instead of resuming this
          // one) is accepted - a real duplicate order is worse.
          clearDraft();
          goToStep(TOTAL_STEPS);
        })
        .catch(function (err) {
          console.error('song creation failed', err);
          loadingOverlay.classList.remove('visible');
          goToStep(STORY_STEP);
          errorMsg.textContent = err.message || 'Something went wrong. Please try again.';
          errorMsg.classList.add('visible');
          navBtn.disabled = false;
        });
    }

    // 2026-08-13: same spinner overlay used while /api/lyrics drafts the
    // song (see submitStoryForm above) is reused here for the confirm
    // step's own wait (/api/lyrics/confirm, then the redirect to the
    // preview page). Previously this just disabled the button and
    // changed its label, which read as a stall on a step that already had
    // nothing else visible for a customer to watch. On success the page
    // navigates away, so there's nothing to hide back to; on failure this
    // restores the review step and its own error box, same as before.
    function submitLyricsConfirm() {
      errorMsg.textContent = '';
      errorMsg.classList.remove('visible');

      navBtn.disabled = true;
      backBtn.classList.remove('visible');
      fieldsWrap.querySelectorAll('.sfe-step').forEach(function (el) { el.classList.remove('active'); });
      loadingTitleEl.textContent = 'Starting your song…';
      loadingSubEl.textContent = 'Just a moment while we set everything up.';
      loadingOverlay.classList.add('visible');

      cmApi('POST', '/api/songs/' + currentOrderId + '/generate', {}, songToken)
        .then(function (data) {
          // Real bug, found live: this redirect never cleared the draft,
          // so a visitor who successfully reached their real preview page
          // could still have a stale, disconnected draft resurrect next
          // time they came back to this form - the draft system has no
          // concept of "this became a real finished order", only form
          // answers. Belt-and-suspenders with the same clearDraft() call
          // in submitStoryForm's success handler above.
          clearDraft();
          window.location.href =
            (CM_FUNNEL.preview || '/') + '?songOrderId=' + encodeURIComponent(data.id);
        })
        .catch(function (err) {
          console.error('lyrics confirm failed', err);
          loadingOverlay.classList.remove('visible');
          loadingTitleEl.textContent = DEFAULT_LOADING_TITLE;
          loadingSubEl.textContent = DEFAULT_LOADING_SUB;
          goToStep(TOTAL_STEPS);
          errorMsg.textContent = err.message || 'Something went wrong. Please try again.';
          errorMsg.classList.add('visible');
          navBtn.disabled = false;
          navBtnText.textContent = 'Looks good, continue →';
        });
    }

    function updateFixBtnState() {
      if (!fixBtn || !correctionInput) return;
      fixBtn.disabled = correctionInput.value.trim().length === 0 || regenerationsRemaining <= 0;
    }

    function updateRegenerationsRemainingText() {
      if (!regenerationsRemainingEl) return;
      if (regenerationsRemaining <= 0) {
        regenerationsRemainingEl.textContent = "You've used all available corrections for this order.";
      } else {
        regenerationsRemainingEl.textContent =
          regenerationsRemaining + ' correction' + (regenerationsRemaining === 1 ? '' : 's') + ' remaining.';
      }
    }

    if (correctionInput) {
      correctionInput.addEventListener('input', updateFixBtnState);
    }

    if (fixBtn) {
      fixBtn.addEventListener('click', function () {
        var correctionNotes = correctionInput.value.trim();
        if (!correctionNotes) return;

        errorMsg.textContent = '';
        errorMsg.classList.remove('visible');

        fixBtn.disabled = true;
        navBtn.disabled = true;
        fixBtn.textContent = 'Fixing…';
        if (fixSuccessEl) fixSuccessEl.classList.remove('visible');
        if (lyricsFixingOverlay) lyricsFixingOverlay.classList.add('visible');

        cmApi('POST', '/api/songs/' + currentOrderId + '/lyrics', { note: correctionNotes.slice(0, 500) }, songToken)
          .then(function (data) {
            currentVersion = data.version;
            currentLyrics = cmFormatLyrics(data.content);
            if (lyricsDisplayEl) lyricsDisplayEl.textContent = currentLyrics;
            if (reviewTitleEl) reviewTitleEl.textContent = 'Review "' + data.content.title + '"';
            regenerationsRemaining = Math.max(0, CM_MAX_VERSIONS - data.version);
            correctionInput.value = '';
            updateRegenerationsRemainingText();

            // Visible confirmation that the fix actually landed: a brief
            // green highlight on the lyrics box itself (fades via the
            // box's own CSS transition) plus a "Updated" note by the
            // button - a text-only button-label change was easy to miss
            // since the click already happened and attention moves on.
            if (lyricsDisplayEl) {
              lyricsDisplayEl.classList.add('sfe-just-updated');
              setTimeout(function () {
                lyricsDisplayEl.classList.remove('sfe-just-updated');
              }, 1500);
            }
            if (fixSuccessEl) {
              fixSuccessEl.classList.add('visible');
              setTimeout(function () {
                fixSuccessEl.classList.remove('visible');
              }, 3000);
            }
          })
          .catch(function (err) {
            console.error('lyrics correction failed', err);
            errorMsg.textContent = err.message || 'Something went wrong. Please try again.';
            errorMsg.classList.add('visible');
          })
          .then(function () {
            fixBtn.textContent = 'Fix this';
            if (lyricsFixingOverlay) lyricsFixingOverlay.classList.remove('visible');
            updateFixBtnState();
            updateNavState();
          });
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (!isStepValid(currentStep)) return;

      if (currentStep !== TOTAL_STEPS) trackStepAnswered(currentStep);

      if (currentStep === STORY_STEP) {
        // The visitor has given their name and email: a lead, as on the other Adstia funnels.
        if (cmt() && !leadSubmitSent) { leadSubmitSent = true; cmt()('lead_submit', {}); }
        submitStoryForm();
        return;
      }

      if (currentStep === TOTAL_STEPS) {
        submitLyricsConfirm();
        return;
      }

      // 2026-12-01 (Anja): the old Christmas redirect to the separate
      // Christmas form is gone; Next walks stepOrder() ('xmas' for Christmas).
      var nextIdx = stepIndex(currentStep) + 1;
      goToStep(stepOrder()[nextIdx]);
    });

    // 2026-08-28: resume a saved draft if one exists (see saveDraft/
    // applyDraft above), otherwise start fresh exactly as before.
    var savedDraft = readSavedDraft();
    if (savedDraft) {
      applyDraft(savedDraft);
      // 2026-12-01: a saved 'xmas' step only resumes there while the
      // occasion is still Christmas, otherwise step 6.
      var resumeStep = savedDraft.step || 1;
      if (resumeStep === 'xmas' && occasion !== 'Christmas') resumeStep = 6;
      if (stepIndex(resumeStep) === -1) resumeStep = 1;
      goToStep(resumeStep);
    } else {
      goToStep(1);
    }

    // 2026-12-01 (Anja): ?occasion=Christmas preselects the Christmas
    // occasion pill (stays on step 1) unless a saved draft already has an
    // occasion.
    try {
      var occasionParam = new URLSearchParams(window.location.search).get('occasion');
      // Cherished Melodies: any occasion pill (case-insensitive) can be
      // preselected from the occasion cards; anything else picks "Other"
      // and fills in its text box.
      if (occasionParam && !(savedDraft && savedDraft.occasion)) {
        var wanted = occasionParam.trim().toLowerCase();
        var match = null;
        root.querySelectorAll('.sfe-pill[data-group="occasion"]').forEach(function (pill) {
          if ((pill.getAttribute('data-value') || '').toLowerCase() === wanted) match = pill.getAttribute('data-value');
        });
        if (match) {
          clickPillIfExists('occasion', match);
        } else {
          clickPillIfExists('occasion', 'Other');
          if (occasionOtherInput) {
            occasionOtherInput.value = occasionParam.trim();
            occasionOtherInput.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }
      }
    } catch (err) {
      console.error('occasion param failed', err);
    }
  })();
