(function(){
'use strict';
const W = window.WIKI, $ = s => document.querySelector(s);
const byId = {}; W.pages.forEach(p => byId[p.id] = p);
const ST = W.statuses, STK = Object.keys(ST);
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const cat = id => W.cats.find(c => c.id === id);
const badge = (s, label) => s ? `<span class="badge ${s}" title="${esc(ST[s])}">${esc(label || ST[s])}</span>` : '';
const imgSrc = n => 'img/' + n + '.png';
const pageImg = p => p.img ? (Array.isArray(p.img) ? p.img[0] : p.img) : null;

// ---------- разметка ----------
function inline(t){
  t = esc(t);
  t = t.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, id, txt) => {
    const p = byId[id.trim()];
    return p ? `<a href="#p-${p.id}">${txt || esc(p.title)}</a>` : `<a class="missing" title="Страница ещё не создана">${txt || id}</a>`;
  });
  t = t.replace(/\{\{img:([^|}]+)(?:\|([^}]*))?\}\}/g, (m, n, a) => `<img src="${imgSrc(n.trim())}" alt="${a || ''}" style="max-height:120px">`);
  t = t.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
  return t;
}
function md(src){
  if (!src) return '';
  const kind = l => /^\s*[-•]\s/.test(l) ? 'ul' : /^\s*\d+\.\s/.test(l) ? 'ol' : l.startsWith('|') ? 'tb' : l.startsWith('### ') ? 'h3' : 'p';
  return src.trim().split(/\n\s*\n/).map(block => {
    const lines = block.split('\n'), runs = [];
    lines.forEach(l => { const k = kind(l); const r = runs[runs.length - 1]; if (r && r.k === k && k !== 'h3') r.l.push(l); else runs.push({k, l: [l]}); });
    return runs.map(({k, l}) => {
      if (k === 'ul') return '<ul>' + l.map(x => '<li>' + inline(x.replace(/^\s*[-•]\s/, '')) + '</li>').join('') + '</ul>';
      if (k === 'ol') return '<ol>' + l.map(x => '<li>' + inline(x.replace(/^\s*\d+\.\s/, '')) + '</li>').join('') + '</ol>';
      if (k === 'h3') return `<h3>${inline(l[0].slice(4))}</h3>`;
      if (k === 'tb') {
        const head = l.length > 1 && /^\|\s*[-:]/.test(l[1]);
        const rows = l.filter(x => !/^\|\s*[-:| ]+\|?\s*$/.test(x)).map(x => x.trim().replace(/\\\|/g, '\u0001').replace(/^\||\|$/g, '').split('|').map(c => c.trim().replace(/\u0001/g, '|')));
        return '<table>' + rows.map((r, i) => '<tr>' + r.map(c => head && i === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</table>';
      }
      return '<p>' + l.map(inline).join('<br>') + '</p>';
    }).join('');
  }).join('');
}
const NOTE = {diff:'Расхождение с документами', info:'Примечание', warn:'Внимание', issue:'Известная проблема'};

// ---------- страницы ----------
function infobox(p){
  const imgs = p.img ? (Array.isArray(p.img) ? p.img : [p.img]) : [];
  let h = `<aside class="infobox"><div class="t">${esc(p.title)}</div>`;
  if (p.variants && p.variants.length) {
    const vs = p.variants;
    if (vs.length > 1) h += `<div class="vtabs">${vs.map((v, i) => `<button class="vtab${i ? '' : ' on'}" data-v="${i}">${esc(v.name)}</button>`).join('')}</div>`;
    h += vs.map((v, i) => `<div class="pic r3d vpane${i ? '' : ' on'}" data-v="${i}"><div class="views">${v.views.map(x => { const o = typeof x === 'string' ? {img: x} : x; return `<figure><img src="${imgSrc(o.img)}" alt="${esc(p.title)}">${o.cap ? `<figcaption>${esc(o.cap)}</figcaption>` : ''}</figure>`; }).join('')}</div></div>`).join('');
  } else if (imgs.length) h += `<div class="pic${p.small ? ' small' : ''}">` + imgs.map(i => `<img src="${imgSrc(i)}" alt="${esc(p.title)}">`).join('') + '</div>' + (p.caption ? `<div class="cap">${esc(p.caption)}</div>` : '');
  h += '<dl>';
  h += `<dt>Статус</dt><dd>${badge(p.status)}</dd>`;
  (p.info || []).forEach(([k, v]) => h += `<dt>${esc(k)}</dt><dd>${inline(v)}</dd>`);
  h += '</dl>';
  if (p.icons && p.icons.length) h += `<div class="icons">${p.icons.map(i => `<a ${i.id && byId[i.id] ? `href="#p-${i.id}"` : ''} title="${esc(i.t || '')}"><img src="${imgSrc(i.img)}" alt=""></a>`).join('')}</div>`;
  return h + '</aside>';
}
function renderPage(p){
  const c = cat(p.cat);
  let h = `<div class="crumbs"><a href="#home">Главная</a> › <a href="#c-${p.cat}">${esc(c ? c.title : p.cat)}</a>${p.sub ? ' › ' + esc(p.sub) : ''}</div>`;
  h += `<h1>${esc(p.title)}</h1>`;
  h += infobox(p);
  if (p.summary) h += `<p class="lead">${inline(p.summary)}</p>`;
  const secs = (p.sections || []).filter(s => s.h);
  if (secs.length > 2) h += `<div class="toc"><b>Содержание</b><ol>${secs.map((s, i) => `<li><a href="#p-${p.id}" data-jump="s${i}">${esc(s.h)}</a></li>`).join('')}</ol></div>`;
  let i = 0;
  (p.sections || []).forEach(s => {
    if (s.h) { h += `<h2 id="s${i++}">${esc(s.h)}${s.status && s.status !== p.status ? badge(s.status) : ''}</h2>`; h += md(s.body); }
    else h += `<div class="note ${s.note || 'info'}"><b class="k">${NOTE[s.note] || NOTE.info}</b>${md(s.body)}</div>`;
  });
  const rel = (p.see || []).filter(id => byId[id]);
  if (rel.length) h += `<h2>См. также</h2><ul>${rel.map(id => `<li><a href="#p-${id}">${esc(byId[id].title)}</a></li>`).join('')}</ul>`;
  h += `<div class="cats">Категории: <a href="#c-${p.cat}">${esc(c ? c.title : p.cat)}</a>${(p.tags || []).map(t => `<a href="#search" data-q="${esc(t)}">${esc(t)}</a>`).join('')}</div>`;
  return h;
}
function card(p){
  const im = pageImg(p);
  return `<a class="card" href="#p-${p.id}"><div class="im">${im ? `<img src="${imgSrc(im)}" alt="" loading="lazy">` : '<span class="ph">?</span>'}</div>${esc(p.title)}${badge(p.status, ' ')}</a>`;
}
function renderCat(id){
  const c = cat(id); if (!c) return notFound();
  const pages = W.pages.filter(p => p.cat === id);
  let h = `<div class="crumbs"><a href="#home">Главная</a></div><h1>${esc(c.title)}</h1><p class="lead">${inline(c.desc || '')}</p>`;
  h += statBar(pages);
  const subs = [...new Set(pages.map(p => p.sub || ''))];
  subs.forEach(s => {
    h += s ? `<h2>${esc(s)}</h2>` : '';
    const list = pages.filter(p => (p.sub || '') === s);
    h += c.list ? '<ul>' + list.map(p => `<li><a href="#p-${p.id}">${esc(p.title)}</a> ${badge(p.status)} <span class="small">${esc(p.summary ? p.summary.replace(/\[\[([^\]|]+)\|?([^\]]*)\]\]/g, (m,a,b)=>b||a).replace(/\*\*/g,'').slice(0, 110) : '')}</span></li>`).join('') + '</ul>'
              : `<div class="grid">${list.map(card).join('')}</div>`;
  });
  return h;
}
function counts(pages){ const c = {}; STK.forEach(k => c[k] = 0); pages.forEach(p => c[p.status] = (c[p.status] || 0) + 1); return c; }
function statBar(pages){
  const c = counts(pages), n = pages.length || 1;
  return `<div class="bar">${STK.map(k => `<i class="${k}" style="width:${c[k] / n * 100}%" title="${esc(ST[k])}: ${c[k]}"></i>`).join('')}</div>
  <div class="legend">${STK.map(k => `<span>${badge(k)} ${c[k]}</span>`).join('')}</div>`;
}
function renderStatus(filter){
  const real = W.pages.filter(p => p.cat !== 'meta');
  let h = `<div class="crumbs"><a href="#home">Главная</a></div><h1>Статус разработки</h1>
  <p class="lead">Сводка по всем страницам. ${esc(W.meta.updated)}. Источник правды — код мода; статус «Проверено» ставится только после проверки игроком в игре.</p>`;
  h += `<h2>Всего</h2>` + statBar(real);
  h += `<h2>По разделам</h2><table><tr><th>Раздел</th><th>Страниц</th>${STK.map(k => `<th>${esc(ST[k])}</th>`).join('')}</tr>` +
    W.cats.filter(c => c.id !== 'meta').map(c => { const ps = real.filter(p => p.cat === c.id), k = counts(ps);
      return `<tr><td><a href="#c-${c.id}">${esc(c.title)}</a></td><td>${ps.length}</td>${STK.map(s => `<td>${k[s] || ''}</td>`).join('')}</tr>`; }).join('') + '</table>';
  h += `<h2>Страницы по статусу</h2><div class="flt"><a href="#status" class="${filter ? '' : 'on'}">Все</a>${STK.map(k => `<a href="#status-${k}" class="${filter === k ? 'on' : ''}">${esc(ST[k])}</a>`).join('')}</div>`;
  STK.filter(k => !filter || k === filter).forEach(k => {
    const ps = real.filter(p => p.status === k); if (!ps.length) return;
    h += `<h3>${badge(k)} ${ps.length}</h3><ul>${ps.map(p => `<li><a href="#p-${p.id}">${esc(p.title)}</a> <span class="small">· ${esc(cat(p.cat).title)}</span></li>`).join('')}</ul>`;
  });
  // разделы внутри страниц, отличающиеся по статусу
  const parts = [];
  real.forEach(p => (p.sections || []).forEach(s => { if (s.h && s.status && s.status !== p.status && (!filter || s.status === filter)) parts.push([p, s]); }));
  if (parts.length) h += `<h2>Разделы со своим статусом</h2><ul>${parts.map(([p, s]) => `<li>${badge(s.status)} <a href="#p-${p.id}">${esc(p.title)}</a> → ${esc(s.h)}</li>`).join('')}</ul>`;
  if (W.changelog && W.changelog.length) h += `<h2>Журнал изменений вики</h2><ul>${W.changelog.map(e => `<li><b>${esc(e.date)}</b> — ${inline(e.text)}</li>`).join('')}</ul>`;
  return h;
}
function renderHome(){
  const real = W.pages.filter(p => p.cat !== 'meta');
  const home = byId['home'];
  let h = `<h1>Вики мода «12 район»</h1>`;
  h += md(home ? home.summary : '');
  h += `<div class="tiles">` + W.cats.filter(c => c.id !== 'meta').map(c => `<a class="tile" href="#c-${c.id}"><div class="ic">${c.icon ? `<img src="${imgSrc(c.icon)}" alt="">` : ''}</div><div class="lb">${esc(c.title)}<small>${real.filter(p => p.cat === c.id).length} стр.</small></div></a>`).join('') + `</div>`;
  h += `<h2>Готовность</h2>` + statBar(real) + `<p><a href="#status">Подробная сводка →</a></p>`;
  if (home) (home.sections || []).forEach(s => { h += s.h ? `<h2>${esc(s.h)}</h2>${md(s.body)}` : `<div class="note ${s.note || 'info'}"><b class="k">${NOTE[s.note] || NOTE.info}</b>${md(s.body)}</div>`; });
  return h;
}
function notFound(){ return `<h1>Страница не найдена</h1><p><a href="#home">На главную</a></p>`; }

// ---------- поиск ----------
const index = W.pages.map(p => ({p, hay: [p.title, (p.tags || []).join(' '), (p.alias || []).join(' '), p.summary || '', (p.sections || []).map(s => (s.h || '') + ' ' + (s.body || '')).join(' ')].join(' ').toLowerCase()}));
function search(q){
  q = q.toLowerCase().trim(); if (!q) return [];
  const ws = q.split(/\s+/);
  return index.map(({p, hay}) => {
    if (!ws.every(w => hay.includes(w))) return null;
    const t = (p.title + ' ' + (p.alias || []).join(' ')).toLowerCase();
    return {p, score: (t.startsWith(q) ? 100 : t.includes(q) ? 60 : 0) + ws.filter(w => t.includes(w)).length * 10 + (p.tags || []).filter(x => x.toLowerCase().includes(q)).length * 5};
  }).filter(Boolean).sort((a, b) => b.score - a.score).map(x => x.p);
}
function renderSearch(q){
  const r = search(q);
  return `<h1>Поиск: «${esc(q)}»</h1><p class="small">Найдено: ${r.length}</p>` + (r.length ? `<ul>${r.map(p => `<li><a href="#p-${p.id}">${esc(p.title)}</a> ${badge(p.status)} <span class="small">· ${esc(cat(p.cat).title)}</span><br><span class="small">${esc((p.summary || '').replace(/\[\[([^\]|]+)\|?([^\]]*)\]\]/g, (m,a,b)=>b||a).replace(/\*\*/g,'').slice(0, 140))}</span></li>`).join('')}</ul>` : '<p>Ничего не нашлось.</p>');
}

