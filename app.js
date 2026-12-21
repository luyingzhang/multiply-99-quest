(function () {
  'use strict';
  var KEY = 'kk99-v1';
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- 儲存 ---------- */
  function defaults() {
    return { stats: {}, days: {}, rounds: 0, stickers: [], sound: true, min: 2, max: 5, wrongOnly: false };
  }
  var S = load();
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY));
      if (o && typeof o === 'object') return Object.assign(defaults(), o);
    } catch (e) {}
    return defaults();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- 日期 / 連續天數 ---------- */
  function dkey(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function daysAgo(n) { var d = new Date(); d.setDate(d.getDate() - n); return d; }
  function streak() {
    var n = 0, i = S.days[dkey(new Date())] ? 0 : 1;
    while (S.days[dkey(daysAgo(i))]) { n++; i++; }
    return n;
  }

  /* ---------- 貼紙 / 小動物 ---------- */
  var STICKERS = [
    { id: 'r1', e: '⭐', n: '第一顆星', d: '完成 1 回合', t: function (c) { return S.rounds >= 1; } },
    { id: 'p1', e: '💯', n: '全對小達人', d: '一回合 10 題全對', t: function (c) { return c.perfect; } },
    { id: 's2', e: '🌱', n: '小嫩芽', d: '連續 2 天練習', t: function () { return streak() >= 2; } },
    { id: 'r3', e: '🐱', n: '小貓咪', d: '累積 3 回合', t: function () { return S.rounds >= 3; } },
    { id: 's3', e: '🌈', n: '彩虹', d: '連續 3 天練習', t: function () { return streak() >= 3; } },
    { id: 'r5', e: '🚀', n: '小火箭', d: '累積 5 回合', t: function () { return S.rounds >= 5; } },
    { id: 's5', e: '🦄', n: '獨角獸', d: '連續 5 天練習', t: function () { return streak() >= 5; } },
    { id: 'r10', e: '🐼', n: '熊貓', d: '累積 10 回合', t: function () { return S.rounds >= 10; } },
    { id: 's7', e: '👑', n: '皇冠', d: '連續 7 天練習', t: function () { return streak() >= 7; } },
    { id: 'r20', e: '🐉', n: '小龍', d: '累積 20 回合', t: function () { return S.rounds >= 20; } },
    { id: 's14', e: '🏆', n: '冠軍獎盃', d: '連續 14 天練習', t: function () { return streak() >= 14; } },
    { id: 'r40', e: '🌟', n: '九九大師', d: '累積 40 回合', t: function () { return S.rounds >= 40; } }
  ];
  var PET = [
    { at: 0, e: '🥚', n: '一顆蛋，等你來孵化' },
    { at: 1, e: '🐣', n: '小雞破殼了' },
    { at: 3, e: '🐥', n: '小雞長大了一點' },
    { at: 6, e: '🐤', n: '毛茸茸的小鳥' },
    { at: 10, e: '🐔', n: '神氣的大公雞' },
    { at: 16, e: '🦚', n: '華麗的孔雀' },
    { at: 25, e: '🦄', n: '閃亮的獨角獸' }
  ];
  function pet() {
    var p = PET[0];
    PET.forEach(function (x) { if (S.rounds >= x.at) p = x; });
    return p;
  }
  function unlock(ctx) {
    var got = [];
    STICKERS.forEach(function (s) {
      if (S.stickers.indexOf(s.id) < 0 && s.t(ctx)) { S.stickers.push(s.id); got.push(s); }
    });
    return got;
  }

  /* ---------- 音效 ---------- */
  var ac = null;
  function beep(freqs) {
    if (!S.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var t = ac.currentTime;
      freqs.forEach(function (f, i) {
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * 0.13);
        g.gain.exponentialRampToValueAtTime(0.2, t + i * 0.13 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.13 + 0.14);
        o.connect(g); g.connect(ac.destination);
        o.start(t + i * 0.13); o.stop(t + i * 0.13 + 0.16);
      });
    } catch (e) {}
  }
  function renderSound() {
    var b = $('nav-sound');
    b.textContent = S.sound ? '🔊 音效開' : '🔇 音效關';
    b.setAttribute('aria-pressed', String(S.sound));
  }

  /* ---------- 畫面切換 ---------- */
  var screens = ['home', 'quiz', 'result', 'album', 'parent'];
  var cur = 'home';
  function show(name, focusId) {
    cur = name;
    screens.forEach(function (s) { $('s-' + s).hidden = s !== name; });
    window.scrollTo(0, 0);
    var f = $(focusId || 'main');
    if (f) { if (!f.hasAttribute('tabindex')) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
  }

  /* ---------- 首頁 ---------- */
  function fillSelect(sel) {
    for (var i = 1; i <= 9; i++) {
      var o = document.createElement('option'); o.value = i; o.textContent = i; sel.appendChild(o);
    }
  }
  function renderHome() {
    var p = pet(), st = streak();
    $('home-pet').textContent = p.e;
    $('home-pet-text').textContent = p.n + '（已完成 ' + S.rounds + ' 回合）';
    $('home-streak').textContent = st > 0 ? '🔥 連續練習 ' + st + ' 天' : '今天來練一回合，開始你的連續紀錄吧！';
    $('r-min').value = S.min; $('r-max').value = S.max;
    $('wrong-only').checked = S.wrongOnly;
    $('range-note').textContent = '';
  }
  function readRange() {
    var a = +$('r-min').value, b = +$('r-max').value;
    if (a > b) { var t = a; a = b; b = t; $('r-min').value = a; $('r-max').value = b; }
    S.min = a; S.max = b; S.wrongOnly = $('wrong-only').checked; save();
  }

  /* ---------- 出題 ---------- */
  function keyOf(a, b) { return Math.min(a, b) + '×' + Math.max(a, b); }
  function miss(k) { return (S.stats[k] && S.stats[k].m) || 0; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pickWeighted(list, n) {
    var pool = list.slice(), out = [];
    while (out.length < n && pool.length) {
      var tot = 0;
      pool.forEach(function (p) { tot += 1 + 2 * miss(keyOf(p[0], p[1])); });
      var r = Math.random() * tot, idx = 0;
      for (; idx < pool.length; idx++) {
        r -= 1 + 2 * miss(keyOf(pool[idx][0], pool[idx][1]));
        if (r <= 0) break;
      }
      if (idx >= pool.length) idx = pool.length - 1;
      out.push(pool.splice(idx, 1)[0]);
    }
    return out;
  }
  function buildQuestions() {
    var all = [];
    for (var a = S.min; a <= S.max; a++) for (var b = a; b <= S.max; b++) all.push([a, b]);
    var qs = [];
    if (S.wrongOnly) {
      var wr = all.filter(function (p) { return miss(keyOf(p[0], p[1])) > 0; });
      if (!wr.length) return null;
      qs = shuffle(wr).slice(0, 10);
      var rest = all.filter(function (p) { return qs.indexOf(p) < 0; });
      qs = qs.concat(pickWeighted(rest, 10 - qs.length));
    } else {
      qs = pickWeighted(all, 10);
    }
    var base = qs.slice();
    while (qs.length < 10) qs.push(base[qs.length % base.length]);
    return shuffle(qs).map(function (p) { return Math.random() < 0.5 ? [p[0], p[1]] : [p[1], p[0]]; });
  }

  /* ---------- 測驗 ---------- */
  var Q = null;
  function startRound() {
    readRange();
    var qs = buildQuestions();
    if (!qs) {
      $('range-note').textContent = '這個範圍目前沒有「常錯」的題目，太棒了！先取消勾選，或換個範圍練習。';
      show('home', 'range-note');
      return;
    }
    Q = { qs: qs, i: 0, score: 0, wrong: [], typed: '', answered: false };
    show('quiz', 'q-progress');
    showQ();
  }
  function buildPad() {
    var pad = $('pad'), html = '';
    [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (n) { html += '<button type="button" data-k="' + n + '">' + n + '</button>'; });
    html += '<button type="button" class="del" data-k="del" aria-label="刪除">⌫</button>';
    html += '<button type="button" data-k="0">0</button>';
    html += '<button type="button" class="act" data-k="ok">確定</button>';
    pad.innerHTML = html;
  }
  function showQ() {
    var q = Q.qs[Q.i];
    Q.typed = ''; Q.answered = false;
    $('q-progress').textContent = '第 ' + (Q.i + 1) + ' 題 / 共 10 題';
    $('q-bar').style.width = (Q.i * 10) + '%';
    $('q-text').textContent = q[0] + ' × ' + q[1] + ' = ?';
    $('q-text').setAttribute('aria-label', q[0] + ' 乘以 ' + q[1] + ' 等於多少');
    renderAnswer();
    $('q-feedback').textContent = ''; $('q-feedback').className = 'feedback';
    $('q-visual').innerHTML = '';
    $('pad').classList.remove('off');
    $('q-next').hidden = true;
  }
  function renderAnswer() { $('q-answer').textContent = Q.typed || ' '; }
  function press(k) {
    if (!Q || Q.answered) return;
    if (k === 'del') Q.typed = Q.typed.slice(0, -1);
    else if (k === 'ok') return submit();
    else if (Q.typed.length < 3) Q.typed += k;
    renderAnswer();
  }
  function visual(a, b) {
    var h = '', icons = ['⭐', '🍎', '🐟', '🌸'], ic = icons[(a + b) % icons.length];
    for (var r = 0; r < a; r++) {
      h += '<div class="vrow" aria-hidden="true">';
      for (var c = 0; c < b; c++) h += ic;
      h += '</div>';
    }
    h += '<small>' + a + ' 排，每排 ' + b + ' 個，一共 ' + (a * b) + ' 個</small>';
    return h;
  }
  function submit() {
    if (!Q.typed) { $('q-feedback').textContent = '先輸入答案喔'; return; }
    var q = Q.qs[Q.i], ans = q[0] * q[1], k = keyOf(q[0], q[1]);
    var st = S.stats[k] || (S.stats[k] = { r: 0, w: 0, m: 0 });
    Q.answered = true;
    var fb = $('q-feedback');
    if (+Q.typed === ans) {
      Q.score++; st.r++; st.m = Math.max(0, st.m - 1);
      fb.textContent = '✅ 答對了！' + q[0] + ' × ' + q[1] + ' = ' + ans;
      fb.className = 'feedback ok';
      beep([660, 880]);
    } else {
      st.w++; st.m++;
      Q.wrong.push(k);
      fb.textContent = '❌ 差一點！正確答案是 ' + ans;
      fb.className = 'feedback bad';
      $('q-visual').innerHTML = visual(q[0], q[1]);
      beep([300, 220]);
    }
    save();
    $('pad').classList.add('off');
    $('q-bar').style.width = ((Q.i + 1) * 10) + '%';
    var nx = $('q-next');
    nx.textContent = Q.i >= 9 ? '看結果 🎉' : '下一題 ➜';
    nx.hidden = false; nx.focus();
  }
  function next() {
    if (!Q || !Q.answered) return;
    if (Q.i >= 9) return finish();
    Q.i++; showQ();
    $('q-progress').focus();
  }
  function finish() {
    var today = dkey(new Date());
    S.days[today] = (S.days[today] || 0) + 1;
    S.rounds++;
    var got = unlock({ perfect: Q.score === 10 });
    save();
    var msg = Q.score === 10 ? '太厲害了，全對！🎉' : Q.score >= 7 ? '很棒喔，繼續加油！' : '練習就會進步，明天再來！';
    $('res-score').textContent = '答對 ' + Q.score + ' / 10　' + msg;
    var p = pet();
    var pe = $('res-pet'); pe.textContent = p.e; pe.classList.remove('pop'); void pe.offsetWidth; pe.classList.add('pop');
    $('res-pet-text').textContent = p.n;
    var nh = '';
    if (got.length) {
      nh = '<p class="big">獲得新貼紙！</p>';
      got.forEach(function (s) { nh += '<span class="newstk"><span class="em">' + s.e + '</span> ' + s.n + '</span>'; });
    }
    $('res-new').innerHTML = nh;
    var st = streak();
    $('res-streak').textContent = '🔥 連續練習 ' + st + ' 天';
    var wh = '';
    if (Q.wrong.length) {
      var uniq = Q.wrong.filter(function (x, i) { return Q.wrong.indexOf(x) === i; });
      wh = '<p>這回合要再看看：<strong>' + uniq.join('、') + '</strong></p>';
    }
    $('res-wrong').innerHTML = wh;
    if (Q.score === 10) beep([523, 659, 784, 1046]); else beep([523, 659, 784]);
    Q = null;
    show('result', 'h-result');
  }

  /* ---------- 貼紙本 ---------- */
  function renderAlbum() {
    var n = S.stickers.length;
    $('album-summary').textContent = '已收集 ' + n + ' / ' + STICKERS.length + ' 張，目前連續 ' + streak() + ' 天。';
    var h = '';
    STICKERS.forEach(function (s) {
      var ok = S.stickers.indexOf(s.id) >= 0;
      h += '<li class="' + (ok ? '' : 'lock') + '"><span class="em" aria-hidden="true">' + (ok ? s.e : '❔') + '</span><strong>' +
        (ok ? s.n : '尚未解鎖') + '</strong><br>' + s.d + (ok ? '（已解鎖）' : '') + '</li>';
    });
    $('album').innerHTML = h;
  }

  /* ---------- 家長頁 ---------- */
  var WD = ['日', '一', '二', '三', '四', '五', '六'];
  function renderParent() {
    var vals = [], max = 1, sum = 0, i;
    for (i = 6; i >= 0; i--) {
      var d = daysAgo(i), v = S.days[dkey(d)] || 0;
      vals.push({ l: (d.getMonth() + 1) + '/' + d.getDate() + '(' + WD[d.getDay()] + ')', v: v });
      max = Math.max(max, v); sum += v;
    }
    $('week').innerHTML = vals.map(function (x) {
      return '<div class="col"><span>' + x.v + '</span><div class="bar' + (x.v ? '' : ' zero') + '" style="height:' + Math.round(x.v / max * 120) + 'px"></div><span>' + x.l + '</span></div>';
    }).join('');
    $('week-sum').textContent = '最近七天共練習 ' + sum + ' 回合（每回合 10 題）。';
    var rows = Object.keys(S.stats).map(function (k) { var s = S.stats[k]; return { k: k, r: s.r, w: s.w }; })
      .filter(function (x) { return x.w > 0; })
      .sort(function (a, b) { return b.w - a.w || a.k.localeCompare(b.k); }).slice(0, 10);
    if (!rows.length) { $('wrong-list').innerHTML = '<p>目前還沒有答錯的紀錄。</p>'; return; }
    var h = '<table><thead><tr><th scope="col">題目</th><th scope="col">答錯</th><th scope="col">答對</th><th scope="col">答案</th></tr></thead><tbody>';
    rows.forEach(function (x) {
      var p = x.k.split('×');
      h += '<tr><td>' + p[0] + ' × ' + p[1] + '</td><td>' + x.w + ' 次</td><td>' + x.r + ' 次</td><td>' + (p[0] * p[1]) + '</td></tr>';
    });
    $('wrong-list').innerHTML = h + '</tbody></table>';
  }

  /* ---------- 事件 ---------- */
  function goHome() { renderHome(); show('home', 'h-home'); }
  function init() {
    fillSelect($('r-min')); fillSelect($('r-max'));
    buildPad(); renderSound(); renderHome();
    $('range-form').addEventListener('submit', function (e) { e.preventDefault(); startRound(); });
    document.querySelectorAll('.chip').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-q').split('-');
        $('r-min').value = p[0]; $('r-max').value = p[1];
      });
    });
    $('pad').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (b) press(b.getAttribute('data-k'));
    });
    $('q-next').addEventListener('click', next);
    $('q-quit').addEventListener('click', function () {
      if (confirm('要離開這回合嗎？這回合不會計入。')) { Q = null; goHome(); }
    });
    $('res-again').addEventListener('click', startRound);
    $('res-home').addEventListener('click', goHome);
    $('nav-home').addEventListener('click', function () { if (cur === 'quiz' && !confirm('要離開這回合嗎？')) return; Q = null; goHome(); });
    $('nav-album').addEventListener('click', function () { if (cur === 'quiz') { if (!confirm('要離開這回合嗎？')) return; Q = null; } renderAlbum(); show('album', 'h-album'); });
    $('nav-parent').addEventListener('click', function () { if (cur === 'quiz') { if (!confirm('要離開這回合嗎？')) return; Q = null; } renderParent(); $('clear-msg').textContent = ''; show('parent', 'h-parent'); });
    $('nav-sound').addEventListener('click', function () { S.sound = !S.sound; save(); renderSound(); beep([660]); });
    $('clear-all').addEventListener('click', function () {
      if (confirm('確定要清除所有練習紀錄、貼紙與設定嗎？此動作無法復原。')) {
        try { localStorage.removeItem(KEY); } catch (e) {}
        S = defaults(); renderParent(); renderHome(); renderSound();
        $('clear-msg').textContent = '已清除所有紀錄。';
      }
    });
    document.addEventListener('keydown', function (e) {
      if (cur !== 'quiz' || !Q || e.ctrlKey || e.metaKey || e.altKey) return;
      if (Q.answered) {
        if (e.key === 'Enter' && document.activeElement !== $('q-next')) { e.preventDefault(); next(); }
        return;
      }
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); press('del'); }
      else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
    });
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }
  init();
})();
