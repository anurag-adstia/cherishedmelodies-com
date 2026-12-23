
  // Video block behavior, ported from the original video hero
  // (sections/str-hero.liquid): whole frame is a tap target for play/pause,
  // a dedicated corner button only ever toggles mute, and the video pauses
  // once scrolled out of view (resuming muted if this observer was the one
  // that paused it, never overriding a visitor's own manual pause).
  (function () {
    var root = document.getElementById('str-simple-hero-template--30352217244022__str-simple-hero');
    if (!root) return;
    var video = root.querySelector('.str-shero-video');
    var frame = root.querySelector('.str-shero-video-frame');
    var playPauseBtn = root.querySelector('.str-shero-video-play-btn');
    var muteBtn = root.querySelector('.str-shero-video-mute-btn');
    var muteLabel = root.querySelector('.str-shero-mute-label');
    if (!video || !frame) return;

    function updatePlayPauseUI() {
      var playing = !video.paused && !video.ended;
      if (playPauseBtn) playPauseBtn.classList.toggle('str-shero-btn-hidden', playing);
    }

    function updateMuteUI() {
      if (muteLabel) muteLabel.textContent = video.muted ? 'Tap to unmute' : 'Tap to mute';
    }

    function togglePlayPause() {
      if (video.muted || video.paused || video.ended) {
        video.muted = false;
        var playPromise = video.play();
        if (playPromise && playPromise.catch) {
          playPromise.catch(function () {
            video.muted = true;
            video.play().catch(function () {});
            updateMuteUI();
          });
        }
        updateMuteUI();
      } else {
        video.pause();
      }
    }

    frame.addEventListener('click', togglePlayPause);

    if (playPauseBtn) {
      playPauseBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        togglePlayPause();
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        video.muted = !video.muted;
        updateMuteUI();
      });
    }

    video.addEventListener('play', updatePlayPauseUI);
    video.addEventListener('pause', updatePlayPauseUI);
    video.addEventListener('ended', updatePlayPauseUI);

    if ('IntersectionObserver' in window) {
      var wasAutoPaused = false;
      var scrollObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) {
            if (!video.paused) {
              wasAutoPaused = true;
              video.pause();
            }
          } else if (wasAutoPaused) {
            wasAutoPaused = false;
            video.muted = true;
            updateMuteUI();
            video.play().catch(function () {});
          }
        });
      }, { threshold: 0 });
      scrollObserver.observe(frame);
    }

    updatePlayPauseUI();
    updateMuteUI();
  })();

;

  // 2026-08-15: mobile-only prev/next arrow navigation for the card
  // scroll-snap row above (hidden on desktop, see the CSS min-width:750px
  // rule, since desktop wraps into a centered multi-row layout instead of
  // scrolling). Manual navigation only, no auto-advance timer.
  (function () {
    var root = document.getElementById('social-proof');
    if (!root) return;
    var cards = root.querySelectorAll('.str-sp-card');
    var prevBtn = root.querySelector('.str-sp-arrow-prev');
    var nextBtn = root.querySelector('.str-sp-arrow-next');
    if (!cards.length || !prevBtn || !nextBtn) return;

    var index = 0;

    function goTo(newIndex) {
      index = (newIndex + cards.length) % cards.length;
      cards[index].scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    }

    prevBtn.addEventListener('click', function () { goTo(index - 1); });
    nextBtn.addEventListener('click', function () { goTo(index + 1); });
  })();