// ---------- навигация ----------
function renderSide(route){
  const real = W.pages.filter(p => p.cat !== 'meta');
  let h = `<a href="#home" class="${route === 'home' ? 'on' : ''}">Главная</a><a href="#status" class="${route.startsWith('status') ? 'on' : ''}">Статус разработки</a>`;
  h += '<h4>Разделы</h4>' + W.cats.filter(c => c.id !== 'meta').map(c => `<a href="#c-${c.id}" class="${route === 'c-' + c.id ? 'on' : ''}">${esc(c.title)}<span>${real.filter(p => p.cat === c.id).length}</span></a>`).join('');
  const meta = W.pages.filter(p => p.cat === 'meta' && p.id !== 'home');
  if (meta.length) h += '<h4>Справка</h4>' + meta.map(p => `<a href="#p-${p.id}" class="${route === 'p-' + p.id ? 'on' : ''}">${esc(p.title)}</a>`).join('');
  $('#side').innerHTML = h;
}
let searchQ = '';
function route(){
  const hash = decodeURIComponent(location.hash.replace(/^#/, '')) || 'home';
  let html, isPage = false;
  if (hash === 'home') html = renderHome();
  else if (hash.startsWith('p-')) { const p = byId[hash.slice(2)]; html = p ? renderPage(p) : notFound(); isPage = !!p; document.title = (p ? p.title + ' — ' : '') + 'Вики «12 район»'; }
  else if (hash.startsWith('c-')) html = renderCat(hash.slice(2));
  else if (hash === 'status' || hash.startsWith('status-')) html = renderStatus(hash.slice(7) || undefined);
  else if (hash === 'search') html = renderSearch(searchQ);
  else html = notFound();
  if (!isPage) document.title = 'Вики «12 район»';
  $('#content').innerHTML = html;
  renderSide(hash);
  $('#side').classList.remove('open');
  window.scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-jump]');
  if (a) { e.preventDefault(); const el = document.getElementById(a.dataset.jump); if (el) el.scrollIntoView({behavior:'smooth', block:'start'}); }
});
document.addEventListener('click', e => { const t = e.target.closest('a[data-q]'); if (t) { searchQ = t.dataset.q; if (location.hash === '#search') route(); } });
document.addEventListener('click', e => { const b = e.target.closest('.vtab'); if (!b) return; const box = b.closest('.infobox'); box.querySelectorAll('.vtab').forEach(x => x.classList.toggle('on', x === b)); box.querySelectorAll('.vpane').forEach(x => x.classList.toggle('on', x.dataset.v === b.dataset.v)); });
window.addEventListener('hashchange', route);

