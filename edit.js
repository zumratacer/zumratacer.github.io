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
  const TUR = [['gonderi', 'Gönderi ızgarası'], ['kare', 'Kare ızgara'], ['logo', 'Logo + görsel'], ['logo-varyasyon', 'Logo varyasyonları'], ['video', 'Video'], ['kitap', 'Görsel seçkisi'], ['sahne', 'Büyük sahne'], ['hikaye', 'Sahne şeridi'], ['foto', 'Fotoğraf ızgarası'], ['web', 'Web sitesi'], ['sunum', 'Sunum sayfaları'], ['sayfa', 'Serbest sayfa']];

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
    i.addEventListener('change', () => res([...i.files])); i.addEventListener('cancel', () => res([])); i.click();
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
  let gate = null; // seçim sistemi ilk tıklamayı yutabilir
  document.addEventListener('click', e => {
    if (gate && gate(e)) { e.preventDefault(); e.stopPropagation(); return; }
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
    if (sec.tur === 'sayfa') return kutuButtons(el, m, o);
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
    sayfa: R(6, 6, 64, 68) + R(74, 6, 40, 30) + R(74, 40, 18, 34, '#101820', '.8') + R(96, 40, 18, 34),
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
    sunum: 'Behance sunumu gibi: sayfalar tam genişlikte, kırpılmadan alt alta.',
    sayfa: 'Izgaralı boş sayfa: kutuları sürükle, köşeden boyutla, içine görsel ya da video bırak.'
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
      const c = btn('', () => { close(); if (v === cur) return; if (v === 'sayfa') op('set', s, sayfayaCevir(get(s))); else op('set', s + '.tur', v); }, 'c' + (v === cur ? ' on' : ''));
      c.innerHTML = `<svg viewBox="0 0 120 80" aria-hidden="true">${SKETCH[v] || ''}</svg><b>${l}${v === cur ? ' · şu anki' : ''}</b><small>${ACIK[v] || ''}</small>`;
      grid.append(c);
    });
    box.append(x, h, sub, grid); ov.append(box); document.body.append(ov);
  }

  // ---------- Serbest sayfa: ızgara, kutu sürükle / boyutla, şablonlar ----------
  const C12 = 12;
  const ORAN = [['16:9', 'Yatay 16:9', 7, 16 / 9], ['3:2', 'Yatay 3:2', 8, 1.5], ['4:3', 'Yatay 4:3', 9, 4 / 3], ['21:9', 'Panorama 21:9', 5, 21 / 9], ['1:1', 'Kare 1:1', 12, 1], ['4:5', 'Dikey 4:5', 15, .8], ['serbest', 'Serbest yükseklik', 8, 0]];
  const oranOf = (o, R) => (ORAN.find(r => r[0] === o) || [])[3] || C12 / R;
  const T = (ad, acik, oran, satir, k, zemin) => ({ ad, acik, oran, satir, k, zemin });
  const SABLON = [
    T('Tam görsel', 'Tek büyük görsel, kenardan kenara.', '16:9', 7, [[1, 1, 12, 7]]),
    T('İkili', 'İki eşit görsel yan yana.', '16:9', 7, [[1, 1, 6, 7], [7, 1, 6, 7]]),
    T('Büyük + iki küçük', 'Solda büyük, sağda üst üste iki görsel.', '3:2', 8, [[1, 1, 8, 8], [9, 1, 4, 4], [9, 5, 4, 4]]),
    T('Mozaik', 'Dört görsel, farklı boylarda.', '3:2', 8, [[1, 1, 5, 8], [6, 1, 7, 4], [6, 5, 3, 4], [9, 5, 4, 4]]),
    T('Üç telefon', 'Üç ekranı telefon çerçevesinde göster.', '16:9', 7, [[1, 1, 4, 7, 'telefon'], [5, 1, 4, 7, 'telefon'], [9, 1, 4, 7, 'telefon']], '#efece8'),
    T('Tarayıcı + telefon', 'Web sitesi: masaüstü ve mobil birlikte.', '16:9', 7, [[1, 1, 9, 7, 'tarayici'], [10, 1, 3, 7, 'telefon']], '#efece8'),
    T('Gönderi üçlüsü', 'Instagram 4:5 gönderileri ya da bir carousel.', 'serbest', 5, [[1, 1, 4, 5], [5, 1, 4, 5], [9, 1, 4, 5]]),
    T('Gönderi ızgarası', '3×3 Instagram profili gibi.', 'serbest', 15, [0, 1, 2].flatMap(r => [0, 1, 2].map(c => [1 + c * 4, 1 + r * 5, 4, 5]))),
    T('Logo sayfası', 'Büyük logo, yanında koyu ve açık hâlleri.', '16:9', 7, [[1, 1, 8, 7], [9, 1, 4, 4], [9, 5, 4, 3]]),
    T('Dört kare', 'Dört eşit görsel yan yana.', 'serbest', 3, [[1, 1, 3, 3], [4, 1, 3, 3], [7, 1, 3, 3], [10, 1, 3, 3]])
  ];
  const kutu = (g, o = {}) => ({ src: o.src || '', alt: o.alt || '', kapak: o.kapak || '', x: g[0], y: g[1], w: g[2], h: g[3], cerceve: g[4] || o.cerceve || '', sigdir: !!o.sigdir, konum: o.konum || (g[4] === 'tarayici' ? '50% 0%' : ''), olcek: o.olcek || 1, zemin: o.zemin || '' });
  const yeniSayfa = t => ({ tur: 'sayfa', baslik1: '', baslik2: '', not: '', url: '', sutun: '', oran: t.oran, satir: t.satir, bosluk: 12, zemin: t.zemin || '', kose: '', ogeler: (t.k || []).map(g => kutu(g)) });
  const sabloUygula = (b, t) => {
    const eski = (b.ogeler || []).filter(o => o.src);
    const ogeler = t.k.map((g, i) => kutu(g, eski[i]));
    const s = { ...b, tur: 'sayfa', oran: t.oran, satir: t.satir, zemin: t.zemin || b.zemin || '', ogeler };
    eski.slice(t.k.length).forEach(o => yerlestir(s, o, 4, 4));
    return s;
  };
  // Boş yer bul; yoksa serbest sayfada aşağı doğru büyü
  function yerlestir(s, o, w, h) {
    const R = +s.satir || 8, dolu = new Set();
    (s.ogeler || []).forEach(k => { for (let y = +k.y; y < +k.y + +k.h; y++) for (let x = +k.x; x < +k.x + +k.w; x++) dolu.add(x + ',' + y); });
    const bos = (x, y) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (dolu.has(i + ',' + j)) return false; return true; };
    for (let y = 1; y + h - 1 <= R; y++) for (let x = 1; x + w - 1 <= C12; x++) if (bos(x, y)) { s.ogeler.push(kutu([x, y, w, h], o)); return true; }
    if (s.oran === 'serbest' || !s.oran) { s.satir = R + h; s.ogeler.push(kutu([1, R + 1, w, h], o)); return true; }
    s.ogeler.push(kutu([1, 1, w, h], o)); return false;
  }
  function sayfayaCevir(b) {
    const s = { ...b, tur: 'sayfa', oran: 'serbest', satir: 1, bosluk: 12, zemin: '', kose: '', ogeler: [] };
    s.satir = 0;
    (b.ogeler || []).forEach(o => yerlestir(s, o, 4, 4));
    s.satir = Math.max(4, s.satir);
    return s;
  }
  const enAlt = b => Math.max(1, ...(b.ogeler || []).map(k => +k.y + +k.h - 1));

  function sketch(oran, satir, k, zemin) {
    const ar = oranOf(oran, satir), W = 120, H = Math.min(120, W / ar), cw = W / C12, rh = H / satir;
    let s = `<rect width="${W}" height="${H}" rx="4" fill="${zemin || '#f3f2f1'}"/>`;
    k.forEach(g => {
      const x = (g[0] - 1) * cw + 1.5, y = (g[1] - 1) * rh + 1.5, w = g[2] * cw - 3, h = g[3] * rh - 3;
      if (g[4] === 'telefon') { const pw = Math.min(w, h * 9 / 19.5), ph = pw * 19.5 / 9; s += `<rect x="${x + (w - pw) / 2}" y="${y + (h - ph) / 2}" width="${pw}" height="${ph}" rx="${pw * .15}" fill="#101820" fill-opacity=".85"/>`; }
      else if (g[4] === 'tarayici') s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${Math.min(5, h * .12)}" fill="#c9c6c2"/>`;
      else s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#101820" fill-opacity=".22"/>`;
    });
    return `<svg viewBox="0 0 ${W} ${H.toFixed(2)}" aria-hidden="true">${s}</svg>`;
  }
  function pickSayfa(s, yeniYol) {
    const ov = document.createElement('div'); ov.className = 'za-pick';
    const box = document.createElement('div'); box.className = 'in';
    const close = () => { ov.remove(); removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', esc);
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    const sec = (t, sub) => { const h = document.createElement('h4'); h.textContent = t; const p = document.createElement('p'); p.className = 'sub'; p.textContent = sub; const g = document.createElement('div'); g.className = 'grid'; box.append(h, p, g); return g; };
    const sec0 = document.createElement('h3'); sec0.textContent = yeniYol ? 'Yeni sayfa ekle' : 'Şablon uygula';
    box.append(btn('Kapat ✕', close, 'x'), sec0);
    const sec1 = document.createElement('p'); sec1.className = 'sub';
    sec1.textContent = yeniYol ? 'Boş bir sayfa seç ya da hazır bir şablonla başla. Sonra kutuları sürükleyip köşeden boyutlandırabilir, içlerine görsel/video bırakabilirsin.' : 'Görsellerin sırayla yeni şablonun kutularına yerleşir, hiçbiri silinmez.';
    box.append(sec1);
    const uygula = t => { close(); if (yeniYol) { const arr = get(yeniYol) || []; op('set', yeniYol + '.' + arr.length, yeniSayfa(t)); tip('Sayfa eklendi. Boş kutuya çift tıkla ya da görseli üzerine sürükle.'); } else op('set', s, sabloUygula(get(s), t)); };
    if (yeniYol) {
      const g = sec('Boş sayfa', 'Önce boyutunu seç; ızgara hazır gelir, kutuları sen çizersin (boş hücrelerde sürükle).');
      ORAN.forEach(([v, l, satir]) => { const c = btn('', () => uygula({ oran: v, satir, k: [] }), 'c'); c.innerHTML = sketch(v, satir, []) + `<b>${l}</b>`; g.append(c); });
    }
    const g2 = sec('Hazır şablonlar', 'Kutular yerinde gelir; içlerini doldurman yeterli.');
    SABLON.forEach(t => { const c = btn('', () => uygula(t), 'c'); c.innerHTML = sketch(t.oran, t.satir, t.k, t.zemin) + `<b>${t.ad}</b><small>${t.acik}</small>`; g2.append(c); });
    if (yeniYol) {
      const g3 = sec('Klasik bölüm', 'Eski otomatik düzenler (gönderi ızgarası, web sitesi, video…).');
      const c = btn('', () => { close(); op('add', yeniYol); }, 'c'); c.innerHTML = `<svg viewBox="0 0 120 80" aria-hidden="true">${SKETCH.gonderi}</svg><b>Klasik bölüm</b><small>Sonra "Düzen" menüsünden türünü seçersin.</small>`; g3.append(c);
    }
    ov.append(box); document.body.append(ov);
  }

  const scss = document.createElement('style');
  scss.textContent = `.za-pick h4{font:600 14px Inter,Arial,sans-serif;margin:18px 0 2px}
  .za-cells{position:absolute;inset:0;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:repeat(var(--sr),minmax(0,1fr));gap:inherit;z-index:0;opacity:0;transition:opacity .15s}
  .pg[data-pg]:hover>.za-cells,.pg.za-on>.za-cells{opacity:1}
  .za-cells i{border:1px dashed color-mix(in srgb,var(--accent) 60%,transparent);border-radius:4px;cursor:crosshair}
  .pg[data-pg]{overflow:visible;min-height:60px}
  .pg[data-pg]>figure{cursor:move;touch-action:none;user-select:none}
  .pg[data-pg]>figure img,.pg[data-pg]>figure video{pointer-events:none;-webkit-user-drag:none}
  .pg[data-pg]>figure.za-pan img,.pg[data-pg]>figure.za-pan video{pointer-events:none}
  .pg[data-pg] .bos{min-height:0;text-align:center;padding:6px;line-height:1.35}
  .za-rs{position:absolute;right:5px;bottom:5px;width:16px;height:16px;border-radius:5px;background:var(--accent);border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);cursor:nwse-resize;z-index:6;opacity:0;transition:opacity .15s}
  .pg[data-pg]>figure:hover>.za-rs,.pg.za-on .za-rs{opacity:1}
  .za-draw{z-index:4;border:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 22%,transparent);border-radius:6px;pointer-events:none}
  .pg>figure.za-tut{z-index:5;box-shadow:0 0 0 2px var(--accent),0 16px 40px -12px rgba(0,0,0,.45);opacity:.92}
  .pg>figure.za-hedef{box-shadow:0 0 0 3px var(--accent)}
  .za-olcu{position:fixed;z-index:80;background:#101820;color:#fff;font:600 12px Inter,sans-serif;padding:4px 9px;border-radius:99px;pointer-events:none;display:none}
  .za-bar input[type=color]{width:28px;height:26px;padding:0;border:0;background:none;cursor:pointer}
  .za-bar .lbl{opacity:.75;padding:0 2px}`;
  document.head.appendChild(scss);
  const olcu = Object.assign(document.createElement('div'), { className: 'za-olcu' });
  document.body.appendChild(olcu);
  const showOlcu = (e, t) => { olcu.textContent = t; olcu.style.display = 'block'; olcu.style.left = e.clientX + 14 + 'px'; olcu.style.top = e.clientY + 14 + 'px'; };

  const sel = (opts, val, fn, title) => {
    const x = document.createElement('select'); if (title) x.title = title;
    opts.forEach(([v, l]) => x.append(new Option(l, v, false, String(val ?? '') === String(v))));
    x.addEventListener('change', () => fn(x.value)); x.addEventListener('click', e => e.stopPropagation());
    return x;
  };
  const renkSec = (val, fn, title) => {
    const i = document.createElement('input'); i.type = 'color'; i.value = /^#[0-9a-f]{6}$/i.test(val || '') ? val : '#ffffff'; i.title = title;
    i.addEventListener('click', e => e.stopPropagation()); i.addEventListener('change', () => fn(i.value));
    return i;
  };
  function sayfaBar(s, b) {
    const R = +b.satir || 8;
    const lbl = document.createElement('span'); lbl.className = 'lbl'; lbl.textContent = R + ' satır';
    return [
      btn('▦ Düzen ▾', () => pickLayout(s, b.tur), '', 'Bölüm türünü değiştir'),
      btn('⊞ Şablon', () => pickSayfa(s, null), '', 'Hazır bir şablon uygula (görseller korunur)'),
      sel(ORAN.map(o => [o[0], o[1]]), b.oran || 'serbest', v => op('set', s + '.oran', v), 'Sayfanın boyutu'),
      btn('−', () => { if (R - 1 < enAlt(b)) { tip('En alttaki kutu bu satırda; önce onu yukarı taşı ya da küçült.'); return; } op('set', s + '.satir', R - 1); }, '', 'Bir satır azalt'),
      lbl,
      btn('+', () => op('set', s + '.satir', R + 1), '', 'Bir satır ekle'),
      sel([['0', 'Boşluksuz'], ['6', 'Az boşluk'], ['12', 'Boşluk'], ['24', 'Geniş boşluk']], b.bosluk ?? 12, v => op('set', s + '.bosluk', +v), 'Kutular arası boşluk'),
      sel([['', 'Yuvarlak köşe'], ['duz', 'Düz köşe']], b.kose || '', v => op('set', s + '.kose', v), 'Köşeler'),
      renkSec(b.zemin, v => op('set', s + '.zemin', v), 'Sayfa zemin rengi'),
      b.zemin ? btn('Zemin ✕', () => op('set', s + '.zemin', ''), '', 'Zemin rengini kaldır') : null,
      btn('+ Görsel / video', async () => {
        const fs = await pickFiles(true); if (!fs.length) return;
        const nb = JSON.parse(JSON.stringify(get(s))); let tasti = false;
        for (const f of fs) { const p = await P.__zaAddFile(f); if (p && !yerlestir(nb, { src: p, alt: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') }, 4, 4)) tasti = true; }
        op('set', s, nb); if (tasti) tip('Sayfada yer kalmadı; yeni kutular sol üstte, sürükleyip yerleştir.');
      }, 'on'),
      btn('↑', () => op('move', s, -1), '', 'Sayfayı yukarı taşı'),
      btn('↓', () => op('move', s, 1), '', 'Sayfayı aşağı taşı'),
      btn('Sil', () => { if (confirmDel('Bu sayfa ve içindeki kutular')) op('del', s); }, 'del')
    ].filter(Boolean);
  }
  function kutuButtons(el, m, o) {
    const media = () => el.querySelector('img,video');
    const olc = d => {
      const v = Math.round(Math.max(1, Math.min(4, (+o.olcek || 1) + d)) * 10) / 10;
      o.olcek = v; P.__zaSet(m + '.olcek', v);
      const md = media(); if (md) { md.style.transform = v > 1 ? `scale(${v})` : ''; md.style.transformOrigin = o.konum || '50% 50%'; }
    };
    const CER = [['', 'Çerçeve yok'], ['telefon', 'Telefon'], ['tarayici', 'Tarayıcı']];
    return [
      btn(o.src ? '↺ Değiştir' : '+ Görsel', async () => { const [f] = await pickFiles(false); if (!f) return; const p = await P.__zaAddFile(f); if (p) op('set', m + '.src', p); }, o.src ? '' : 'on', 'Görsel ya da video seç'),
      sel(CER, o.cerceve || '', v => { const n = { ...get(m), cerceve: v }; if (v === 'tarayici' && !n.konum) n.konum = '50% 0%'; op('set', m, n); }, 'Kutunun çerçevesi'),
      btn(o.sigdir ? 'Sığdır' : 'Doldur', () => op('toggle', m + '.sigdir'), '', o.sigdir ? 'Şu an görselin tamamı görünüyor; tıkla, kutuyu doldursun' : 'Şu an görsel kutuyu dolduruyor (kırpılıyor); tıkla, tamamı görünsün'),
      o.src ? btn('✥ Kaydır', () => panMode(el, m, o), '', 'Görseli kutunun içinde kaydır (kırpma noktası)') : null,
      o.src ? btn('−', () => olc(-.1), '', 'Uzaklaştır') : null,
      o.src ? btn('+', () => olc(.1), '', 'Yakınlaştır') : null,
      renkSec(o.zemin, v => op('set', m + '.zemin', v), 'Kutu zemin rengi'),
      btn('⧉', () => { const s = parentPath(parentPath(m)); const nb = JSON.parse(JSON.stringify(get(s))); yerlestir(nb, { ...o }, +o.w, +o.h); op('set', s, nb); }, '', 'Kutunun kopyasını ekle'),
      btn('Öne', () => op('move', m, 1), '', 'Üst üste binince öne getir'),
      btn('Açıklama', () => { const v = prompt('Görselin açıklaması (Google ve görme engelliler için):', o.alt || ''); if (v != null) op('set', m + '.alt', v); }),
      btn('Sil', () => { if (confirmDel('Bu kutu')) op('del', m); }, 'del')
    ];
  }

  $$('.pg[data-pg]').forEach(pg => {
    const s = pg.dataset.pg, b = get(s);
    const R = Math.max(1, +b.satir || 8);
    const cells = document.createElement('div'); cells.className = 'za-cells';
    for (let i = 0; i < C12 * R; i++) { const c = document.createElement('i'); c.dataset.x = i % C12 + 1; c.dataset.y = Math.floor(i / C12) + 1; cells.append(c); }
    pg.prepend(cells);
    const metric = () => {
      const r = pg.getBoundingClientRect(), cs = getComputedStyle(pg);
      const gx = parseFloat(cs.columnGap) || 0, gy = parseFloat(cs.rowGap) || 0;
      return { r, gx, gy, cw: (r.width - gx * (C12 - 1)) / C12, rh: (r.height - gy * (R - 1)) / R };
    };
    const clamp = (v, a, z) => Math.max(a, Math.min(z, v));
    const cellAt = (e, M) => ({ x: clamp(Math.floor((e.clientX - M.r.left) / (M.cw + M.gx)) + 1, 1, C12), y: clamp(Math.floor((e.clientY - M.r.top) / (M.rh + M.gy)) + 1, 1, R) });
    const area = (el, g) => { el.style.gridArea = `${g.y} / ${g.x} / span ${g.h} / span ${g.w}`; };

    // Kutuyu taşı / boyutla
    $$(':scope > figure[data-m]', pg).forEach(fig => {
      const m = fig.dataset.m;
      const rs = document.createElement('span'); rs.className = 'za-rs'; rs.title = 'Boyutlandır'; fig.append(rs);
      fig.addEventListener('pointerdown', e => {
        if (e.button !== 0 || panOff || e.target.closest('.za-bar')) return;
        const o = get(m); if (!o) return;
        const M = metric(), boyut = e.target === rs;
        const st = { x: +o.x || 1, y: +o.y || 1, w: +o.w || 1, h: +o.h || 1 };
        const sx = e.clientX, sy = e.clientY; let cur = { ...st }, oyna = false;
        e.preventDefault(); fig.setPointerCapture(e.pointerId);
        const mv = ev => {
          if (!oyna && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 5) return;
          if (!oyna) { oyna = true; pg.classList.add('za-on'); fig.classList.add('za-tut'); fl.style.display = 'none'; }
          const dx = Math.round((ev.clientX - sx) / (M.cw + M.gx)), dy = Math.round((ev.clientY - sy) / (M.rh + M.gy));
          cur = boyut ? { ...st, w: clamp(st.w + dx, 1, C12 - st.x + 1), h: clamp(st.h + dy, 1, R - st.y + 1) }
            : { ...st, x: clamp(st.x + dx, 1, C12 - st.w + 1), y: clamp(st.y + dy, 1, R - st.h + 1) };
          area(fig, cur);
          showOlcu(ev, boyut ? `${cur.w} × ${cur.h}` : `sütun ${cur.x} · satır ${cur.y}`);
        };
        const up = () => {
          fig.removeEventListener('pointermove', mv); fig.removeEventListener('pointerup', up); fig.removeEventListener('pointercancel', up);
          olcu.style.display = 'none'; pg.classList.remove('za-on'); fig.classList.remove('za-tut');
          if (!oyna || ['x', 'y', 'w', 'h'].every(k => cur[k] === st[k])) return;
          ['x', 'y', 'w', 'h'].forEach(k => { P.__zaSet(m + '.' + k, cur[k]); });
          Object.assign(get(m), cur);
        };
        fig.addEventListener('pointermove', mv); fig.addEventListener('pointerup', up); fig.addEventListener('pointercancel', up);
      });
      fig.addEventListener('dblclick', async e => {
        if (panOff) return; e.preventDefault();
        const [f] = await pickFiles(false); if (!f) return;
        const p = await P.__zaAddFile(f); if (p) op('set', m + '.src', p);
      });
    });

    // Boş hücrelerde sürükleyerek yeni kutu çiz
    cells.addEventListener('pointerdown', e => {
      if (e.button !== 0 || panOff) return;
      const M = metric(), a = cellAt(e, M);
      const d = document.createElement('div'); d.className = 'za-draw'; pg.append(d);
      let g = { x: a.x, y: a.y, w: 1, h: 1 };
      const calc = ev => { const c = cellAt(ev, M); g = { x: Math.min(a.x, c.x), y: Math.min(a.y, c.y), w: Math.abs(c.x - a.x) + 1, h: Math.abs(c.y - a.y) + 1 }; area(d, g); showOlcu(ev, `${g.w} × ${g.h}`); };
      calc(e); pg.classList.add('za-on'); e.preventDefault(); cells.setPointerCapture(e.pointerId);
      const mv = ev => calc(ev);
      const up = async () => {
        cells.removeEventListener('pointermove', mv); cells.removeEventListener('pointerup', up);
        olcu.style.display = 'none'; pg.classList.remove('za-on');
        const nb = JSON.parse(JSON.stringify(get(s)));
        const [f] = await pickFiles(false);
        const p = f ? await P.__zaAddFile(f) : '';
        d.remove();
        nb.ogeler = nb.ogeler || [];
        nb.ogeler.push(kutu([g.x, g.y, g.w, g.h], p ? { src: p, alt: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') } : {}));
        op('set', s, nb);
      };
      cells.addEventListener('pointermove', mv); cells.addEventListener('pointerup', up);
    });

    // Masaüstünden dosya sürükle-bırak
    let hedef = null;
    const isaretle = el => { if (hedef === el) return; if (hedef) hedef.classList.remove('za-hedef'); hedef = el; if (el) el.classList.add('za-hedef'); };
    pg.addEventListener('dragover', e => {
      if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return;
      e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
      pg.classList.add('za-on'); isaretle(e.target.closest('figure[data-m]'));
    });
    pg.addEventListener('dragleave', e => { if (!pg.contains(e.relatedTarget)) { pg.classList.remove('za-on'); isaretle(null); } });
    pg.addEventListener('drop', async e => {
      const fs = [...(e.dataTransfer ? e.dataTransfer.files : [])].filter(f => /^(image|video)\//.test(f.type));
      if (!fs.length) return;
      e.preventDefault(); pg.classList.remove('za-on');
      const fig = e.target.closest('figure[data-m]'); isaretle(null);
      if (fig && fs.length === 1) { const p = await P.__zaAddFile(fs[0]); if (p) op('set', fig.dataset.m + '.src', p); return; }
      const M = metric(), c = cellAt(e, M);
      const nb = JSON.parse(JSON.stringify(get(s))); nb.ogeler = nb.ogeler || [];
      let ilk = true;
      for (const f of fs) {
        const p = await P.__zaAddFile(f); if (!p) continue;
        const o = { src: p, alt: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') };
        if (ilk && !fig) { const w = Math.min(4, C12 - c.x + 1), h = Math.min(4, R - c.y + 1); nb.ogeler.push(kutu([c.x, c.y, w, h], o)); }
        else yerlestir(nb, o, 4, 4);
        ilk = false;
      }
      op('set', s, nb);
    });
  });
  // Sayfa dışına bırakılan dosya tarayıcıda açılmasın
  document.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', e => { if (!e.target.closest || !e.target.closest('.pg[data-pg]')) e.preventDefault(); });

  // ---------- Bölüm araç çubukları ----------
  $$('[data-s]').forEach(sec => {
    const s = sec.dataset.s, b = get(s);
    const bar = document.createElement('div'); bar.className = 'za-bar';
    if (b.tur === 'sayfa') { bar.append(...sayfaBar(s, b)); sec.appendChild(bar); return; }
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
    const add = btn('+ Sayfa ekle  ·  boyut ya da hazır şablon seç', () => pickSayfa(null, secs.dataset.sections), 'za-add big');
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

  // ---------- Parçalar: tıkla = seç, sürükle = taşı, köşeden çek = büyüt / küçült ----------
  const MOVE = [
    ['.head h1', 'Başlık', 'baslik'],
    ['.head .lead', 'Açıklama', 'aciklama'],
    ['.head .btns', 'Butonlar', 'butonlar'],
    ['.badge', 'Yuvarlak yazı', 'rozet'],
    ['.core', 'İsim', 'isim'],
    ['.ring', 'Dönen kartlar', 'kartlar'],
    ['.stage .glow', 'Pembe ışık', 'pembe'],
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
    ['.filters', 'Filtreler', 'filtre'],
    ['.page-head .glow', 'Pembe ışık', 'pembe']
  ];
  const ES = { sol: 'sag', sag: 'sol', altSol: 'altSag', altSag: 'altSol' }; // simetrik eşler
  const ESKI = { isim: [null, 'isimKonum'], kartlar: [null, 'kartKonum'], pembe: [null, 'pembeKonum'], sol: ['solKartX', 'solKartY'], sag: ['sagKartX', 'sagKartY'] };
  const HOME = !!$('.core');
  const PK = Z.sayfaKodu || ''; // iç sayfanın kayıt adı (app.js verir)
  const ISIK_KEY = PK || 'anasayfa';
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !(e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"]'))) { e.preventDefault(); P.__zaUndo && P.__zaUndo(); }
  });
  if ((HOME || ($('.page-head') && PK)) && matchMedia('(min-width:1001px)').matches) {
    const mcss = document.createElement('style');
    mcss.textContent = `.za-hov,.za-sel{position:absolute;z-index:80;pointer-events:none;border-radius:4px}
    .za-hov{border:1.5px solid rgba(47,111,237,.55);display:none}
    .za-sel{border:1.5px solid #2f6fed;display:none}
    .za-sel .ad{position:absolute;left:-1.5px;top:-23px;background:#2f6fed;color:#fff;font:500 11px Inter,Arial,sans-serif;padding:3px 8px;border-radius:5px 5px 5px 0;white-space:nowrap}
    .za-sel .tt{position:absolute;width:11px;height:11px;background:#fff;border:1.5px solid #2f6fed;border-radius:2px;pointer-events:auto;touch-action:none}
    .za-sel .tt.a{left:-6px;top:-6px;cursor:nwse-resize}.za-sel .tt.b{right:-6px;top:-6px;cursor:nesw-resize}
    .za-sel .tt.c{left:-6px;bottom:-6px;cursor:nesw-resize}.za-sel .tt.d{right:-6px;bottom:-6px;cursor:nwse-resize}
    .za-tasinir{cursor:move}
    .za-tasinir [data-k]{cursor:inherit}
    .za-secili [data-k]{cursor:text}
    .za-g{position:fixed;z-index:90;pointer-events:none;background:#e0478a;display:none}
    .za-g.x{top:0;bottom:0;width:1px}.za-g.y{left:0;right:0;height:1px}
    .za-grid{position:fixed;z-index:1;pointer-events:none;display:none;
      background:linear-gradient(90deg,transparent calc(50% - .5px),rgba(224,71,138,.55) calc(50% - .5px),rgba(224,71,138,.55) calc(50% + .5px),transparent calc(50% + .5px)),
      repeating-linear-gradient(90deg,rgba(224,71,138,.07) 0 calc((100% - 11*20px)/12),transparent calc((100% - 11*20px)/12) calc((100% - 11*20px)/12 + 20px))}
    .za-grid.on{display:block}
    .za-tools{position:fixed;left:14px;bottom:14px;z-index:95;display:flex;gap:4px;padding:5px;border-radius:12px;background:#101820;box-shadow:0 10px 30px -8px rgba(0,0,0,.45);font:500 12px Inter,Arial,sans-serif}
    .za-tools button,.za-tools select{font:inherit;color:#fff;background:rgba(255,255,255,.08);border:0;border-radius:8px;padding:7px 10px;cursor:pointer;white-space:nowrap}
    .za-tools select option{color:#101820}
    .za-tools button:hover,.za-tools select:hover{background:rgba(255,255,255,.18)}
    .za-tools button.on{background:var(--accent);color:#101820}
    .za-pos{position:fixed;z-index:96;pointer-events:none;font:600 11px Inter,Arial,sans-serif;background:#e0478a;color:#fff;padding:3px 7px;border-radius:6px;display:none}`;
    document.head.appendChild(mcss);
    // Görünüm ayarları doğrudan panelin taslağına yazılır (panel ve önizleme aynı veriyi görür)
    const G = () => { const d = P.__ZA_DRAFT__ || Z.D; return d.gorunum || (d.gorunum = {}); };
    const getG = path => path.split('.').reduce((o, k) => (o == null ? o : o[k]), G());
    const rootCS = () => getComputedStyle(document.documentElement);
    const design = () => window.__zaDesign && window.__zaDesign(G());
    const GLOB = k => HOME || k.startsWith('nav');
    const yerYolu = k => (GLOB(k) ? 'gorunum.yer.' + k : `gorunum.sayfaYer.${PK}.${k}`);
    const store = k => {
      const g = G();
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
      const it = items.find(i => i.k === k);
      const eski = store(k)[k] || {};
      store(k)[k] = { ...eski, x: Math.round(p.x), y: Math.round(p.y), w: Math.round(fw()), e: it ? Math.round(rect(it.el, it.sel).width) : 0 };
      const e = HOME && ESKI[k]; if (e) { const g = G(); if (e[0]) g[e[0]] = 0; g[e[1]] = 0; }
      design();
    };
    const save = k => {
      const e = HOME && ESKI[k]; if (e) { if (e[0]) P.__zaSet('gorunum.' + e[0], 0); P.__zaSet('gorunum.' + e[1], 0); }
      P.__zaSet(yerYolu(k), { ...store(k)[k] });
    };
    // halka 0×0 bir merkezdir; kartların kapladığı alan hesaplanır
    const rect = (el, sel) => {
      const r = el.getBoundingClientRect();
      if (sel !== '.ring') return r;
      const g = G(), w = (+g.yorungeGenislik || 470) + 105, h = (+g.yorungeYukseklik || 135) + 32;
      return { left: r.left - w, right: r.left + w, top: r.top - h, bottom: r.top + h, width: 2 * w, height: 2 * h };
    };
    const items = [...MOVE_NAV, ...(HOME ? MOVE : MOVE_IC)].map(([sel, label, k]) => ({ sel, label, k, el: $(sel) }))
      .filter(it => it.el && !it.el.classList.contains('hide') && getComputedStyle(it.el).display !== 'none');
    items.forEach(it => { if (it.k !== 'pembe') it.el.classList.add('za-tasinir'); });

    // Köşeden boyutlanınca hangi ayar değişir
    const isikYolu = () => ((G().sayfaIsik || {})[ISIK_KEY] ? `sayfaIsik.${ISIK_KEY}` : 'isik') + '.boy';
    const BOY = {
      pembe: { yol: isikYolu, min: 30, max: 260, def: 100, orta: true },
      isim: { yol: () => 'isimBoyut', min: 40, max: 160, def: 76, orta: true },
      baslik: { yol: () => 'baslikBoyut', min: 60, max: 150, def: 100, orta: true },
      sol: { gen: 1 }, sag: { gen: -1 }
    };

    // Araç çubuğu: parça listesi, ızgara, simetri, sıfırlama
    let pref = {}; try { pref = JSON.parse(localStorage.getItem('za-hiza') || '{}'); } catch (e) {}
    const keep = () => { try { localStorage.setItem('za-hiza', JSON.stringify(pref)); } catch (e) {} };
    const grid = document.createElement('div'); grid.className = 'za-grid' + (pref.izgara ? ' on' : '');
    const gx = document.createElement('div'); gx.className = 'za-g x';
    const gy = document.createElement('div'); gy.className = 'za-g y';
    const gx2 = document.createElement('div'); gx2.className = 'za-g x';
    const pos = document.createElement('div'); pos.className = 'za-pos';
    const hov = document.createElement('div'); hov.className = 'za-hov';
    const box = document.createElement('div'); box.className = 'za-sel';
    box.innerHTML = '<span class="ad"></span><i class="tt a"></i><i class="tt b"></i><i class="tt c"></i><i class="tt d"></i>';
    const tools = document.createElement('div'); tools.className = 'za-tools';
    const liste = document.createElement('select'); liste.title = 'Sayfadaki parçalardan birini seç';
    liste.append(new Option('Parçalar ▾', ''), ...items.map(it => new Option(it.label, it.k)));
    liste.addEventListener('change', () => { const it = items.find(i => i.k === liste.value); liste.value = ''; if (it) { sec(it); it.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } });
    tools.append(liste);
    const tb = (txt, title, on, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = title; if (on) b.classList.add('on'); b.onclick = () => fn(b); tools.append(b); return b; };
    tb('▦ Izgara', 'Sayfayı 12 sütuna bölen kılavuzu göster; parçalar sütun kenarlarına da yapışır', pref.izgara, b => { pref.izgara = !pref.izgara; b.classList.toggle('on', pref.izgara); grid.classList.toggle('on', pref.izgara); keep(); });
    tb('⇆ Simetrik', 'Sol kartı taşıyınca sağ kart aynada karşılığına gider (alt yazılar için de)', pref.simetri, b => { pref.simetri = !pref.simetri; b.classList.toggle('on', pref.simetri); keep(); });
    tb('↺ Yerleri sıfırla', 'Bu sayfadaki bütün parçaları ilk yerlerine döndür', false, () => {
      if (!confirm('Bu sayfadaki bütün parçalar ilk yerine dönsün mü?')) return;
      items.forEach(it => { setOff(it.k, { x: 0, y: 0 }); save(it.k); }); place();
    });
    document.body.append(grid, gx, gy, gx2, pos, hov, box, tools);

    const frameR = () => $(HOME ? '.frame' : '.wrap').getBoundingClientRect();
    const fitGrid = () => { const f = frameR(); Object.assign(grid.style, { left: f.left + 40 + 'px', width: f.width - 80 + 'px', top: 0, bottom: 0 }); };
    const cerceve = (el, it, pad = 4) => {
      const r = rect(it.el, it.sel);
      Object.assign(el.style, { display: 'block', left: scrollX + r.left - pad + 'px', top: scrollY + r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    };
    let secili = null, uzerinde = null;
    const place = () => {
      if (secili) cerceve(box, secili); else box.style.display = 'none';
      if (uzerinde && uzerinde !== secili) cerceve(hov, uzerinde, 2); else hov.style.display = 'none';
      fitGrid();
    };
    function sec(it) {
      if (secili) secili.el.classList.remove('za-secili');
      secili = it || null;
      if (secili) {
        secili.el.classList.add('za-secili');
        box.querySelector('.ad').textContent = secili.label;
        const boy = !!BOY[secili.k];
        box.querySelectorAll('.tt').forEach(t => { t.style.display = boy ? 'block' : 'none'; });
      }
      place();
      P.__zaInspect && P.__zaInspect(secili ? { k: secili.k, ad: secili.label, yer: yerYolu(secili.k), sayfa: ISIK_KEY, boyut: !!BOY[secili.k] } : null);
    }
    window.__zaSecimBirak = () => sec(null);
    window.__zaYerles = () => setTimeout(place, 30);
    const tasarimEski = window.__zaDesign;
    window.__zaDesign = v => { tasarimEski && tasarimEski(v); requestAnimationFrame(place); };

    // Fare hangi parçanın üstünde? Pembe ışık tıklanamaz bir katman olduğundan alanına bakılır.
    const parcaBul = e => {
      const t = e.target;
      if (!t.closest || t.closest('.za-tools,#za-float,.za-bar,.za-pick,.za-sel')) return null;
      for (const it of items) if (it.k !== 'pembe' && it.el.contains(t)) return it;
      if (t.closest('[data-m],[data-s],[data-li],a,button,.pcard,.plist,.block')) return null;
      const gl = items.find(i => i.k === 'pembe');
      if (gl) {
        const r = gl.el.getBoundingClientRect(), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
        const dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
        if (dx * dx + dy * dy < 0.55) return gl;
      }
      return null;
    };
    document.addEventListener('mousemove', e => {
      if (surukle) return;
      const it = parcaBul(e);
      if (it !== uzerinde) { uzerinde = it; place(); }
    });

    // Tıklama kapısı: seçili olmayan parçaya ilk tık sadece seçer; sürüklemeden sonra gelen tık yutulur
    let surukle = null, ilkSecim = false, yut = false;
    gate = e => {
      if (yut) { yut = false; return true; }
      if (ilkSecim) { ilkSecim = false; return true; }
      return false;
    };
    const SNAP = 10;
    document.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      if (e.target.closest && e.target.closest('.za-sel .tt')) return;
      if (e.target.isContentEditable) return;
      const it = parcaBul(e);
      if (!it) {
        if (secili && !(e.target.closest && e.target.closest('.za-tools,#za-float,.za-bar,.za-pick'))) sec(null);
        return;
      }
      const onceden = secili === it;
      if (!onceden) { sec(it); ilkSecim = true; }
      if (!(onceden && e.target.closest('[data-k]'))) e.preventDefault();
      const { el, sel, k } = it;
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
      const s = { x0: e.clientX, y0: e.clientY, o: off(k), r: rect(el, sel), xs, ys, C, mate, mo: mate && off(mate.k), mr: mate && rect(mate.el, mate.sel), oyna: false };
      surukle = s; hov.style.display = 'none';
      const mv = ev => {
        let dx = ev.clientX - s.x0, dy = ev.clientY - s.y0;
        if (!s.oyna) { if (Math.abs(dx) + Math.abs(dy) < 4) return; s.oyna = true; ilkSecim = false; document.getSelection().removeAllRanges(); }
        if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
        let lx = null, ly = null;
        if (!ev.altKey) {
          const r = s.r, px = [r.left, (r.left + r.right) / 2, r.right], py = [r.top, (r.top + r.bottom) / 2, r.bottom];
          let bx = SNAP + 1, by = SNAP + 1;
          if (!(ev.shiftKey && dx === 0)) px.forEach(p => s.xs.forEach(t => { const d = t - (p + dx); if (Math.abs(d) < Math.abs(bx)) { bx = d; lx = t; } }));
          if (!(ev.shiftKey && dy === 0)) py.forEach(p => s.ys.forEach(t => { const d = t - (p + dy); if (Math.abs(d) < Math.abs(by)) { by = d; ly = t; } }));
          if (Math.abs(bx) <= SNAP) dx += bx; else lx = null;
          if (Math.abs(by) <= SNAP) dy += by; else ly = null;
        }
        setOff(k, { x: s.o.x + dx, y: s.o.y + dy });
        let mx = null;
        if (pref.simetri && s.mate) {
          const nl = s.r.left + dx, nr = s.r.right + dx, nt = s.r.top + dy;
          setOff(s.mate.k, { x: s.mo.x + (2 * s.C - nr - s.mr.left), y: s.mo.y + (nt - s.mr.top) });
          mx = 2 * s.C - (nl + nr) / 2;
        }
        gx.style.display = lx == null ? 'none' : 'block'; if (lx != null) gx.style.left = lx + 'px';
        gy.style.display = ly == null ? 'none' : 'block'; if (ly != null) gy.style.top = ly + 'px';
        gx2.style.display = mx == null ? 'none' : 'block'; if (mx != null) gx2.style.left = s.C + 'px';
        pos.style.display = 'block'; pos.style.left = ev.clientX + 14 + 'px'; pos.style.top = ev.clientY + 14 + 'px';
        pos.textContent = (lx != null && Math.abs(lx - s.C) < 1 ? 'Tam ortada' : `${Math.round(s.o.x + dx)}, ${Math.round(s.o.y + dy)}`);
        place();
      };
      const up = () => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        surukle = null;
        [gx, gy, gx2, pos].forEach(n => { n.style.display = 'none'; });
        if (!s.oyna) return;
        yut = true; setTimeout(() => { yut = false; }, 0);
        save(k);
        if (pref.simetri && s.mate) save(s.mate.k);
        place();
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    }, true);

    // Köşe tutamaçları: ortadaki parçalar iki yana birden büyür; yan kartlar iç kenarından genişler
    box.querySelectorAll('.tt').forEach(t => t.addEventListener('pointerdown', e => {
      if (!secili || !BOY[secili.k]) return;
      e.preventDefault(); e.stopPropagation();
      const it = secili, b = BOY[it.k], r0 = rect(it.el, it.sel);
      const sag = t.classList.contains('b') || t.classList.contains('d');
      const yon = sag ? 1 : -1;
      const x0 = e.clientX;
      let son = null;
      if (b.gen) {
        const st = store(it.k)[it.k] || {};
        const w0 = r0.width;
        const mv = ev => {
          const w = Math.max(160, Math.min(420, Math.round(w0 + (ev.clientX - x0) * yon)));
          const o = off(it.k);
          store(it.k)[it.k] = { ...(store(it.k)[it.k] || st), gen: w };
          setOff(it.k, o); son = w;
          pos.style.display = 'block'; pos.style.left = ev.clientX + 14 + 'px'; pos.style.top = ev.clientY + 14 + 'px'; pos.textContent = 'Genişlik ' + w + ' px';
          place();
        };
        const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); pos.style.display = 'none'; if (son != null) { save(it.k); sec(it); } };
        addEventListener('pointermove', mv); addEventListener('pointerup', up);
        return;
      }
      const yol = b.yol(), v0 = +getG(yol) || b.def;
      const setG = (path, v) => { const ks = path.split('.'); const last = ks.pop(); const o = ks.reduce((a, kk) => (a[kk] = a[kk] || {}), G()); o[last] = v; };
      const mv = ev => {
        const d = (ev.clientX - x0) * yon * (b.orta ? 2 : 1);
        const v = Math.max(b.min, Math.min(b.max, Math.round(v0 * (r0.width + d) / r0.width)));
        setG(yol, v); design(); son = v;
        pos.style.display = 'block'; pos.style.left = ev.clientX + 14 + 'px'; pos.style.top = ev.clientY + 14 + 'px';
        pos.textContent = 'Büyüklük %' + Math.round(v / b.def * 100);
      };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); pos.style.display = 'none'; if (son != null) { P.__zaSet('gorunum.' + yol, son); sec(it); } };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    }));

    addEventListener('keydown', e => { if (e.key === 'Escape' && secili && !e.target.isContentEditable) sec(null); });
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