;

  (function () {
    var root = document.getElementById('reactions');
    if (!root) return;

    // All videos autoplay muted on loop whenever visible, playback itself
    // is never user-controlled directly, only via tapping (see below). The
    // only visible control is a mute/unmute toggle; unmuting one video
    // mutes any other currently-unmuted one so audio never overlaps.
    //
    // 2026-08-15: some mobile browsers (iOS Safari especially, under Low
    // Power Mode / cellular autoplay restrictions / Low Data Mode) can
    // silently reject even muted autoplay, and there was previously no way
    // to recover from that: tapping a card only ever toggled mute, it
    // never actually tried to start playback. Now logging the rejection
    // reason (was silently swallowed before, impossible to diagnose) and
    // the tap handler below also calls play() if the video is still
    // paused, so a stalled card can always be manually started.
    var videos = root.querySelectorAll('.str-reaction-video');

    function startReactionVideos() {
      if (videos.length) {
        if ('IntersectionObserver' in window) {
          var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
              var video = entry.target;
              if (entry.isIntersecting) {
                video.play().catch(function (err) { console.warn('reaction video autoplay blocked', err); });
              } else {
                video.pause();
              }
            });
          }, { root: root.querySelector('.str-video-row'), threshold: 0.6 });

          videos.forEach(function (video) { observer.observe(video); });
        } else {
          videos.forEach(function (video) {
            video.play().catch(function (err) { console.warn('reaction video autoplay blocked', err); });
          });
        }
      }
    }

    // 2026-08-27: real, measured cause of "laggy on desktop, fine on
    // mobile": on wide desktop viewports this row shows up to 6 cards at
    // once (per_row_desktop), all simultaneously "in view" and eagerly
    // loading the instant the page loads, competing for bandwidth with the
    // hero video (by far the single largest file on the page, autoplaying
    // immediately above the fold) at the exact same moment. Mobile only
    // shows 4 (2 per row x 2 rows), so it never hits this same contention.
    // Waiting for the hero video's own 'loadeddata' (fires as soon as it
    // has enough data for its current frame, an early signal, not full
    // buffering) before starting these gives the hero a real bandwidth
    // head start without meaningfully delaying the reaction cards for a
    // visitor who's already scrolling. A fixed 1.5s fallback covers a
    // missing/misconfigured hero video so this never blocks indefinitely.
    var heroVideo = document.querySelector('.str-hero-video');
    if (heroVideo && heroVideo.readyState < 2) {
      var reactionsStarted = false;
      var startOnce = function () {
        if (reactionsStarted) return;
        reactionsStarted = true;
        startReactionVideos();
      };
      heroVideo.addEventListener('loadeddata', startOnce, { once: true });
      setTimeout(startOnce, 1500);
    } else {
      startReactionVideos();
    }

    var cards = root.querySelectorAll('.str-video-card');

    function syncLabels() {
      cards.forEach(function (card) {
        var v = card.querySelector('.str-reaction-video');
        var l = card.querySelector('.str-tap-sound-label');
        if (!v || !l) return;
        if (v.paused) {
          l.textContent = 'Tap to play';
        } else {
          l.textContent = v.muted ? 'Tap for sound 👆' : 'Tap to mute';
        }
      });
    }

    cards.forEach(function (card) {
      var video = card.querySelector('.str-reaction-video');
      var trigger = card.querySelector('.str-tap-sound');
      if (!video || !trigger) return;

      // The whole card is clickable so tapping anywhere on the video toggles
      // sound, not just the small button overlay. The button click bubbles
      // up to this same listener, so it isn't bound separately.
      card.addEventListener('click', function () {
        if (video.paused) {
          video.play().catch(function (err) { console.warn('reaction video manual play failed', err); });
        }
        if (video.muted) {
          root.querySelectorAll('.str-reaction-video').forEach(function (v) {
            if (v !== video) v.muted = true;
          });
          video.muted = false;
        } else {
          video.muted = true;
        }
        syncLabels();
      });

      video.addEventListener('play', syncLabels);
      video.addEventListener('pause', syncLabels);
    });

    var row = root.querySelector('.str-video-row');
    var prevBtn = root.querySelector('.str-arrow-prev');
    var nextBtn = root.querySelector('.str-arrow-next');
    if (!row || !prevBtn || !nextBtn) return;

    function scrollByPage(direction) {
      row.scrollBy({ left: direction * row.clientWidth * 0.9, behavior: 'smooth' });
    }

    prevBtn.addEventListener('click', function () { scrollByPage(-1); });
    nextBtn.addEventListener('click', function () { scrollByPage(1); });

    function updateArrows() {
      var maxScroll = row.scrollWidth - row.clientWidth;
      prevBtn.disabled = row.scrollLeft <= 4;
      nextBtn.disabled = row.scrollLeft >= maxScroll - 4;
    }

    row.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows);
    updateArrows();
  })();

