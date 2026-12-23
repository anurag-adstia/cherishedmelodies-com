/* Song preview page (songtoremember.co waiting-preview section). Calls /api/preview/* and /api/checkout/create on this site. */

    // CHRISTMAS LOOK START 2026-11-17
    // Christmas look (CSS between the CHRISTMAS LOOK markers in the style
    // block above). Sits right after the root's opening tag so the class
    // is on before the rest of the page renders, no flash of the normal
    // look. Only ever turns the look ON: from ?christmas=1 at load, or when
    // a status response has a non-empty christmasSound (via
    // root.stmChristmas(data), called from the one CHRISTMAS hook line in
    // the main script). Normal orders never get the class.
    // 2026-11-18 light restyle: injects the same decorations as the
    // approved landing page, calmer: 24 six armed snowflakes (16 on
    // phones, hidden by CSS), one soft tree (desktop only, CSS), and four
    // hanging baubles near the left/right edges (two on phones, CSS). The
    // Playfair Display heading font is loaded here, only when the Christmas
    // look turns on, so normal orders never download it.
    (function () {
      var root = document.getElementById('SongWaitingPreview-template--30352217506166__waiting-preview');
      if (!root) return;
      var ids = 'SwpXmas-template--30352217506166__waiting-preview';
      function loadFont() {
        try {
          if (document.getElementById('stm-xmas-font')) return;
          var link = document.createElement('link');
          link.id = 'stm-xmas-font';
          link.rel = 'stylesheet';
          link.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,700&display=swap';
          (document.head || document.documentElement).appendChild(link);
        } catch (e) {}
      }
      function use(name, w, h) {
        return '<use href="#' + ids + '-' + name + '" width="' + w + '" height="' + h + '"></use>';
      }
      function defsHtml() {
        var arm = 'M12 12V2.5M12 6.5L9.4 4.3M12 6.5l2.6-2.2M12 9.6l-1.8-1.5M12 9.6l1.8-1.5';
        var arms = '';
        for (var a = 0; a < 6; a++) {
          arms += '<path' + (a ? ' transform="rotate(' + (a * 60) + ' 12 12)"' : '') + ' d="' + arm + '"/>';
        }
        return '<svg class="swp-xmas-defs" width="0" height="0" focusable="false" aria-hidden="true"><defs>' +
          '<symbol id="' + ids + '-flake" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + arms + '</g></symbol>' +
          '<symbol id="' + ids + '-tree" viewBox="0 0 200 260">' +
            '<g opacity="0.17"><rect x="90" y="206" width="20" height="36" rx="2" fill="#5b3a29"/><path d="M100 96L182 204Q100 222 18 204Z" fill="#1f6b45"/><path d="M100 60L160 144Q100 158 40 144Z" fill="#2f7d55"/><path d="M100 28L138 90Q100 101 62 90Z" fill="#1f6b45"/></g>' +
            '<g fill="none" stroke="#e2b04a" stroke-width="2.5" stroke-linecap="round" opacity="0.3"><path d="M62 120Q100 136 140 116"/><path d="M44 180Q100 200 158 174"/></g>' +
            '<g opacity="0.32"><circle cx="92" cy="80" r="4" fill="#e2b04a"/><circle cx="80" cy="132" r="4.5" fill="#c1121f"/><circle cx="120" cy="140" r="4" fill="#e2b04a"/><circle cx="100" cy="168" r="4.5" fill="#c1121f"/><circle cx="68" cy="194" r="4.5" fill="#e2b04a"/><circle cx="134" cy="194" r="4.5" fill="#c1121f"/></g>' +
            '<path opacity="0.55" fill="#e2b04a" d="M100 8L103.53 17.15L113.31 17.67L105.71 23.85L108.23 33.33L100 28L91.77 33.33L94.29 23.85L86.69 17.67L96.47 17.15Z"/>' +
          '</symbol>' +
          '<symbol id="' + ids + '-bow" viewBox="0 0 64 48">' +
            '<path fill="#a50f1c" d="M29.5 22 19 43l5-1.5 2.5 4.5L34 23z"/><path fill="#a50f1c" d="M34.5 22 45 43l-5-1.5-2.5 4.5L30 23z"/>' +
            '<path fill="#c1121f" d="M32 20C25 9 12 4 7 9c-4 4-3 12 3 15 6 3 15 0 22-4z"/><path fill="#c1121f" d="M32 20c7-11 20-16 25-11 4 4 3 12-3 15-6 3-15 0-22-4z"/>' +
            '<path fill="#7a0b16" opacity=".3" d="M32 20c-6-6-14-9-18-7-2 2-1 6 2 8 4 2 10 1 16-1z"/><path fill="#7a0b16" opacity=".3" d="M32 20c6-6 14-9 18-7 2 2 1 6-2 8-4 2-10 1-16-1z"/>' +
            '<path fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.2" stroke-linecap="round" d="M12 11c4-2 10 0 14 4M52 11c-4-2-10 0-14 4"/><rect x="28" y="15.5" width="8" height="9" rx="3" fill="#8c1121"/>' +
          '</symbol>' +
          '<symbol id="' + ids + '-bauble" viewBox="0 0 40 48">' +
            '<rect x="15" y="2" width="10" height="8" rx="2" fill="#c9a24e"/><circle cx="20" cy="28" r="18" fill="currentColor"/>' +
            '<path d="M2.6 24Q20 31 37.4 24" fill="none" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.5"/>' +
            '<ellipse cx="13" cy="21" rx="4.5" ry="7" transform="rotate(32 13 21)" fill="#ffffff" opacity="0.38"/><circle cx="11" cy="31" r="1.6" fill="#ffffff" opacity="0.3"/>' +
          '</symbol>' +
          '<symbol id="' + ids + '-star" viewBox="86.5 7.5 27 27"><path fill="currentColor" d="M100 8L103.53 17.15L113.31 17.67L105.71 23.85L108.23 33.33L100 28L91.77 33.33L94.29 23.85L86.69 17.67L96.47 17.15Z"/></symbol>' +
          '<symbol id="' + ids + '-mtree" viewBox="0 0 200 260">' +
            '<rect x="90" y="206" width="20" height="36" rx="2" fill="#5b3a29"/><path d="M100 96L182 204Q100 222 18 204Z" fill="#1f6b45"/><path d="M100 60L160 144Q100 158 40 144Z" fill="#2f7d55"/><path d="M100 28L138 90Q100 101 62 90Z" fill="#1f6b45"/>' +
            '<g fill="none" stroke="#e2b04a" stroke-width="3" stroke-linecap="round"><path d="M62 120Q100 136 140 116"/><path d="M44 180Q100 200 158 174"/></g>' +
            '<circle cx="92" cy="80" r="5" fill="#e2b04a"/><circle cx="80" cy="132" r="6" fill="#c1121f"/><circle cx="120" cy="140" r="5" fill="#e2b04a"/><circle cx="100" cy="168" r="6" fill="#c1121f"/><circle cx="68" cy="194" r="6" fill="#e2b04a"/><circle cx="134" cy="194" r="6" fill="#c1121f"/>' +
            '<path fill="#e2b04a" d="M100 8L103.53 17.15L113.31 17.67L105.71 23.85L108.23 33.33L100 28L91.77 33.33L94.29 23.85L86.69 17.67L96.47 17.15Z"/>' +
          '</symbol>' +
        '</defs></svg>';
      }
      function snowHtml() {
        var html = defsHtml() +
          '<svg class="swp-xmas-tree" viewBox="0 0 200 260" focusable="false" aria-hidden="true">' + use('tree', 200, 260) + '</svg>' +
          // Phones only (CSS): two small trees peeking in from the bottom corners, cropped viewBox.
          '<svg class="swp-xmas-mtree swp-xmas-mtree--left" viewBox="55 4 145 244" focusable="false" aria-hidden="true">' + use('mtree', 200, 260) + '</svg>' +
          '<svg class="swp-xmas-mtree swp-xmas-mtree--right" viewBox="0 4 145 244" focusable="false" aria-hidden="true">' + use('mtree', 200, 260) + '</svg>' +
          '<div class="swp-xmas-flakes">';
        for (var i = 1; i <= 24; i++) {
          var size = ((i * 7) % 6) * 2 + 8;
          html += '<span class="swp-xmas-flake' + (i % 4 === 0 ? ' swp-xmas-flake--rose' : '') + '" style="' +
            'left:' + ((i * 37) % 100) + '%;' +
            'width:' + size + 'px;height:' + size + 'px;' +
            'opacity:' + (((i * 11) % 8) * 5 + 35) / 100 + ';' +
            'animation-duration:' + ((i * 13) % 15 + 18) + 's;' +
            'animation-delay:-' + ((i * 7) % 29) + 's;' +
            '--swp-xmas-flake-y:' + ((i * 29) % 100) + 'vh;">' +
            '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">' + use('flake', 24, 24) + '</svg></span>';
        }
        return html + '</div>';
      }
      function orn(side, color, inner, bow, x, len, size, dur, delay) {
        return '<span class="swp-xmas-orn swp-xmas-orn--' + side + ' swp-xmas-orn--' + color + (inner ? ' swp-xmas-orn--inner' : '') + '" style="' +
          '--x:' + x + ';--len:' + len + 'px;--size:' + size + 'px;--dur:' + dur + 's;--delay:-' + delay + 's;">' +
          '<span class="swp-xmas-orn-string"></span>' +
          (bow ? '<svg class="swp-xmas-orn-bow" viewBox="0 0 64 48" focusable="false">' + use('bow', 64, 48) + '</svg>' : '') +
          '<svg class="swp-xmas-bauble" viewBox="0 0 40 48" focusable="false">' + use('bauble', 40, 48) + '</svg></span>';
      }
      // Phones only (CSS): the ornament row across the top, 7 baubles and 2 stars.
      function mrowHtml() {
        var items = [
          ['red', 5, 26, 18, 5.5, 1], ['gold', 16, 12, 14, 6.5, 3], ['green', 28, 36, 20, 6, 2],
          ['star', 39, 18, 10, 7, 4], ['red', 50, 20, 22, 6.8, 0.5], ['star', 61, 32, 9, 6.2, 2.5],
          ['gold', 72, 40, 16, 7.2, 1.5], ['green', 84, 16, 18, 5.8, 3.5], ['red', 95, 30, 15, 6.6, 2]
        ];
        var html = '';
        for (var k = 0; k < items.length; k++) {
          var it = items[k];
          var star = it[0] === 'star';
          html += '<span class="swp-xmas-mrow-orn' + (star ? '' : ' swp-xmas-mrow-orn--' + it[0]) + '" style="' +
            '--x:' + it[1] + '%;--len:' + it[2] + 'px;--size:' + it[3] + 'px;--dur:' + it[4] + 's;--delay:-' + it[5] + 's;">' +
            '<span class="swp-xmas-mrow-string"></span>' +
            (star
              ? '<svg class="swp-xmas-mrow-star" viewBox="0 0 27 27" focusable="false">' + use('star', 27, 27) + '</svg>'
              : '<svg class="swp-xmas-mrow-bauble" viewBox="0 0 40 48" focusable="false">' + use('bauble', 40, 48) + '</svg>') +
            '</span>';
        }
        return html;
      }
      // The row goes right before .swp-container. When the look turns on
      // from ?christmas=1 the container is not parsed yet, so it waits.
      function placeRow(row) {
        var container = root.querySelector('.swp-container');
        if (!container || !container.parentNode) return false;
        container.parentNode.insertBefore(row, container);
        return true;
      }
      function turnOn() {
        if (root.classList.contains('is-christmas')) return;
        root.classList.add('is-christmas');
        loadFont();
        try {
          var snow = document.createElement('div');
          snow.className = 'swp-xmas-snow';
          snow.setAttribute('aria-hidden', 'true');
          snow.innerHTML = snowHtml();
          var top = document.createElement('div');
          top.className = 'swp-xmas-top';
          top.setAttribute('aria-hidden', 'true');
          top.innerHTML =
            orn('l', 'red', false, true, '2.5%', 96, 28, 6, 1) +
            orn('l', 'gold', true, false, '7%', 44, 20, 5.5, 3) +
            orn('r', 'green', true, false, '7%', 58, 20, 6.5, 4) +
            orn('r', 'red', false, true, '2.5%', 108, 26, 7, 2);
          // First in tree order, so the (positioned) content after them paints on top.
          root.insertBefore(top, root.firstChild);
          root.insertBefore(snow, root.firstChild);
          var row = document.createElement('div');
          row.className = 'swp-xmas-mrow';
          row.setAttribute('aria-hidden', 'true');
          row.innerHTML = mrowHtml();
          if (!placeRow(row)) {
            document.addEventListener('DOMContentLoaded', function () {
              try { placeRow(row); } catch (e2) {}
            });
          }
        } catch (e) {}
      }
      root.stmChristmas = function (data) {
        if (data && typeof data.christmasSound === 'string' && data.christmasSound.trim()) turnOn();
      };
      try {
        if (new URLSearchParams(window.location.search).get('christmas') === '1') turnOn();
      } catch (e) {}
    })();
    // CHRISTMAS LOOK END
  