// ---------- поиск-подсказки ----------
const sIn = $('#search'), sg = $('#suggest'); let sel = -1;
function suggest(){
  const r = search(sIn.value).slice(0, 8); sel = -1;
  if (!sIn.value.trim()) { sg.hidden = true; return; }
  sg.innerHTML = r.map(p => `<a href="#p-${p.id}">${pageImg(p) ? `<img src="${imgSrc(pageImg(p))}" alt="">` : '<span style="width:28px"></span>'}${esc(p.title)}<small>${esc(cat(p.cat).title)}</small></a>`).join('') || '<a>Ничего не найдено</a>';
  sg.hidden = false;
}
sIn.addEventListener('input', suggest);
sIn.addEventListener('keydown', e => {
  const items = [...sg.querySelectorAll('a[href]')];
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % (items.length || 1); items.forEach((a, i) => a.classList.toggle('sel', i === sel)); }
  else if (e.key === 'Enter') { if (sel >= 0 && items[sel]) location.hash = items[sel].getAttribute('href'); else searchQ = sIn.value; if (location.hash === '#search') route(); else location.hash = '#search'; sg.hidden = true; sIn.blur(); }
  else if (e.key === 'Escape') { sg.hidden = true; sIn.blur(); }
});
document.addEventListener('click', e => { if (!e.target.closest('#search-wrap')) sg.hidden = true; else if (e.target.closest('#suggest a')) { sg.hidden = true; sIn.value = ''; } });
document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement !== sIn && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); sIn.focus(); } });
$('#menu-btn').onclick = () => $('#side').classList.toggle('open');
const root = document.documentElement;
if (localStorage.getItem('d12theme') === 'light') root.classList.add('light');
$('#theme-btn').onclick = () => { root.classList.toggle('light'); localStorage.setItem('d12theme', root.classList.contains('light') ? 'light' : 'dark'); };
$('#foot').textContent = W.meta.updated + ' · Вики строится из data/*.py скриптом build.py';
route();
})();