;

  (function () {
    var root = document.getElementById('reviews');
    if (!root) return;
    var scrollOuter = root.querySelector('.str-scroll-outer');
    var cards = root.querySelectorAll('.str-review-card');
    var dotsWrap = root.querySelector('.str-review-dots');
    var prevBtn = root.querySelector('.str-review-arrow-prev');
    var nextBtn = root.querySelector('.str-review-arrow-next');
    if (!scrollOuter || !cards.length) return;

    // 2026-08-15 (mobile dots): still one-card-at-a-time, reflects
    // whichever card is currently closest to the scroll container's start
    // edge, clicking a dot scrolls that exact card into view.
    if (dotsWrap) {
      cards.forEach(function (card, i) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'str-review-dot';
        dot.setAttribute('aria-label', 'Go to review ' + (i + 1));
        if (i === 0) dot.classList.add('str-review-dot-active');
        dot.addEventListener('click', function () {
          card.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
        });
        dotsWrap.appendChild(dot);
      });
      var dots = dotsWrap.querySelectorAll('.str-review-dot');

      var ticking = false;
      function updateActiveDot() {
        ticking = false;
        var outerLeft = scrollOuter.getBoundingClientRect().left;
        var closestIndex = 0;
        var closestDistance = Infinity;
        cards.forEach(function (card, i) {
          var distance = Math.abs(card.getBoundingClientRect().left - outerLeft);
          if (distance < closestDistance) {
            closestDistance = distance;
            closestIndex = i;
          }
        });
        dots.forEach(function (dot, i) {
          dot.classList.toggle('str-review-dot-active', i === closestIndex);
        });
      }

      scrollOuter.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(updateActiveDot);
      }, { passive: true });
    }

    // 2026-08-16 (desktop arrows): pages through the reviews a full
    // "screen" at a time (however many cards actually fit per row, 5 on a
    // typical desktop width), landing on the next scroll-snap boundary.
    // Disables at each end so it's clear when there's nothing further to
    // page to in that direction.
    if (prevBtn && nextBtn) {
      function scrollByPage(direction) {
        scrollOuter.scrollBy({ left: direction * scrollOuter.clientWidth, behavior: 'smooth' });
      }

      prevBtn.addEventListener('click', function () { scrollByPage(-1); });
      nextBtn.addEventListener('click', function () { scrollByPage(1); });

      function updateArrows() {
        var maxScroll = scrollOuter.scrollWidth - scrollOuter.clientWidth;
        prevBtn.disabled = scrollOuter.scrollLeft <= 4;
        nextBtn.disabled = scrollOuter.scrollLeft >= maxScroll - 4;
      }

      scrollOuter.addEventListener('scroll', updateArrows, { passive: true });
      window.addEventListener('resize', updateArrows);
      updateArrows();
    }
  })();