;

  (function () {
    var root = document.getElementById('SongWaitingPreview-template--30352217506166__waiting-preview');
    if (!root) return;

    // 2026-08-23: was a flat 4s interval for the entire wait - at scale this
    // was ~80% of all API calls the whole product makes (see the Vercel cost
    // analysis this was cut from). The waiting video/countdown below already
    // gates the reveal at a minimum of WAITING_DURATION_MS regardless of how
    // fast polling discovers the song is ready (see "Gate on both" above), so
    // polling faster than that gate can never reveal the song any sooner,
    // it was pure waste. Real generation typically finishes around 190-200s
    // (measured across real orders), so the first check waits past that
    // entirely; POLL_INTERVAL_SLOW_MS then covers the slower tail. The
    // *first* poll() call below still fires immediately on page load, that
    // one-time call is what makes a reload/already-ready page load correctly
    // (see isFirstPoll), it's the recurring interval this change targets.
    var POLL_DELAY_BEFORE_SLOW_MS = 4 * 60 * 1000;
    // 2026-08-30: was 15s, cut to 5s per explicit request. The waiting
    // video finishes at 5:06 (306s), 66s into this slow window (which
    // starts at 4:00/240s) - at 15s that's only ~4-5 checks landing before
    // the video ends, worst case up to 15s of live-but-undetected readiness
    // right as the countdown finishes (banner shows, content doesn't catch
    // up for a few more seconds). At 5s, up to ~13 checks land in that same
    // window, so the moment the video ends the last poll is at most 5s
    // stale instead of 15s - the goal is the song is already confirmed
    // ready by the time the countdown finishes, not discovered a poll or
    // two after. See the 2026-08-30 cost note in memory for the real
    // request-volume math this tradeoff was measured against before
    // shipping (not just "it's cheap").
    var POLL_INTERVAL_SLOW_MS = 5 * 1000;
    // 2026-09-11: added because a real generation failure occurring before
    // the 4-minute POLL_DELAY_BEFORE_SLOW_MS mark went completely
    // undetected by this tab until that mark, since scheduleNextPoll used
    // to wait the full remaining time until then no matter what. A failure
    // isn't tied to how long a normal song takes, it can happen at any
    // point, so someone whose song failed at, say, 30 seconds in was stuck
    // looking at a normal-looking waiting page for up to 4 minutes before
    // finding out. This adds a moderate check every 30s during that
    // otherwise-silent window specifically so a failure gets noticed
    // reasonably fast, without going back to the flat fast-polling-for-the-
    // whole-wait behavior the 2026-08-23 change below deliberately moved
    // away from (that was ~80% of this product's API calls for no benefit,
    // since the video-gated reveal can't show a real "ready" any sooner
    // regardless of how fast polling discovers it). Doesn't change when the
    // page starts checking every 5s (still the 4-minute mark), which stays
    // correctly timed against V6's real ~245-274s completion window.
    var POLL_INTERVAL_EARLY_MS = 30 * 1000;
    // 2026-08-23: was 45 minutes, cut down now that a real server-side
    // safety net exists (see /api/cron/stuck-generation, checks
    // sunoapi.org's own status directly every 5 minutes starting at the
    // 15-minute mark, independent of this or any other open tab). 20
    // minutes gives that cron a full cycle of margin past its own
    // 15-minute check before this tab gives up on its own. This was never
    // the thing that decides whether a customer eventually gets their
    // song, that's the cron and, ultimately, always email once ready,
    // this only stops one open tab from polling forever if nothing else
    // resolves it first.
    var MAX_POLL_MS = 20 * 60 * 1000;
    var pollStartedAt = null;
    var WAITING_DURATION_MS = 6 * 60 * 1000;
    var WAITING_PROGRESS_CAP = 90;

    var stateEls = root.querySelectorAll('.swp-state');
    var announcementEl = root.querySelector('.swp-page-announcement');
    var recipientNameEl = root.querySelector('.swp-recipient-name');
    var nameSpans = root.querySelectorAll('.swp-song-title-name, .swp-preview-ended-name, .swp-comparison-song-name, .swp-addon-title-name, .swp-second-version-title-name, .swp-cta-name');
    var audioEl = root.querySelector('.swp-audio');
    var errorEl = root.querySelector('.swp-state[data-swp-state="preview"] .swp-error-box');
    var progressFillEl = root.querySelector('.swp-progress-fill');
    var progressPercentEl = root.querySelector('.swp-progress-percent');
    var countdownEl = root.querySelector('.swp-countdown');
    var videoTimerBadgeEl = root.querySelector('.swp-video-timer');
    var progressSectionEl = root.querySelector('.swp-progress-section');
    var readyBannerEl = root.querySelector('.swp-ready-banner');
    var almostReadyBannerEl = root.querySelector('.swp-almost-ready-banner');
    var retryBannerEl = root.querySelector('.swp-retry-banner');
    var returningReadyBannerEl = root.querySelector('.swp-returning-ready-banner');
    var waitingStepsEl = root.querySelector('.swp-steps');
    var approveBtns = root.querySelectorAll('.swp-approve-btn');
    var waitingVideoEl = root.querySelector('.swp-waiting-video');
    var waitingVideoPlayPauseToggle = root.querySelector('.swp-video-playpause-toggle');
    var waitingVideoPlayIcon = root.querySelector('.swp-video-play-icon');
    var waitingVideoPauseIcon = root.querySelector('.swp-video-pause-icon');
    var waitingVideoTapToStart = root.querySelector('.swp-video-tap-to-start');

    var playerCardEl = root.querySelector('.swp-player-card');

    var feedbackBoxEl = root.querySelector('.swp-feedback-box');
    var feedbackBubblesEl = root.querySelector('.swp-feedback-bubbles');
    var feedbackTextareaEl = root.querySelector('.swp-feedback-textarea');
    var feedbackSubmitEl = root.querySelector('.swp-feedback-submit');
    var feedbackErrorEl = root.querySelector('.swp-feedback-error');
    var introMainBubbleEl = root.querySelector('.swp-feedback-intro-main');
    var introSubBubbleEl = root.querySelector('.swp-feedback-intro-sub');

    // Maya box v2 (auto-regenerate) - inert unless this setting is on; see
    // the "Maya Box v2" plan this was built from, 2026-10-06. The prior,
    // simpler feedback-box logic (capture + email, no automation) is
    // archived to ClickUp and still runs unchanged below whenever this is
    // off, or once the one attempt has been used.
    var regenBoxEnabled = true;
    var showEmailOptionWhenExhausted = false;
    var confirmGateEl = root.querySelector('.swp-feedback-confirm-gate');
    // 2026-11-19 (Anja): on a Christmas song the genre, instruments and tempo
    // can't change (the backend keeps the Christmas sound). When the message
    // asks for any of those, the confirm step says so before they apply.
    var confirmTextEl = root.querySelector('.swp-feedback-confirm-text');
    var DEFAULT_CONFIRM_TEXT = confirmTextEl ? confirmTextEl.textContent : '';
    var CHRISTMAS_CONFIRM_TEXT = "I can change the lyrics, names and the singer for you. The genre stays the same, because your Christmas song keeps the Christmas sound you picked, so the new version will have the same sound. Is that everything you'd like changed, or is there more? You only have one regeneration for this song, so it's best to list everything before we produce the new version.";
    var CHRISTMAS_MUSIC_WORDS = /\b(genre|genres|style|r ?& ?b|rnb|hip ?hop|rap|rock|pop|jazz|jazzy|swing|country|gospel|reggae|edm|metal|punk|blues|soul|folk|ballad|acoustic|disco|dance|techno|latin|salsa|opera|classical|orchestra|orchestral|tempo|faster|slower|upbeat|instrument|instruments|guitar|piano|drum|drums|sax|saxophone|violin|banjo)\b/i;
    var addDetailBtn = root.querySelector('.swp-feedback-add-detail-btn');
    var produceBtn = root.querySelector('.swp-feedback-produce-btn');
    var undoBtn = root.querySelector('.swp-feedback-undo-btn');
    var feedbackComposeEl = root.querySelector('.swp-feedback-compose');
    var feedbackContentEl = root.querySelector('.swp-feedback-content');
    var loadingStateEl = root.querySelector('.swp-feedback-loading-state');
    var doneStateEl = root.querySelector('.swp-feedback-done-state');
    var doneTextEl = root.querySelector('.swp-feedback-done-main');

    // Preview player elements
    var playBtn = root.querySelector('.swp-play-btn');
    var playIconPlay = root.querySelector('.swp-icon-play');
    var playIconPause = root.querySelector('.swp-icon-pause');
    var playStatusLabel = root.querySelector('.swp-play-status-label');
    var waveformEl = root.querySelector('.swp-waveform');
    var timeCurrentEl = root.querySelector('.swp-time-current');
    var timeTotalEl = root.querySelector('.swp-time-total');
    var previewEndedBox = root.querySelector('.swp-preview-ended-box');
    var tierInputs = root.querySelectorAll('input[name="swp-delivery-tier-template--30352217506166__waiting-preview"]');
    var addonCheckbox = root.querySelector('.swp-addon-checkbox');
    var secondVersionCheckbox = root.querySelector('.swp-second-version-checkbox');
    var secondVersionGenrePicker = root.querySelector('.swp-second-version-genre-picker');
    var secondVersionGenrePills = root.querySelectorAll('.swp-second-version-genre-pill');
    var selectedSecondVersionGenre = null;
    if (secondVersionCheckbox && secondVersionGenrePicker) {
      secondVersionCheckbox.addEventListener('change', function () {
        secondVersionGenrePicker.hidden = !secondVersionCheckbox.checked;
      });
    }
    secondVersionGenrePills.forEach(function (pill) {
      pill.addEventListener('click', function (e) {
        // Pills sit inside the same <label> as the second-version checkbox
        // (one box, not two, per request) - without this, clicking a pill
        // would also toggle that checkbox via the label's native behavior.
        e.preventDefault();
        secondVersionGenrePills.forEach(function (p) { p.classList.remove('is-selected'); });
        pill.classList.add('is-selected');
        selectedSecondVersionGenre = pill.getAttribute('data-genre');
      });
    });
    var stickyBar = root.querySelector('.swp-sticky-bar');
    var deliveryHeadingEl = root.querySelector('.swp-delivery-heading');
    var backToOfferBtn = root.querySelector('.swp-back-to-offer-btn');
    if (backToOfferBtn && deliveryHeadingEl) {
      backToOfferBtn.addEventListener('click', function () {
        deliveryHeadingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    var pollTimer = null;
    var progressTickTimer = null;
    var cachedGeneratingStartedAt = null;
    var orderId = new URLSearchParams(window.location.search).get('songOrderId');

    // 2026-09-08: real bug fix - this used to gate the reveal on BOTH the
    // server saying the song is done AND a countdown timer reaching 0:00,
    // meaning a customer whose song finished generating well before the
    // video ended still had to wait for the video, and worse, the "ready"
    // banner below was shown unconditionally the moment the video timer
    // finished even if the song genuinely wasn't ready yet - a real
    // customer-losing bug in live session recordings (banner says ready,
    // nothing appears below it, sometimes for a full extra video-length).
    // Per explicit instruction: the song now reveals the instant songReady
    // flips true, independent of the video's playback/timer state
    // entirely. timerFinished still exists (used by tickVideoTimer to know
    // when the video's own countdown is done, for its own UI/cleanup and
    // for the new "almost ready" fallback below), it just no longer gates
    // the actual reveal. previewRevealed is new: with the gate removed,
    // multiple poll ticks or a poll landing the same moment the video
    // timer finishes could otherwise call revealPreviewBelowWaiting() more
    // than once, this makes that a no-op past the first real call.
    // The countdown itself still runs on a real setInterval clock (video
    // duration as the total, started on 'loadedmetadata') rather than the
    // video's own currentTime, so pausing can never stall it - background
    // in project_waiting_video_timer_decoupled.md in memory.
    var songReady = false;
    var timerFinished = false;
    var previewRevealed = false;
    var pendingServerState = null;
    var videoTimerStartedAt = null;
    var videoTimerInterval = null;
    // 2026-08-17: reloading the preview page always replayed the full
    // waiting video before revealing the preview, even when the song was
    // already ready before the page ever loaded (e.g. a visitor closing
    // and reopening their preview link the next day) - the video-timer
    // gate below exists to build suspense for someone actually watching
    // their song finish live, not to force a multi-minute replay on every
    // page load. isFirstPoll distinguishes those two cases: the video
    // gate only applies if the song was still generating when this page
    // load's very first status check ran.
    var isFirstPoll = true;

    // Preview playback: plays the first 90s of the actual song at full
    // volume, then stops completely. 2026-09-05: removed the "buy now"
    // voiceover that used to duck in at this point entirely, per explicit
    // request - no replacement audio, the song just ends here. 2026-09-21:
    // raised from 60 to 90 per explicit request; the backend's stored
    // preview file duration was bumped alongside this (see
    // lib/sunoProcessing.ts) so there's still real audio to play up to the
    // new cutoff.
    var PREVIEW_END_SECONDS = 90;
    // 2026-09-05: real bug fix - playback has always stopped at
    // PREVIEW_END_SECONDS, but the displayed total time and the waveform's
    // scrubbing math both used the real underlying file duration (the
    // stored preview file is ~72s, see lib/sunoProcessing.ts), so the
    // timeline showed a duration longer than what's actually playable and
    // clicking near the end of the waveform tried to seek past the point
    // playback ever reaches. Set once the file's real duration is known
    // (see 'loadedmetadata' below), capped to PREVIEW_END_SECONDS, and used
    // everywhere the timeline is displayed or scrubbed.
    var previewDisplayDuration = 0;
    var hasStartedPlaying = false;

    function formatTime(seconds) {
      if (!isFinite(seconds) || seconds < 0) return '0:00';
      var m = Math.floor(seconds / 60);
      var s = Math.floor(seconds % 60);
      return m + ':' + (s < 10 ? '0' : '') + s;
    }

    // 2026-10-11: persistent (not timed) green state for a regenerated
    // song that hasn't been played yet in its new form - the play button
    // and the waveform both turn green. Driven by the server's own
    // previewFixUndoAvailable signal (true once a successful Maya fix
    // exists for this order, see poll() below) on every poll tick,
    // combined with a per-order localStorage flag set the moment the
    // visitor actually presses play. This is what makes it correct on a
    // fresh page load arriving after the fix already finished, and on a
    // reload, not just a live same-session transition - comparing
    // audioEl.src within one session alone has nothing to compare against
    // on a fresh load, which is why that approach never showed anything
    // outside the one narrow case a session happened to be open for the
    // whole fix.
    function fixUnplayedStorageKey() {
      return 'mayafix-unplayed-' + orderId;
    }
    function hasPlayedFixedVersion() {
      try {
        return localStorage.getItem(fixUnplayedStorageKey()) === '1';
      } catch (e) {
        return false;
      }
    }
    function applyFixUnplayedState(active) {
      if (playBtn) playBtn.classList.toggle('swp-fix-unplayed', active);
      if (waveformEl) waveformEl.classList.toggle('swp-fix-unplayed', active);
    }
    function markFixedVersionPlayed() {
      try {
        localStorage.setItem(fixUnplayedStorageKey(), '1');
      } catch (e) {}
      applyFixUnplayedState(false);
    }

    // There's no real amplitude data to visualize (no waveform analysis
    // step anywhere in the audio pipeline), this is a fixed, hand-picked
    // set of bar heights that just needs to look like a waveform, not
    // represent this specific song's actual audio.
    var WAVEFORM_HEIGHTS = [22,35,48,30,55,40,62,38,50,28,45,60,33,52,42,58,25,48,36,55,30,44,62,38,50,27,46,58,34,53,41,60,29,47,37,56,32,49,63,40,54,26,45,59,35,51,43,57,31,48];

    function buildWaveform() {
      if (!waveformEl || waveformEl.childElementCount) return;
      var frag = document.createDocumentFragment();
      WAVEFORM_HEIGHTS.forEach(function (h) {
        var bar = document.createElement('div');
        bar.className = 'swp-waveform-bar';
        bar.style.height = h + '%';
        frag.appendChild(bar);
      });
      waveformEl.appendChild(frag);
    }

    function updateWaveformProgress() {
      if (!waveformEl || !audioEl || !previewDisplayDuration) return;
      var ratio = Math.min(audioEl.currentTime / previewDisplayDuration, 1);
      var bars = waveformEl.children;
      var activeCount = Math.floor(ratio * bars.length);
      for (var i = 0; i < bars.length; i++) {
        bars[i].classList.toggle('swp-played', i < activeCount);
      }
    }

    function updatePlayUI() {
      if (!playBtn) return;
      var playing = audioEl && !audioEl.paused && !audioEl.ended;
      if (playIconPlay) playIconPlay.style.display = playing ? 'none' : 'block';
      if (playIconPause) playIconPause.style.display = playing ? 'block' : 'none';
      if (playStatusLabel) {
        if (playing) {
          playStatusLabel.textContent = '';
          playStatusLabel.classList.remove('swp-preview-ended-note');
        } else if (audioEl && audioEl.currentTime >= PREVIEW_END_SECONDS) {
          // 2026-10-11: at the true end of the preview (not just any
          // paused moment), "Tap to resume" doesn't make sense - there's
          // nothing left to resume into without buying. Checked against
          // currentTime directly, not a sticky flag, so pausing midway
          // through a later replay still correctly shows "Tap to resume".
          // innerHTML here only, fully static/hardcoded text, no user data
          // ever reaches this branch - wraps the last sentence so the
          // desktop-only CSS above can force it onto its own line.
          playStatusLabel.innerHTML = "This is a 90 second preview. Some details from your story come later in the song. <span class=\"swp-preview-ended-note-break\">Buy now and hear the full song.</span>";
          playStatusLabel.classList.add('swp-preview-ended-note');
        } else if (hasStartedPlaying) {
          playStatusLabel.textContent = 'Tap to resume';
          playStatusLabel.classList.remove('swp-preview-ended-note');
        } else {
          playStatusLabel.textContent = 'Tap to play';
          playStatusLabel.classList.remove('swp-preview-ended-note');
        }
      }
    }

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (!audioEl) return;
        if (audioEl.paused) {
          hasStartedPlaying = true;
          // 2026-09-05: per explicit request - unlimited replays of the
          // same free 60s preview, from the start each time, same cutoff
          // enforced every time. Reset BEFORE calling play() (not inside
          // the 'play' listener) so there's no brief instant where
          // playback could resume from the old position first.
          if (audioEl.currentTime >= PREVIEW_END_SECONDS) {
            audioEl.currentTime = 0;
          }
          audioEl.play().catch(function () {});
        } else {
          audioEl.pause();
        }
      });
    }

    // 2026-09-21: was tap-to-seek only (a single 'click' handler). Rebuilt
    // on Pointer Events (covers mouse AND touch in one API) so a listener
    // can also drag the position left/right, not just tap once - seekTo()
    // is shared by pointerdown (so a tap still works exactly as before)
    // and pointermove while a drag is in progress. Clamped to
    // previewDisplayDuration exactly as the old click handler was, so a
    // drag still can't scrub past the paid cutoff.
    if (waveformEl) {
      var isDraggingWaveform = false;

      function seekWaveformTo(clientX) {
        if (!audioEl || !previewDisplayDuration) return;
        var rect = waveformEl.getBoundingClientRect();
        var ratio = (clientX - rect.left) / rect.width;
        audioEl.currentTime = Math.max(0, Math.min(ratio, 1)) * previewDisplayDuration;
        updateWaveformProgress();
        if (timeCurrentEl) timeCurrentEl.textContent = formatTime(audioEl.currentTime);
      }

      waveformEl.addEventListener('pointerdown', function (e) {
        if (!audioEl || !previewDisplayDuration) return;
        isDraggingWaveform = true;
        if (waveformEl.setPointerCapture) waveformEl.setPointerCapture(e.pointerId);
        seekWaveformTo(e.clientX);
      });
      waveformEl.addEventListener('pointermove', function (e) {
        if (!isDraggingWaveform) return;
        seekWaveformTo(e.clientX);
      });
      waveformEl.addEventListener('pointerup', function () {
        isDraggingWaveform = false;
      });
      waveformEl.addEventListener('pointercancel', function () {
        isDraggingWaveform = false;
      });
    }

    // 2026-08-13: this used to also hide/show sibling sections
    // (video-slider, testimonials, featured-product, custom-columns,
    // icons-with-content) on the page, those were unconfigured
    // placeholders/duplicates now removed from page.preview.json entirely
    // (this page only renders the header-hide section and this one), so
    // there's nothing left to manage here. Kept as a one-line function
    // purely for the dataset attribute other code/CSS may still key off.
    function applyMode(mode) {
      document.documentElement.dataset.songMode = mode;
    }

    var currentState = null;
    function setState(state) {
      currentState = state;
      stateEls.forEach(function (el) {
        el.classList.toggle('active', el.dataset.swpState === state);
      });
      var mode = (state === 'preview' || state === 'already-processed' || state === 'processing-delivery') ? 'preview' : 'waiting';
      applyMode(mode);
      if (announcementEl) {
        // 2026-09-11: explicitly suppressed for processing-delivery - the
        // "Your preview is ready to listen" text doesn't apply once
        // already paid, this state has its own message below instead.
        var enabled = (state === 'processing-delivery' || state === 'loading')
          ? false
          : (mode === 'preview' ? announcementEl.dataset.previewEnable : announcementEl.dataset.waitingEnable) === 'true';
        if (enabled) {
          announcementEl.textContent = mode === 'preview' ? announcementEl.dataset.previewText : announcementEl.dataset.waitingText;
          announcementEl.style.background = mode === 'preview' ? announcementEl.dataset.previewBg : announcementEl.dataset.waitingBg;
          announcementEl.style.color = mode === 'preview' ? announcementEl.dataset.previewColor : announcementEl.dataset.waitingColor;
          announcementEl.style.display = 'block';
        } else {
          announcementEl.style.display = 'none';
        }
      }
    }

    function statusToState(status) {
      switch (status) {
        case 'PREVIEW_READY':
        // 2026-10-31: a refunded order's status never changes again, so
        // without this it fell into the 'waiting' default below forever -
        // a genuine dead end, not a temporary wait. Shown the same free
        // preview they'd get pre-purchase instead (backend only actually
        // supplies audio here if the file is still there - see
        // /api/preview/status's own comment).
        case 'REFUNDED_NOT_DELIVERED':
          return 'preview';
        case 'GENERATION_FAILED':
          return 'failed';
        case 'AWAITING_CHECKOUT':
        case 'PAID':
        case 'DELIVERED':
        case 'DELIVERY_FAILED':
          return 'already-processed';
        case 'PAID_AWAITING_DELIVERY':
        case 'DELIVERING':
          return 'processing-delivery';
        default:
          // DRAFT, LYRICS_GENERATED, GENERATING_AUDIO, REVISION_REQUESTED,
          // REVISING, REVISION_READY
          return 'waiting';
      }
    }

    function formatCountdown(remainingMs) {
      var totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
      var minutes = Math.floor(totalSeconds / 60);
      var seconds = totalSeconds % 60;
      return minutes + ':' + (seconds < 10 ? '0' : '') + seconds;
    }

    // Driven by the server's generatingStartedAt (set once, when status
    // first flips to GENERATING_AUDIO/REVISING, see /api/lyrics/confirm
    // and /api/revision) rather than a blind client-side timer, so a page
    // refresh mid-wait shows accurate remaining time instead of resetting
    // to 6:00. Caps at 90% / holds a "taking longer" message past 6
    // minutes rather than hitting 100%/0:00 while still genuinely waiting,
    // since real generation does sometimes run past that.
    function setProgressPercent(percent) {
      if (progressFillEl) progressFillEl.style.width = percent + '%';
      if (progressPercentEl) progressPercentEl.textContent = Math.round(percent) + '%';
    }

    function updateWaitingProgress(generatingStartedAt) {
      if (!progressFillEl || !countdownEl) return;

      if (!generatingStartedAt) {
        setProgressPercent(0);
        countdownEl.textContent = 'Estimated time: 6:00';
        return;
      }

      var elapsedMs = Date.now() - new Date(generatingStartedAt).getTime();
      var remainingMs = WAITING_DURATION_MS - elapsedMs;

      if (remainingMs > 0) {
        var percent = Math.min(WAITING_PROGRESS_CAP, (elapsedMs / WAITING_DURATION_MS) * 100);
        setProgressPercent(percent);
        countdownEl.textContent = 'Estimated time remaining: ' + formatCountdown(remainingMs);
      } else {
        setProgressPercent(WAITING_PROGRESS_CAP);
        countdownEl.textContent = 'Almost there, this is taking a bit longer than usual…';
      }
    }

    // The countdown/progress bar redraw is decoupled from the 4s network
    // poll below, polling on its own produces jittery, network-timing-
    // dependent visual updates. This ticks on a steady local 1s clock
    // instead, using whatever generatingStartedAt the last poll cached.
    function startProgressTicker() {
      if (progressTickTimer) return;
      progressTickTimer = setInterval(function () {
        updateWaitingProgress(cachedGeneratingStartedAt);
      }, 1000);
    }

    function stopProgressTicker() {
      if (!progressTickTimer) return;
      clearInterval(progressTickTimer);
      progressTickTimer = null;
    }

    // Wall-clock countdown for the waiting video (see the gate comment
    // above for why). TO REVERT: delete startVideoTimer/tickVideoTimer
    // below, restore a updateVideoProgress() function using
    // waitingVideoEl.currentTime the same way updateWaitingProgress()
    // above uses elapsed wall-clock time, and re-wire the video's
    // 'loadedmetadata'/'timeupdate' listeners to it (see the video
    // listener block further down).
    function startVideoTimer() {
      if (!waitingVideoEl || videoTimerInterval) return;
      var duration = waitingVideoEl.duration;
      if (!isFinite(duration) || duration <= 0) return;
      videoTimerStartedAt = Date.now();
      videoTimerInterval = setInterval(tickVideoTimer, 250);
      tickVideoTimer();
    }

    function tickVideoTimer() {
      if (!waitingVideoEl || !videoTimerStartedAt) return;
      var duration = waitingVideoEl.duration;
      if (!isFinite(duration) || duration <= 0) return;
      var elapsedMs = Date.now() - videoTimerStartedAt;
      var remainingMs = Math.max(0, duration * 1000 - elapsedMs);
      setProgressPercent(Math.min(100, (elapsedMs / (duration * 1000)) * 100));
      if (remainingMs > 0) {
        // Raw MM:SS only, no label text. This now lives on the video
        // itself (top-left corner) instead of as a text line under the
        // progress bar. countdownEl still gets the fuller sentence, for
        // the non-video fallback path only (see updateWaitingProgress).
        if (videoTimerBadgeEl) videoTimerBadgeEl.textContent = formatCountdown(remainingMs);
        return;
      }
      clearInterval(videoTimerInterval);
      videoTimerInterval = null;
      timerFinished = true;
      cleanupWaitingUiChrome();
      // 2026-09-08: the video's own countdown is genuinely done at this
      // point regardless of backend state, so this chrome always hides
      // here. What used to happen next - showing the real "ready" banner
      // unconditionally - is the bug: if songReady isn't true yet, that
      // banner was flat wrong, a customer could be looking at "your
      // preview is ready" with nothing below it for however long real
      // generation actually takes past the video's length. Now: if the
      // song genuinely is ready already (the common case, since real
      // generation is well under the video's length), let the normal
      // reveal path handle banner+content together. If not, show the
      // honest "almost ready" state instead - never claims done when it
      // isn't - and the still-running poll loop (see poll() below, this
      // was never gated on the video to begin with) replaces it with the
      // real reveal the moment the song actually is ready, no separate
      // mechanism needed.
      if (songReady) {
        maybeAdvanceFromWaiting();
      } else {
        showAlmostReadyState();
      }
    }

    // Hides the countdown badge/progress bar/step list - the "still
    // composing" chrome that no longer applies once either the video's own
    // countdown has finished (see tickVideoTimer above) or the song has
    // actually been revealed (see revealPreviewBelowWaiting below), so this
    // is called from both places. Safe to call more than once, hiding an
    // already-hidden element is a no-op.
    function cleanupWaitingUiChrome() {
      if (videoTimerBadgeEl) videoTimerBadgeEl.textContent = '';
      if (progressSectionEl) progressSectionEl.style.display = 'none';
      // .swp-steps has display:flex !important in its own stylesheet rule,
      // so a plain inline style.display can't win against it, needs the
      // !important form here too.
      if (waitingStepsEl) waitingStepsEl.style.setProperty('display', 'none', 'important');
    }

    // Honest fallback for the real minority case: the video's own
    // countdown finished but the song genuinely isn't ready yet. Never
    // claims "ready" - that's the whole point, see tickVideoTimer's
    // comment above. Superseded automatically the moment the real reveal
    // happens (revealPreviewBelowWaiting hides this), no timer of its own.
    function showAlmostReadyState() {
      if (previewRevealed) return;
      if (almostReadyBannerEl) almostReadyBannerEl.classList.add('swp-visible');
    }

    // The actual "unlock the preview" step. Failed / already-processed
    // states never wait on the video, only the happy "song is ready" path
    // does, and even then only if this order has a waiting video at all
    // (older/other instances without one advance immediately).
    // 2026-09-08: real bug fix - this used to also require timerFinished
    // (wait for the video's own countdown too, regardless of how long the
    // song had already been ready), which is exactly what let a customer
    // whose song finished early still sit through the rest of the video
    // AND meant the version of this bug where the video finished first
    // could leave a customer looking at a false "ready" banner with
    // nothing below it. Reveals the instant the server says the song is
    // ready, full stop, independent of the video entirely. TO REVERT:
    // restore `timerFinished` to the condition below.
    function maybeAdvanceFromWaiting() {
      if (pendingServerState !== 'preview') {
        if (pendingServerState) setState(pendingServerState);
        return;
      }
      if (!waitingVideoEl) {
        setState('preview');
        return;
      }
      if (songReady) {
        revealPreviewBelowWaiting();
      }
    }

    // Adds the preview state's "active" class alongside the still-active
    // waiting state instead of swapping it in via setState(), so the
    // video (and its play/pause/mute controls) stays visible and the
    // preview content simply appears underneath once it's ready. The two
    // .swp-state blocks are plain block-level siblings in DOM order
    // (waiting first, preview second, see the markup below), so having
    // both .active at once stacks them top-to-bottom with no extra CSS
    // needed. Safe to call more than once (classList.add is a no-op if
    // already present).
    // 2026-08-18: the sticky bar used to appear the instant the preview
    // became active (see the dated history below), at the exact same
    // moment as the in-flow "Your preview is ready below" banner - on
    // shorter mobile viewports the fixed sticky bar visually covered
    // that banner right as it appeared. Now gated on the visitor actually
    // having scrolled the real player card into view at least once, via
    // the same one-shot IntersectionObserver pattern already used for
    // upsellsSeen/deliveryHeadingEl below. If the player card is already
    // in the viewport the moment preview activates (short page, or the
    // visitor already scrolled down), this fires immediately - still
    // "just after they see the player," not withheld artificially.
    var stickyBarShown = false;
    function showStickyBar() {
      if (stickyBarShown || !stickyBar) return;
      stickyBarShown = true;
      stickyBar.classList.add('swp-visible');
    }
    if (playerCardEl && 'IntersectionObserver' in window) {
      var playerCardObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            showStickyBar();
            playerCardObserver.disconnect();
          }
        });
      }, { threshold: 0 });
      playerCardObserver.observe(playerCardEl);
    } else {
      // No player card on this order / no IntersectionObserver support -
      // fall back to the old immediate behavior rather than never
      // showing the bar at all.
      showStickyBar();
    }

    // 2026-09-08: with maybeAdvanceFromWaiting no longer gated on the video
    // timer, this can now be reached from more than one poll tick in quick
    // succession once songReady flips true, or from a poll landing the
    // same moment tickVideoTimer's own completion branch also calls it -
    // previewRevealed makes every call after the first a no-op, so the
    // reveal (and whatever it triggers, e.g. the "watched" GA4 milestone
    // elsewhere) only ever actually happens once.
    function revealPreviewBelowWaiting() {
      if (previewRevealed) return;
      previewRevealed = true;
      if (videoTimerInterval) {
        clearInterval(videoTimerInterval);
        videoTimerInterval = null;
      }
      cleanupWaitingUiChrome();
      if (almostReadyBannerEl) almostReadyBannerEl.classList.remove('swp-visible');
      if (readyBannerEl) readyBannerEl.classList.add('swp-visible');
      var previewEl = root.querySelector('.swp-state[data-swp-state="preview"]');
      if (previewEl) previewEl.classList.add('active');
      applyMode('preview');
      // 2026-08-14: previously showed the sticky CTA immediately here -
      // see showStickyBar()/playerCardObserver above (2026-08-18) for why
      // that changed and what it's gated on now.
    }

    // Cuts the song off completely at PREVIEW_END_SECONDS - the true end
    // of the preview. No voiceover, no replacement audio, just a stop.
    function endPreview() {
      if (!audioEl) return;
      audioEl.pause();
      if (previewEndedBox) previewEndedBox.classList.add('visible');
    }

    if (audioEl) {
      buildWaveform();

      // 2026-09-05: CRITICAL real bug fix - this used to be gated on a
      // one-time "already triggered" flag, so it only ever enforced the
      // cutoff the FIRST time playback reached PREVIEW_END_SECONDS. Once
      // that had fired once, pressing play again resumed from wherever the
      // audio was paused and played on with nothing left to stop it - up
      // to the real length of the stored preview file (~72s), well past
      // the intended 60s. This check is now unconditional: it re-enforces
      // the cutoff on every single timeupdate tick, on every play, not
      // just the first time the threshold was crossed.
      audioEl.addEventListener('timeupdate', function () {
        if (audioEl.currentTime >= PREVIEW_END_SECONDS) {
          endPreview();
        }
        if (timeCurrentEl) timeCurrentEl.textContent = formatTime(audioEl.currentTime);
        updateWaveformProgress();
      });

      // Belt-and-suspenders for the same fix: timeupdate fires periodically,
      // not instantly, so resuming playback from exactly (or past) the
      // cutoff could play a fraction of a second before the next tick
      // catches it. Checking again the instant 'play' actually fires closes
      // that gap - if playback resumes already at/past the cutoff, it's
      // paused again immediately, no window where audio is audibly playing
      // past the limit.
      audioEl.addEventListener('play', function () {
        if (audioEl.currentTime >= PREVIEW_END_SECONDS) {
          endPreview();
        }
      });

      audioEl.addEventListener('loadedmetadata', function () {
        previewDisplayDuration = Math.min(audioEl.duration, PREVIEW_END_SECONDS);
        if (timeTotalEl) timeTotalEl.textContent = formatTime(previewDisplayDuration) + ' preview';
      });

      audioEl.addEventListener('play', updatePlayUI);
      audioEl.addEventListener('pause', updatePlayUI);

      // 2026-09-06: real bug fix - scrolled to a position where the
      // waiting video and the song player are both on screen at once (the
      // preview content renders below the still-visible waiting/video
      // block, see revealPreviewBelowWaiting()), pressing play on one
      // never stopped the other, so both could end up playing at once,
      // overlapping audio. Only one of the two may ever play - starting
      // the song pauses the video here; the matching video->song
      // direction is right next to the video's own 'play' listener below.
      audioEl.addEventListener('play', function () {
        if (waitingVideoEl && !waitingVideoEl.paused) waitingVideoEl.pause();
      });

      // 2026-08-28: real gap, per request - reveal the "something you'd
      // like changed?" box only once the visitor has actually pressed play
      // at least once, not the instant the page loads. { once: true } so
      // this never re-fires on subsequent play/pause cycles.
      audioEl.addEventListener('play', function () {
        if (feedbackBoxEl) feedbackBoxEl.classList.add('swp-visible');
      }, { once: true });

      // Funnel report milestone: "Listened to the preview" - first real
      // press-play on the actual song, not just landing on the page.
      audioEl.addEventListener('play', function () {
        fireGa4Milestone('preview_played');
      }, { once: true });

      // 2026-10-11: the moment the visitor actually plays, the regenerated
      // song counts as "seen" - clears the green state and remembers that
      // for this order on this browser, so it does not come back on a
      // later reload.
      audioEl.addEventListener('play', markFixedVersionPlayed);

      // Adds a chat bubble the same way for both the visitor's own sent
      // message and Maya's reply - textContent only, never innerHTML, so
      // whatever a visitor types can never be interpreted as markup.
      function addFeedbackBubble(text, side, extraClass) {
        if (!feedbackBubblesEl) return;
        var row = document.createElement('div');
        row.className = 'swp-feedback-bubble-row ' + side;
        var bubble = document.createElement('div');
        bubble.className = 'swp-feedback-bubble ' + side + (extraClass ? ' ' + extraClass : '');
        bubble.textContent = text;
        row.appendChild(bubble);
        feedbackBubblesEl.appendChild(row);
      }

      // --- Maya box v2 state (only meaningful while regenBoxEnabled) ---
      var regenAccumulatedText = '';
      var regenFixInFlight = false;
      var regenAttemptsRemaining = 1;
      var regenExhaustedCopyApplied = false;
      // 2026-10-11: the backend's optional "note" from a successful fix
      // (e.g. a contradiction it resolved, or a detail it couldn't find)
      // - captured from the submit response, shown once the fix actually
      // finishes. Only lives for this page visit; the backend doesn't
      // persist it, so a reload after the fix already finished has no way
      // to recover it.
      var regenPendingNote = null;
      // Tracks which side of the toggle is showing, purely for the button's
      // own label - defaults to "showing the corrected version" the moment
      // a fix completes, which is the only point this matters in practice.
      var regenShowingCorrected = false;

      function regenShowConfirmGate() {
        // 2026-10-11 real bug fix: .swp-feedback-confirm-gate lives INSIDE
        // .swp-feedback-content (unlike loading/done-state, which were
        // deliberately placed as siblings specifically so they survive
        // content being hidden - see the markup's own comment). Once
        // regenShowDoneState() has run at least once, content stays
        // swp-hidden forever unless something removes it again - nothing
        // did, so a second attempt's confirm gate rendered with
        // swp-visible on itself but was still invisible because its
        // hidden parent wins. Never mattered before previewFixLimit could
        // be more than 1, since there was never a reason to reopen the
        // gate after done-state had already shown once.
        if (feedbackContentEl) feedbackContentEl.classList.remove('swp-hidden');
        if (confirmGateEl) confirmGateEl.classList.add('swp-visible');
        // Hides the type-and-send row while the gate is up so there's one
        // clear next action at a time, not three things visible at once -
        // per direct feedback that this was confusing. "Add detail" below
        // brings it back.
        if (feedbackComposeEl) feedbackComposeEl.classList.add('swp-hidden');
      }
      function regenHideConfirmGate() {
        if (confirmGateEl) confirmGateEl.classList.remove('swp-visible');
      }
      function regenShowCompose() {
        // 2026-10-29 bug fix: regenShowDoneState() (and others) call this
        // unconditionally right after a fix completes, which was
        // re-revealing the box regenApplyExhaustedCopy() had just hidden -
        // confirmed live, the box came back with the plain default
        // "Type here..." placeholder instead of staying hidden. This is the
        // one shared choke point every caller routes through, so guarding
        // here (instead of each call site) covers all of them at once.
        if (regenAttemptsRemaining <= 0 && !showEmailOptionWhenExhausted) return;
        if (feedbackComposeEl) feedbackComposeEl.classList.remove('swp-hidden');
      }
      function regenSetComposeDisabled(disabled) {
        if (feedbackTextareaEl) feedbackTextareaEl.disabled = disabled;
        if (feedbackSubmitEl) feedbackSubmitEl.disabled = disabled;
        if (addDetailBtn) addDetailBtn.disabled = disabled;
        if (produceBtn) produceBtn.disabled = disabled;
      }
      function regenSetUndoLabel() {
        if (undoBtn) undoBtn.textContent = regenShowingCorrected ? 'Go back to previous version' : 'Go back to the corrected version';
        if (doneTextEl) doneTextEl.textContent = regenShowingCorrected ? 'Your new song is ready.' : 'Showing your previous version.';
      }
      // Hides the chat entirely and shows a small, compact loading card in
      // its place - same pattern as regenShowDoneState() below, replacing
      // the conversation rather than sitting as a big overlay on top of it
      // (the original design, reworked per direct feedback that it felt
      // too large and kept the whole chat visible underneath).
      function regenShowLoading() {
        if (feedbackContentEl) feedbackContentEl.classList.add('swp-hidden');
        // Real bug found via direct testing: compose (textarea + Send)
        // lives OUTSIDE .swp-feedback-content on purpose (see its own
        // comment), so hiding content alone left it sitting there visible
        // the whole time - just disabled/grayed, not gone - which read as
        // the loading card overlaying a still-present textbox rather than
        // cleanly replacing the whole chat. Hide it here too.
        if (feedbackComposeEl) feedbackComposeEl.classList.add('swp-hidden');
        if (loadingStateEl) loadingStateEl.classList.add('swp-visible');
        // Hiding content+compose collapses the box's height a lot (the
        // chat conversation + confirm-gate + textarea were much taller
        // than this one small card) - everything below on the page (the
        // discount banner, pricing options, etc) shifts up to fill that
        // gap. The visitor's scroll position doesn't move with it, so they
        // end up looking at whatever used to be further down the page,
        // while the loading card - now much higher up, where the chat used
        // to start - sits above their viewport, effectively invisible.
        // A single requestAnimationFrame wasn't a long enough pause for the
        // layout to actually finish settling before measuring it (still
        // calculating against the pre-hide geometry in practice) - a real
        // short delay is more reliable than chasing exact frame timing.
        // scrollIntoView with 'center' is also simpler and more robust than
        // computing an exact pixel target by hand: the browser does the
        // positioning math itself, every time.
        setTimeout(function () {
          if (!loadingStateEl) return;
          loadingStateEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
      }
      function regenHideLoading() {
        if (loadingStateEl) loadingStateEl.classList.remove('swp-visible');
        if (feedbackContentEl) feedbackContentEl.classList.remove('swp-hidden');
        // 2026-10-30 bug fix: this used to unconditionally remove
        // 'swp-hidden' from feedbackComposeEl directly, bypassing
        // regenShowCompose()'s own exhausted-attempts guard entirely -
        // confirmed live, the compose box reappeared right after a
        // successful fix finished (poll's "fix just completed" branch
        // calls regenApplyExhaustedCopy() to hide it, then calls this
        // function moments later in the SAME tick, which immediately
        // un-hid it again). Routing through regenShowCompose() means this
        // inherits the same guard instead of duplicating (and silently
        // bypassing) it - exact same class of bug as the 2026-10-29 fix to
        // regenShowDoneState(), just a different caller this time.
        regenShowCompose();
      }
      // Replaces the whole conversation with just the clean result + toggle
      // button, per direct feedback: once there's a finished result, the
      // prior back-and-forth shouldn't still be sitting there.
      function regenShowDoneState() {
        if (feedbackContentEl) feedbackContentEl.classList.add('swp-hidden');
        if (doneStateEl) doneStateEl.classList.add('swp-visible');
        // Compose lives outside .swp-feedback-content precisely so it
        // survives this - per explicit instruction, there must always be a
        // way to reach Maya for anything else, even once the one
        // regeneration is used. It may have been hidden by the confirm-gate
        // dance right before this; make sure it's back.
        regenShowCompose();
      }
      // Once the one attempt is used: per explicit instruction (2026-10-29)
      // the compose box no longer re-offers itself as a generic "email us"
      // channel - the "Go back to previous version" undo button (a
      // completely separate element, see .swp-feedback-done-state above)
      // is unaffected and keeps working either way. Gated behind
      // showEmailOptionWhenExhausted (theme setting, default off now) so
      // the old "Question? Send us an email" behavior can be turned back
      // on later with no code change if ever needed again. Called once,
      // the first time a poll confirms zero attempts remain (covers both
      // using the attempt this visit and a returning visitor who already
      // used it last visit).
      function regenApplyExhaustedCopy() {
        if (!showEmailOptionWhenExhausted) {
          if (feedbackComposeEl) feedbackComposeEl.classList.add('swp-hidden');
          if (introMainBubbleEl) introMainBubbleEl.style.display = 'none';
          if (introSubBubbleEl) introSubBubbleEl.style.display = 'none';
          return;
        }
        var exhaustedText = "Question? Send us an email";
        if (feedbackTextareaEl) feedbackTextareaEl.placeholder = exhaustedText;
        if (introMainBubbleEl) introMainBubbleEl.textContent = exhaustedText;
        if (introSubBubbleEl) introSubBubbleEl.style.display = 'none';
      }

      if (addDetailBtn) {
        addDetailBtn.addEventListener('click', function () {
          regenHideConfirmGate();
          regenShowCompose();
          if (feedbackTextareaEl) feedbackTextareaEl.focus();
        });
      }

      if (produceBtn) {
        produceBtn.addEventListener('click', function () {
          if (!orderId || !regenAccumulatedText) return;
          regenHideConfirmGate();
          regenSetComposeDisabled(true);
          regenFixInFlight = true;
          regenShowLoading();
          // No scroll trick needed anymore: regenShowLoading() now hides
          // the chat and shows a small loading card in the exact same spot
          // (see its own comment) - the visitor is already looking at that
          // spot since they just tapped the button there, nothing needs to
          // jump into view.
          fetch('/api/preview/fix', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: orderId, requestText: regenAccumulatedText }),
          })
            .then(function (res) {
              return res.json().catch(function () { return {}; }).then(function (data) {
                return { ok: res.ok, data: data };
              });
            })
            .then(function (result) {
              if (!result.ok || result.data.ok === false) {
                // Real bug fixed 2026-10-06: this used to re-show the
                // confirm gate with the SAME rejected text still loaded,
                // so clicking "Apply changes" again just resubmitted the
                // identical text and got the identical rejection, every
                // time - an unintentional loop. The request was actually
                // evaluated and found not to be a valid change (unlike a
                // network error, see the .catch() below, which is a
                // genuine "try again" case) - clearing it and returning to
                // a fresh compose box means they have to type something
                // different, not just hit the same wall again.
                regenFixInFlight = false;
                regenAccumulatedText = '';
                regenSetComposeDisabled(false);
                regenHideConfirmGate();
                regenHideLoading();
                var message = (result.data && (result.data.message || result.data.error)) ||
                  "Something went wrong sending that, please try again.";
                addFeedbackBubble(message, 'in');
                // 2026-10-11 real bug fix: "manual_review" is the one
                // rejection reason that already consumed the customer's one
                // attempt (see MANUAL_REVIEW_MESSAGE in /api/preview/fix) -
                // reopening the compose box here invited a second try that
                // the backend would only reject again. Every other
                // rejection reason (non_revision, unresolved) never
                // consumed anything, so those genuinely can try again, same
                // as before this fix.
                if (result.data && result.data.reason === 'manual_review') {
                  regenAttemptsRemaining = 0;
                  if (!regenExhaustedCopyApplied) {
                    regenExhaustedCopyApplied = true;
                    regenApplyExhaustedCopy();
                  }
                } else {
                  regenShowCompose();
                }
                return;
              }
              // Suno call started - regenFixInFlight stays true, poll() now
              // drives the rest (completion detection, audio swap-in, and
              // hiding the loading overlay). The steady-state poll loop
              // normally stops once a song is ready with nothing pending
              // (see poll()'s terminal-state check below), so it needs an
              // explicit kick back on here.
              // 2026-10-11: captures the backend's optional "note" for this
              // successful fix (see regenPendingNote's own declaration
              // above) - shown as a second chat bubble once the fix
              // actually finishes, in the done-state transition below.
              regenPendingNote = result.data && result.data.note ? result.data.note : null;
              pollStartedAt = Date.now();
              if (pollTimer === null) scheduleNextPoll(null);
            })
            .catch(function (err) {
              console.error('preview auto-fix submit failed', err);
              regenFixInFlight = false;
              regenSetComposeDisabled(false);
              regenShowCompose();
              regenHideLoading();
              addFeedbackBubble("Something went wrong sending that, please try again.", 'in');
              regenShowConfirmGate();
            });
        });
      }

      if (undoBtn) {
        regenSetUndoLabel();
        undoBtn.addEventListener('click', function () {
          if (!orderId) return;
          undoBtn.disabled = true;
          // 2026-10-30: this can take a few seconds (minting a fresh signed
          // URL, swapping the live audio), and previously gave zero visual
          // feedback in between - disabled-but-unchanged reads as
          // unresponsive. Swaps the label to a loading state and restores
          // the real one (via regenSetUndoLabel()) on every exit path below.
          undoBtn.textContent = 'Switching...';
          if (feedbackErrorEl) feedbackErrorEl.classList.remove('swp-visible');
          fetch('/api/preview/undo-fix', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderId: orderId }),
          })
            .then(function (res) {
              return res.json().catch(function () { return {}; }).then(function (data) {
                return { ok: res.ok, data: data };
              });
            })
            .then(function (result) {
              undoBtn.disabled = false;
              if (!result.ok || result.data.ok === false) {
                regenSetUndoLabel();
                // The error paragraph lives outside .swp-feedback-content, so
                // it stays visible even once the done-state has replaced the
                // conversation (a chat bubble wouldn't be seen there).
                if (feedbackErrorEl) {
                  feedbackErrorEl.textContent = "Couldn't switch that, please try again.";
                  feedbackErrorEl.classList.add('swp-visible');
                }
                return;
              }
              if (audioEl) {
                audioEl.pause();
                audioEl.currentTime = 0;
                if (result.data.previewAudioUrl) {
                  audioEl.src = result.data.previewAudioUrl;
                  audioEl.load();
                }
                // 2026-10-30 bug fix: resetting audioEl.currentTime alone
                // left the waveform's played/unplayed bar state and the
                // elapsed-time label showing wherever playback had been on
                // the PREVIOUS version, since neither updates again until
                // the next 'timeupdate' event (which doesn't fire just from
                // switching src) - looked like the player "stayed at the
                // same place" on the new version even though the audio
                // itself had genuinely reset. Same fix applies switching
                // either direction (to the corrected version or back).
                hasStartedPlaying = false;
                if (timeCurrentEl) timeCurrentEl.textContent = formatTime(0);
                if (waveformEl) {
                  var bars = waveformEl.children;
                  for (var i = 0; i < bars.length; i++) bars[i].classList.remove('swp-played');
                }
                updatePlayUI();
              }
              if (previewEndedBox) previewEndedBox.classList.remove('visible');
              regenShowingCorrected = !regenShowingCorrected;
              // regenSetUndoLabel() also updates doneTextEl - that's the
              // only visible confirmation needed, the done-state replaced
              // the chat bubbles entirely once a fix completed.
              regenSetUndoLabel();
            })
            .catch(function (err) {
              console.error('preview undo-fix failed', err);
              undoBtn.disabled = false;
              regenSetUndoLabel();
              if (feedbackErrorEl) {
                feedbackErrorEl.textContent = "Couldn't switch that, please try again.";
                feedbackErrorEl.classList.add('swp-visible');
              }
            });
        });
      }

      if (feedbackSubmitEl && feedbackTextareaEl && feedbackBoxEl) {
        feedbackSubmitEl.addEventListener('click', function () {
          if (feedbackErrorEl) feedbackErrorEl.classList.remove('swp-visible');
          var text = feedbackTextareaEl.value.trim();
          if (!text) return;
          if (!orderId) {
            // Real gap found while testing: viewing this section without a
            // real order behind it (e.g. the editor's own section preview,
            // not an actual customer link) has nothing to attach a note to.
            // Show this instead of silently doing nothing.
            if (feedbackErrorEl) {
              feedbackErrorEl.textContent = "This only works on a real preview link (no order attached here).";
              feedbackErrorEl.classList.add('swp-visible');
            }
            return;
          }

          // Maya box v2: while an attempt remains and nothing is in flight,
          // sending accumulates the message and shows the confirm gate
          // instead of calling the backend immediately - the actual fix
          // only fires once "Produce new version" is clicked (see above).
          if (regenBoxEnabled && regenAttemptsRemaining > 0 && !regenFixInFlight) {
            addFeedbackBubble(text, 'out');
            regenAccumulatedText = regenAccumulatedText ? regenAccumulatedText + '\n' + text : text;
            feedbackTextareaEl.value = '';
            if (confirmTextEl) {
              confirmTextEl.textContent = root.classList.contains('is-christmas') && CHRISTMAS_MUSIC_WORDS.test(regenAccumulatedText) ? CHRISTMAS_CONFIRM_TEXT : DEFAULT_CONFIRM_TEXT;
            }
            regenShowConfirmGate();
            return;
          }

          // 2026-10-30: per explicit instruction, the old "capture a note
          // and email it to the business, respond with a generic 'I'll fix
          // that' bubble" fallback (/api/preview/feedback) is removed
          // entirely - there is no more escape hatch once the one
          // regeneration is used, the box is supposed to be fully hidden by
          // then (see regenApplyExhaustedCopy()). Reaching here at all means
          // something's out of sync (e.g. regenBoxEnabled is off, or a fix
          // is mid-flight) - just tell them to refresh rather than silently
          // emailing anyone on their behalf.
          if (feedbackErrorEl) {
            feedbackErrorEl.textContent = "This isn't available right now, please refresh the page.";
            feedbackErrorEl.classList.add('swp-visible');
          }
        });
      }

      // If the file itself ends before the timeupdate handler above ever
      // reaches PREVIEW_END_SECONDS (e.g. a preview trimmed slightly short),
      // this is the same "preview is over" outcome, just reached a
      // different way - still end it cleanly. Unconditional now too, same
      // reasoning as timeupdate above.
      audioEl.addEventListener('ended', function () {
        endPreview();
        updatePlayUI();
      });
    }

    // Replaces a flat setInterval: the delay before the NEXT poll needs to
    // vary (long right after kickoff, shorter once we're past the point
    // real generation usually finishes), which setInterval can't do without
    // being torn down and rebuilt, self-rescheduling via setTimeout is
    // simpler and is what actually enables the wait-then-speed-up behavior.
    function scheduleNextPoll(generatingStartedAt) {
      if (pollStartedAt !== null && Date.now() - pollStartedAt >= MAX_POLL_MS) {
        pollTimer = null;
        return;
      }
      // A Maya box fix regenerates far faster than the original full-song
      // generation this early/slow-window logic was tuned for (observed
      // 1-2 minutes, not several) - always use the fast cadence while one
      // is in flight, skipping the 4-minute "early" wait entirely. Found
      // 2026-10-06 from a direct report that the page lagged noticeably
      // behind Suno actually finishing.
      if (regenBoxEnabled && regenFixInFlight) {
        pollTimer = setTimeout(poll, POLL_INTERVAL_SLOW_MS);
        return;
      }
      var delay = POLL_INTERVAL_SLOW_MS;
      var basis = generatingStartedAt || cachedGeneratingStartedAt;
      if (basis) {
        var elapsedSinceStart = Date.now() - new Date(basis).getTime();
        var remainingUntilSlowWindow = POLL_DELAY_BEFORE_SLOW_MS - elapsedSinceStart;
        if (remainingUntilSlowWindow > 0) {
          delay = Math.min(POLL_INTERVAL_EARLY_MS, remainingUntilSlowWindow);
        }
      }
      pollTimer = setTimeout(poll, delay);
    }

    function poll() {
      fetch('/api/preview/status?orderId=' + encodeURIComponent(orderId))
        .then(function (res) {
          if (!res.ok) throw new Error('request failed with status ' + res.status);
          return res.json();
        })
        .then(function (data) {
          if (root.stmChristmas) root.stmChristmas(data); // CHRISTMAS look hook
          if (root.stmXmas30) root.stmXmas30(data); // 2026-12-16 Ready in 30 minutes card
          // 2026-10-31: real customer complaint - someone revisits this
          // same preview link after paying (e.g. from the original
          // abandonment-sequence email) and used to get stuck on a
          // confusing "we're making your song" message forever, since this
          // page never knew how to render anything past the free-preview
          // stage. The backend now says where to send them instead -
          // checked first, before anything else on this page, so a paid
          // visitor never even sees the old content flash by.
          if (data.redirectTo) {
            window.location.href = data.redirectTo;
            return;
          }
          var state = statusToState(data.status);
          // Maya box v2: a fix in flight sets status to REVISING, which
          // statusToState maps to 'waiting' by default - without this, a
          // visitor already on the preview screen would get yanked back to
          // the waiting-video screen the instant they requested a fix (real,
          // confirmed behavior - see maybeAdvanceFromWaiting below). Forcing
          // 'preview' here keeps them exactly where they are the whole time.
          if (regenBoxEnabled && data.previewFixPending) state = 'preview';

          if (regenBoxEnabled) {
            var wasFixInFlight = regenFixInFlight;
            regenFixInFlight = Boolean(data.previewFixPending);
            // Syncs the loading state from server truth on every tick, not
            // just the optimistic show on the button click - covers a
            // visitor who closed the tab/locked their phone mid-regeneration
            // and comes back to a fresh page load while it's still running:
            // without this, that fresh load would never have called the
            // click handler at all, so the loading state would never show
            // even though a fix genuinely is in flight.
            if (regenFixInFlight) {
              regenShowLoading();
              regenSetComposeDisabled(true);
            }
            if (typeof data.previewFixAttemptsRemaining === 'number') {
              regenAttemptsRemaining = data.previewFixAttemptsRemaining;
            }
            if (regenAttemptsRemaining <= 0 && !regenFixInFlight && !regenExhaustedCopyApplied) {
              regenExhaustedCopyApplied = true;
              regenApplyExhaustedCopy();
            }
            if (wasFixInFlight && !regenFixInFlight) {
              // The in-flight fix just finished (success or failure). On
              // success, the normal 'preview' handling just below (unchanged)
              // swaps audioEl.src to the new signed URL the moment data.status
              // is back to PREVIEW_READY with a real previewAudioUrl.
              regenSetComposeDisabled(false);
              regenHideLoading();
              if (data.lastFixError) {
                addFeedbackBubble("Something went wrong with that regeneration. Please refresh the page, or write here and we'll take care of it personally.", 'in');
              } else {
                regenShowingCorrected = true;
                regenSetUndoLabel();
                regenShowDoneState();
                // 2026-10-11: shows the backend's optional note (see
                // regenPendingNote above) as a second bubble right under
                // the done state, same style as every other message here.
                if (regenPendingNote) {
                  addFeedbackBubble(regenPendingNote, 'in');
                  regenPendingNote = null;
                }
              }
            }
            // Covers both the live transition just above AND a returning
            // visitor reloading the page after a fix already completed in
            // an earlier visit - either way, if the server says there's
            // something to switch to and nothing is currently in flight,
            // the done-state (not the old conversation) is what should show.
            if (data.previewFixUndoAvailable && !regenFixInFlight) {
              regenShowDoneState();
            }
            // 2026-10-11: this is the real fix for the green state only
            // ever working for a visitor whose session was open for the
            // whole live transition - data.previewFixUndoAvailable is the
            // server's own per-order signal, true on EVERY poll tick for
            // as long as a successful fix exists, so this is correct on a
            // fresh page load arriving after the fix already finished and
            // on a reload, not just a same-session src change.
            if (regenBoxEnabled) {
              applyFixUnplayedState(Boolean(data.previewFixUndoAvailable) && !hasPlayedFixedVersion());
            }
          }

          if (recipientNameEl) recipientNameEl.textContent = data.recipientName ? ' for ' + data.recipientName : '';
          if (data.recipientName) {
            nameSpans.forEach(function (el) { el.textContent = data.recipientName; });
          }

          // 2026-09-10: shows/hides immediately based on the backend's own
          // retryInProgress flag - the moment a real failure is detected
          // and auto-retried, even if it resolves within seconds, per
          // explicit instruction to never leave someone waiting with no
          // explanation rather than risk a brief unnecessary flash.
          if (retryBannerEl) {
            retryBannerEl.classList.toggle('swp-visible', Boolean(data.retryInProgress));
          }

          // Cached unconditionally (not just for the no-video fallback
          // below) so a later network hiccup, see the .catch() below, has
          // something to schedule the next slow-poll delay from even
          // without a fresh response.
          if (data.generatingStartedAt) cachedGeneratingStartedAt = data.generatingStartedAt;

          // The wall-clock progress ticker is only the fallback for orders
          // with no waiting video; when one exists, its own independent
          // timer (see startVideoTimer) drives the countdown instead.
          if (!waitingVideoEl) {
            if (state === 'waiting') {
              updateWaitingProgress(cachedGeneratingStartedAt);
              startProgressTicker();
            } else {
              stopProgressTicker();
            }
          }

          if (state === 'preview') {
            // 2026-09-11: one-off manual override for a single customer's
            // explicit request for a longer preview. Only ever set by hand
            // on one specific order (previewDurationSecondsOverride in the
            // DB, see /api/preview/status) - null for every other order, so
            // PREVIEW_END_SECONDS stays at its default 60 everywhere else.
            if (typeof data.previewDurationSecondsOverride === 'number' && data.previewDurationSecondsOverride > 0) {
              PREVIEW_END_SECONDS = data.previewDurationSecondsOverride;
            }
            if (audioEl && data.previewAudioUrl && audioEl.src !== data.previewAudioUrl) {
              // 2026-10-11: distinguishes the very first time this page
              // sets the audio source (normal first load, src starts
              // empty) from a REAL re-set after a fix regenerated the
              // song - only the latter should flash the green ring and
              // reset visible progress, a first-time visitor has nothing
              // to "notice changed" yet.
              var isRealReload = Boolean(audioEl.src);
              audioEl.src = data.previewAudioUrl;
              // Explicit load() alongside the src change - some browsers
              // (Safari in particular) don't reliably pick up a new source
              // on a <audio preload="none"> element from the src setter
              // alone. Found 2026-10-06 investigating a real report that a
              // regenerated song's audio didn't visibly change.
              audioEl.load();
              if (isRealReload) {
                // load() already resets playback position per spec, this
                // is just explicit/defensive, and clears the visible
                // waveform progress + elapsed-time text so the player
                // reads as freshly ready, not still showing where the OLD
                // audio had been paused.
                audioEl.currentTime = 0;
                updateWaveformProgress();
                if (timeCurrentEl) timeCurrentEl.textContent = formatTime(0);
                // Immediate feedback for a session that's open for the
                // actual live transition - the previewFixUndoAvailable
                // check above also covers this on the very next poll tick
                // regardless, this just avoids waiting for that tick.
                applyFixUnplayedState(true);
              }
            }
            songReady = true;
          }

          pendingServerState = state;
          if (state === 'preview' && isFirstPoll) {
            // Song was already fully ready before this page load even
            // started polling - skip the waiting video/countdown step
            // entirely rather than replaying it on every reload.
            setState('preview');
            // 2026-09-05: real bug fix - this direct path never went through
            // revealPreviewBelowWaiting()/tickVideoTimer(), the only two
            // places that show the "your preview is ready" banner, so a
            // visitor arriving straight into an already-finished preview
            // (a reminder/win-back email link, or just reopening the same
            // link later) never saw it at all. Own banner instance for
            // exactly this path, see its markup comment above.
            if (returningReadyBannerEl) returningReadyBannerEl.classList.add('swp-visible');
            // Same gap, same fix, for the "Unlock the full song below"
            // box: normally only shown by endPreview() once someone has
            // actually listened through the preview. A returning visitor
            // to an already-finished order shouldn't have to replay the
            // whole 60s again just to see it - show it immediately here
            // too. Toggling the class directly rather than calling
            // endPreview() itself, which also pauses playback - nothing
            // is playing yet at this point, that would be describing a
            // different moment than what's actually happening.
            if (previewEndedBox) previewEndedBox.classList.add('visible');
          } else {
            maybeAdvanceFromWaiting();
          }
          isFirstPoll = false;

          // Stop polling as soon as we know the final server state: once
          // it's "preview" there's nothing more to fetch, we're just
          // waiting on the video locally at that point (see
          // maybeAdvanceFromWaiting). Otherwise, schedule the next check,
          // see scheduleNextPoll for the wait-then-speed-up delay logic.
          if (!(regenBoxEnabled && data.previewFixPending) &&
              (state === 'preview' || state === 'failed' || state === 'already-processed' || state === 'processing-delivery')) {
            pollTimer = null;
          } else {
            scheduleNextPoll(data.generatingStartedAt);
          }
        })
        .catch(function (err) {
          // Transient network hiccup, stay on the current state and let the
          // next check retry, rather than flashing an error for one bad
          // poll. Still reschedule (using whatever generatingStartedAt the
          // last successful poll cached), a failed fetch must never silently
          // stop polling altogether.
          console.error('preview status poll failed', err);
          // The very first check failing must not leave a visitor on the
          // loading spinner until the next (slow-interval) retry: fall back
          // to the waiting screen, exactly what this page showed before the
          // loading state existed.
          if (currentState === 'loading') setState('waiting');
          scheduleNextPoll(null);
        });
    }

    // Waiting-state video. Advancing/gate logic: see startVideoTimer()/
    // maybeAdvanceFromWaiting() above. Four attempts at masking the
    // first-seconds stutter with a pre-play wait/spinner were tried and
    // reverted the same day - see project_waiting_video_timer_decoupled.md
    // in memory, not worth revisiting.
    //
    // Playback never auto-starts: mobile browsers (iOS Safari especially)
    // block audio autoplay outright with no JS workaround, so the big
    // .swp-video-tap-to-start button is the ONLY way playback begins -
    // .play() is called unmuted directly inside its click handler (a
    // genuine user gesture), guaranteeing sound starts on every browser.
    // TO REVERT to autoplay-with-fallback: restore the old
    // .swp-video-tap-for-sound pill markup/CSS and the try/catch autoplay
    // body (see git history for this file from before 2026-08-12), and
    // have the IntersectionObserver call it again instead of only pausing.
    if (waitingVideoEl) {
      var waitingVideoHasStarted = false;

      function updateWaitingVideoPlayPauseUI() {
        var playing = !waitingVideoEl.paused && !waitingVideoEl.ended;
        if (waitingVideoPlayIcon) waitingVideoPlayIcon.style.display = playing ? 'none' : 'block';
        if (waitingVideoPauseIcon) waitingVideoPauseIcon.style.display = playing ? 'block' : 'none';
      }

      waitingVideoEl.addEventListener('loadedmetadata', startVideoTimer);
      waitingVideoEl.addEventListener('play', updateWaitingVideoPlayPauseUI);
      waitingVideoEl.addEventListener('pause', updateWaitingVideoPlayPauseUI);
      waitingVideoEl.addEventListener('ended', updateWaitingVideoPlayPauseUI);

      // 2026-09-06: real bug fix, other direction - see the matching
      // audioEl 'play' listener's own comment above for the full context.
      // Covers every way the video can start (tap-to-start, the
      // play/pause toggle, and the IntersectionObserver auto-resuming it
      // on scroll-back-into-view below), since all of them are real
      // native play() calls and this fires on the element's own 'play'
      // event regardless of which one triggered it.
      waitingVideoEl.addEventListener('play', function () {
        if (audioEl && !audioEl.paused) audioEl.pause();
      });

      // Funnel report milestone: "Watched full waiting video" - genuinely
      // played through to the end, not just the decoupled reveal timer
      // elapsing (see project_waiting_video_timer_decoupled.md in memory,
      // those two are intentionally independent).
      waitingVideoEl.addEventListener('ended', function () {
        fireGa4Milestone('waiting_video_watched');
      }, { once: true });

      // Desktop no longer autoplays automatically either - same explicit
      // tap-to-start as mobile. TO REVERT: restore isDesktopViewport()/
      // attemptDesktopAutoplay() and the "else if (isDesktopViewport())"
      // branch in the IntersectionObserver below.
      //
      // 2026-10-03: real bug fix, per explicit request - this used to
      // auto-resume playback on scrolling back into view (if the visitor
      // had tapped to start it once before), so scrolling down and back up
      // would silently restart the video with no interaction. Now scrolling
      // out of view always pauses it, and it only ever resumes from an
      // explicit play press (tap-to-start or the play/pause toggle below) -
      // never on its own just because it's visible again.
      if ('IntersectionObserver' in window) {
        var waitingVideoObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) {
              waitingVideoEl.pause();
            }
          });
        }, { threshold: 0.4 });
        waitingVideoObserver.observe(waitingVideoEl);
      }

      if (waitingVideoTapToStart) {
        waitingVideoTapToStart.addEventListener('click', function () {
          waitingVideoHasStarted = true;
          waitingVideoTapToStart.classList.add('swp-hidden');
          waitingVideoEl.muted = false;
          waitingVideoEl.play().catch(function () {});
        });
      }

      if (waitingVideoPlayPauseToggle) {
        waitingVideoPlayPauseToggle.addEventListener('click', function () {
          if (waitingVideoEl.paused) {
            waitingVideoHasStarted = true;
            if (waitingVideoTapToStart) waitingVideoTapToStart.classList.add('swp-hidden');
            waitingVideoEl.play().catch(function () {});
          } else {
            waitingVideoEl.pause();
          }
        });
      }
    }

    function getSelectedTier() {
      var selected = 'rush';
      tierInputs.forEach(function (input) { if (input.checked) selected = input.value; });
      return selected;
    }

    // Reads a "$X" / "+$X" string out of an element's text so the running
    // total below always matches whatever's actually displayed on the page
    // (tier prices, add-on prices), rather than duplicating those numbers
    // in JS and risking drift if a merchant edits them in the theme editor.
    // The real, authoritative charge is still computed server-side from
    // lib/pricing.ts at checkout time, this is display-only.
    function readPrice(el) {
      if (!el) return 0;
      var num = parseFloat(el.textContent.replace(/[^0-9.]/g, ''));
      return isNaN(num) ? 0 : num;
    }

    var totalPriceEl = root.querySelector('.swp-total-price-value');

    function updateTotalPrice() {
      if (!totalPriceEl) return;
      var tierPriceEl = root.querySelector('[data-tier="' + getSelectedTier() + '"] .swp-tier-price-now');
      var total = readPrice(tierPriceEl);
      if (addonCheckbox && addonCheckbox.checked) {
        total += readPrice(root.querySelector('.swp-addon-price-pdf'));
      }
      if (secondVersionCheckbox && secondVersionCheckbox.checked) {
        total += readPrice(root.querySelector('.swp-addon-price-second-version'));
      }
      totalPriceEl.textContent = '$' + total;
      // 2026-12-18 (Anja): the total also sits in both BUY NOW buttons (card +
      // sticky bar). The em dash here is Anja's approved exception to the
      // no-dash rule. While a button is disabled ("Loading..."),
      // setApproveBtnsState restores from restoreHtml, so that copy is kept
      // in step too.
      var buyText = 'BUY NOW — $' + total;
      approveBtns.forEach(function (btn) {
        var labelEl = btn.querySelector('.swp-cta-label');
        if (!labelEl) return;
        if (labelEl.dataset.restoreHtml) labelEl.dataset.restoreHtml = buyText;
        if (!btn.disabled) labelEl.textContent = buyText;
      });
    }

    // Delivery-tier radio cards, toggling .swp-selected is purely visual,
    // the actual tier read at checkout time comes straight off the
    // checked radio input, not this class.
    tierInputs.forEach(function (input) {
      input.addEventListener('change', function () {
        tierInputs.forEach(function (other) {
          other.closest('.swp-tier-option').classList.toggle('swp-selected', other.checked);
        });
        updateTotalPrice();
      });
    });
    if (addonCheckbox) addonCheckbox.addEventListener('change', updateTotalPrice);
    if (secondVersionCheckbox) secondVersionCheckbox.addEventListener('change', updateTotalPrice);
    updateTotalPrice();

    // 2026-12-16 (Anja): the "Ready in 30 minutes" Christmas card. Shown
    // (not selected) the first time /api/preview/status offers it (its dates
    // are decided by the backend, never by this page); a later choice by
    // the customer is never undone. If the offer ends while the page is
    // open, the card goes away and 1-day is selected again.
    var xmasCard = root.querySelector('.swp-tier-xmas');
    var xmasShown = false;
    root.stmXmas30 = function (data) {
      if (!xmasCard) return;
      var xmasInput = xmasCard.querySelector('input');
      var on = Boolean(data && data.christmas30);
      if (on && !xmasShown) {
        // Shown, not selected: 1-day stays preselected (Anja 12-16).
        xmasShown = true;
        xmasCard.classList.add('swp-xmas-on');
        root.classList.add('swp-xmas-active');
      } else if (!on && xmasShown) {
        xmasShown = false;
        xmasCard.classList.remove('swp-xmas-on');
        root.classList.remove('swp-xmas-active');
        if (xmasInput.checked) {
          var rushInput = root.querySelector('[data-tier="rush"] input');
          if (rushInput) { rushInput.checked = true; rushInput.dispatchEvent(new Event('change')); }
        }
      }
    };

    // Simple single-open accordion, same pattern as the homepage FAQ
    // section.
    root.querySelectorAll('.swp-faq-item').forEach(function (item) {
      var question = item.querySelector('.swp-faq-question');
      var answer = item.querySelector('.swp-faq-answer');
      if (!question || !answer) return;
      question.addEventListener('click', function () {
        var isOpen = item.classList.contains('swp-open');
        root.querySelectorAll('.swp-faq-item').forEach(function (other) {
          other.classList.remove('swp-open');
          other.querySelector('.swp-faq-answer').style.maxHeight = null;
        });
        if (!isOpen) {
          item.classList.add('swp-open');
          answer.style.maxHeight = answer.scrollHeight + 'px';
        }
      });
    });

    // Retire the sticky nudge bar the moment the delivery-tier/addon
    // section actually comes into view, whether the visitor scrolled
    // there manually or via the sticky button's own click handler below -
    // the real "Unlock" button embedded in that section is the only buy
    // action from here on, so the sticky bar has nothing left to do.
    //
    // 2026-08-14: the sticky bar's own initial VISIBILITY no longer
    // depends on this or on any IntersectionObserver watching the real
    // Unlock button (see revealPreviewBelowWaiting above, where it's now
    // shown directly). That crossing-based approach was the actual cause
    // of a real bug: on mobile, the bar stayed invisible from page load
    // until the visitor scrolled all the way past the real "Unlock"
    // button once, because IntersectionObserver only fires on genuine
    // threshold crossings, not just because some other unrelated state
    // (like "preview is now active") changed elsewhere on the page.
    if (deliveryHeadingEl && 'IntersectionObserver' in window) {
      var upsellsObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            if (stickyBar) stickyBar.classList.remove('swp-visible');
            upsellsObserver.disconnect();
          }
        });
      }, { threshold: 0 });
      upsellsObserver.observe(deliveryHeadingEl);
    }

    function setApproveBtnsState(disabled, label) {
      approveBtns.forEach(function (btn) {
        btn.disabled = disabled;
        var labelEl = btn.querySelector('.swp-cta-label');
        if (labelEl) {
          if (disabled) {
            labelEl.dataset.restoreHtml = labelEl.dataset.restoreHtml || labelEl.innerHTML;
            labelEl.textContent = label;
          } else if (labelEl.dataset.restoreHtml) {
            labelEl.innerHTML = labelEl.dataset.restoreHtml;
          }
        }
      });
    }

    // 2026-08-24: see the funnel-tracking plan - same _ga cookie reader as
    // make-a-song-form.liquid (separate page, separate JS scope, so
    // duplicated rather than shared). Threaded through to
    // /api/checkout/create so that event lands on the same GA4 visitor
    // timeline as the earlier funnel_step_view/milestone events.
    function getGaClientId() {
      var match = document.cookie.match(/(?:^|;\s*)_ga=([^;]+)/);
      if (!match) return null;
      var parts = match[1].split('.');
      if (parts.length >= 4) return parts.slice(-2).join('.');
      return null;
    }

    // 2026-08-28: two new funnel-report milestones (see the Funnel tab in
    // the daily report sheet), fired straight to the same sitewide GA4 tag
    // funnel_step_view already uses in make-a-song-form.liquid, no backend
    // round-trip needed since GA4 itself is the source of truth these get
    // read back from (see lib/ga4Report.ts). Not routed through
    // trackFunnelEvent/analytics.ts on purpose: that module exists to fan
    // an event out to BOTH GA4 and Klaviyo for order-linked milestones,
    // these two are page-only moments with no email/order guaranteed yet
    // and only need to land in GA4.
    function fireGa4Milestone(name) {
      if (typeof window.gtag === 'function') {
        window.gtag('event', name, {});
      }
    }

    function startCheckout() {
      var selectedTier = 'rush';
      tierInputs.forEach(function (input) {
        if (input.checked) selectedTier = input.value;
      });
      var includeLyricsPdf = addonCheckbox ? addonCheckbox.checked : false;
      var includeSecondVersion = secondVersionCheckbox ? secondVersionCheckbox.checked : false;

      setApproveBtnsState(true, 'Starting checkout…');
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.remove('visible');
      }

      fetch('/api/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: orderId, deliveryTier: selectedTier, includeLyricsPdf: includeLyricsPdf, includeSecondVersion: includeSecondVersion, secondVersionGenre: includeSecondVersion ? selectedSecondVersionGenre : null, clientId: getGaClientId() }),
      })
        .then(function (res) {
          if (!res.ok) {
            return res.json()
              .catch(function () { return {}; })
              .then(function (data) {
                throw new Error(data.error || ('request failed with status ' + res.status));
              });
          }
          return res.json();
        })
        .then(function (data) {
          window.location.href = data.checkoutUrl;
        })
        .catch(function (err) {
          console.error('checkout creation failed', err);
          if (errorEl) {
            errorEl.textContent = err.message || 'Something went wrong starting checkout. Please try again.';
            errorEl.classList.add('visible');
          }
          setApproveBtnsState(false);
        });
    }

    // 2026-08-17: the sticky bar's button never starts checkout itself -
    // it only scrolls the visitor down to the real delivery-tier/addon
    // section (where the actual "Unlock" button and pricing live), then
    // hides itself for good, so it never competes with that real button.
    // The main (non-sticky) button is always positioned directly below
    // that section in the markup, so anyone clicking it has necessarily
    // already reached the upsells; it always proceeds straight to
    // checkout, unchanged.
    approveBtns.forEach(function (btn) {
      if (btn.classList.contains('swp-approve-btn-sticky')) {
        btn.addEventListener('click', function () {
          if (deliveryHeadingEl) deliveryHeadingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          if (stickyBar) stickyBar.classList.remove('swp-visible');
        });
      } else {
        btn.addEventListener('click', startCheckout);
      }
    });

    // 2026-09-05: real bug fix - startCheckout() disables the button and
    // swaps its label to "Starting checkout..." before navigating to
    // Shopify, and only ever re-enables it in the fetch's own .catch()
    // (a real send failure). That's correct for the case it was written
    // for, but leaves no path back for the far more common one: the
    // navigation itself succeeds, the visitor reaches Shopify checkout,
    // then taps their browser's back button. Browsers commonly restore
    // this exact page from the back/forward cache (bfcache) rather than
    // reloading it - which means the DOM is restored exactly as it was at
    // the moment of navigating away (button still disabled, label still
    // "Starting checkout...") and none of this file's own script re-runs,
    // so nothing was ever going to reset it. `pageshow` with
    // `event.persisted true` is the one signal every bfcache restoration
    // fires, in every browser that implements it, specifically so a page
    // can undo exactly this kind of stale in-flight UI state.
    window.addEventListener('pageshow', function (event) {
      if (event.persisted) setApproveBtnsState(false);
    });

    if (!orderId) {
      // 2026-08-17: without a real order, this page always showed the
      // "missing order" state - correct for real visitors (who always
      // arrive with a genuine ?songOrderId=), but it also made it
      // impossible to see or style the waiting/preview content from
      // inside the theme editor, since the editor has no real order to
      // link to either. Shopify's design_mode flag is only ever true
      // while a merchant is viewing the page inside the customizer -
      // never on the real storefront - so it's safe to seed harmless
      // placeholder content and show a real state here purely for
      // editing purposes.
      if (false) {
        if (recipientNameEl) recipientNameEl.textContent = ' for Alex';
        nameSpans.forEach(function (el) { el.textContent = 'Alex'; });
        if (audioEl) audioEl.src = '/audio/sample-1.mp3';
        songReady = true;
        setState("preview");
        return;
      }
      setState('missing-order');
      return;
    }

    // 2026-11-02: used to be setState('waiting') here, so every visitor
    // saw the waiting video for the second or two the first status check
    // takes, including someone reopening an old link whose preview was
    // ready days ago. Now a neutral spinner shows until that first answer,
    // and poll() picks the real screen (preview straight away if ready,
    // waiting video only if the song is genuinely still being made). If the
    // answer takes over 8 seconds, show the waiting screen anyway rather
    // than a spinner with no end. TO REVERT: restore setState('waiting')
    // and delete the setTimeout below.
    setState('loading');
    setTimeout(function () {
      if (currentState === 'loading') setState('waiting');
    }, 8000);
    pollStartedAt = Date.now();
    poll();

    // 2026-08-30: browsers throttle setTimeout-based timers in backgrounded
    // tabs (Chrome clamps to ~once/minute after ~5 min backgrounded, Safari/
    // iOS suspends more aggressively still), so a customer who switches away
    // and comes back can find scheduleNextPoll's own timer has barely fired
    // at all while they were gone. Rather than wait for whatever's left of
    // that throttled schedule, check the instant the tab becomes visible
    // again - if the song finished while they were away, this shows it
    // immediately instead of leaving them looking at a stale "still
    // composing" state for however long the throttled timer takes to catch
    // up. Guarded so it can't double-fire concurrently with an
    // already-in-flight poll, and does nothing once resolved/failed (no
    // pollTimer left to matter, songReady/failed states already terminal).
    var visibilityPollInFlight = false;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden || visibilityPollInFlight) return;
      if (songReady && pendingServerState === 'preview' && !(regenBoxEnabled && regenFixInFlight)) return;
      if (pendingServerState === 'failed' || pendingServerState === 'already-processed' || pendingServerState === 'processing-delivery') return;
      visibilityPollInFlight = true;
      if (pollTimer) {
        clearTimeout(pollTimer);
        pollTimer = null;
      }
      poll();
      // poll() is async internally (fetch-based) but doesn't return a
      // promise here, so this just guards against the same tick re-firing,
      // not the network round trip - good enough given visibilitychange
      // firing twice in immediate succession is the only real risk.
      setTimeout(function () { visibilityPollInFlight = false; }, 500);
    });
  })();
