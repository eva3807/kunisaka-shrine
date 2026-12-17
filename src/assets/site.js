// ============================================================
//  國坂神社 公式サイト 共通スクリプト
//  ・スマホのメニュー開閉
//  ・期間が過ぎた案内（初詣バナーなど）を自動で隠す
//  ・初詣までのカウントダウン
//  ・ページ内目次の現在地表示
//  ・行事カレンダーと「次の行事」
// ============================================================
(function () {
  'use strict';

  var today = new Date();
  today.setHours(0, 0, 0, 0);

  function parseDate(s) {
    var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---------- 期間が過ぎたものを隠す（data-until="2027-01-15" の翌日から非表示） ----------
  document.querySelectorAll('[data-until]').forEach(function (el) {
    var until = parseDate(el.getAttribute('data-until'));
    if (until && today > until) el.remove();
  });
  // 授与期間が終わった授与品（data-period-to）も隠す
  document.querySelectorAll('[data-period-to]').forEach(function (el) {
    var to = parseDate(el.getAttribute('data-period-to'));
    if (to && today > to) el.remove();
  });

  // ---------- 旧サイト（1ページ構成）の「#授与品」などのリンクを新しいページへ案内 ----------
  if (document.body.classList.contains('home') && location.hash) {
    var OLD = {
      news: 'news/', history: 'yuisho/', deity: 'yuisho/#deity', precincts: 'yuisho/#precincts',
      events: 'gyoji/#annual', calendar: 'gyoji/', jyoyohin: 'jyoyohin/', goshuin: 'jyoyohin/#goshuin',
      shinto: 'yuisho/#manner', faq: 'access/#faq', media: 'sakuhin/', access: 'access/'
    };
    var dest = OLD[location.hash.slice(1)];
    var home = document.querySelector('.brand');
    if (dest && home) location.replace(home.getAttribute('href').replace(/\/?$/, '/') + dest);
  }

  // ---------- スマホのメニュー ----------
  var btn = document.getElementById('menuBtn');
  if (btn) {
    var drawer = document.getElementById('drawer');
    var header = document.querySelector('.site-header');
    var setOpen = function (open) {
      // お知らせバーの有無やスクロール位置に関わらず、ヘッダーの真下から開く
      if (open && drawer && header) drawer.style.top = Math.max(0, header.getBoundingClientRect().bottom) + 'px';
      document.body.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    };
    btn.addEventListener('click', function () { setOpen(!document.body.classList.contains('menu-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1000) setOpen(false); });
  }

  // ---------- ふわっと表示 ----------
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -60px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  // ---------- 初詣のカウントダウン ----------
  document.querySelectorAll('[data-countdown-start]').forEach(function (el) {
    var start = parseDate(el.getAttribute('data-countdown-start'));
    var end = parseDate(el.getAttribute('data-countdown-end')) || start;
    if (!start) return;
    if (today < start) {
      var days = Math.round((start - today) / 86400000);
      el.innerHTML = '初詣の授与期間まで あと<strong>' + days + '</strong>日';
    } else if (today <= end) {
      el.innerHTML = '<strong style="font-size:1.4rem">ただいま初詣の授与期間中です</strong>';
    } else {
      el.remove();
    }
  });

  // ---------- ページ内目次：いま見ている場所を強調 ----------
  var tocLinks = document.querySelectorAll('.toc a[href^="#"]');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var map = {};
    tocLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var tio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        tocLinks.forEach(function (a) { a.classList.remove('is-active'); });
        var a = map[en.target.id];
        if (a) {
          a.classList.add('is-active');
          a.scrollIntoView({ block: 'nearest', inline: 'center' });
        }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    Object.keys(map).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) tio.observe(sec);
    });
  }

  // ============================================================
  //  行事カレンダー／次の行事
  //  window.SHRINE_EVENTS（ビルド時に埋め込み）を使う
  // ============================================================
  var events = window.SHRINE_EVENTS || [];
  var grid = document.getElementById('calGrid');
  var upcomingEls = document.querySelectorAll('[data-upcoming]');

  function tagClass(e) {
    if (e.category === '正月') return 'shogatsu';
    if (e.category === '祭典') return 'saiten';
    return '';
  }

  // 同じ日に同名の行事が「年中行事」と「今年の予定」の両方にあれば、詳しい方（予定）を残す
  function dedupe(list) {
    var onceNames = {};
    list.forEach(function (e) { if (e.kind === 'once') onceNames[e.name] = true; });
    return list.filter(function (e) { return e.kind === 'once' || !onceNames[e.name]; });
  }

  function eventsOn(y, m, d) {
    return dedupe(events.filter(function (e) {
      if (e.kind === 'once') return e.year === y && e.month === m && e.day === d;
      return e.day && e.month === m && e.day === d;
    }));
  }

  function buildUpcoming(limit) {
    var list = [];
    events.forEach(function (e) {
      if (e.kind === 'once') {
        var dt = new Date(e.year, e.month - 1, e.day);
        if (dt >= today) list.push({ date: dt, event: e, approx: false });
        return;
      }
      var day = e.day || 1;
      var d2 = new Date(today.getFullYear(), e.month - 1, day);
      if (d2 < today && !(e.day == null && d2.getMonth() === today.getMonth())) {
        d2 = new Date(today.getFullYear() + 1, e.month - 1, day);
      }
      list.push({ date: d2, event: e, approx: !e.day });
    });
    list.sort(function (a, b) {
      if (a.date - b.date !== 0) return a.date - b.date;
      return (a.event.kind === 'once' ? 0 : 1) - (b.event.kind === 'once' ? 0 : 1);
    });
    var seen = {};
    return list.filter(function (it) {
      if (seen[it.event.name]) return false;
      seen[it.event.name] = true;
      return true;
    }).slice(0, limit);
  }

  upcomingEls.forEach(function (el) {
    var limit = +el.getAttribute('data-upcoming') || 4;
    var items = buildUpcoming(limit);
    if (!items.length) { el.innerHTML = '<p class="empty-note">予定はありません。</p>'; return; }
    el.innerHTML = items.map(function (it) {
      var e = it.event;
      var sub = [];
      if (it.approx) sub.push('日程は決まり次第お知らせします');
      if (e.time) sub.push(e.time);
      if (e.place) sub.push(e.place);
      var cat = e.category && e.category !== '祭典'
        ? '<span class="up-cat ' + tagClass(e) + '">' + escapeHtml(e.category) + '</span>' : '';
      var yearLabel = it.date.getFullYear() !== today.getFullYear() ? it.date.getFullYear() + '年 ' : '';
      return '<div class="up-item">' +
        '<div class="up-date"><span class="m">' + yearLabel + (it.date.getMonth() + 1) + '月</span>' +
        '<span class="d">' + (it.approx ? '―' : it.date.getDate()) + '</span></div>' +
        '<div class="up-body"><span class="name">' + escapeHtml(e.name) + '</span>' + cat +
        (sub.length ? '<div class="sub">' + escapeHtml(sub.join('　／　')) + '</div>' : '') +
        '</div></div>';
    }).join('');
  });

  if (!grid) return;

  var titleEl = document.getElementById('calTitle');
  var detailEl = document.getElementById('calDetail');
  var DOW = ['日', '月', '火', '水', '木', '金', '土'];
  var viewYear = today.getFullYear();
  var viewMonth = today.getMonth() + 1;
  var selectedKey = null;

  function render() {
    titleEl.textContent = viewYear + '年 ' + viewMonth + '月';
    grid.innerHTML = '';
    DOW.forEach(function (name, i) {
      var c = document.createElement('div');
      c.className = 'cal-dow' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '');
      c.textContent = name;
      grid.appendChild(c);
    });
    var first = new Date(viewYear, viewMonth - 1, 1);
    var dim = new Date(viewYear, viewMonth, 0).getDate();
    for (var i = 0; i < first.getDay(); i++) {
      var b = document.createElement('div');
      b.className = 'cal-cell empty';
      grid.appendChild(b);
    }
    for (var d = 1; d <= dim; d++) {
      (function (d) {
        var dow = new Date(viewYear, viewMonth - 1, d).getDay();
        var list = eventsOn(viewYear, viewMonth, d);
        var key = viewYear + '-' + viewMonth + '-' + d;
        var cell = document.createElement('div');
        cell.className = 'cal-cell' + (dow === 0 ? ' sun' : dow === 6 ? ' sat' : '');
        if (viewYear === today.getFullYear() && viewMonth === today.getMonth() + 1 && d === today.getDate()) cell.classList.add('today');
        if (selectedKey === key) cell.classList.add('selected');
        cell.innerHTML = '<span class="cal-num">' + d + '</span>';
        list.forEach(function (e) {
          var t = document.createElement('span');
          t.className = 'cal-tag ' + tagClass(e);
          t.textContent = e.name;
          t.title = e.name;
          cell.appendChild(t);
        });
        if (list.length) {
          cell.classList.add('has-event');
          cell.setAttribute('role', 'button');
          cell.setAttribute('tabindex', '0');
          cell.setAttribute('aria-label', viewMonth + '月' + d + '日 ' + list.map(function (e) { return e.name; }).join('、'));
          var show = function () { selectedKey = key; render(); detail(viewYear, viewMonth, d, list); };
          cell.addEventListener('click', show);
          cell.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); show(); } });
        }
        grid.appendChild(cell);
      })(d);
    }
  }

  function detail(y, m, d, list) {
    var wd = DOW[new Date(y, m - 1, d).getDay()];
    var html = '<p class="meta">' + y + '年' + m + '月' + d + '日（' + wd + '）</p>';
    list.forEach(function (e) {
      html += '<h4>' + escapeHtml(e.name) + (e.reading ? ' <small>（' + escapeHtml(e.reading) + '）</small>' : '') + '</h4>';
      var meta = [];
      if (e.time) meta.push(e.time);
      if (e.place) meta.push(e.place);
      if (meta.length) html += '<p class="meta">' + escapeHtml(meta.join('　／　')) + '</p>';
      if (e.body) html += '<p>' + escapeHtml(e.body) + '</p>';
    });
    detailEl.innerHTML = html;
  }

  document.getElementById('calPrev').addEventListener('click', function () {
    viewMonth--; if (viewMonth < 1) { viewMonth = 12; viewYear--; }
    selectedKey = null; render();
  });
  document.getElementById('calNext').addEventListener('click', function () {
    viewMonth++; if (viewMonth > 12) { viewMonth = 1; viewYear++; }
    selectedKey = null; render();
  });
  render();
})();