;

  (function () {
    var root = document.getElementById('samples-list-template--30352217244022__str-samples-list');
    if (!root) return;
    var rows = root.querySelectorAll('[data-sample-row]');

    function stopAllOthers(exceptRow) {
      rows.forEach(function (r) {
        if (r === exceptRow) return;
        r.classList.remove('is-playing');
        var otherAudio = r.querySelector('audio');
        if (otherAudio) otherAudio.pause();
      });
    }

    rows.forEach(function (row) {
      var audio = row.querySelector('audio');
      var track = row.querySelector('[data-sample-progress]');
      var fill = row.querySelector('[data-sample-progress-fill]');
      var handle = row.querySelector('[data-sample-progress-handle]');
      var isScrubbing = false;

      function setFill(ratio) {
        var pct = Math.max(0, Math.min(1, ratio)) * 100;
        if (fill) fill.style.width = pct + '%';
        if (handle) handle.style.left = pct + '%';
        if (track) track.setAttribute('aria-valuenow', Math.round(pct));
      }

      function ratioFromEvent(e) {
        var rect = track.getBoundingClientRect();
        // Native touch events (touchstart/touchmove/touchend, the
        // fallback path) carry coordinates on e.touches/e.changedTouches,
        // not directly on the event like mouse and pointer events do.
        var point = e;
        if (e.touches && e.touches.length) point = e.touches[0];
        else if (e.changedTouches && e.changedTouches.length) point = e.changedTouches[0];
        var clientX = point.clientX;
        if (!rect.width || typeof clientX !== 'number') return 0;
        return (clientX - rect.left) / rect.width;
      }

      row.addEventListener('click', function () {
        if (!audio) return;
        var isPlaying = row.classList.contains('is-playing');
        stopAllOthers(row);
        if (isPlaying) {
          audio.pause();
          row.classList.remove('is-playing');
        } else {
          audio.play().catch(function () {});
          row.classList.add('is-playing');
        }
      });

      if (audio) {
        audio.addEventListener('ended', function () { row.classList.remove('is-playing'); setFill(0); });
        audio.addEventListener('pause', function () { row.classList.remove('is-playing'); });
        audio.addEventListener('timeupdate', function () {
          if (isScrubbing || !audio.duration) return;
          setFill(audio.currentTime / audio.duration);
        });
      }

      if (track && audio) {
        // 2026-09-03: rewritten to NOT use setPointerCapture - it's a
        // newer part of the Pointer Events spec with a real history of
        // inconsistent support in Safari specifically, which is exactly
        // where this broke for a real user despite working in every
        // automated test (including real WebKit). Listening on `document`
        // only while a drag is actually in progress, then removing those
        // listeners on release, is the older/more universally-supported
        // pattern and doesn't depend on capture semantics at all. Every
        // handler still stops propagation - the track sits inside the row
        // <button>, and without this a seek/drag would also bubble up as
        // a click on the row and re-toggle play/pause on top of the seek
        // the visitor actually asked for.
        var onDocMove = null;
        var onDocUp = null;

        track.addEventListener('pointerdown', function (e) {
          e.stopPropagation();
          e.preventDefault();
          isScrubbing = true;
          row.classList.add('is-scrubbing');

          var ratio = ratioFromEvent(e);
          setFill(ratio);
          if (audio.duration) audio.currentTime = ratio * audio.duration;
          if (audio.paused) {
            stopAllOthers(row);
            audio.play().catch(function () {});
            row.classList.add('is-playing');
          }

          onDocMove = function (ev) {
            ev.stopPropagation();
            var r = ratioFromEvent(ev);
            setFill(r);
            if (audio.duration) audio.currentTime = r * audio.duration;
          };
          onDocUp = function (ev) {
            ev.stopPropagation();
            isScrubbing = false;
            row.classList.remove('is-scrubbing');
            document.removeEventListener('pointermove', onDocMove);
            document.removeEventListener('pointerup', onDocUp);
            document.removeEventListener('pointercancel', onDocUp);
            document.removeEventListener('mousemove', onDocMove);
            document.removeEventListener('mouseup', onDocUp);
            document.removeEventListener('touchmove', onDocMove);
            document.removeEventListener('touchend', onDocUp);
          };

          // Pointer events where supported, plain mouse/touch as a
          // fallback for any engine/version where Pointer Events on a
          // non-form element behaves unreliably.
          document.addEventListener('pointermove', onDocMove);
          document.addEventListener('pointerup', onDocUp);
          document.addEventListener('pointercancel', onDocUp);
          document.addEventListener('mousemove', onDocMove);
          document.addEventListener('mouseup', onDocUp);
          document.addEventListener('touchmove', onDocMove, { passive: false });
          document.addEventListener('touchend', onDocUp);
        });

        track.addEventListener('click', function (e) {
          e.stopPropagation();
        });
      }
    });
  })();

