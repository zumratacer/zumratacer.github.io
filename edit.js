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
  const TUR = [['gonderi', 'Gönderi ızgarası'], ['kare', 'Kare ızgara'], ['logo', 'Logo + görsel'], ['logo-varyasyon', 'Logo varyasyonları'], ['video', 'Video'], ['kitap', 'Görsel seçkisi'], ['sahne', 'Büyük sahne'], ['hikaye', 'Sahne şeridi'], ['foto', 'Fotoğraf ızgarası'], ['web', 'Web sitesi'], ['sunum', 'Sunum sayfaları']];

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
  body[data-stil] .page-head *{animation:none!important}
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
    const big = { video: 'Yatay / tam genişlik', foto: 'Geniş', kare: 'Büyük', kitap: 'Büyük', gonderi: null, logo: null, 'logo-varyasyon': 'Kutuyu doldur', web: null }[sec.tur];
    return [
      btn('↺ Değiştir', async () => { const [f] = await pickFiles(false); if (!f) return; const p = await P.__zaAddFile(f); if (p) op('set', m + '.src', p); }, '', 'Görseli ya da videoyu değiştir'),
      big ? btn(big, () => op('toggle', m + '.buyuk'), o.buyuk ? 'on' : '') : null,
      sec.tur === 'logo-varyasyon' ? btn('Koyu zemin', () => op('toggle', m + '.koyu'), o.koyu ? 'on' : '') : null,
      sec.tur === 'logo' ? btn('Logo kutusu', () => op('toggle', m + '.logo'), o.logo ? 'on' : '') : null,
      btn('Açıklama', () => { const v = prompt('Görselin açıklaması (Google ve görme engelliler için):', o.alt || ''); if (v != null) op('set', m + '.alt', v); }),
      o.src ? btn('✥ Kaydır', () => panMode(el, m, o), '', 'Görseli kutunun içinde sürükleyerek kaydır') : null,
      btn('←', () => op('move', m, -1), '', 'Öne al'),
      btn('→', () => op('move', m, 1), '', 'Arkaya al'),
      btn('Sil', () => { if (confirmDel('Bu görsel')) op('del', m); }, 'del')
    ];
  }
  // ---------- Görseli kutunun içinde kaydırma ----------
  const pcss = document.createElement('style');
  pcss.textContent = `.za-pan{cursor:grab!important;outline:2px solid var(--accent)!important;outline-offset:2px}
  .za-pan.tut{cursor:grabbing!important}
  .za-pan img,.za-pan video{pointer-events:none;transition:none!important;transform:none!important}`;
  document.head.appendChild(pcss);
  let panOff = null;
  function panMode(fig, m, o) {
    if (panOff) panOff();
    const media = fig.querySelector('img,video');
    if (!media) return;
    fl.style.display = 'none';
    fig.classList.add('za-pan');
    tip('Görseli sürükleyerek kaydır. Çift tıklarsan ortalanır, Esc ile çıkarsın.');
    const cur = (getComputedStyle(media).objectPosition || '50% 50%').split(' ').map(v => parseFloat(v));
    let x = isNaN(cur[0]) ? 50 : cur[0], y = isNaN(cur[1]) ? 50 : cur[1];
    let sx, sy, ox, oy, drag = false;
    const over = () => {
      const bw = media.clientWidth, bh = media.clientHeight;
      const nw = media.naturalWidth || media.videoWidth || bw, nh = media.naturalHeight || media.videoHeight || bh;
      const s = getComputedStyle(media).objectFit === 'contain' ? Math.min(bw / nw, bh / nh) : Math.max(bw / nw, bh / nh);
      return [nw * s - bw, nh * s - bh];
    };
    const put = () => { media.style.objectPosition = `${x.toFixed(1)}% ${y.toFixed(1)}%`; };
    const clamp = v => Math.max(0, Math.min(100, v));
    const down = e => { e.preventDefault(); e.stopPropagation(); drag = true; sx = e.clientX; sy = e.clientY; ox = x; oy = y; fig.classList.add('tut'); };
    const move = e => {
      if (!drag) return;
      const [vx, vy] = over();
      if (Math.abs(vx) > 1) x = clamp(ox - (e.clientX - sx) / vx * 100);
      if (Math.abs(vy) > 1) y = clamp(oy - (e.clientY - sy) / vy * 100);
      put();
    };
    const save = () => op('set', m + '.konum', `${Math.round(x)}% ${Math.round(y)}%`);
    const up = () => { if (!drag) return; drag = false; fig.classList.remove('tut'); off(); save(); };
    const dbl = e => { e.preventDefault(); e.stopPropagation(); x = 50; y = 50; put(); off(); op('set', m + '.konum', ''); };
    const key = e => { if (e.key === 'Escape') off(); };
    const stop = e => { if (e.target.closest('.za-pan')) { e.preventDefault(); e.stopPropagation(); } };
    function off() {
      fig.classList.remove('za-pan', 'tut');
      fig.removeEventListener('mousedown', down); fig.removeEventListener('dblclick', dbl);
      removeEventListener('mousemove', move); removeEventListener('mouseup', up); removeEventListener('keydown', key);
      document.removeEventListener('click', stop, true);
      panOff = null;
    }
    fig.addEventListener('mousedown', down); fig.addEventListener('dblclick', dbl);
    addEventListener('mousemove', move); addEventListener('mouseup', up); addEventListener('keydown', key);
    document.addEventListener('click', stop, true);
    panOff = off;
  }

  document.addEventListener('mouseover', e => {
    if (panOff) return;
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

  // ---------- Bölüm düzeni seçici: her düzenin küçük çizimi ve ne işe yaradığı ----------
  const R = (x, y, w, h, f = 'currentColor', o = '.28', rx = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" fill-opacity="${o}"/>`;
  const PAPER = R(0, 0, 120, 80, '#f5ede0', '1', 4);
  const PLAY = (x, y) => `<path d="M${x - 3} ${y - 4}l7 4-7 4z" fill="#fff"/>`;
  const SKETCH = {
    gonderi: [0, 1, 2].map(i => R(8 + i * 36, 6, 32, 32) + R(8 + i * 36, 42, 32, 32)).join(''),
    kare: R(8, 6, 68, 68) + R(80, 6, 32, 32) + R(80, 42, 32, 32),
    logo: R(8, 10, 38, 60, '#fff', '1') + `<rect x="8" y="10" width="38" height="60" rx="2" fill="none" stroke="currentColor" stroke-opacity=".3"/><circle cx="27" cy="36" r="8" fill="currentColor" fill-opacity=".55"/>` + R(28 - 12, 50, 24, 3, 'currentColor', '.45') + R(50, 10, 62, 60),
    'logo-varyasyon': R(8, 6, 54, 68) + R(66, 6, 22, 32, '#101820', '.85') + R(92, 6, 20, 32) + R(66, 42, 46, 32),
    video: [0, 1, 2].map(i => R(14 + i * 32, 8, 28, 50, '#101820', '.8') + PLAY(28 + i * 32, 33)).join('') + R(14, 62, 92, 12, '#101820', '.35'),
    kitap: PAPER + R(10, 8, 48, 34, '#c9b494', '.8') + R(62, 8, 48, 34, '#c9b494', '.8') + R(10, 46, 48, 26, '#c9b494', '.8') + R(62, 46, 48, 26, '#c9b494', '.8'),
    sahne: PAPER + R(18, 6, 84, 56, '#c9b494', '.9') + R(36, 67, 48, 3, '#5b4a3a', '.6') ,
    hikaye: PAPER + R(8, 14, 44, 34, '#c9b494', '.9') + R(56, 14, 44, 34, '#c9b494', '.9') + R(104, 14, 16, 34, '#c9b494', '.5') + R(8, 52, 30, 3, '#5b4a3a', '.6') + R(56, 52, 30, 3, '#5b4a3a', '.6') + `<circle cx="92" cy="66" r="5" fill="none" stroke="#5b4a3a" stroke-opacity=".6"/><circle cx="106" cy="66" r="5" fill="none" stroke="#5b4a3a" stroke-opacity=".6"/>`,
    foto: R(6, 6, 52, 32) + R(62, 6, 24, 32) + R(90, 6, 24, 32) + R(6, 42, 24, 32) + R(34, 42, 24, 32) + R(62, 42, 52, 32),
    sunum: R(10, 4, 100, 22) + R(10, 28, 100, 26, '#101820', '.8') + R(10, 56, 100, 20),
    web: R(6, 8, 80, 64, '#fff', '1') + `<rect x="6" y="8" width="80" height="64" rx="3" fill="none" stroke="currentColor" stroke-opacity=".3"/>` + R(6, 8, 80, 8, 'currentColor', '.15') + R(12, 22, 68, 18) + R(12, 44, 32, 22) + R(48, 44, 32, 22) + R(92, 14, 22, 52, '#fff', '1', 5) + `<rect x="92" y="14" width="22" height="52" rx="5" fill="none" stroke="currentColor" stroke-opacity=".45"/>` + R(95, 22, 16, 14) + R(95, 40, 16, 20)
  };
  const ACIK = {
    gonderi: 'Instagram gönderileri için: 3 sütun, dikey kareler.',
    kare: 'Bir büyük görsel, yanında küçükler. Kurumsal kimlik için iyi.',
    logo: 'Solda beyaz kutuda logo, yanında geniş bir görsel.',
    'logo-varyasyon': 'Logonun farklı hâlleri: büyük ana logo, koyu zemin, ikon.',
    video: 'Dikey reels videoları yan yana. Biri tam genişlik olabilir.',
    kitap: 'Kâğıt zeminde görsel ızgarası. Sütun sayısını sen seçersin.',
    sahne: 'Kâğıt zeminde tek büyük görsel, altında açıklaması.',
    hikaye: 'Yana kaydırılan görsel şeridi, oklarla gezilir.',
    foto: 'Fotoğraflar için 4 sütunlu ızgara, bazıları geniş.',
    web: 'Tarayıcı penceresinde kaydırılan site + telefon görünümü.',
    sunum: 'Behance sunumu gibi: sayfalar tam genişlikte, kırpılmadan alt alta.'
  };
  const lcss = document.createElement('style');
  lcss.textContent = `.za-pick{position:fixed;inset:0;z-index:200;background:rgba(16,24,32,.45);display:grid;place-items:center;padding:20px}
  .za-pick .in{background:#fff;color:#101820;border-radius:18px;padding:22px;width:min(860px,100%);max-height:90vh;overflow:auto;font:400 13px Inter,Arial,sans-serif;box-shadow:0 30px 80px -20px rgba(0,0,0,.5)}
  .za-pick h3{font:600 17px Inter,Arial,sans-serif;margin:0 0 4px}
  .za-pick .sub{color:#6b6f73;margin:0 0 16px}
  .za-pick .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
  .za-pick button.c{all:unset;box-sizing:border-box;cursor:pointer;border:1.5px solid #e4e2df;border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:6px;color:#101820;transition:border-color .15s,transform .15s}
  .za-pick button.c:hover{border-color:var(--accent);transform:translateY(-2px)}
  .za-pick button.c.on{border-color:#101820;box-shadow:0 0 0 2px #101820 inset}
  .za-pick svg{width:100%;height:auto;background:#f3f2f1;border-radius:8px}
  .za-pick b{font-weight:600;font-size:13.5px}
  .za-pick small{color:#6b6f73;font-size:12px;line-height:1.35}
  .za-pick .x{all:unset;float:right;cursor:pointer;font-size:13px;padding:4px 10px;border-radius:99px;background:#f0eeec}`;
  document.head.appendChild(lcss);
  function pickLayout(s, cur) {
    const ov = document.createElement('div'); ov.className = 'za-pick';
    const box = document.createElement('div'); box.className = 'in';
    const close = () => { ov.remove(); removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', esc);
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    const x = btn('Kapat ✕', close, 'x');
    const h = document.createElement('h3'); h.textContent = 'Bu bölüm nasıl görünsün?';
    const sub = document.createElement('p'); sub.className = 'sub'; sub.textContent = 'Birine tıkla, bölüm hemen o düzene geçer. Görsellerin silinmez; istediğin zaman geri dönebilirsin.';
    const grid = document.createElement('div'); grid.className = 'grid';
    TUR.forEach(([v, l]) => {
      const c = btn('', () => { close(); if (v !== cur) op('set', s + '.tur', v); }, 'c' + (v === cur ? ' on' : ''));
      c.innerHTML = `<svg viewBox="0 0 120 80" aria-hidden="true">${SKETCH[v] || ''}</svg><b>${l}${v === cur ? ' · şu anki' : ''}</b><small>${ACIK[v] || ''}</small>`;
      grid.append(c);
    });
    box.append(x, h, sub, grid); ov.append(box); document.body.append(ov);
  }

  // ---------- Bölüm araç çubukları ----------
  $$('[data-s]').forEach(sec => {
    const s = sec.dataset.s, b = get(s);
    const bar = document.createElement('div'); bar.className = 'za-bar';
    const tur = btn('▦ ' + ((TUR.find(t => t[0] === b.tur) || [, 'Düzen'])[1]) + ' ▾', () => pickLayout(s, b.tur), '', 'Bölümün düzenini değiştir (örnek çizimleriyle)');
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

  // ---------- Ana sayfa: her parça ✥ tutamacıyla sürüklenir; hizalama çizgileri yerine oturtur ----------
  const MOVE = [
    ['.head h1', 'Başlık', 'baslik'],
    ['.head .lead', 'Açıklama', 'aciklama'],
    ['.head .btns', 'Butonlar', 'butonlar'],
    ['.badge', 'Yuvarlak yazı', 'rozet'],
    ['.core', 'İsim', 'isim'],
    ['.ring', 'Dönen kartlar', 'kartlar'],
    ['.glow', 'Pembe ışık', 'pembe'],
    ['.side.left', 'Sol kart', 'sol'],
    ['.side.right', 'Sağ kart', 'sag'],
    ['.foot-l', 'Sol alt yazı', 'altSol'],
    ['.foot-r', 'Sağ alt yazı', 'altSag']
  ];
  // Üst menü: her sayfada aynı yerde durur
  const MOVE_NAV = [['.nav .brand', 'Sol üstteki isim', 'navMarka'], ['.nav .pills', 'Menü', 'navMenu'], ['.nav .nav-r', 'Sağ üst butonlar', 'navButon']];
  // İç sayfalar: sayfa başlığının parçaları (her sayfa / her proje kendi yerini saklar)
  const MOVE_IC = [
    ['.page-head .back', 'Geri bağlantısı', 'geri'],
    ['.page-head .kicker', 'Üst yazı', 'ust'],
    ['.page-head h1', 'Başlık', 'baslik'],
    ['.page-head .lead', 'Açıklama', 'aciklama'],
    ['.page-head .meta', 'Bilgi kutuları', 'bilgi'],
    ['.filters', 'Filtreler', 'filtre']
  ];
  const ES = { sol: 'sag', sag: 'sol', altSol: 'altSag', altSag: 'altSol' }; // simetrik eşler
  const ESKI = { isim: [null, 'isimKonum'], kartlar: [null, 'kartKonum'], pembe: [null, 'pembeKonum'], sol: ['solKartX', 'solKartY'], sag: ['sagKartX', 'sagKartY'] };
  const HOME = !!$('.core');
  const PK = Z.sayfaKodu || ''; // iç sayfanın kayıt adı (app.js verir)
  if ((HOME || ($('.page-head') && PK)) && matchMedia('(min-width:1001px)').matches) {
    const mcss = document.createElement('style');
    mcss.textContent = `.za-move{position:absolute;z-index:80;transform:translate(-6px,-120%);font:600 11px Inter,Arial,sans-serif;color:#fff;background:#101820;border:1.5px solid #fff;border-radius:99px;padding:4px 9px 4px 7px;cursor:grab;white-space:nowrap;box-shadow:0 6px 18px -6px rgba(0,0,0,.45);user-select:none;touch-action:none;opacity:.8}
    .za-move.c{transform:translate(-50%,-50%)}
    .za-move:hover,.za-move.on{opacity:1;background:var(--accent);color:#101820}
    .za-move.on{cursor:grabbing}
    .za-moving{outline:2px dashed var(--accent)!important;outline-offset:6px}
    .za-g{position:fixed;z-index:90;pointer-events:none;background:#e0478a;display:none}
    .za-g.x{top:0;bottom:0;width:1px}.za-g.y{left:0;right:0;height:1px}
    .za-grid{position:fixed;z-index:1;pointer-events:none;display:none;
      background:linear-gradient(90deg,transparent calc(50% - .5px),rgba(224,71,138,.55) calc(50% - .5px),rgba(224,71,138,.55) calc(50% + .5px),transparent calc(50% + .5px)),
      repeating-linear-gradient(90deg,rgba(224,71,138,.07) 0 calc((100% - 11*20px)/12),transparent calc((100% - 11*20px)/12) calc((100% - 11*20px)/12 + 20px))}
    .za-grid.on{display:block}
    .za-tools{position:fixed;left:14px;bottom:14px;z-index:95;display:flex;gap:4px;padding:5px;border-radius:12px;background:#101820;box-shadow:0 10px 30px -8px rgba(0,0,0,.45);font:500 12px Inter,Arial,sans-serif}
    .za-tools button{font:inherit;color:#fff;background:rgba(255,255,255,.08);border:0;border-radius:8px;padding:7px 10px;cursor:pointer;white-space:nowrap}
    .za-tools button:hover{background:rgba(255,255,255,.18)}
    .za-tools button.on{background:var(--accent);color:#101820}
    .za-rz{position:absolute;z-index:81;width:10px;transform:translate(-50%,-50%);border-radius:99px;background:#101820;border:2px solid #fff;cursor:ew-resize;touch-action:none;opacity:.75;box-shadow:0 4px 12px -4px rgba(0,0,0,.45)}
    .za-rz:hover,.za-rz.on{opacity:1;background:var(--accent)}
    .za-pos{position:fixed;z-index:96;pointer-events:none;font:600 11px Inter,Arial,sans-serif;background:#e0478a;color:#fff;padding:3px 7px;border-radius:6px;display:none}`;
    document.head.appendChild(mcss);
    const g = Z.D.gorunum || (Z.D.gorunum = {});
    const rootCS = () => getComputedStyle(document.documentElement);
    // Üst menü parçaları (nav…) her sayfada ortaktır ve ana sayfanın kaydında durur
    const GLOB = k => HOME || k.startsWith('nav');
    const VP = k => (GLOB(k) ? '--' : '--s-'); // CSS değişkeni öneki
    const store = k => {
      if (GLOB(k)) return (g.yer = g.yer || {});
      g.sayfaYer = g.sayfaYer || {};
      return (g.sayfaYer[PK] = g.sayfaYer[PK] || {});
    };
    // o anki kaydırma, elemanın hesaplanmış "translate" değerinden piksel olarak okunur
    const off = k => {
      const it = items.find(i => i.k === k);
      const t = it ? getComputedStyle(it.el).translate : 'none';
      if (!t || t === 'none') return { x: 0, y: 0 };
      const [a, b] = t.split(' ');
      return { x: parseFloat(a) || 0, y: parseFloat(b) || 0 };
    };
    const fw = () => parseFloat(rootCS().getPropertyValue('--fw')) || 1520;
    const setOff = (k, p) => {
      // w: kaydedildiği andaki iç genişlik; başka ekranlarda x bununla orantılanır
      const it = items.find(i => i.k === k);
      const eski = store(k)[k] || {};
      store(k)[k] = { ...eski, x: Math.round(p.x), y: Math.round(p.y), w: Math.round(fw()), e: it ? Math.round(rect(it.el, it.sel).width) : 0 };
      const e = HOME && ESKI[k]; if (e) { if (e[0]) g[e[0]] = 0; g[e[1]] = 0; } // eski alanlar artık kullanılmaz
      window.__zaDesign && window.__zaDesign(g);
    };
    const save = k => {
      const e = HOME && ESKI[k]; if (e) { if (e[0]) P.__zaSet('gorunum.' + e[0], 0); P.__zaSet('gorunum.' + e[1], 0); }
      P.__zaSet(GLOB(k) ? 'gorunum.yer.' + k : `gorunum.sayfaYer.${PK}.${k}`, { ...store(k)[k] });
    };
    // halka 0×0 bir merkezdir; kartların kapladığı alan hesaplanır
    const rect = (el, sel) => {
      const r = el.getBoundingClientRect();
      if (sel !== '.ring') return r;
      const w = (+g.yorungeGenislik || 470) + 105, h = (+g.yorungeYukseklik || 135) + 32;
      return { left: r.left - w, right: r.left + w, top: r.top - h, bottom: r.top + h, width: 2 * w, height: 2 * h };
    };
    const items = [...MOVE_NAV, ...(HOME ? MOVE : MOVE_IC)].map(([sel, label, k]) => ({ sel, label, k, el: $(sel) }))
      .filter(it => it.el && !it.el.classList.contains('hide') && it.el.offsetParent !== null);

    // Araç çubuğu: ızgara, simetri, sıfırlama
    let pref = {}; try { pref = JSON.parse(localStorage.getItem('za-hiza') || '{}'); } catch (e) {}
    const keep = () => { try { localStorage.setItem('za-hiza', JSON.stringify(pref)); } catch (e) {} };
    const grid = document.createElement('div'); grid.className = 'za-grid' + (pref.izgara ? ' on' : '');
    const gx = document.createElement('div'); gx.className = 'za-g x';
    const gy = document.createElement('div'); gy.className = 'za-g y';
    const gx2 = document.createElement('div'); gx2.className = 'za-g x';
    const pos = document.createElement('div'); pos.className = 'za-pos';
    const tools = document.createElement('div'); tools.className = 'za-tools';
    const tb = (txt, title, on, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = title; if (on) b.classList.add('on'); b.onclick = () => fn(b); tools.append(b); return b; };
    tb('▦ Izgara', 'Sayfayı 12 sütuna bölen kılavuzu göster; parçalar sütun kenarlarına da yapışır', pref.izgara, b => { pref.izgara = !pref.izgara; b.classList.toggle('on', pref.izgara); grid.classList.toggle('on', pref.izgara); keep(); });
    tb('⇆ Simetrik', 'Sol kartı taşıyınca sağ kart aynada karşılığına gider (alt yazılar için de)', pref.simetri, b => { pref.simetri = !pref.simetri; b.classList.toggle('on', pref.simetri); keep(); });
    tb('↺ Yerleri sıfırla', 'Bu sayfadaki bütün parçaları ilk yerlerine döndür', false, () => {
      if (!confirm('Bu sayfadaki bütün parçalar ilk yerine dönsün mü?')) return;
      items.forEach(it => { setOff(it.k, { x: 0, y: 0 }); save(it.k); }); place();
    });
    document.body.append(grid, gx, gy, gx2, pos, tools);

    const frameR = () => $(HOME ? '.frame' : '.wrap').getBoundingClientRect();
    const fitGrid = () => { const f = frameR(); Object.assign(grid.style, { left: f.left + 40 + 'px', width: f.width - 80 + 'px', top: 0, bottom: 0 }); };

    const handles = [];
    const place = () => {
      handles.forEach(({ hd, el, sel, yerles }) => {
        if (yerles) return yerles();
        const r = rect(el, sel);
        let x = r.left, y = r.top;
        if (sel === '.ring') { x = (r.left + r.right) / 2; y = r.bottom + 22; }
        else if (sel === '.glow') { x = r.left + r.width * 0.2; y = r.top + r.height * 0.62; }
        hd.style.left = scrollX + x + 'px'; hd.style.top = scrollY + y + 'px';
      });
      fitGrid();
    };
    const SNAP = 10;
    items.forEach(it => {
      const { el, sel, k, label } = it;
      const hd = document.createElement('div');
      hd.className = 'za-move' + (sel === '.ring' || sel === '.glow' ? ' c' : '');
      hd.textContent = '✥ ' + label;
      hd.title = 'Sürükle: taşı · Shift: tek yönde · Alt: hizalamadan serbest · çift tıkla: ilk yerine dön';
      document.body.appendChild(hd);
      handles.push({ hd, el, sel });
      hd.addEventListener('mouseenter', () => el.classList.add('za-moving'));
      hd.addEventListener('mouseleave', () => { if (!hd.classList.contains('on')) el.classList.remove('za-moving'); });
      let s;
      hd.addEventListener('pointerdown', e => {
        e.preventDefault(); hd.setPointerCapture(e.pointerId); hd.classList.add('on'); el.classList.add('za-moving');
        const f = frameR(), C = f.left + f.width / 2;
        const xs = [C, f.left + 40, f.right - 40], ys = []; // orta çizgi ve sayfanın iç kenarları
        if (pref.izgara) { const w = (f.width - 80 - 220) / 12; for (let i = 0; i <= 12; i++) { const a = f.left + 40 + i * (w + 20); xs.push(a, a - 20); } }
        items.forEach(o => {
          if (o === it) return;
          const r = rect(o.el, o.sel), cx = (r.left + r.right) / 2;
          xs.push(r.left, cx, r.right, 2 * C - r.left, 2 * C - r.right);
          ys.push(r.top, (r.top + r.bottom) / 2, r.bottom);
        });
        const mate = ES[k] && items.find(o => o.k === ES[k]);
        s = { x0: e.clientX, y0: e.clientY, o: off(k), r: rect(el, sel), xs, ys, C, mate, mo: mate && off(mate.k), mr: mate && rect(mate.el, mate.sel) };
      });
      hd.addEventListener('pointermove', e => {
        if (!s || !hd.classList.contains('on')) return;
        let dx = e.clientX - s.x0, dy = e.clientY - s.y0;
        if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
        let lx = null, ly = null;
        if (!e.altKey) {
          const r = s.r, px = [r.left, (r.left + r.right) / 2, r.right], py = [r.top, (r.top + r.bottom) / 2, r.bottom];
          let bx = SNAP + 1, by = SNAP + 1;
          if (!(e.shiftKey && dx === 0)) px.forEach(p => s.xs.forEach(t => { const d = t - (p + dx); if (Math.abs(d) < Math.abs(bx)) { bx = d; lx = t; } }));
          if (!(e.shiftKey && dy === 0)) py.forEach(p => s.ys.forEach(t => { const d = t - (p + dy); if (Math.abs(d) < Math.abs(by)) { by = d; ly = t; } }));
          if (Math.abs(bx) <= SNAP) dx += bx; else lx = null;
          if (Math.abs(by) <= SNAP) dy += by; else ly = null;
        }
        setOff(k, { x: s.o.x + dx, y: s.o.y + dy });
        let mx = null;
        if (pref.simetri && s.mate) {
          // eş parça: sayfa ortasına göre aynadaki yerine, üst kenarı aynı hizaya
          const nl = s.r.left + dx, nr = s.r.right + dx, nt = s.r.top + dy;
          const tl = 2 * s.C - nr;
          setOff(s.mate.k, { x: s.mo.x + (tl - s.mr.left), y: s.mo.y + (nt - s.mr.top) });
          mx = 2 * s.C - (nl + nr) / 2;
        }
        gx.style.display = lx == null ? 'none' : 'block'; if (lx != null) gx.style.left = lx + 'px';
        gy.style.display = ly == null ? 'none' : 'block'; if (ly != null) gy.style.top = ly + 'px';
        gx2.style.display = mx == null ? 'none' : 'block'; if (mx != null) gx2.style.left = s.C + 'px';
        const p = g.yer[k];
        pos.style.display = 'block'; pos.style.left = e.clientX + 14 + 'px'; pos.style.top = e.clientY + 14 + 'px';
        pos.textContent = (lx != null && Math.abs(lx - s.C) < 1 ? 'Ortada · ' : '') + `${p.x}, ${p.y}`;
        place();
      });
      const end = () => {
        if (!s || !hd.classList.contains('on')) return;
        hd.classList.remove('on'); el.classList.remove('za-moving');
        [gx, gy, gx2, pos].forEach(n => { n.style.display = 'none'; });
        save(k);
        if (pref.simetri && s.mate) save(s.mate.k);
        s = null;
      };
      hd.addEventListener('pointerup', end);
      hd.addEventListener('pointercancel', end);
      hd.addEventListener('dblclick', () => { setOff(k, { x: 0, y: 0 }); save(k); place(); });
    });

    // Yan kartların genişliği: kartın iç kenarındaki tutamaç sağa-sola çekilir
    const GEN = { sol: 1, sag: -1 }; // sol kart sağ kenarından, sağ kart sol kenarından büyür
    const genAyarla = (k, px) => {
      const it = items.find(i => i.k === k); if (!it) return;
      const v = Math.max(160, Math.min(420, Math.round(px)));
      const o = off(k);
      store(k)[k] = { ...(store(k)[k] || {}), gen: v };
      document.documentElement.style.setProperty(`--${k}-gen`, v + 'px');
      setOff(k, o); // yeni eni de kaydeder
    };
    items.filter(it => GEN[it.k]).forEach(it => {
      const { el, k } = it, yon = GEN[k];
      const rz = document.createElement('div');
      rz.className = 'za-rz'; rz.title = 'Sürükle: kartın genişliği · çift tıkla: ilk genişliğe dön';
      document.body.appendChild(rz);
      const yerles = () => {
        const r = el.getBoundingClientRect();
        rz.style.left = scrollX + (yon > 0 ? r.right : r.left) + 'px';
        rz.style.top = scrollY + r.top + r.height / 2 + 'px';
        rz.style.height = Math.max(40, r.height - 24) + 'px';
      };
      handles.push({ hd: { style: {} }, el, sel: it.sel, yerles });
      let s;
      rz.addEventListener('pointerdown', e => {
        e.preventDefault(); rz.setPointerCapture(e.pointerId); rz.classList.add('on'); el.classList.add('za-moving');
        const mate = pref.simetri && ES[k] && items.find(o => o.k === ES[k]);
        s = { x0: e.clientX, w0: el.getBoundingClientRect().width, mate };
      });
      rz.addEventListener('pointermove', e => {
        if (!s) return;
        const w = s.w0 + (e.clientX - s.x0) * yon;
        genAyarla(k, w);
        if (s.mate) genAyarla(s.mate.k, w);
        pos.style.display = 'block'; pos.style.left = e.clientX + 14 + 'px'; pos.style.top = e.clientY + 14 + 'px';
        pos.textContent = 'Genişlik ' + Math.round(el.getBoundingClientRect().width) + ' px' + (s.mate ? ' · ikisi birlikte' : '');
        place();
      });
      const bitir = () => {
        if (!s) return;
        rz.classList.remove('on'); el.classList.remove('za-moving'); pos.style.display = 'none';
        save(k); if (s.mate) save(s.mate.k);
        s = null;
      };
      rz.addEventListener('pointerup', bitir);
      rz.addEventListener('pointercancel', bitir);
      rz.addEventListener('dblclick', () => {
        [k, pref.simetri && ES[k]].filter(Boolean).forEach(kk => {
          const o = off(kk); const st = store(kk)[kk] || {}; delete st.gen;
          document.documentElement.style.removeProperty(`--${kk}-gen`); setOff(kk, o); save(kk);
        });
        place();
      });
    });
    place();
    addEventListener('resize', place);
    addEventListener('scroll', place, { passive: true });
    addEventListener('load', place);
    setTimeout(place, 600);
  }

  // Videolar düzenlerken sessiz ve kontrolsüz döner; görseller sürüklenmesin
  $$('img').forEach(i => { i.draggable = false; });

  let seen = false; try { seen = !!sessionStorage.getItem('za-ipucu'); sessionStorage.setItem('za-ipucu', '1'); } catch (e) {}
  if (!seen) tip('Değiştirmek istediğin yazıya tıkla ve yaz.');
  P.__zaFrameReady && P.__zaFrameReady(location.pathname.split('/').pop() + location.search);
})();
