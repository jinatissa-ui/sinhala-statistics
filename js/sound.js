/* sound.js – සංඛ්‍යානය පොතේ සවුන්ඩ් සහ ළමයින්ට ආකර්ෂණීය effects
   භාවිතය:  pages/ ඇතුළත:  <script src="../js/sound.js"></script>   (</head> ට කලින්)
            index.html:      <script src="js/sound.js"></script>
   - කිසිදු ශබ්ද ගොනුවක් අවශ්‍ය නැත (ශබ්ද බ්‍රවුසරයෙන්ම සාදයි)
   - බටන් / කොටු / රූප ක්ලික් කළ විට ස්වයංක්‍රීයව ශබ්දය වැදේ
   - නිවැරදි (✓ ✔) / වැරදි (✗ ✖) සලකුණු දිස්වූ විට ශබ්ද, 🎉 ට කොන්ෆෙටි
   - විශේෂ ශබ්දයක් අවශ්‍ය නම්:  data-snd="note | pop | ding | oops | win | none ..."  */
(function () {
  'use strict';
  if (window.UJSound) return;

  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, master = null, soft = null, noiseBuf = null;
  var muted = false;
  var reduceMotion = false;
  try { reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  /* ---------- Audio engine ---------- */
  function ensure() {
    if (!AC) return false;
    try {
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
        soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2400; soft.connect(master);
      }
      if (ctx.state !== 'running') { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); }
      return true;
    } catch (e) { return false; }
  }

  function tone(f, t0, dur, type, vol, f2, dest) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function swoosh(t0, dur, f1, f2, vol) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(f1, t0); bp.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(bp); bp.connect(g); g.connect(master);
    s.start(t0); s.stop(t0 + dur + 0.05);
  }

  /* ---------- Sounds ---------- */
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568, 1760];
  var noteIdx = 0, lastNote = 0;
  var S = {};

  S.pop = function (t) { tone(520, t, 0.09, 'sine', 0.32, 900); };
  S.note = function (t) {            // අඛණ්ඩව ක්ලික් කරද්දී ස්වර ඉහළට නගී 🎵
    var now = Date.now();
    if (now - lastNote > 1400) noteIdx = 0;
    lastNote = now;
    var f = SCALE[noteIdx % SCALE.length]; noteIdx++;
    tone(f, t, 0.2, 'triangle', 0.28);
    tone(f * 2, t, 0.12, 'sine', 0.05);
  };
  S.thud = function (t) { tone(170, t, 0.12, 'sine', 0.3, 100); };
  S.ding = function (t) {
    tone(783.99, t, 0.18, 'sine', 0.3);
    tone(1046.5, t + 0.09, 0.32, 'sine', 0.3);
  };
  S.oops = function (t) {            // මෘදු "අපොයි" – බිය නොවන ලෙස
    tone(380, t, 0.18, 'triangle', 0.26, 290);
    tone(290, t + 0.16, 0.3, 'triangle', 0.24, 220);
  };
  S.win = function (t) {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { tone(f, t + i * 0.085, 0.22, 'triangle', 0.27); });
    [1046.5, 1318.5, 1568].forEach(function (f) { tone(f, t + 0.46, 0.55, 'sine', 0.14); });
  };
  S.reset = function (t) { swoosh(t, 0.22, 2600, 500, 0.35); tone(600, t, 0.18, 'sine', 0.14, 300); };
  S.next = function (t) { swoosh(t, 0.2, 600, 2600, 0.3); };
  S.page = function (t) { swoosh(t, 0.2, 1100, 3200, 0.32); tone(900, t + 0.14, 0.05, 'sine', 0.12); };
  S.honk = function (t) {            // සෙල්ලම් කාර් "පීප් පීප්" 🚘
    tone(440, t, 0.11, 'square', 0.1, null, soft);
    tone(554, t + 0.14, 0.14, 'square', 0.1, null, soft);
  };
  S.animal = function (t, a) {
    if (a === 'elephant') { tone(230, t, 0.28, 'sawtooth', 0.16, 480, soft); tone(480, t + 0.27, 0.3, 'sawtooth', 0.13, 260, soft); }
    else if (a === 'cat') { tone(560, t, 0.16, 'triangle', 0.28, 980); tone(980, t + 0.15, 0.3, 'triangle', 0.24, 430); }
    else if (a === 'dog') { tone(330, t, 0.11, 'sawtooth', 0.2, 190, soft); tone(310, t + 0.15, 0.13, 'sawtooth', 0.2, 170, soft); }
    else if (a === 'pig') { tone(240, t, 0.1, 'sawtooth', 0.18, 170, soft); tone(190, t + 0.11, 0.15, 'sawtooth', 0.18, 280, soft); tone(260, t + 0.27, 0.1, 'sawtooth', 0.16, 180, soft); }
    else if (a === 'rabbit') { tone(1300, t, 0.07, 'sine', 0.22, 1700); tone(1500, t + 0.1, 0.08, 'sine', 0.22, 1900); }
    else S.note(t);
  };

  function play(name, arg) {
    if (muted || !name || !ensure()) return;
    var fn = S[name];
    if (!fn) return;
    try { fn(ctx.currentTime + 0.005, arg); } catch (e) {}
  }

  /* ---------- Visual fun ---------- */
  var STARS = ['⭐', '✨', '🌟', '💫'];
  function sparkle(x, y) {
    if (reduceMotion || !document.body) return;
    if (document.querySelectorAll('.uj-spark').length > 10) return;
    var s = document.createElement('span');
    s.className = 'uj-spark';
    s.textContent = STARS[Math.floor(Math.random() * STARS.length)];
    s.style.left = x + 'px'; s.style.top = y + 'px';
    document.body.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 850);
  }

  function confetti() {
    if (reduceMotion || !document.body) return;
    var box = document.createElement('div');
    box.className = 'uj-confetti';
    var em = ['🎉', '⭐', '🌟', '✨', '🎈', '💛'];
    var cols = ['#ff5252', '#ffb300', '#43a047', '#1e88e5', '#8e24aa', '#ec407a'];
    for (var i = 0; i < 34; i++) {
      var p = document.createElement('i');
      p.style.left = (Math.random() * 100) + '%';
      p.style.animationDelay = (Math.random() * 0.5) + 's';
      p.style.animationDuration = (1.6 + Math.random() * 1.2) + 's';
      if (i % 3 === 0) { p.textContent = em[i % em.length]; p.style.fontSize = '20px'; }
      else { p.style.background = cols[i % cols.length]; }
      box.appendChild(p);
    }
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 3300);
  }

  function injectCSS() {
    if (document.getElementById('uj-style')) return;
    var st = document.createElement('style');
    st.id = 'uj-style';
    st.textContent =
      'html{-webkit-tap-highlight-color:transparent;-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
      'button,select,[onclick],.cell,.sector,.num-btn{touch-action:manipulation}' +
      'button{transition:transform .08s ease,filter .15s ease}' +
      'button:not(:disabled):active{transform:scale(.93);filter:brightness(1.12)}' +
      '.btn,.nav-btn{min-height:36px}' +
      '.btn-action{font-size:14px!important;padding:7px 12px!important}' +
      '.num-btn{font-size:15px!important;padding:7px 10px!important;min-width:36px}' +
      '.emoji-box span:active{transform:scale(1.5)}' +
      'svg[viewBox]{max-width:100%;height:auto}' +
      'body{animation:uj-in .3s ease-out}' +
      '@keyframes uj-in{from{opacity:0}to{opacity:1}}' +
      '.uj-spark{position:fixed;pointer-events:none;z-index:99998;font-size:22px;line-height:1;animation:uj-float .8s ease-out forwards}' +
      '@keyframes uj-float{0%{transform:translate(-50%,-50%) scale(.4);opacity:1}100%{transform:translate(-50%,-90px) scale(1.25);opacity:0}}' +
      '.uj-confetti{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden;z-index:99999}' +
      '.uj-confetti i{position:absolute;top:-24px;width:9px;height:14px;border-radius:2px;font-style:normal;animation:uj-fall linear forwards}' +
      '@keyframes uj-fall{to{transform:translateY(110vh) rotate(540deg);opacity:.9}}' +
      '@media (prefers-reduced-motion:reduce){body{animation:none}}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- ක්ලික් ශබ්ද ---------- */
  var ANIMALS = { elephant: 1, pig: 1, dog: 1, cat: 1, rabbit: 1 };

  function classify(el) {
    var snd = el.getAttribute('data-snd');
    if (snd) return snd;
    var oc = el.getAttribute('onclick') || '';
    var id = el.id || '';
    var m = oc.match(/countAnimal\([^,]+,\s*'(\w+)'/);
    if (m && ANIMALS[m[1]]) return 'animal:' + m[1];
    m = id.match(/^btn-(\w+)$/);
    if (m && ANIMALS[m[1]]) return 'animal:' + m[1];
    if (/^btn-20\d\d$/.test(id)) return 'honk';
    if (el.classList && el.classList.contains('clicked')) return 'thud';
    if (/reset|relod|restart|test\(|clear|cls\(|res\(/i.test(oc)) return 'reset';
    if (/next|nxt\(/i.test(oc)) return 'next';
    var cl = el.classList;
    if (cl && (cl.contains('cell') || cl.contains('sector') || cl.contains('num-btn') || cl.contains('btn-animal') ||
        cl.contains('num-badge') || cl.contains('freq-btn') || cl.contains('clickable-bar'))) return 'note';
    if (el.parentNode && el.parentNode.classList && el.parentNode.classList.contains('emoji-box')) return 'note';
    return 'pop';
  }

  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el = t.closest('[data-snd],button,[onclick],.cell,.sector,select,a[href]');
    if (!el || el.disabled) return;
    var k = classify(el);
    if (k === 'none') return;
    var arg;
    if (k.indexOf('animal:') === 0) { arg = k.slice(7); k = 'animal'; }
    play(k, arg);
    if (k === 'note' || k === 'animal' || k === 'honk') {
      var x = e.clientX, y = e.clientY;
      if (!x && !y) { var r = el.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
      sparkle(x, y);
    }
  }

  /* ---------- නිවැරදි / වැරදි පිළිතුරු හඳුනා ශබ්ද ---------- */
  var GOOD = /[✓✔]/g, BAD = /[✗✖✘❌]/g;
  function count(str) {
    return { g: (str.match(GOOD) || []).length, b: (str.match(BAD) || []).length, party: str.indexOf('🎉') > -1 };
  }
  // "ලකුණු: 80%"  හෝ  "ලකුණු ... 7 / 10"  වලින් ප්‍රතිශතය ගනී
  function pctOf(str) {
    var m = str.match(/ලකුණු[^0-9]{0,30}(\d+)\s*%/);
    if (m) return parseInt(m[1], 10);
    m = str.match(/ලකුණු[^0-9]{0,40}(\d+)\s*\/\s*(\d+)/);
    if (m && +m[2] > 0) return Math.round(+m[1] / +m[2] * 100);
    return null;
  }
  function isMine(nodes) {
    return nodes.length > 0 && Array.prototype.every.call(nodes, function (n) {
      return typeof n.className === 'string' && n.className.indexOf('uj-') === 0;
    });
  }
  function visible(el) {
    try { return getComputedStyle(el).display !== 'none'; } catch (e) { return false; }
  }

  var lastResult = 0;
  function result(kind) {
    var now = Date.now();
    if (now - lastResult < 150) return;
    lastResult = now;
    setTimeout(function () {
      if (kind === 'win') { play('win'); confetti(); }
      else if (kind === 'ding') play('ding');
      else if (kind === 'oops') play('oops');
    }, 90);
  }

  function observe() {
    if (!window.MutationObserver || !document.body) return;
    var mo = new MutationObserver(function (list) {
      var good = 0, bad = 0, party = false, win = false, lose = false, pct = null, done = false;
      list.forEach(function (m) {
        if (m.type === 'childList') {
          if (isMine(m.addedNodes) || isMine(m.removedNodes)) return;   // sparkle / confetti තමන්ගේම
          Array.prototype.forEach.call(m.addedNodes, function (n) {
            var c = count(n.textContent || '');
            good += c.g; bad += c.b; party = party || c.party;
          });
          if (m.addedNodes.length && m.target !== document.body) {
            var p = pctOf(m.target.textContent || '');
            if (p !== null) pct = p;
          }
        } else if (m.type === 'characterData') {
          var c2 = count(m.target.data || '');
          good += c2.g; bad += c2.b; party = party || c2.party;
        } else if (m.type === 'attributes') {
          var t = m.target;
          if (t.id === 'umnxt' && visible(t)) done = true;
          if (t.id === 'successMsg' && visible(t)) win = true;
          if (t.id === 'scoreContainer' && visible(t)) {
            var f = document.getElementById('finalScore');
            var p = f ? parseInt(f.textContent, 10) : 0;
            if (p >= 70) win = true; else lose = true;
          }
        }
      });
      if (win || (party && bad === 0)) result('win');
      else if (pct !== null) result(pct === 100 ? 'win' : pct >= 70 ? 'ding' : 'oops');
      else if (done) result('ding');
      else if (bad > 0 || lose) result('oops');
      else if (good >= 2) result('win');
      else if (good === 1) result('ding');
    });
    mo.observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  }

  /* ---------- ආරම්භය ---------- */
  function unlock() { if (!muted) ensure(); }
  ['pointerdown', 'touchstart', 'touchend', 'keydown', 'click'].forEach(function (ev) {
    document.addEventListener(ev, unlock, { capture: true, passive: true });
  });
  document.addEventListener('click', onClick, true);

  // index.html (මව් පිටුව) මගින් mute තත්ත්වය iframe වලට යවයි
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (d && typeof d === 'object' && 'ujSoundMuted' in d) muted = !!d.ujSoundMuted;
  });

  function init() { injectCSS(); observe(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.UJSound = {
    play: play,
    confetti: confetti,
    sparkle: sparkle,
    setMuted: function (b) { muted = !!b; },
    isMuted: function () { return muted; }
  };
})();