;

  (function () {
    var root = document.getElementById('faq');
    if (!root) return;
    root.querySelectorAll('.str-item').forEach(function (item) {
      var question = item.querySelector('.str-question');
      var answer = item.querySelector('.str-answer');
      question.addEventListener('click', function () {
        var isOpen = item.classList.contains('open');
        root.querySelectorAll('.str-item').forEach(function (other) {
          other.classList.remove('open');
          other.querySelector('.str-answer').style.maxHeight = null;
        });
        if (!isOpen) {
          item.classList.add('open');
          answer.style.maxHeight = answer.scrollHeight + 'px';
        }
      });
    });
  })();

;
// "Before You Go!" popup: same behaviour as the signup popup on the reference
// site (opens 15s after load, 1:00 countdown, email field). No backend: the
// email is only validated and the thank-you view shown. Once closed or
// submitted it stays hidden for 7 days in this browser.
(function () {
  var popup = document.getElementById('cm-popup');
  if (!popup) return;
  var KEY = 'cm-popup-dismissed-at';
  var DELAY_MS = 15000;
  var HIDE_DAYS = 7;
  try {
    var at = Number(localStorage.getItem(KEY) || 0);
    if (at && Date.now() - at < HIDE_DAYS * 864e5) return;
  } catch (e) {}

  var box = popup.querySelector('.cm-popup-box');
  var minEl = popup.querySelector('[data-cm-min]');
  var secEl = popup.querySelector('[data-cm-sec]');
  var form = popup.querySelector('.cm-popup-form');
  var input = form.querySelector('input');
  var error = form.querySelector('.cm-popup-error');
  var timer = null;

  function fit() {
    var s = Math.min(1, (window.innerWidth) / 780, (window.innerHeight - 20) / 522);
    box.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function startCountdown() {
    var left = 60;
    function draw() {
      minEl.textContent = pad(Math.floor(left / 60));
      secEl.textContent = pad(left % 60);
    }
    draw();
    timer = setInterval(function () {
      left = Math.max(0, left - 1);
      draw();
      if (!left) clearInterval(timer);
    }, 1000);
  }

  function open() {
    fit();
    popup.hidden = false;
    document.documentElement.classList.add('cm-popup-open');
    startCountdown();
  }

  function close() {
    popup.hidden = true;
    document.documentElement.classList.remove('cm-popup-open');
    if (timer) clearInterval(timer);
    try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
  }

  popup.querySelectorAll('[data-cm-popup-close]').forEach(function (el) {
    el.addEventListener('click', close);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !popup.hidden) close();
  });
  window.addEventListener('resize', function () { if (!popup.hidden) fit(); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
    error.textContent = 'This email is invalid.';
    error.hidden = ok;
    if (!ok) return;
    // Saved on the server, which emails the discount code and applies it at
    // checkout for this email (the reference site does this with Klaviyo).
    var button = form.querySelector('button[type="submit"], .cm-popup-claim');
    if (button) button.disabled = true;
    fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: input.value.trim(), source: 'popup' }),
    })
      .then(function (res) {
        if (!res.ok) throw new Error('subscribe failed with status ' + res.status);
        if (window.dataLayer) window.dataLayer.push({ event: 'popup_email_submitted' });
        popup.querySelector('[data-cm-popup-step="form"]').hidden = true;
        popup.querySelector('[data-cm-popup-step="done"]').hidden = false;
        if (timer) clearInterval(timer);
        try { localStorage.setItem(KEY, String(Date.now())); } catch (e2) {}
      })
      .catch(function (err) {
        console.error(err);
        error.textContent = 'Something went wrong. Please try again.';
        error.hidden = false;
      })
      .then(function () { if (button) button.disabled = false; });
  });

  setTimeout(open, DELAY_MS);
})();
