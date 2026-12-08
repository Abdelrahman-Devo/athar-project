'use strict';
// أثر | Athar — موقع بسيط بلا خادم ولا حسابات. كل البيانات محفوظة على جهازك فقط (localStorage).
const KEY = 'athar-v1';
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const KINDS = { achievement: 'إنجاز', reflection: 'تأمل', lesson: 'درس', moment: 'موقف', change: 'تغيير لاحظته' };
const SUGGESTED = ['المحافظة على الصلاة', 'قراءة القرآن', 'حفظ القرآن', 'أذكار الصباح والمساء', 'طلب العلم الشرعي', 'تحسين الأخلاق', 'التوبة وترك العادات السيئة', 'بناء عادات إيمانية جديدة'];

let mem = null;
const blank = () => ({ habits: [], logs: {}, goals: [], journal: [], theme: null, name: '' });
function load() {
  try { const s = localStorage.getItem(KEY); if (s) return Object.assign(blank(), JSON.parse(s)); } catch (e) { /* storage blocked */ }
  return mem || blank();
}
let S = load();
function save() { mem = S; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => iso(new Date());
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
const hijri = () => { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch (e) { return ''; } };
const greg = () => new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
const count = (hid, date) => (S.logs[date] && S.logs[date][hid]) || 0;
const dueOn = (h, d) => h.active && h.days.includes(d.getDay());

function applyTheme() {
  const t = S.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = t;
}

// ───────── Views ─────────
const IC = {
  today: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  habits: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  journey: '<path d="M5 21V4"/><path d="M5 5h12l-2.5 4 2.5 4H5"/>',
  journal: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M9 8.5h6"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'
};
const svgI = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

// بصمة زخرفية تُستخدم خلفية للبطاقة الرئيسية
function printBg() {
  let r = '';
  for (let i = 0; i < 11; i++) r += `<ellipse class="ridge" cx="60" cy="78" rx="${7 + i * 5.1}" ry="${9 + i * 6.3}" pathLength="100" stroke-dasharray="${86 - (i % 3) * 6} 14" stroke-dashoffset="${(i * 23) % 100}"/>`;
  return `<div class="print" aria-hidden="true"><svg viewBox="0 0 120 156">${r}</svg></div>`;
}
function ring(pct) {
  const off = 314.16 * (1 - pct / 100);
  return `<div class="ring" role="img" aria-label="تقدم اليوم ${pct}%"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="50"/><circle class="fg" cx="60" cy="60" r="50" style="stroke-dashoffset:${off}"/></svg><b>${pct}<small>%</small></b></div>`;
}
const SHORT = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
function weekStrip() {
  let h = '';
  for (let i = 6; i >= 0; i--) {
    const d = daysAgo(i), k = iso(d);
    const any = S.habits.some(x => count(x.id, k) > 0);
    h += `<div><i class="${any ? 'f' : ''} ${i === 0 ? 'now' : ''}">${any ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ''}</i>${SHORT[d.getDay()]}</div>`;
  }
  return `<div class="days" aria-label="نشاط آخر سبعة أيام">${h}</div>`;
}
const MSG = {
  none: ['يوم جديد، أثر جديد.', 'ابدأ بخطوة صغيرة، هي كل ما تحتاجه الآن.', 'أول خطوة هي الأصعب، وأنت قادر عليها.'],
  part: ['كمّل، باقي القليل.', 'بدأت، وهذا أهم ما في الأمر.', 'كل خطوة تسجّلها لها أثر.'],
  all: ['أتممت يومك. تقبّل الله منك.', 'يوم موفّق، أثرك يكبر يومًا بعد يوم.']
};
const pick = a => a[new Date().getDate() % a.length];
let popId = null, celebrate = false;
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  const colors = ['#F2B544', '#12926A', '#3CCB97', '#D9F3E7', '#0B3D2E'];
  for (let i = 0; i < 28; i++) {
    const p = document.createElement('i');
    p.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${Math.random() * .5}s;transform:rotate(${Math.random() * 360}deg)`;
    box.appendChild(p);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 2800);
  try { navigator.vibrate && navigator.vibrate(30); } catch (e) { /* ignore */ }
}

const views = {
  today() {
    const d = new Date(), t = today();
    const due = S.habits.filter(h => dueOn(h, d));
    const done = due.filter(h => count(h.id, t) >= h.times).length;
    const pct = due.length ? Math.round(done / due.length * 100) : 0;
    const anyRecent = [0, 1, 2].some(i => S.habits.some(h => count(h.id, iso(daysAgo(i))) > 0));
    const gentle = S.habits.length && !anyRecent
      ? `<div class="note">تقدر تبدأ من جديد، وخطوة صغيرة النهارده أفضل من انتظار الوقت المثالي.</div>` : '';
    const msg = !due.length ? 'ابدأ بعادة صغيرة تناسبك.' : pick(done === due.length ? MSG.all : done ? MSG.part : MSG.none);
    const sub = due.length ? `${done} من ${due.length} عادات اليوم` : '';
    return `<section class="hero">${printBg()}<div><div class="date">${esc(hijri())}<br>${esc(greg())}</div>
        <h1>أهلًا${S.name ? ' ' + esc(S.name) : ''}</h1><p>${msg}</p><p class="small" style="opacity:.75">${sub}</p></div>${ring(pct)}</section>
      ${gentle}
      <h2>أسبوعك</h2>${weekStrip()}
      <h2>عادات اليوم</h2>
      ${due.length ? `<div class="list">${due.map(h => { const c = count(h.id, t), full = c >= h.times; return `<div class="item ${full ? 'done' : ''}">
          <button class="check ${full ? 'on' : ''} ${h.id === popId ? 'pop' : ''}" data-a="log" data-id="${h.id}" ${full ? 'disabled' : ''} aria-label="${full ? 'تم' : 'سجّل'} ${esc(h.title)}">${full ? CHECK : (h.times > 1 ? `${c}/${h.times}` : '')}</button>
          <div class="txt"><div class="t">${esc(h.title)}</div>${h.times > 1 ? `<div class="muted small">${c} من ${h.times}</div>` : ''}</div></div>`; }).join('')}</div>`
        : `<div class="empty">لا توجد عادات لهذا اليوم.<br><a href="#/habits">أضف أول عادة</a></div>`}
      <h2>سجل الأثر</h2>
      <a class="ghost" href="#/journal" style="display:block">دوّن إنجازًا أو تأملًا</a>`;
  },

  habits() {
    return `<h1>العادات</h1><p class="lead">اختر ما يناسبك فقط، فليست كل العادات يومية.</p>
      <details class="add" ${S.habits.length ? '' : 'open'}><summary>إضافة عادة</summary>
      <form class="box" data-f="habit">
        <label class="f">اسم العادة<input name="title" required maxlength="80"></label>
        <div class="f">الأيام<div class="chips" id="dayChips">${DAYS.map((n, i) => `<button type="button" class="chip on" data-a="day" data-i="${i}" aria-pressed="true">${n}</button>`).join('')}</div></div>
        <label class="f">عدد المرات في اليوم<input name="times" type="number" min="1" max="50" value="1"></label>
        <button class="btn">حفظ العادة</button></form></details>
      ${S.habits.length ? `<div class="list">${S.habits.map(h => `<div class="item" style="opacity:${h.active ? 1 : .55}">
        <div class="txt"><div class="t">${esc(h.title)}</div><div class="muted small">${h.days.length === 7 ? 'كل يوم' : h.days.map(i => DAYS[i]).join('، ')} · ${h.times} ${h.times === 1 ? 'مرة' : 'مرات'}</div></div>
        <button class="txtbtn" data-a="toggleHabit" data-id="${h.id}">${h.active ? 'إيقاف' : 'تفعيل'}</button>
        <button class="txtbtn bad" data-a="delHabit" data-id="${h.id}">حذف</button></div>`).join('')}</div>` : ''}`;
  },

  journey() {
    return `<h1>رحلتي</h1><p class="lead">أهدافك الإيمانية، خطوة بعد خطوة.</p>
      <details class="add" ${S.goals.length ? '' : 'open'}><summary>إضافة هدف</summary>
      <form class="box" data-f="goal">
        <label class="f">اسم الهدف<input name="title" id="goalTitle" required maxlength="80"></label>
        <div class="chips">${SUGGESTED.map(s => `<button type="button" class="chip" data-a="suggest" data-t="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <label class="f">وصف مختصر<textarea name="desc" rows="2"></textarea></label>
        <label class="f">المدة المستهدفة بالأيام (اختياري)<input name="target" type="number" min="1"></label>
        <button class="btn">حفظ الهدف</button></form></details>
      ${S.goals.length ? `<div class="list">${S.goals.map(g => `<div class="goal">
        <div class="row2"><div class="txt"><div class="t">${esc(g.title)}</div>
          <div class="muted small">${g.status === 'active' ? 'نشط' : g.status === 'paused' ? 'متوقف' : 'مكتمل'} · بدأ ${esc(g.start)}${g.target ? ' · ' + g.target + ' يومًا' : ''}</div></div>
          <b class="tag">${g.progress}%</b></div>
        ${g.desc ? `<p class="muted small" style="margin:.4em 0">${esc(g.desc)}</p>` : ''}
        <input type="range" min="0" max="100" step="5" value="${g.progress}" data-a="progress" data-id="${g.id}" aria-label="التقدم">
        <div><button class="txtbtn" data-a="pauseGoal" data-id="${g.id}">${g.status === 'paused' ? 'استئناف' : 'إيقاف'}</button>
        <button class="txtbtn" data-a="doneGoal" data-id="${g.id}">تم</button>
        <button class="txtbtn bad" data-a="delGoal" data-id="${g.id}">حذف</button></div></div>`).join('')}</div>`
        : '<div class="list"><div class="empty">لم تضف أهدافًا بعد. ابدأ بهدف واحد صغير.</div></div>'}`;
  },

  journal() {
    const q = (view.q || '').trim(), k = view.kind || '', from = view.from || '';
    const items = S.journal.filter(j => (!k || j.kind === k) && (!from || j.date >= from) && (!q || j.body.includes(q)))
      .sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
    return `<h1>سجل الأثر</h1><p class="lead">خاص بك وحدك، ومحفوظ على جهازك فقط.</p>
      <details class="add" ${S.journal.length ? '' : 'open'}><summary>تدوينة جديدة</summary>
      <form class="box" data-f="journal">
        <select name="kind" aria-label="النوع">${Object.entries(KINDS).map(([a, b]) => `<option value="${a}">${b}</option>`).join('')}</select>
        <textarea name="body" required rows="4" placeholder="اكتب هنا"></textarea>
        <button class="btn">حفظ</button></form></details>
      <div class="box" style="margin:12px 0"><input id="q" placeholder="بحث في السجل" value="${esc(q)}">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><select id="kindF" aria-label="النوع"><option value="">كل الأنواع</option>${Object.entries(KINDS).map(([a, b]) => `<option value="${a}" ${k === a ? 'selected' : ''}>${b}</option>`).join('')}</select>
        <input id="fromF" type="date" value="${esc(from)}" aria-label="من تاريخ"></div></div>
      ${items.length ? `<div class="list">${items.map(j => `<div class="entry"><div class="row" style="display:flex;justify-content:space-between"><span class="tag">${KINDS[j.kind] || ''}</span>
        <span class="muted small">${esc(j.date)} <button class="txtbtn bad" data-a="delJ" data-id="${j.id}">حذف</button></span></div><p>${esc(j.body)}</p></div>`).join('')}</div>`
        : '<div class="list"><div class="empty">لا توجد سجلات بعد.</div></div>'}`;
  },

  me() {
    const dates = [6, 5, 4, 3, 2, 1, 0].map(daysAgo);
    const rows = S.habits.filter(h => h.active).map(h => {
      let due = 0, ok = 0;
      const dots = dates.map(d => {
        if (!h.days.includes(d.getDay())) return '<span class="dot x"></span>';
        due++; const c = count(h.id, iso(d)); if (c >= h.times) ok++;
        return `<span class="dot ${c >= h.times ? 'f' : c > 0 ? 'p' : ''}"></span>`;
      });
      return `<div class="week wk"><div><div class="t" style="font-weight:600">${esc(h.title)}</div><div class="muted small">${ok} من ${due}</div></div>${dots.join('')}</div>`;
    }).join('');
    const th = document.documentElement.dataset.theme;
    return `<h1>أثري</h1>
      <h2>مراجعة الأسبوع</h2>
      <div class="list">${rows || '<div class="empty">أضف عادات لتظهر مراجعتك الأسبوعية هنا.</div>'}</div>
      <p class="muted small">أخضر: اكتملت. ذهبي: خطوة جزئية. رمادي: لم تُسجَّل. كل خطوة لها أثر.</p>
      <h2>المظهر</h2>
      <div class="seg"><button class="${th === 'light' ? 'btn' : 'ghost'}" data-a="theme" data-t="light">فاتح</button>
        <button class="${th === 'dark' ? 'btn' : 'ghost'}" data-a="theme" data-t="dark">داكن</button></div>
      <h2>اسمك</h2>
      <input id="nameF" value="${esc(S.name)}" maxlength="40" placeholder="اختياري" aria-label="اسمك">
      <h2>بياناتك</h2>
      <p class="muted small">بياناتك محفوظة على هذا الجهاز فقط ولا تُرسل لأي خادم. عند مسح بيانات المتصفح ستضيع، فاحتفظ بنسخة احتياطية.</p>
      <div style="display:grid;gap:8px"><button class="ghost" data-a="export">تصدير نسخة احتياطية</button>
        <label class="ghost" style="cursor:pointer">استيراد نسخة<input id="importF" type="file" accept="application/json" hidden></label>
        <button class="txtbtn bad" data-a="wipe">مسح كل البيانات</button></div>`;
  }
};

const TABS = [['today', 'اليوم'], ['habits', 'العادات'], ['journey', 'رحلتي'], ['journal', 'السجل'], ['me', 'أثري']];
let view = { name: 'today' };
const links = (n, cls) => TABS.map(([k, l]) => `<a href="#/${k}" class="${k === n ? 'on' : ''}" ${k === n ? 'aria-current="page"' : ''}>${svgI(k)}${cls ? '<span>' + l + '</span>' : l}</a>`).join('');
const frame = n => `<div class="shell">
  <aside class="rail"><img src="logo.svg" alt="أثر">${links(n, true)}</aside>
  <div><div class="top"><img src="logo.svg" alt=""><b>أثر</b></div><main>${views[n]()}</main></div>
  <nav class="bar-nav" aria-label="التنقل">${links(n, true)}</nav></div>`;

function render() {
  const n = (location.hash.replace(/^#\//, '') || 'today');
  if (n !== view.name) view = { name: views[n] ? n : 'today' };
  $('#app').innerHTML = frame(view.name);
  window.scrollTo(0, 0);
}
function rerender() {
  const y = scrollY; $('#app').innerHTML = frame(view.name); scrollTo(0, y);
}

// ───────── Events ─────────
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a, id = b.dataset.id;
  if (a === 'log') { const t = today(), h = S.habits.find(x => x.id === id); S.logs[t] = S.logs[t] || {}; const was = S.habits.filter(x => dueOn(x, new Date())).every(x => count(x.id, t) >= x.times); S.logs[t][id] = Math.min(count(id, t) + 1, h.times); popId = count(id, t) >= h.times ? id : null; const due = S.habits.filter(x => dueOn(x, new Date())); celebrate = !was && due.every(x => count(x.id, t) >= x.times); }
  else if (a === 'day') { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); return; }
  else if (a === 'toggleHabit') { const h = S.habits.find(x => x.id === id); h.active = !h.active; }
  else if (a === 'delHabit') { if (!confirm('حذف العادة وسجلها؟')) return; S.habits = S.habits.filter(x => x.id !== id); Object.values(S.logs).forEach(l => delete l[id]); }
  else if (a === 'suggest') { $('#goalTitle').value = b.dataset.t; return; }
  else if (a === 'pauseGoal') { const g = S.goals.find(x => x.id === id); g.status = g.status === 'paused' ? 'active' : 'paused'; }
  else if (a === 'doneGoal') { const g = S.goals.find(x => x.id === id); g.status = 'done'; g.progress = 100; }
  else if (a === 'delGoal') { if (!confirm('حذف هذا الهدف؟')) return; S.goals = S.goals.filter(x => x.id !== id); }
  else if (a === 'delJ') { if (!confirm('حذف هذا السجل؟')) return; S.journal = S.journal.filter(x => x.id !== id); }
  else if (a === 'theme') { S.theme = b.dataset.t; applyTheme(); }
  else if (a === 'export') {
    const url = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }));
    const l = document.createElement('a'); l.href = url; l.download = `athar-backup-${today()}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); return;
  }
  else if (a === 'wipe') { if (!confirm('سيتم مسح كل بياناتك نهائيًا. متأكد؟')) return; S = blank(); }
  save(); rerender();
  popId = null; if (celebrate) { celebrate = false; confetti(); }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.a === 'progress') { const g = S.goals.find(x => x.id === t.dataset.id); g.progress = +t.value; save(); t.closest('.goal').querySelector('.tag').textContent = t.value + '%'; }
  else if (t.id === 'nameF') { S.name = t.value.trim(); save(); }
  else if (t.id === 'q') { view.q = t.value; const pos = t.selectionStart; rerender(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'kindF') { view.kind = t.value; rerender(); }
  else if (t.id === 'fromF') { view.from = t.value; rerender(); }
  else if (t.id === 'importF' && t.files[0]) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!Array.isArray(d.habits) || !Array.isArray(d.goals) || !Array.isArray(d.journal) || typeof d.logs !== 'object') throw 0;
        if (!confirm('سيستبدل هذا بياناتك الحالية. متابعة؟')) return;
        S = Object.assign(blank(), d); save(); applyTheme(); rerender();
      } catch (err) { alert('الملف غير صالح'); }
    };
    r.readAsText(t.files[0]);
  }
});
document.addEventListener('submit', e => {
  const f = e.target.dataset.f; if (!f) return; e.preventDefault();
  const v = Object.fromEntries(new FormData(e.target));
  if (f === 'habit') {
    const days = [...document.querySelectorAll('#dayChips .chip.on')].map(c => +c.dataset.i);
    if (!days.length) { alert('اختر يومًا واحدًا على الأقل'); return; }
    S.habits.unshift({ id: uid(), title: v.title.trim(), days, times: Math.min(50, Math.max(1, +v.times || 1)), active: true });
  } else if (f === 'goal') {
    S.goals.unshift({ id: uid(), title: v.title.trim(), desc: v.desc.trim(), start: today(), target: +v.target > 0 ? +v.target : null, progress: 0, status: 'active' });
  } else if (f === 'journal') {
    S.journal.push({ id: uid(), kind: v.kind, body: v.body.trim(), date: today() });
  }
  save(); rerender();
});
addEventListener('hashchange', render);

applyTheme();
render();
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
