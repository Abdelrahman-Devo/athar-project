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
const views = {
  today() {
    const d = new Date(), t = today();
    const due = S.habits.filter(h => dueOn(h, d));
    const done = due.filter(h => count(h.id, t) >= h.times).length;
    const pct = due.length ? Math.round(done / due.length * 100) : 0;
    // رسالة هادئة إن لم يُسجَّل شيء منذ أيام — بلا لوم
    const anyRecent = [0, 1, 2].some(i => S.habits.some(h => count(h.id, iso(daysAgo(i))) > 0));
    const gentle = S.habits.length && !anyRecent
      ? `<div class="card">تقدر تبدأ من جديد، وخطوة صغيرة النهارده أفضل من انتظار الوقت المثالي.</div>` : '';
    return `<p class="muted small">${esc(hijri())} · ${esc(greg())}</p>
      ${S.habits.length ? '' : `<div class="hero"><img src="logo.svg" alt="أثر"></div>`}
      <h1>أهلًا${S.name ? ' ' + esc(S.name) : ''}</h1>
      ${gentle}
      <div class="card"><div class="row small"><span>إنجاز اليوم</span><span>${done} من ${due.length}</span></div>
        <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div></div>
      <h2>عادات اليوم</h2>
      ${due.length ? due.map(h => { const c = count(h.id, t), full = c >= h.times; return `<div class="card row ${full ? 'done' : ''}">
          <div><b>${esc(h.title)}</b><div class="muted small">${c} / ${h.times}</div></div>
          <button class="${full ? 'ghost' : 'btn'}" data-a="log" data-id="${h.id}" ${full ? 'disabled' : ''}>${full ? 'تم ✓' : 'سجّل'}</button></div>`; }).join('')
        : `<div class="card muted" style="text-align:center">لا توجد عادات لهذا اليوم. <a href="#/habits">أضف عادة صغيرة</a> تبدأ بها.</div>`}
      <a class="ghost" href="#/journal" style="display:block;margin-top:12px">+ إضافة إنجاز في سجل الأثر</a>`;
  },

  habits() {
    return `<h1>العادات</h1><p class="muted small">اختر ما يناسبك فقط؛ ليست كل العادات يومية.</p>
      <form class="card" data-f="habit">
        <input name="title" required maxlength="80" placeholder="اسم العادة">
        <div class="chips" id="dayChips">${DAYS.map((n, i) => `<button type="button" class="chip on" data-a="day" data-i="${i}" aria-pressed="true">${n}</button>`).join('')}</div>
        <label class="muted small">عدد المرات في اليوم<input name="times" type="number" min="1" max="50" value="1"></label>
        <button class="btn">إضافة العادة</button>
      </form>
      ${S.habits.map(h => `<div class="card row" style="opacity:${h.active ? 1 : .55}">
        <div><b>${esc(h.title)}</b><div class="muted small">${h.days.length === 7 ? 'كل يوم' : h.days.map(i => DAYS[i]).join('، ')} · ${h.times}×</div></div>
        <div><button class="ghost sm" data-a="toggleHabit" data-id="${h.id}">${h.active ? 'إيقاف' : 'تفعيل'}</button>
        <button class="ghost sm" data-a="delHabit" data-id="${h.id}">حذف</button></div></div>`).join('')}`;
  },

  journey() {
    return `<h1>رحلتي</h1>
      <form class="card" data-f="goal">
        <input name="title" id="goalTitle" required maxlength="80" placeholder="اسم الهدف">
        <div class="chips">${SUGGESTED.map(s => `<button type="button" class="chip" data-a="suggest" data-t="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <textarea name="desc" rows="2" placeholder="وصف مختصر (اختياري)"></textarea>
        <input name="target" type="number" min="1" placeholder="المدة المستهدفة بالأيام (اختياري)">
        <button class="btn">إضافة الهدف</button>
      </form>
      ${S.goals.length ? '' : '<p class="muted" style="text-align:center">لم تضف أهدافًا بعد. ابدأ بهدف واحد صغير.</p>'}
      ${S.goals.map(g => `<div class="card">
        <div class="row"><b>${esc(g.title)}</b><span class="muted small">${g.status === 'active' ? 'نشط' : g.status === 'paused' ? 'متوقف' : 'مكتمل'}</span></div>
        ${g.desc ? `<p class="muted small">${esc(g.desc)}</p>` : ''}
        <div class="muted small">بدأ ${esc(g.start)}${g.target ? ' · المدة ' + g.target + ' يومًا' : ''}</div>
        <label class="muted small">التقدم: ${g.progress}%<input type="range" min="0" max="100" step="5" value="${g.progress}" data-a="progress" data-id="${g.id}"></label>
        <button class="ghost sm" data-a="pauseGoal" data-id="${g.id}">${g.status === 'paused' ? 'استئناف' : 'إيقاف'}</button>
        <button class="ghost sm" data-a="doneGoal" data-id="${g.id}">تم</button>
        <button class="ghost sm" data-a="delGoal" data-id="${g.id}">حذف</button></div>`).join('')}`;
  },

  journal() {
    const q = (view.q || '').trim(), k = view.kind || '', from = view.from || '';
    const items = S.journal.filter(j => (!k || j.kind === k) && (!from || j.date >= from) && (!q || j.body.includes(q)))
      .sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
    return `<h1>سجل الأثر</h1><p class="muted small">خاص بك وحدك، محفوظ على جهازك فقط.</p>
      <form class="card" data-f="journal">
        <select name="kind">${Object.entries(KINDS).map(([a, b]) => `<option value="${a}">${b}</option>`).join('')}</select>
        <textarea name="body" required rows="3" placeholder="اكتب هنا..."></textarea>
        <button class="btn">حفظ</button></form>
      <div class="card"><input id="q" placeholder="بحث" value="${esc(q)}">
        <select id="kindF"><option value="">كل الأنواع</option>${Object.entries(KINDS).map(([a, b]) => `<option value="${a}" ${k === a ? 'selected' : ''}>${b}</option>`).join('')}</select>
        <input id="fromF" type="date" value="${esc(from)}" aria-label="من تاريخ"></div>
      ${items.length ? '' : '<p class="muted" style="text-align:center">لا توجد سجلات.</p>'}
      ${items.map(j => `<div class="card"><div class="row muted small"><span>${KINDS[j.kind] || ''} · ${esc(j.date)}</span>
        <button class="ghost sm" data-a="delJ" data-id="${j.id}">حذف</button></div>
        <p style="white-space:pre-wrap;margin:.5em 0 0">${esc(j.body)}</p></div>`).join('')}`;
  },

  me() {
    const dates = [6, 5, 4, 3, 2, 1, 0].map(daysAgo);
    const rows = S.habits.filter(h => h.active).map(h => {
      let due = 0, ok = 0;
      const dots = dates.map(d => {
        if (!h.days.includes(d.getDay())) return '<span class="dot" style="opacity:.25"></span>';
        due++; const c = count(h.id, iso(d)); if (c >= h.times) ok++;
        return `<span class="dot ${c >= h.times ? 'f' : c > 0 ? 'p' : ''}"></span>`;
      });
      return `<div class="grid7"><span>${esc(h.title)}</span>${dots.join('')}</div><div class="muted small" style="margin-bottom:8px">${ok} من ${due} هذا الأسبوع</div>`;
    }).join('');
    return `<h1>أثري</h1>
      <h2>مراجعة الأسبوع</h2>
      <div class="card">${rows || '<span class="muted">أضف عادات لتظهر مراجعتك الأسبوعية هنا.</span>'}
        <p class="muted small">الدائرة الخضراء: اكتملت · الذهبية: خطوة جزئية · الرمادية: لم تُسجَّل. كل خطوة لها أثر.</p></div>
      <h2>الإعدادات</h2>
      <div class="card">
        <label class="small muted">اسمك (اختياري)<input id="nameF" value="${esc(S.name)}" maxlength="40"></label>
        <div class="row" style="margin-top:8px"><button class="${(document.documentElement.dataset.theme) === 'light' ? 'btn' : 'ghost'}" data-a="theme" data-t="light">فاتح</button>
        <button class="${(document.documentElement.dataset.theme) === 'dark' ? 'btn' : 'ghost'}" data-a="theme" data-t="dark">داكن</button></div></div>
      <h2>بياناتك</h2>
      <div class="card"><p class="muted small">بياناتك محفوظة على هذا الجهاز فقط ولا تُرسل لأي خادم. عند مسح بيانات المتصفح ستضيع، فاحتفظ بنسخة احتياطية.</p>
        <button class="ghost" data-a="export">تصدير نسخة احتياطية</button>
        <label class="ghost" style="cursor:pointer">استيراد نسخة<input id="importF" type="file" accept="application/json" hidden></label>
        <button class="ghost" data-a="wipe">مسح كل البيانات</button></div>`;
  }
};

const TABS = [['today', 'اليوم'], ['habits', 'العادات'], ['journey', 'رحلتي'], ['journal', 'السجل'], ['me', 'أثري']];
let view = { name: 'today' };

function render() {
  const n = (location.hash.replace(/^#\//, '') || 'today');
  if (n !== view.name) view = { name: views[n] ? n : 'today' };
  $('#app').innerHTML = `<main>${views[view.name]()}</main>
    <nav>${TABS.map(([k, l]) => `<a href="#/${k}" class="${k === view.name ? 'on' : ''}" ${k === view.name ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
  window.scrollTo(0, 0);
}
function rerender() { // يحافظ على موضع التمرير ويعيد الرسم
  const y = scrollY, n = view.name; $('#app').innerHTML = `<main>${views[n]()}</main>
    <nav>${TABS.map(([k, l]) => `<a href="#/${k}" class="${k === n ? 'on' : ''}">${l}</a>`).join('')}</nav>`; scrollTo(0, y);
}

// ───────── Events ─────────
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a, id = b.dataset.id;
  if (a === 'log') { const t = today(), h = S.habits.find(x => x.id === id); S.logs[t] = S.logs[t] || {}; S.logs[t][id] = Math.min(count(id, t) + 1, h.times); }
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
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.a === 'progress') { const g = S.goals.find(x => x.id === t.dataset.id); g.progress = +t.value; save(); t.closest('label').firstChild.textContent = `التقدم: ${t.value}%`; }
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
