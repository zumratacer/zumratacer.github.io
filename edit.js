/* Zümra Ataçer — sayfa üstünde düzenleme
   Sadece yönetim paneli siteyi açtığında yüklenir. Ziyaretçiler bu dosyayı hiç görmez. */
(function () {
  'use strict';
  const Z = window.__ZA;
  if (!Z) return;
  const P = Z.parent;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const op = (...a) => P.__zaOp(...a);
  const get = path => path.split('.').reduce((o, k) => (o == null ? o : o[k]), Z.D);
  const TUR = [['gonderi', 'Gönderi ızgarası'], ['kare', 'Kare ızgara'], ['logo', 'Logo + görsel'], ['logo-varyasyon', 'Logo varyasyonları'], ['video', 'Video'], ['kitap', 'Görsel seçkisi'], ['sahne', 'Büyük sahne'], ['hikaye', 'Sahne şeridi'], ['foto', 'Fotoğraf ızgarası'], ['web', 'Web sitesi']];

  // ---------- Stil ----------
  const css = document.createElement('style');
  css.textContent = `
  [data-k]{outline:1.5px dashed transparent;outline-offset:3px;border-radius:4px;cursor:text;transition:outline-color .15s}
  [data-k]:hover{outline-color:color-mix(in srgb,var(--accent) 80%,transparent)}
  [data-k]:empty::before{content:"Yazmak için tıkla";opacity:.4;font-style:italic}
  [data-k][contenteditable="true"]{outline:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 10%,transparent);cursor:text}
  [data-prompt]{cursor:pointer}
  .za-bar{position:absolute;z-index:60;display:flex;gap:4px;padding:5px;border-radius:12px;background:#101820;box-shadow:0 10px 30px -8px rgba(0,0,0,.45);font:500 12px Inter,Arial,sans-serif;color:#fff;align-items:center}
  .za-bar button,.za-bar select{font:inherit;color:#fff;background:rgba(255,255,255,.08);border:0;border-radius:8px;padding:6px 9px;cursor:pointer;white-space:nowrap}
  .za-bar button:hover,.za-bar select:hover{background:rgba(255,255,255,.18)}
  .za-bar select option{color:#101820}
  .za-bar .del{color:#ff9b9b}
  .za-bar .on{background:var(--accent);color:#101820}
  #za-float{display:none}
  [data-s]{position:relative}
  [data-s]>.za-bar{top:14px;right:14px;opacity:0;transition:opacity .15s;pointer-events:none}
  [data-s]:hover>.za-bar,[data-s]:focus-within>.za-bar{opacity:1;pointer-events:auto}
  [data-s]:hover{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 60%,transparent),var(--shadow)}
  [data-m]{position:relative}
  [data-m]:hover{outline:2px solid var(--accent);outline-offset:2px}
  .za-add{font:500 13px Inter,Arial,sans-serif;border:1.5px dashed color-mix(in srgb,var(--accent) 70%,transparent);color:var(--ink);background:color-mix(in srgb,var(--accent) 8%,transparent);border-radius:12px;padding:10px 16px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
  .za-add:hover{background:color-mix(in srgb,var(--accent) 18%,transparent)}
  .za-add.big{display:flex;justify-content:center;width:100%;padding:26px;font-size:15px;border-radius:var(--r);margin-top:6px}
  .za-add.sm{padding:4px 10px;font-size:12px;border-radius:99px}
  .pcard.gizli{opacity:.55}
  .pcard.gizli::before{content:"Gizli — sitede görünmüyor";position:absolute;z-index:3;top:14px;left:14px;background:#101820;color:#fff;font:500 12px Inter,sans-serif;padding:5px 10px;border-radius:99px}
  .pcard{position:relative}
  .bos{display:grid;place-items:center;height:100%;min-height:160px;color:var(--muted);font-size:13px}
  .za-tip{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:70;background:#101820;color:#fff;font:500 13px Inter,sans-serif;padding:10px 16px;border-radius:99px;box-shadow:0 10px 30px -10px rgba(0,0,0,.5);opacity:0;transition:opacity .25s;pointer-events:none}
  .za-tip.on{opacity:1}
  `;
  document.head.appendChild(css);

  const tipEl = Object.assign(document.createElement('div'), { className: 'za-tip' });
  document.body.appendChild(tipEl);
  const tip = t => { tipEl.textContent = t; tipEl.classList.add('on'); clearTimeout(tip.t); tip.t = setTimeout(() => tipEl.classList.remove('on'), 2200); };

  const btn = (label, fn, cls, title) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; if (title) b.title = title; b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); fn(e); }); return b; };
  const pickFiles = (multi, accept) => new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.multiple = !!multi; i.accept = accept || 'image/*,video/mp4,video/webm';
    i.addEventListener('change', () => res([...i.files])); i.click();
  });
  const confirmDel = what => confirm(`${what} silinsin mi?`);

  // ---------- Yazıları yerinde düzenleme ----------
  function toMarkup(el) {
    const c = el.cloneNode(true);
    c.querySelectorAll('i,em').forEach(n => n.replaceWith('*' + n.textContent + '*'));
    return c.textContent.replace(/\s+/g, ' ').replace(/\*\*/g, '').trim();
  }
  function startEdit(el) {
    if (el.isContentEditable) return;
    const before = el.innerHTML;
    el.contentEditable = 'true';
    el.spellcheck = true;
    el.focus();
    const done = cancel => {
      el.removeEventListener('blur', onBlur); el.removeEventListener('keydown', onKey);
      el.contentEditable = 'false';
      if (cancel) { el.innerHTML = before; return; }
      const v = toMarkup(el);
      if (v !== get(el.dataset.k)) P.__zaSet(el.dataset.k, v);
    };
    const onBlur = () => done(false);
    const onKey = e => {
      if (e.key === 'Enter') { e.preventDefault(); el.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); done(true); el.blur(); }
    };
    el.addEventListener('blur', onBlur);
    el.addEventListener('keydown', onKey);
    el.addEventListener('input', () => P.__zaSet(el.dataset.k, toMarkup(el), true));
  }
  document.addEventListener('paste', e => {
    const el = e.target.closest && e.target.closest('[data-k][contenteditable="true"]');
    if (!el) return;
    e.preventDefault();
    document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\s+/g, ' '));
  });

  // Tıklamalar: yazıya tıklayınca düzenle, kart linklerinde sayfa değiştirme
  document.addEventListener('click', e => {
    const k = e.target.closest('[data-k]');
    if (k) { e.preventDefault(); e.stopPropagation(); startEdit(k); return; }
    const pr = e.target.closest('[data-prompt]');
    if (pr) {
      e.preventDefault();
      const v = prompt('Yeni yazı:', get(pr.dataset.prompt));
      if (v != null) op('set', pr.dataset.prompt, v);
      return;
    }
    if (e.target.closest('.pcard, .cgrid a, .meta a, .btns a, .cta, .mail')) e.preventDefault();
    if (e.target.closest('[data-m] video')) e.preventDefault();
  }, true);

  // ---------- Kayan küçük araç çubuğu (görsel, liste öğesi, proje kartı) ----------
  const fl = document.createElement('div');
  fl.className = 'za-bar'; fl.id = 'za-float';
  document.body.appendChild(fl);
  let flFor = null, hideT;
  function showFloat(target, buttons, where = 'in') {
    clearTimeout(hideT);
    if (flFor === target && fl.style.display === 'flex') return;
    flFor = target;
    fl.replaceChildren(...buttons.filter(Boolean));
    fl.style.display = 'flex';
    const r = target.getBoundingClientRect();
    const w = fl.offsetWidth;
    let left = scrollX + r.left + (where === 'in' ? 8 : r.width / 2 - w / 2);
    let top = scrollY + r.top + (where === 'in' ? 8 : -fl.offsetHeight - 6);
    left = Math.max(scrollX + 6, Math.min(left, scrollX + innerWidth - w - 6));
    fl.style.left = left + 'px'; fl.style.top = Math.max(scrollY + 4, top) + 'px';
  }
  const hideFloat = () => { hideT = setTimeout(() => { fl.style.display = 'none'; flFor = null; }, 220); };
  fl.addEventListener('mouseenter', () => clearTimeout(hideT));
  fl.addEventListener('mouseleave', hideFloat);

  const parentPath = p => p.split('.').slice(0, -1).join('.');
  const lastIdx = p => +p.split('.').pop();

  function mediaButtons(el) {
    const m = el.dataset.m, o = get(m) || {};
    const sec = get(parentPath(parentPath(m))) || {};
    const big = { video: 'Yatay / tam genişlik', foto: 'Geniş', kare: 'Büyük', kitap: 'Büyük', gonderi: null, logo: null, 'logo-varyasyon': null, web: null }[sec.tur];
    return [
      btn('↺ Değiştir', async () => { const [f] = await pickFiles(false); if (!f) return; const p = await P.__zaAddFile(f); if (p) op('set', m + '.src', p); }, '', 'Görseli ya da videoyu değiştir'),
      big ? btn(big, () => op('toggle', m + '.buyuk'), o.buyuk ? 'on' : '') : null,
      sec.tur === 'logo-varyasyon' ? btn('Koyu zemin', () => op('toggle', m + '.koyu'), o.koyu ? 'on' : '') : null,
      sec.tur === 'logo' ? btn('Logo kutusu', () => op('toggle', m + '.logo'), o.logo ? 'on' : '') : null,
      btn('Açıklama', () => { const v = prompt('Görselin açıklaması (Google ve görme engelliler için):', o.alt || ''); if (v != null) op('set', m + '.alt', v); }),
      btn('←', () => op('move', m, -1), '', 'Öne al'),
      btn('→', () => op('move', m, 1), '', 'Arkaya al'),
      btn('Sil', () => { if (confirmDel('Bu görsel')) op('del', m); }, 'del')
    ];
  }
  document.addEventListener('mouseover', e => {
    const m = e.target.closest('[data-m]');
    if (m) { showFloat(m, mediaButtons(m)); return; }
    const li = e.target.closest('[data-li]');
    if (li && !e.target.closest('[contenteditable="true"]')) {
      const list = li.parentElement.closest('[data-list]');
      if (!list) return;
      const path = list.dataset.list + '.' + li.dataset.li;
      showFloat(li, [
        li.dataset.link ? btn('🔗 Bağlantı', () => { const v = prompt('Bağlantı (https://…, mailto:… ya da boş):', get(li.dataset.link) || ''); if (v != null) op('set', li.dataset.link, v.trim()); }) : null,
        btn('←', () => op('move', path, -1), '', 'Öne al'),
        btn('→', () => op('move', path, 1), '', 'Arkaya al'),
        btn('Sil', () => { if (confirmDel('Bu öğe')) op('del', path); }, 'del')
      ], 'top');
      return;
    }
    const pc = e.target.closest('.pcard[data-p]');
    if (pc) {
      const i = +pc.dataset.p, p = Z.D.projeler[i], path = 'projeler.' + i;
      showFloat(pc, [
        btn('Projeyi aç →', () => { location.href = pc.getAttribute('href'); }, 'on'),
        btn('Kapak görseli', async () => { const [f] = await pickFiles(false, 'image/*'); if (!f) return; const x = await P.__zaAddFile(f); if (x) op('set', path + '.kapak', x); }),
        btn(p.gizli ? 'Göster' : 'Gizle', () => op('toggle', path + '.gizli'), '', 'Gizli projeler sitede görünmez'),
        btn('Ayarlar', () => op('settings', path), '', 'Kategoriler, adres kodu, bilgi kutuları'),
        btn('↑', () => op('move', path, -1), '', 'Yukarı taşı'),
        btn('↓', () => op('move', path, 1), '', 'Aşağı taşı'),
        btn('Sil', () => { if (confirmDel(`"${p.baslik1} ${p.baslik2}" projesi`)) op('del', path); }, 'del')
      ]);
      return;
    }
    if (!e.target.closest('#za-float')) hideFloat();
  });

  // ---------- Bölüm araç çubukları ----------
  $$('[data-s]').forEach(sec => {
    const s = sec.dataset.s, b = get(s);
    const bar = document.createElement('div'); bar.className = 'za-bar';
    const tur = document.createElement('select');
    TUR.forEach(([v, l]) => tur.append(new Option(l, v, false, v === b.tur)));
    tur.title = 'Bölümün düzeni';
    tur.addEventListener('change', () => op('set', s + '.tur', tur.value));
    const col = document.createElement('select');
    [['', 'Sütun: otomatik'], ['2', '2 sütun'], ['3', '3 sütun'], ['4', '4 sütun'], ['5', '5 sütun']].forEach(([v, l]) => col.append(new Option(l, v, false, String(b.sutun || '') === v)));
    col.addEventListener('change', () => op('set', s + '.sutun', col.value));
    bar.append(tur, b.tur === 'web' ? '' : col,
      btn('+ Görsel / video', async () => { const fs = await pickFiles(true); if (fs.length) op('files', s + '.ogeler', fs); }, 'on'),
      btn('↑', () => op('move', s, -1), '', 'Bölümü yukarı taşı'),
      btn('↓', () => op('move', s, 1), '', 'Bölümü aşağı taşı'),
      btn('Sil', () => { if (confirmDel(`"${b.baslik1} ${b.baslik2}" bölümü ve içindeki görseller`)) op('del', s); }, 'del'));
    sec.appendChild(bar);
  });
  const secs = $('[data-sections]');
  if (secs) {
    const add = btn('+ Yeni bölüm ekle', () => op('add', secs.dataset.sections), 'za-add big');
    secs.appendChild(add);
  }

  // ---------- Listelere ekleme düğmesi ----------
  $$('[data-list]').forEach(list => {
    const a = btn('+ Ekle', () => op('add', list.dataset.list), 'za-add sm');
    if (list.matches('.svc')) { a.className = 'za-add'; a.style.minHeight = '120px'; a.style.justifyContent = 'center'; const li = document.createElement('li'); li.style.listStyle = 'none'; li.append(a); list.append(li); }
    else if (list.matches('.cgrid')) { a.className = 'za-add'; a.style.justifyContent = 'center'; a.style.minHeight = '120px'; list.append(a); }
    else if (list.matches('dl')) { const d = document.createElement('div'); d.style.cssText = 'display:grid;place-items:center;background:none;box-shadow:none'; d.append(a); list.append(d); }
    else list.append(a);
  });

  // ---------- Projeler: yeni proje kartı ----------
  const plist = $('.plist');
  if (plist) plist.appendChild(btn('+ Yeni proje ekle', () => op('newProject'), 'za-add big'));

  // ---------- Ana sayfa: isim, kartlar ve pembe ışık sürüklenerek taşınır ----------
  const MOVE = [
    ['.core', 'İsim', null, 'isimKonum'],
    ['.ring', 'Dönen kartlar', null, 'kartKonum'],
    ['.glow', 'Pembe ışık', null, 'pembeKonum'],
    ['.side.left', 'Sol kart', 'solKartX', 'solKartY'],
    ['.side.right', 'Sağ kart', 'sagKartX', 'sagKartY']
  ];
  if ($('.core') && getComputedStyle($('.core')).position === 'absolute') {
    const mcss = document.createElement('style');
    mcss.textContent = `.za-move{position:absolute;z-index:80;transform:translate(-50%,-50%);font:600 11.5px Inter,Arial,sans-serif;color:#fff;background:#101820;border:2px solid #fff;border-radius:99px;padding:5px 10px 5px 8px;cursor:grab;white-space:nowrap;box-shadow:0 6px 18px -6px rgba(0,0,0,.45);user-select:none;touch-action:none;opacity:.88}
    .za-move:hover,.za-move.on{opacity:1;background:var(--accent);color:#101820}
    .za-move.on{cursor:grabbing}
    .za-moving{outline:2px dashed var(--accent);outline-offset:6px}`;
    document.head.appendChild(mcss);
    const g = Z.D.gorunum || (Z.D.gorunum = {});
    const handles = [];
    const place = () => handles.forEach(([hd, el, sel]) => {
      const r = el.getBoundingClientRect();
      // halka 0×0 bir merkezdir; tutamaç yörüngenin üst kenarına konur
      const x = sel === '.glow' ? r.left + 40 : sel === '.ring' ? r.left + (+g.yorungeGenislik || 470) * 0.55 : r.left + r.width / 2;
      const y = sel === '.ring' ? r.top - (+g.yorungeYukseklik || 135) - 30 : sel === '.glow' ? r.top + r.height - 40 : r.top - 4;
      hd.style.left = scrollX + x + 'px'; hd.style.top = scrollY + y + 'px';
    });
    MOVE.forEach(([sel, label, kx, ky]) => {
      const el = $(sel);
      if (!el || el.classList.contains('hide') || el.offsetParent === null) return;
      const hd = document.createElement('div');
      hd.className = 'za-move'; hd.textContent = '✥ ' + label;
      hd.title = 'Sürükleyerek taşı · çift tıkla: ilk yerine dön';
      document.body.appendChild(hd);
      handles.push([hd, el, sel]);
      let sx, sy, ox, oy;
      hd.addEventListener('pointerdown', e => {
        e.preventDefault(); hd.setPointerCapture(e.pointerId); hd.classList.add('on'); el.classList.add('za-moving');
        sx = e.clientX; sy = e.clientY; ox = +(kx && g[kx]) || 0; oy = +g[ky] || 0;
      });
      hd.addEventListener('pointermove', e => {
        if (!hd.classList.contains('on')) return;
        if (kx) g[kx] = Math.round(ox + e.clientX - sx);
        g[ky] = Math.round(oy + e.clientY - sy);
        window.__zaDesign && window.__zaDesign(g); place();
      });
      const end = () => {
        if (!hd.classList.contains('on')) return;
        hd.classList.remove('on'); el.classList.remove('za-moving');
        if (kx) P.__zaSet('gorunum.' + kx, g[kx]);
        P.__zaSet('gorunum.' + ky, g[ky]);
      };
      hd.addEventListener('pointerup', end);
      hd.addEventListener('pointercancel', end);
      hd.addEventListener('dblclick', () => {
        if (kx) { g[kx] = 0; P.__zaSet('gorunum.' + kx, 0); }
        g[ky] = 0; P.__zaSet('gorunum.' + ky, 0);
        window.__zaDesign && window.__zaDesign(g); place();
      });
    });
    place();
    addEventListener('resize', place);
    addEventListener('load', place);
    setTimeout(place, 600);
  }

  // Videolar düzenlerken sessiz ve kontrolsüz döner; görseller sürüklenmesin
  $$('img').forEach(i => { i.draggable = false; });

  let seen = false; try { seen = !!sessionStorage.getItem('za-ipucu'); sessionStorage.setItem('za-ipucu', '1'); } catch (e) {}
  if (!seen) tip('Değiştirmek istediğin yazıya tıkla ve yaz.');
  P.__zaFrameReady && P.__zaFrameReady(location.pathname.split('/').pop() + location.search);
})();
