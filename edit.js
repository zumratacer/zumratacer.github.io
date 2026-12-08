/* Zümra Ataçer — sayfa üstünde düzenleme
   Sadece yönetim paneli siteyi açtığında yüklenir. Ziyaretçiler bu dosyayı hiç görmez.
   Mantık: önizlemede bir şeye tıkla = seç (ayarları sağdaki panelde açılır), sürükle = taşı,
   pembe çerçevenin tutamaçlarından çek = boyutlandır. Yazıya tıkla = yazıyı değiştir. */
(function () {
  'use strict';
  if (window.__zaEditInit) { window.__zaEditInit(); return; }
  window.__zaEditInit = init;
  init();

  function init() {
  const Z = window.__ZA;
  if (!Z) return;
  const P = Z.parent;
  // Panel sayfayı yeniden çizince eski dinleyiciler kapanır, stiller yenilenir
  if (window.__zaEditAbort) window.__zaEditAbort.abort();
  const AC = new AbortController(); window.__zaEditAbort = AC;
  const on = (t, ev, fn, o) => t.addEventListener(ev, fn, Object.assign(typeof o === 'boolean' ? { capture: o } : (o || {}), { signal: AC.signal }));
  document.querySelectorAll('style[data-za]').forEach(s => s.remove());
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const op = (...a) => P.__zaOp(...a);
  const get = path => path.split('.').reduce((o, k) => (o == null ? o : o[k]), Z.D);
  const LIB = P.__zaSayfaLib || {};
  const C12 = 12;
  const clamp = (v, a, z) => Math.max(a, Math.min(z, v));

  // ---------- Stil ----------
  const css = document.createElement('style'); css.dataset.za = '1';
  css.textContent = `
  [data-k]{outline:1.5px dashed transparent;outline-offset:3px;border-radius:4px;cursor:text;transition:outline-color .15s}
  [data-k]:hover{outline-color:color-mix(in srgb,var(--accent) 80%,transparent)}
  [data-k]:empty::before{content:"Yazmak için tıkla";opacity:.4;font-style:italic}
  [data-k][contenteditable="true"]{outline:2px solid var(--accent);background:color-mix(in srgb,var(--accent) 10%,transparent);cursor:text}
  .za-add{font:500 13px Inter,Arial,sans-serif;border:1.5px dashed color-mix(in srgb,var(--accent) 70%,transparent);color:var(--ink);background:color-mix(in srgb,var(--accent) 8%,transparent);border-radius:12px;padding:10px 16px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
  .za-add:hover{background:color-mix(in srgb,var(--accent) 18%,transparent)}
  .za-add.big{display:flex;justify-content:center;width:100%;padding:26px;font-size:15px;border-radius:var(--r);margin-top:6px}
  .za-add.sm{padding:4px 10px;font-size:12px;border-radius:99px}
  .pcard.gizli{opacity:.55}
  .pcard.gizli::before{content:"Gizli — sitede görünmüyor";position:absolute;z-index:3;top:14px;left:14px;background:#101820;color:#fff;font:500 12px Inter,sans-serif;padding:5px 10px;border-radius:99px}
  .pcard{position:relative}
  .bos{display:grid;place-items:center;height:100%;min-height:0;color:var(--muted);font:500 12px Inter,Arial,sans-serif;text-align:center;padding:6px;line-height:1.35}
  .za-tip{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:120;background:#101820;color:#fff;font:500 13px Inter,sans-serif;padding:10px 16px;border-radius:99px;box-shadow:0 10px 30px -10px rgba(0,0,0,.5);opacity:0;transition:opacity .25s;pointer-events:none;max-width:90vw;text-align:center}
  .za-tip.on{opacity:1}
  body[data-stil] .page-head *{animation:none!important}
  [data-s],[data-m],[data-li],.pcard[data-p]{cursor:pointer}
  .pg[data-pg]{outline:1px dashed color-mix(in srgb,#b8607a 35%,transparent);outline-offset:6px;min-height:40px}
  .pg[data-pg]>figure{cursor:move;touch-action:none;user-select:none}
  .pg[data-pg]>figure.yz{cursor:move}
  .pg[data-pg]>figure img,.pg[data-pg]>figure video{pointer-events:none;-webkit-user-drag:none}
  .pg[data-pg]>figure.bosk{background:color-mix(in srgb,var(--accent) 10%,transparent);outline:1.5px dashed color-mix(in srgb,var(--accent) 70%,transparent);outline-offset:-1.5px}
  .za-cells{position:absolute;inset:0;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:repeat(var(--sr),minmax(0,1fr));gap:inherit;z-index:0;opacity:0;transition:opacity .15s}
  .pg[data-pg]:hover>.za-cells,.pg.za-on>.za-cells,.pg.za-acik>.za-cells{opacity:1}
  .za-cells i{border:1px dashed color-mix(in srgb,#b8607a 30%,transparent);border-radius:4px;cursor:crosshair}
  .za-draw{z-index:4;border:2px solid #b8607a;background:rgba(184,96,122,.15);border-radius:6px;pointer-events:none}
  .pg>figure.za-tut{z-index:5;opacity:.9}
  .pg>figure.za-hedef{box-shadow:0 0 0 3px var(--accent)}
  .za-hov,.za-sel{position:absolute;z-index:80;pointer-events:none;border-radius:4px;display:none}
  .za-hov{border:1.5px solid rgba(184,96,122,.6)}
  .za-hov .ad{position:absolute;left:-1.5px;top:-21px;background:rgba(184,96,122,.85);color:#fff;font:500 10.5px Inter,Arial,sans-serif;padding:2px 7px;border-radius:5px 5px 5px 0;white-space:nowrap}
  .za-sel{border:2px solid #b8607a}
  .za-sel .ad{position:absolute;left:-2px;top:-24px;background:#b8607a;color:#fff;font:500 11px Inter,Arial,sans-serif;padding:3px 8px;border-radius:5px 5px 5px 0;white-space:nowrap}
  .za-sel .tt{position:absolute;width:12px;height:12px;background:#fff;border:2px solid #b8607a;border-radius:3px;pointer-events:auto;touch-action:none;display:none}
  .za-sel .tt.a{left:-7px;top:-7px;cursor:nwse-resize}.za-sel .tt.b{right:-7px;top:-7px;cursor:nesw-resize}
  .za-sel .tt.c{left:-7px;bottom:-7px;cursor:nesw-resize}.za-sel .tt.d{right:-7px;bottom:-7px;cursor:nwse-resize}
  .za-sel .tt.r{right:-7px;top:calc(50% - 10px);height:20px;width:10px;cursor:ew-resize;border-radius:5px}
  .za-sel .tt.e{left:calc(50% - 10px);bottom:-7px;width:20px;height:10px;cursor:ns-resize;border-radius:5px}
  .za-olcu{position:fixed;z-index:130;background:#101820;color:#fff;font:600 12px Inter,sans-serif;padding:4px 9px;border-radius:99px;pointer-events:none;display:none}
  .za-ins{position:relative;height:34px;display:flex;align-items:center;justify-content:center;margin:2px 0}
  .za-ins::before{content:"";position:absolute;left:0;right:0;top:50%;border-top:1.5px dashed transparent;transition:border-color .15s}
  .za-ins button{position:relative;font:500 12px Inter,Arial,sans-serif;background:#fff;color:#b8607a;border:1.5px solid #b8607a;border-radius:99px;padding:4px 12px;cursor:pointer;opacity:.25;transition:opacity .15s,transform .15s}
  .za-ins:hover::before{border-top-color:#b8607a}
  .za-ins:hover button{opacity:1;transform:scale(1.05)}
  .za-pan{cursor:grab!important;outline:2px solid var(--accent)!important;outline-offset:2px}
  .za-pan.tut{cursor:grabbing!important}
  .za-pan img,.za-pan video{pointer-events:none;transition:none!important;transform:none!important}
  [data-sections]>[data-s]{position:relative}
  .za-grip{position:absolute;right:0;top:6px;z-index:7;display:flex;align-items:center;gap:5px;font:500 11.5px Inter,Arial,sans-serif;color:#b8607a;background:#fff;border:1.5px solid #b8607a;border-radius:99px;padding:4px 10px 4px 8px;cursor:grab;opacity:.35;transition:opacity .15s;touch-action:none;user-select:none}
  .za-grip b{font-size:14px;line-height:1;letter-spacing:-1px}
  [data-s]:hover>.za-grip,.za-grip:focus-visible{opacity:1}
  [data-s].za-tasinan{opacity:.35}
  .za-sirala,.za-sirala *{cursor:grabbing!important}
  .za-ins.za-yer::before{border-top:3px solid #b8607a}
  .za-ins.za-yer button,.za-add.za-yer{opacity:1;outline:3px solid #b8607a}
  [data-li].za-li-tut{opacity:.4}
  [data-li].za-li-hedef{outline:2.5px solid #b8607a;outline-offset:3px;border-radius:6px}
  .za-tasinir{cursor:move}
  .za-tasinir [data-k]{cursor:inherit}
  .za-g{position:fixed;z-index:90;pointer-events:none;background:#b8607a;display:none}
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
  .dz [data-m],.dz [data-ek]{cursor:pointer}
  .dz [data-m] img,.dz [data-m] video{pointer-events:none;-webkit-user-drag:none}
  .dz .sl.za-hedef{box-shadow:0 0 0 3px var(--accent);outline:0}
  .dz .sl.za-tut{opacity:.45}
  .dz-yukselen .sl.za-tut{transform:none}
  .za-sel .za-bar{position:absolute;left:50%;top:-52px;transform:translateX(-50%);display:flex;align-items:center;gap:2px;padding:4px;background:#fff;color:#101820;border-radius:99px;box-shadow:0 8px 24px -6px rgba(16,24,32,.35),0 0 0 1px rgba(16,24,32,.07);pointer-events:auto;white-space:nowrap;font:500 13px Inter,Arial,sans-serif;z-index:3}
  .za-bar button{border:0;background:none;padding:8px 12px;border-radius:99px;cursor:pointer;font:inherit;color:inherit;line-height:1}
  .za-bar button:hover{background:#f1efec}
  .za-bar button.sil{color:#b3352a}
  .za-bar button.on{background:#101820;color:#fff}
  .za-bar i{width:1px;align-self:stretch;background:#e7e4e0;margin:4px 2px}
  .za-sel.za-barli>.ad{display:none}
  /* ---- tasarım programı görünümü (Figma / Illustrator / Canva) ---- */
  .za-hov,.za-sel{border-radius:0}
  .za-hov{border:1px solid #0d99ff}
  .za-hov .ad,.za-sel .ad{left:-1px;top:-20px;background:none;color:#0d99ff;font:500 11px Inter,Arial,sans-serif;padding:0;border-radius:0;text-shadow:0 0 3px rgba(255,255,255,.9)}
  .za-sel{border:1.5px solid #0d99ff}
  .za-sel .tt{width:9px;height:9px;border:1.5px solid #0d99ff;border-radius:1px;background:#fff}
  .za-sel .tt.a{left:-5px;top:-5px}.za-sel .tt.b{right:-5px;top:-5px}.za-sel .tt.c{left:-5px;bottom:-5px}.za-sel .tt.d{right:-5px;bottom:-5px}
  .za-sel .tt.r{right:-5px;width:8px;height:18px;top:calc(50% - 9px);border-radius:4px}
  .za-sel .tt.e{bottom:-5px;width:18px;height:8px;left:calc(50% - 9px);border-radius:4px}
  .za-g{background:#f24822}
  .za-olcu{background:#0d99ff;border-radius:4px;font:500 11px Inter,sans-serif;padding:3px 6px}
  .za-sel .za-bar{top:-50px;gap:1px;padding:4px;background:#1e1e1e;color:#fff;border-radius:10px;box-shadow:0 10px 30px -8px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.06);font:500 12px Inter,Arial,sans-serif}
  .za-bar button{padding:7px 10px;border-radius:6px}
  .za-bar button:hover{background:rgba(255,255,255,.12)}
  .za-bar button.on{background:#0d99ff;color:#fff}
  .za-bar button.sil{color:#ff8a7a}
  .za-bar button.ayar{background:rgba(255,255,255,.1)}
  .za-bar i{background:rgba(255,255,255,.14);margin:5px 3px}
  .za-tools{left:50%;transform:translateX(-50%);bottom:16px;border-radius:12px;background:#1e1e1e;padding:4px;gap:2px;font-size:11.5px}
  .za-tools button,.za-tools select{background:transparent;border-radius:6px;padding:7px 10px}
  .za-tools button:hover,.za-tools select:hover{background:rgba(255,255,255,.12)}
  .za-tools button.on{background:#0d99ff;color:#fff}
  .za-ins button{color:#0d99ff;border:1px solid #0d99ff;border-radius:6px}
  .za-ins:hover::before,.za-ins.za-yer::before{border-top-color:#0d99ff}
  .za-add{border:1.5px dashed #0d99ff;background:rgba(13,153,255,.06);color:#0d99ff;border-radius:8px}
  .za-add:hover{background:rgba(13,153,255,.14)}
  .za-grip{color:#0d99ff;border:1px solid #0d99ff;border-radius:6px}
  [data-li].za-li-hedef{outline-color:#0d99ff}
  `;
  document.head.appendChild(css);

  const tipEl = Object.assign(document.createElement('div'), { className: 'za-tip' });
  const olcu = Object.assign(document.createElement('div'), { className: 'za-olcu' });
  const hov = Object.assign(document.createElement('div'), { className: 'za-hov' });
  hov.innerHTML = '<span class="ad"></span>';
  const box = Object.assign(document.createElement('div'), { className: 'za-sel' });
  box.innerHTML = '<span class="ad"></span>' + ['a', 'b', 'c', 'd', 'r', 'e'].map(c => `<i class="tt ${c}"></i>`).join('');
  document.body.append(tipEl, olcu, hov, box);
  const tip = (t, ms = 2600) => { tipEl.textContent = t; tipEl.classList.add('on'); clearTimeout(P.__zaTipT); P.__zaTipT = setTimeout(() => tipEl.classList.remove('on'), ms); };
  const showOlcu = (e, t) => { olcu.textContent = t; olcu.style.display = 'block'; olcu.style.left = e.clientX + 14 + 'px'; olcu.style.top = e.clientY + 14 + 'px'; };
  const hideOlcu = () => { olcu.style.display = 'none'; };

  const btn = (label, fn, cls, title) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; if (title) b.title = title; b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); fn(e); }); return b; };
  const pickFiles = (multi, accept) => new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.multiple = !!multi; i.accept = accept || 'image/*,video/mp4,video/webm';
    i.addEventListener('change', () => res([...i.files])); i.addEventListener('cancel', () => res([])); i.click();
  });
  const dosyaAdi = f => f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');

  // ---------- Yazıları yerinde düzenleme ----------
  function toMarkup(el, cokSatir) {
    const c = el.cloneNode(true);
    c.querySelectorAll('i,em').forEach(n => n.replaceWith('*' + n.textContent + '*'));
    if (cokSatir) {
      c.querySelectorAll('br').forEach(n => n.replaceWith('\n'));
      c.querySelectorAll('div,p').forEach(n => n.replaceWith('\n' + n.textContent));
      return c.textContent.replace(/[ \t]+/g, ' ').replace(/\*\*/g, '').split('\n').map(s => s.trim()).join('\n').replace(/^\n+|\n+$/g, '');
    }
    return c.textContent.replace(/\s+/g, ' ').replace(/\*\*/g, '').trim();
  }
  function startEdit(el) {
    if (el.isContentEditable) return;
    const before = el.innerHTML, cok = !!el.closest('.yz');
    el.contentEditable = 'true';
    el.spellcheck = true;
    el.focus();
    const done = cancel => {
      el.removeEventListener('blur', onBlur); el.removeEventListener('keydown', onKey);
      el.contentEditable = 'false';
      if (cancel) { el.innerHTML = before; return; }
      const v = toMarkup(el, cok);
      P.__zaSet(el.dataset.k, v);
      // *italik* işaretleri ve panel alanları güncellensin diye sayfa bir kez yeniden çizilir
      // (fare basılıysa — başka bir şeye tıklanıyor ya da sürükleniyorsa — bırakılınca)
      const ciz = () => setTimeout(() => P.__zaCiz && P.__zaCiz(), 0);
      if (basili) on(window, 'pointerup', ciz, { once: true }); else ciz();
    };
    const onBlur = () => done(false);
    const onKey = e => {
      e.stopPropagation();
      if (e.key === 'Enter' && cok && e.shiftKey) { e.preventDefault(); document.execCommand('insertLineBreak'); return; }
      if (e.key === 'Enter') { e.preventDefault(); el.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); done(true); el.blur(); }
    };
    el.addEventListener('blur', onBlur);
    el.addEventListener('keydown', onKey);
    el.addEventListener('input', () => P.__zaSet(el.dataset.k, toMarkup(el, cok)));
    if (cok) tip('Yazıyı değiştir · Shift+Enter yeni satır · Enter bitir');
  }
  let basili = false;
  on(window, 'pointerdown', () => { basili = true; }, true);
  on(window, 'pointerup', () => { basili = false; }, true);
  on(document, 'paste', e => {
    const el = e.target.closest && e.target.closest('[data-k][contenteditable="true"]');
    if (!el) return;
    e.preventDefault();
    const t = (e.clipboardData || window.clipboardData).getData('text/plain');
    if (el.closest('.yz')) document.execCommand('insertText', false, t.replace(/\r/g, ''));
    else document.execCommand('insertText', false, t.replace(/\s+/g, ' '));
  });

  // ---------- Seçim ----------
  // secim: {tip, yol | k, ...}  tip = parca | kutu | yazi | sayfa | bolum | oge | liste | proje
  const UI = '.za-tools,.za-sel,.za-ins,.za-add,.za-grip,.za-tip,.za-pick,input,select,textarea';
  const anahtar = s => s ? s.tip + ':' + (s.yol || s.k) : '';
  let secim = null, secEl = null, uzerinde = null, ilkSecim = false, yut = false, sonDuzen = 0;
  const AD = { kutu: 'Görsel kutusu', yazi: 'Yazı kutusu', sayfa: 'Sayfa', bolum: 'Bölüm', oge: 'Görsel', liste: 'Öğe', proje: 'Proje kartı' };
  const adOf = h => {
    if (h.tip === 'parca') return h.it.label;
    if (h.tip === 'kutu') { const o = get(h.yol) || {}; return !o.src ? 'Boş kutu' : /\.(mp4|webm|mov)$/i.test(o.src) ? 'Video' : 'Görsel'; }
    if (h.tip === 'sayfa' || h.tip === 'bolum') return AD[h.tip] + ' ' + (+h.yol.split('.').pop() + 1);
    return AD[h.tip] || '';
  };
  const spekOf = h => {
    if (!h) return null;
    if (h.tip === 'parca') return PARCA.spek(h.it);
    const s = { tip: h.tip, yol: h.yol, ad: adOf(h) };
    if (h.sayfa) s.sayfa = h.sayfa;
    if (h.link) s.link = h.link;
    if (h.href) s.href = h.href;
    return s;
  };
  // Fare / tıklama hangi seçilebilir şeyin üstünde?
  function hedefBul(e) {
    const t = e.target;
    if (!t || !t.closest || t.closest(UI)) return null;
    let x;
    if (PARCA) {
      const it = PARCA.bul(e);
      // parça seçiliyken içindeki liste öğesine tıklanırsa öğe seçilir (ör. bilgi kutuları, etiketler)
      const li = t.closest('[data-li]');
      const ice = it && li && it.el.contains(li) && secim && (anahtar(secim) === 'parca:' + it.k || secim.tip === 'liste');
      if (it && !ice) return { tip: 'parca', k: it.k, it, el: it.el };
    }
    if ((x = t.closest('.pg[data-pg] > figure[data-m]'))) { const o = get(x.dataset.m) || {}; return { tip: o.tur === 'yazi' ? 'yazi' : 'kutu', yol: x.dataset.m, sayfa: x.parentElement.dataset.pg, el: x }; }
    if ((x = t.closest('.pg[data-pg]'))) return { tip: 'sayfa', yol: x.dataset.pg, el: x, hucre: !!t.closest('.za-cells') };
    if ((x = t.closest('[data-m]'))) return { tip: 'oge', yol: x.dataset.m, el: x };
    if ((x = t.closest('[data-li]'))) { const l = x.parentElement.closest('[data-list]'); if (l) return { tip: 'liste', yol: l.dataset.list + '.' + x.dataset.li, link: x.dataset.link || '', el: x }; }
    if ((x = t.closest('.pcard[data-p]'))) return { tip: 'proje', yol: 'projeler.' + x.dataset.p, href: x.getAttribute('href'), el: x };
    if ((x = t.closest('[data-s]'))) { const b = get(x.dataset.s) || {}; return b.tur === 'sayfa' ? { tip: 'sayfa', yol: x.dataset.s, el: x.querySelector('.pg') || x } : { tip: 'bolum', yol: x.dataset.s, el: x }; }
    return null;
  }
  const rectOf = h => (h.tip === 'parca' ? PARCA.rect(h.it.el, h.it.sel) : h.el.getBoundingClientRect());
  const cerceve = (el, h, pad) => {
    const r = rectOf(h);
    Object.assign(el.style, { display: 'block', left: scrollX + r.left - pad + 'px', top: scrollY + r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
  };
  function place() {
    if (secim && secEl && secEl.isConnected) {
      cerceve(box, secim, secim.tip === 'sayfa' ? 6 : 3);
      // düğme şeridi seçilenin üstünde durur; üst kenar ekran dışındaysa görünür alanın tepesine, sığmazsa altına iner
      const bar = box.querySelector('.za-bar');
      if (bar) {
        const r = box.getBoundingClientRect(); let y = -52;
        if (r.top + y < 8) y = 8 - r.top;
        if (y > r.height - 50) y = r.height + 10;
        bar.style.top = y + 'px';
      }
    } else box.style.display = 'none';
    if (uzerinde && anahtar(uzerinde) !== anahtar(secim)) { cerceve(hov, uzerinde, 2); hov.querySelector('.ad').textContent = adOf(uzerinde); } else hov.style.display = 'none';
    if (PARCA) PARCA.fitGrid();
  }
  const TUTAMAC = { parca: [], kutu: ['r', 'e', 'd'], yazi: ['r', 'e', 'd'], sayfa: ['r', 'e', 'd'] };
  function sec(h, sessiz) {
    secim = h || null; secEl = h ? h.el : null;
    $$('.pg.za-acik').forEach(p => p.classList.remove('za-acik'));
    if (secim) {
      box.querySelector('.ad').textContent = adOf(secim);
      const tt = secim.tip === 'parca' ? (PARCA.boyutlu(secim.k) ? ['a', 'b', 'c', 'd'] : []) : (TUTAMAC[secim.tip] || []);
      box.querySelectorAll('.tt').forEach(t => { t.style.display = tt.some(c => t.classList.contains(c)) ? 'block' : 'none'; });
      if (secim.tip === 'sayfa') secEl.classList.add('za-acik');
      if (!sessiz && !sec.hover && secim.tip === 'parca' && secEl.querySelectorAll('[data-li]').length > 1) tip('İçindeki öğelerin sırasını değiştirmek için birini tutup diğerinin üstüne sürükle.', 3500);
    }
    P.__zaSecili = spekOf(secim);
    place();
    if (!sessiz) P.__zaInspect && P.__zaInspect(P.__zaSecili);
  }
  // panel tarafından: seçimi bırak / yerleri güncelle / sil
  window.__zaSecimBirak = () => sec(null, true);
  window.__zaSecAnahtar = () => (secim && secEl && secEl.isConnected ? anahtar(secim) : '');
  // panel bir şeyi kendisi seçtiğinde (ör. yeni bölüm eklenince) çerçeveyi o şeye taşı
  window.__zaSecYol = s => {
    if (!s) { sec(null, true); return false; }
    if (anahtar(secim) === anahtar(s) && secEl && secEl.isConnected) return true;
    let el = null, h = null;
    const q = sel => { try { return document.querySelector(sel); } catch (e) { return null; } };
    if (s.tip === 'sayfa') { el = q(`.pg[data-pg="${s.yol}"]`) || q(`[data-s="${s.yol}"]`); if (el) h = { tip: 'sayfa', yol: s.yol, el }; }
    else if (s.tip === 'bolum') { el = q(`[data-s="${s.yol}"]`); if (el) h = { tip: 'bolum', yol: s.yol, el }; }
    else if (s.tip === 'kutu' || s.tip === 'yazi' || s.tip === 'oge') { el = q(`[data-m="${s.yol}"]`); if (el) h = { tip: s.tip, yol: s.yol, sayfa: s.sayfa, el }; }
    else if (s.tip === 'proje') { el = q(`.pcard[data-p="${s.yol.split('.').pop()}"]`); if (el) h = { tip: 'proje', yol: s.yol, href: el.getAttribute('href'), el }; }
    if (!h) return false;
    sec(h, true); return true;
  };
  window.__zaYerles = () => setTimeout(place, 30);
  on(window, 'resize', place); on(window, 'scroll', place, { passive: true }); on(window, 'load', place);
  new ResizeObserver(() => place()).observe(document.body);

  // Üstüne gelince seç: kısa bir beklemeden sonra imlecin altındaki şey seçilir ve ayar şeridi çıkar.
  // İmleç seçilenin üstündeki şeride doğru giderken (seçilenin alanı + üstündeki şerit payı) seçim değişmez;
  // açık bir ayar penceresi, yazı düzenleme ya da sürükleme sırasında da değişmez.
  let hovT = 0;
  const seridAlaninda = e => {
    if (!secim || !secEl || !secEl.isConnected) return false;
    const r = rectOf(secim);
    return e.clientX >= r.left - 12 && e.clientX <= r.right + 12 && e.clientY >= r.top - 64 && e.clientY <= r.bottom + 8;
  };
  on(document, 'mousemove', e => {
    if (surukle) return;
    const h = hedefBul(e);
    if (anahtar(h) !== anahtar(uzerinde)) { uzerinde = h; place(); }
    clearTimeout(hovT);
    if (!h || e.buttons || anahtar(h) === anahtar(secim)) return;
    if (document.querySelector('[contenteditable="true"]') || (P.__zaPopAcik && P.__zaPopAcik())) return;
    // seçilenin içindeki bir şeye gelmiyorsa ve imleç şeridin yolundaysa seçimi koru
    if (seridAlaninda(e) && !(secEl && secEl.contains(h.el) && secEl !== h.el)) return;
    hovT = setTimeout(() => {
      if (anahtar(uzerinde) !== anahtar(h) || surukle) return;
      sec.hover = true; try { sec(h); } finally { sec.hover = false; }
    }, 260);
  });
  on(document, 'mouseleave', () => { clearTimeout(hovT); uzerinde = null; place(); });

  // ---------- Tıklamalar ----------
  on(document, 'pointerdown', e => {
    ilkSecim = false;
    if (e.button !== 0 || panOff) return;
    const t = e.target;
    if (!t.closest || t.closest(UI)) return;
    if (t.isContentEditable || t.closest('[contenteditable="true"]')) return;
    if (t.closest('.dz-kitap .kn, .dz-kitap .kb')) return; // kitabın sayfaları panelde de çevrilebilsin
    const h = hedefBul(e);
    if (!h) { if (!t.closest('[data-k],a,button,label,.nav')) sec(null); return; }
    const yazida = !!t.closest('[data-k]');
    const ayni = anahtar(secim) === anahtar(h);
    if (h.tip === 'parca') { PARCA.bas(e, h, ayni); return; }
    if (h.tip === 'sayfa' && h.hucre) { if (!ayni) sec(h); hucreBas(e, h); return; }
    if (h.tip === 'kutu' || h.tip === 'yazi') {
      if (!ayni) { sec(h); ilkSecim = true; }
      if (!(ayni && yazida)) kutuBas(e, h);
      return;
    }
    if (!ayni) { sec(h); if (!yazida) ilkSecim = true; }
    if (h.tip === 'liste') listeBas(e, h);
    if (h.tip === 'oge' && h.el.closest('.dz[data-dzs]')) dzBas(e, h);
  }, true);

  on(document, 'click', e => {
    if (e.target.closest && e.target.closest('.dz-kitap .kn, .dz-kitap .kb')) { yut = false; ilkSecim = false; return; }
    // üst menü: tek tık yazıyı düzenler, çift tık o sayfaya götürür (aşağıdaki dblclick); yazısız yere tıklanırsa da gider
    const git = e.target.closest('.nav a[href]');
    if (git && !yut && !e.target.closest('[data-k]') && !/^(https?:|mailto:|tel:)/i.test(git.getAttribute('href') || '')) { e.preventDefault(); e.stopPropagation(); location.href = git.getAttribute('href'); return; }
    if (git && e.target.closest('[data-k]')) { e.preventDefault(); e.stopPropagation(); yut = false; ilkSecim = false; if (!sonDuzen) tip('Yazıyı değiştirmek için yaz · sayfaya gitmek için çift tıkla.', 2200); sonDuzen = Date.now(); startEdit(e.target.closest('[data-k]')); return; }
    if (yut || ilkSecim) { yut = false; ilkSecim = false; e.preventDefault(); e.stopPropagation(); return; }
    const k = e.target.closest('[data-k]');
    if (k) { e.preventDefault(); e.stopPropagation(); startEdit(k); return; }
    if (e.target.closest('.pcard, .cgrid a, .meta a, .btns a, .cta, .mail, .pnav a, .back, .ed-pk, .ed-sat a, .foot a, .brand')) e.preventDefault();
    if (e.target.closest('[data-m] video')) e.preventDefault();
  }, true);

  on(document, 'dblclick', async e => {
    const nv = e.target.closest && e.target.closest('.nav .pills a[href]');
    if (nv && !/^(https?:|mailto:|tel:)/i.test(nv.getAttribute('href') || '')) { e.preventDefault(); const el = document.querySelector('[contenteditable="true"]'); if (el) el.blur(); location.href = nv.getAttribute('href'); return; }
    const ek = e.target.closest && e.target.closest('[data-ek]');
    if (ek) { e.preventDefault(); const fs = await pickFiles(true); if (fs.length) dzKoy(ek.dataset.ek, null, fs); return; }
    const h = hedefBul(e);
    if (!h) return;
    if (h.tip === 'proje' && h.href) { location.href = h.href; return; }
    if (h.tip === 'kutu' || h.tip === 'oge') {
      e.preventDefault();
      const [f] = await pickFiles(false); if (!f) return;
      const p = await P.__zaAddFile(f); if (p) op('set', h.yol + '.src', p);
    }
    if (h.tip === 'yazi') { const k = h.el.querySelector('[data-k]'); if (k) startEdit(k); }
  });

  // ---------- Klavye ----------
  on(window, 'keydown', e => {
    const yazida = e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"]');
    if (yazida) return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); P.__zaUndo && P.__zaUndo(); return; }
    if (!secim) return;
    if (e.key === 'Escape') { sec(null); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); P.__zaSil && P.__zaSil(); return; }
    if (ctrl && e.key.toLowerCase() === 'd') { e.preventDefault(); if (secim.tip === 'kutu' || secim.tip === 'yazi') P.__zaCogalt && P.__zaCogalt(); return; }
    const ok = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!ok) return;
    e.preventDefault();
    if (secim.tip === 'kutu' || secim.tip === 'yazi') {
      const o = get(secim.yol), s = get(secim.sayfa); if (!o || !s) return;
      const R = +s.satir || 8;
      const x = clamp((+o.x || 1) + ok[0], 1, C12 - (+o.w || 1) + 1), y = clamp((+o.y || 1) + ok[1], 1, R - (+o.h || 1) + 1);
      o.x = x; o.y = y; secEl.style.gridArea = `${y} / ${x} / span ${o.h} / span ${o.w}`;
      P.__zaSet(secim.yol + '.x', x); P.__zaSet(secim.yol + '.y', y); place();
    } else if (secim.tip === 'parca') PARCA.it(secim.k, ok[0] * (e.shiftKey ? 10 : 1), ok[1] * (e.shiftKey ? 10 : 1));
  });

  // ---------- Görseli kutunun içinde kaydırma (panelden "Kaydır") ----------
  let panOff = null;
  window.__zaKaydir = m => { const fig = $(`[data-m="${m}"]`); if (fig) panMode(fig, m); };
  function panMode(fig, m) {
    if (panOff) panOff();
    const media = fig.querySelector('img,video');
    if (!media) return;
    fig.classList.add('za-pan');
    tip('Görseli sürükleyerek kaydır. Çift tıklarsan ortalanır, Esc ile çıkarsın.', 4000);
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
    const cl = v => clamp(v, 0, 100);
    const down = e => { e.preventDefault(); e.stopPropagation(); drag = true; sx = e.clientX; sy = e.clientY; ox = x; oy = y; fig.classList.add('tut'); };
    const move = e => {
      if (!drag) return;
      const [vx, vy] = over();
      if (Math.abs(vx) > 1) x = cl(ox - (e.clientX - sx) / vx * 100);
      if (Math.abs(vy) > 1) y = cl(oy - (e.clientY - sy) / vy * 100);
      put();
    };
    const up = () => { if (!drag) return; drag = false; fig.classList.remove('tut'); off(); op('set', m + '.konum', `${Math.round(x)}% ${Math.round(y)}%`); };
    const dbl = e => { e.preventDefault(); e.stopPropagation(); x = 50; y = 50; put(); off(); op('set', m + '.konum', ''); };
    const key = e => { if (e.key === 'Escape') off(); };
    const stop = e => { if (e.target.closest('.za-pan')) { e.preventDefault(); e.stopPropagation(); } };
    function off() {
      fig.classList.remove('za-pan', 'tut');
      fig.removeEventListener('mousedown', down, true); fig.removeEventListener('dblclick', dbl, true);
      removeEventListener('mousemove', move); removeEventListener('mouseup', up); removeEventListener('keydown', key);
      document.removeEventListener('click', stop, true);
      panOff = null;
    }
    fig.addEventListener('mousedown', down, true); fig.addEventListener('dblclick', dbl, true);
    on(window, 'mousemove', move); on(window, 'mouseup', up); on(window, 'keydown', key);
    on(document, 'click', stop, true);
    panOff = off;
  }

  // ---------- Serbest sayfa: ızgara, kutu taşı / boyutla, sayfa boyutla ----------
  const metric = pg => {
    const R = Math.max(1, +(get(pg.dataset.pg) || {}).satir || 8);
    const r = pg.getBoundingClientRect(), cs = getComputedStyle(pg);
    const gx = parseFloat(cs.columnGap) || 0, gy = parseFloat(cs.rowGap) || 0;
    return { R, r, gx, gy, cw: (r.width - gx * (C12 - 1)) / C12, rh: (r.height - gy * (R - 1)) / R };
  };
  const cellAt = (e, M) => ({ x: clamp(Math.floor((e.clientX - M.r.left) / (M.cw + M.gx)) + 1, 1, C12), y: clamp(Math.floor((e.clientY - M.r.top) / (M.rh + M.gy)) + 1, 1, M.R) });
  const area = (el, g) => { el.style.gridArea = `${g.y} / ${g.x} / span ${g.h} / span ${g.w}`; };
  let surukle = null;

  $$('.pg[data-pg]').forEach(pg => {
    const R = Math.max(1, +(get(pg.dataset.pg) || {}).satir || 8);
    const cells = document.createElement('div'); cells.className = 'za-cells';
    for (let i = 0; i < C12 * R; i++) cells.append(document.createElement('i'));
    pg.prepend(cells);
  });

  // Kutuyu sürükle (taşı)
  function kutuBas(e, h) {
    const fig = h.el, m = h.yol, pg = fig.parentElement;
    const o = get(m); if (!o) return;
    const M = metric(pg);
    const st = { x: +o.x || 1, y: +o.y || 1, w: +o.w || 1, h: +o.h || 1 };
    const sx = e.clientX, sy = e.clientY; let cur = { ...st }, oyna = false, esi = null;
    // Başka bir kutunun üstüne bırakılırsa ikisi yer değiştirir (Alt basılıyken serbest taşır)
    const digerleri = [...pg.querySelectorAll(':scope > figure[data-m]')].filter(f => f !== fig);
    const rects = digerleri.map(f => [f, f.getBoundingClientRect()]);
    e.preventDefault();
    surukle = true;
    const mv = ev => {
      if (!oyna && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 5) return;
      if (!oyna) { oyna = true; ilkSecim = false; pg.classList.add('za-on'); fig.classList.add('za-tut'); }
      const dx = Math.round((ev.clientX - sx) / (M.cw + M.gx)), dy = Math.round((ev.clientY - sy) / (M.rh + M.gy));
      cur = { ...st, x: clamp(st.x + dx, 1, C12 - st.w + 1), y: clamp(st.y + dy, 1, M.R - st.h + 1) };
      const yeni = ev.altKey ? null : ((rects.find(([, r]) => ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) || [])[0] || null);
      if (yeni !== esi) { if (esi) esi.classList.remove('za-hedef'); esi = yeni; if (esi) esi.classList.add('za-hedef'); }
      area(fig, cur); place();
      showOlcu(ev, esi ? 'Bırak: yer değiştirsinler' : `sütun ${cur.x} · satır ${cur.y}`);
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      surukle = null; hideOlcu(); pg.classList.remove('za-on'); fig.classList.remove('za-tut');
      if (esi) esi.classList.remove('za-hedef');
      if (!oyna) return;
      yut = true; setTimeout(() => { yut = false; }, 0);
      if (esi) {
        const s = pg.dataset.pg, nb = JSON.parse(JSON.stringify(get(s)));
        const a = nb.ogeler[+m.split('.').pop()], b = nb.ogeler[+esi.dataset.m.split('.').pop()];
        if (a && b) {
          const yer = ['x', 'y', 'w', 'h'], ay = yer.map(k => a[k]);
          yer.forEach(k => { a[k] = b[k]; }); yer.forEach((k, n) => { b[k] = ay[n]; });
          op('set', s, nb);
          return;
        }
      }
      if (['x', 'y'].every(k => cur[k] === st[k])) return;
      ['x', 'y'].forEach(k => P.__zaSet(m + '.' + k, cur[k]));
      Object.assign(o, cur); place();
    };
    on(window, 'pointermove', mv); on(window, 'pointerup', up); on(window, 'pointercancel', up);
  }

  // Boş hücreye tıkla = sayfayı seç; sürükle = yeni kutu çiz
  function hucreBas(e, h) {
    const pg = h.el, s = h.yol, M = metric(pg), a = cellAt(e, M);
    const sx = e.clientX, sy = e.clientY;
    let d = null, g = { x: a.x, y: a.y, w: 1, h: 1 };
    e.preventDefault();
    surukle = true;
    const mv = ev => {
      if (!d && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 6) return;
      if (!d) { d = document.createElement('div'); d.className = 'za-draw'; pg.append(d); pg.classList.add('za-on'); }
      const c = cellAt(ev, M);
      g = { x: Math.min(a.x, c.x), y: Math.min(a.y, c.y), w: Math.abs(c.x - a.x) + 1, h: Math.abs(c.y - a.y) + 1 };
      area(d, g); showOlcu(ev, `${g.w} × ${g.h} kutu`);
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      surukle = null; hideOlcu(); pg.classList.remove('za-on');
      if (!d) return;
      d.remove();
      const nb = JSON.parse(JSON.stringify(get(s))); nb.ogeler = nb.ogeler || [];
      nb.ogeler.push(LIB.kutu([g.x, g.y, g.w, g.h]));
      const spek = { tip: 'kutu', yol: `${s}.ogeler.${nb.ogeler.length - 1}`, sayfa: s, ad: 'Boş kutu' };
      P.__zaSecili = spek;
      op('set', s, nb);
      P.__zaInspect && P.__zaInspect(spek);
    };
    on(window, 'pointermove', mv); on(window, 'pointerup', up); on(window, 'pointercancel', up);
  }

  // Seçim çerçevesinin tutamaçları
  box.querySelectorAll('.tt').forEach(t => on(t, 'pointerdown', e => {
    if (!secim) return;
    e.preventDefault(); e.stopPropagation();
    const yon = ['a', 'b', 'c', 'd', 'r', 'e'].find(c => t.classList.contains(c));
    if (secim.tip === 'parca') PARCA.boyutBas(e, t);
    else if (secim.tip === 'kutu' || secim.tip === 'yazi') kutuBoyut(e, yon);
    else if (secim.tip === 'sayfa') sayfaBoyut(e, yon);
  }));

  function kutuBoyut(e, yon) {
    const fig = secEl, m = secim.yol, pg = fig.parentElement, o = get(m); if (!o) return;
    const M = metric(pg), st = { x: +o.x || 1, y: +o.y || 1, w: +o.w || 1, h: +o.h || 1 };
    const sx = e.clientX, sy = e.clientY; let cur = { ...st };
    surukle = true;
    const mv = ev => {
      const dx = Math.round((ev.clientX - sx) / (M.cw + M.gx)), dy = Math.round((ev.clientY - sy) / (M.rh + M.gy));
      cur = { ...st };
      if (yon !== 'e') cur.w = clamp(st.w + dx, 1, C12 - st.x + 1);
      if (yon !== 'r') cur.h = clamp(st.h + dy, 1, M.R - st.y + 1);
      area(fig, cur); place(); pg.classList.add('za-on');
      showOlcu(ev, `${cur.w} × ${cur.h}`);
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
      surukle = null; hideOlcu(); pg.classList.remove('za-on');
      if (cur.w === st.w && cur.h === st.h) return;
      P.__zaSet(m + '.w', cur.w); P.__zaSet(m + '.h', cur.h); Object.assign(o, cur); place();
    };
    on(window, 'pointermove', mv); on(window, 'pointerup', up);
  }

  // Sayfa: sağ kenar / köşe = orantılı büyüt-küçült (içindekiler de); alt kenar = satır ekle / çıkar
  function sayfaBoyut(e, yon) {
    const pg = secEl, s = secim.yol, b = get(s); if (!b) return;
    const M = metric(pg), kap = pg.parentElement.getBoundingClientRect().width;
    const sx = e.clientX, sy = e.clientY, g0 = +b.genislik || 100;
    const enAlt = Math.max(1, ...(b.ogeler || []).map(k => +k.y + +k.h - 1));
    let son = null;
    surukle = true;
    const mv = ev => {
      if (yon === 'e') {
        const R2 = clamp(Math.round((M.r.height + (ev.clientY - sy) + M.gy) / (M.rh + M.gy)), enAlt, 60);
        const yuk = R2 * M.rh + (R2 - 1) * M.gy;
        pg.style.setProperty('--sr', R2); pg.style.setProperty('--ar', (M.r.width / yuk).toFixed(4));
        son = { R: R2, ar: M.r.width / yuk };
        showOlcu(ev, `${R2} satır${R2 === enAlt && R2 > 1 ? ' (en alttaki kutuya kadar)' : ''}`);
      } else {
        // ortadan iki yana büyür: kenar ne kadar giderse genişlik iki katı değişir
        const w = clamp(Math.round(((M.r.width + (ev.clientX - sx) * 2) / kap * 100) / 5) * 5, 30, 100);
        pg.style.width = w + '%';
        son = { gen: w };
        showOlcu(ev, `Sayfa genişliği %${w}`);
      }
      place();
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
      surukle = null; hideOlcu();
      if (!son) return;
      if (son.gen != null) { if (son.gen !== g0) op('set', s + '.genislik', son.gen); return; }
      op('set', s, { ...JSON.parse(JSON.stringify(b)), satir: son.R, oran: 'ozel', ar: +son.ar.toFixed(4) });
    };
    on(window, 'pointermove', mv); on(window, 'pointerup', up);
  }

  // Masaüstünden dosya sürükle-bırak (kutuya ya da boş hücreye)
  $$('.pg[data-pg]').forEach(pg => {
    const s = pg.dataset.pg;
    let hedef = null;
    const isaretle = el => { if (hedef === el) return; if (hedef) hedef.classList.remove('za-hedef'); hedef = el; if (el) el.classList.add('za-hedef'); };
    on(pg, 'dragover', e => {
      if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return;
      e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
      pg.classList.add('za-on'); isaretle(e.target.closest('figure[data-m]:not(.yz)'));
    });
    on(pg, 'dragleave', e => { if (!pg.contains(e.relatedTarget)) { pg.classList.remove('za-on'); isaretle(null); } });
    on(pg, 'drop', async e => {
      const fs = [...(e.dataTransfer ? e.dataTransfer.files : [])].filter(f => /^(image|video)\//.test(f.type));
      if (!fs.length) return;
      e.preventDefault(); pg.classList.remove('za-on');
      const fig = e.target.closest('figure[data-m]:not(.yz)'); isaretle(null);
      if (fig && fs.length === 1) { const p = await P.__zaAddFile(fs[0]); if (p) op('set', fig.dataset.m + '.src', p); return; }
      const M = metric(pg), c = cellAt(e, M);
      const nb = JSON.parse(JSON.stringify(get(s))); nb.ogeler = nb.ogeler || [];
      let ilk = true;
      for (const f of fs) {
        const p = await P.__zaAddFile(f); if (!p) continue;
        const o = { src: p, alt: dosyaAdi(f) };
        if (ilk && !fig) { const w = Math.min(4, C12 - c.x + 1), hh = Math.min(4, M.R - c.y + 1); nb.ogeler.push(LIB.kutu([c.x, c.y, w, hh], o)); }
        else LIB.yerlestir(nb, LIB.kutu([1, 1, 4, 4], o));
        ilk = false;
      }
      op('set', s, nb);
    });
  });
  // ---------- Hazır düzenler: dosya bırak, kutular arasında sürükleyip yer değiştir ----------
  // s: bölüm yolu; i: bırakılan yuva (null = sona / ilk boş yuvalara); fs: dosyalar
  async function dzKoy(s, i, fs) {
    const yollar = [];
    for (const f of fs) { const p = await P.__zaAddFile(f); if (p) yollar.push({ src: p, alt: dosyaAdi(f), kapak: '' }); }
    if (!yollar.length) return;
    const nb = JSON.parse(JSON.stringify(get(s) || {})); nb.ogeler = nb.ogeler || [];
    const dz = $(`.dz[data-dzs="${s}"]`), sinirsiz = !!(dz && dz.querySelector('[data-ek]'));
    const N = sinirsiz ? Infinity : (dz ? dz.querySelectorAll('[data-m]').length : nb.ogeler.length);
    if (sinirsiz) {
      if (i == null) nb.ogeler.push(...yollar);
      else { const bos = !(nb.ogeler[i] || {}).src; nb.ogeler.splice(i, bos ? 1 : 0, ...yollar); }
    } else {
      // önce bırakılan yuva, sonra sıradaki boş yuvalar; yer kalmazsa sona eklenir (düzen değişince görünür)
      const sira = []; if (i != null) sira.push(i);
      for (let j = 0; j < N; j++) if (j !== i && !(nb.ogeler[j] || {}).src) sira.push(j);
      yollar.forEach((o, k) => { const j = sira[k]; if (j == null) nb.ogeler.push(o); else { while (nb.ogeler.length < j) nb.ogeler.push({ src: '', alt: '' }); nb.ogeler[j] = { ...(nb.ogeler[j] || {}), ...o }; } });
      if (yollar.length > sira.length) tip(`${yollar.length - sira.length} dosya bu düzene sığmadı; silinmedi, başka bir düzen seçince görünür.`, 4000);
    }
    op('set', s, nb);
  }
  $$('.dz[data-dzs]').forEach(dz => {
    const s = dz.dataset.dzs;
    let hedef = null;
    const isaretle = el => { if (hedef === el) return; if (hedef) hedef.classList.remove('za-hedef'); hedef = el; if (el) el.classList.add('za-hedef'); };
    on(dz, 'dragover', e => {
      if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return;
      e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
      isaretle(e.target.closest('figure[data-m], figure[data-ek]'));
    });
    on(dz, 'dragleave', e => { if (!dz.contains(e.relatedTarget)) isaretle(null); });
    on(dz, 'drop', e => {
      const fs = [...(e.dataTransfer ? e.dataTransfer.files : [])].filter(f => /^(image|video)\//.test(f.type));
      if (!fs.length) return;
      e.preventDefault();
      const fig = e.target.closest('figure[data-m]'); isaretle(null);
      dzKoy(s, fig ? +fig.dataset.m.split('.').pop() : null, fs);
    });
  });
  // Yuvayı tutup başka bir yuvanın üstüne bırak: ikisi yer değiştirir
  function dzBas(e, h) {
    const fig = h.el, dz = fig.closest('.dz[data-dzs]'), s = dz.dataset.dzs, i = +h.yol.split('.').pop();
    if (!(get(h.yol) || {}).src) return;
    const sx = e.clientX, sy = e.clientY; let oyna = false, esi = null;
    const digerleri = [...dz.querySelectorAll('figure[data-m]')].filter(f => f !== fig);
    surukle = true;
    const mv = ev => {
      if (!oyna && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 6) return;
      if (!oyna) { oyna = true; ilkSecim = false; fig.classList.add('za-tut'); }
      const yeni = digerleri.find(f => { const r = f.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; }) || null;
      if (yeni !== esi) { if (esi) esi.classList.remove('za-hedef'); esi = yeni; if (esi) esi.classList.add('za-hedef'); }
      showOlcu(ev, esi ? 'Bırak: yer değiştirsinler' : 'Başka bir kutunun üstüne bırak');
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      surukle = null; hideOlcu(); fig.classList.remove('za-tut'); if (esi) esi.classList.remove('za-hedef');
      if (!oyna) return;
      yut = true; setTimeout(() => { yut = false; }, 0);
      if (!esi) return;
      const j = +esi.dataset.m.split('.').pop(), nb = JSON.parse(JSON.stringify(get(s)));
      while (nb.ogeler.length <= Math.max(i, j)) nb.ogeler.push({ src: '', alt: '' });
      [nb.ogeler[i], nb.ogeler[j]] = [nb.ogeler[j], nb.ogeler[i]];
      const spek = { tip: 'oge', yol: `${s}.ogeler.${j}`, ad: 'Görsel' };
      P.__zaSecili = spek;
      op('set', s, nb);
      P.__zaInspect && P.__zaInspect(spek);
    };
    on(window, 'pointermove', mv); on(window, 'pointerup', up); on(window, 'pointercancel', up);
  }

  on(document, 'dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  on(document, 'drop', e => { if (!e.target.closest || !e.target.closest('.pg[data-pg], .dz[data-dzs]')) e.preventDefault(); });

  // ---------- Sayfalar arasına "+" (Illustrator'da artboard eklemek gibi) ----------
  const secs = $('[data-sections]');
  if (secs) {
    const yol = secs.dataset.sections;
    const ekle = i => { const d = document.createElement('div'); d.className = 'za-ins'; d.append(btn('+ Buraya sayfa ekle', () => P.__zaSayfaSec && P.__zaSayfaSec(yol, i))); return d; };
    [...secs.children].filter(c => c.matches('[data-s]')).forEach((sec, i) => secs.insertBefore(ekle(i), sec));
    const n = secs.querySelectorAll(':scope > [data-s]').length;
    secs.appendChild(btn('+ Sayfa ekle  ·  boş sayfa ya da hazır şablon', () => P.__zaSayfaSec && P.__zaSayfaSec(yol, n), 'za-add big'));
    // Sayfaların sırası: sağ üstteki "Taşı" tutamacından yukarı / aşağı sürükle
    [...secs.querySelectorAll(':scope > [data-s]')].forEach((s, i) => {
      const g = document.createElement('div'); g.className = 'za-grip'; g.title = 'Sürükle: bu sayfayı yukarı ya da aşağı taşı';
      g.innerHTML = '<b>⋮⋮</b> Taşı';
      on(g, 'pointerdown', e => { if (e.button === 0) siraBas(e, s, i, yol); });
      s.prepend(g);
    });
  }
  function siraBas(e, s, i, yol) {
    e.preventDefault(); e.stopPropagation();
    const list = [...secs.querySelectorAll(':scope > [data-s]')];
    const yerler = [...secs.querySelectorAll(':scope > .za-ins'), secs.querySelector(':scope > .za-add')];
    let k = i, oyna = false, akis = 0;
    surukle = true; hov.style.display = 'none';
    const isaret = () => yerler.forEach((y, j) => y && y.classList.toggle('za-yer', oyna && j === k && k !== i && k !== i + 1));
    const kay = setInterval(() => { if (akis) scrollBy(0, akis); }, 16);
    const mv = ev => {
      if (!oyna) { if (Math.abs(ev.clientY - e.clientY) < 5) return; oyna = true; s.classList.add('za-tasinan'); document.documentElement.classList.add('za-sirala'); }
      k = list.findIndex(x => { const r = x.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
      if (k < 0) k = list.length;
      akis = ev.clientY < 70 ? -14 : ev.clientY > innerHeight - 70 ? 14 : 0;
      isaret();
      showOlcu(ev, k === i || k === i + 1 ? 'Yerinde' : `Sayfa ${k > i ? k : k + 1}. sıraya`);
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      clearInterval(kay); surukle = null; hideOlcu();
      s.classList.remove('za-tasinan'); document.documentElement.classList.remove('za-sirala');
      oyna = false; isaret();
      if (k === i || k === i + 1) return;
      const j = k > i ? k - 1 : k, b = get(yol + '.' + i) || {};
      const spek = b.tur === 'sayfa' ? { tip: 'sayfa', yol: yol + '.' + j, ad: 'Sayfa ' + (j + 1) } : { tip: 'bolum', yol: yol + '.' + j, ad: 'Bölüm ' + (j + 1) };
      P.__zaSecili = spek;
      op('tasi', yol + '.' + i, j);
      P.__zaInspect && P.__zaInspect(spek);
    };
    on(window, 'pointermove', mv); on(window, 'pointerup', up); on(window, 'pointercancel', up);
  }

  // Liste öğesinin sırası (etiketler, bilgi kutuları…): öğeyi başka bir öğenin üstüne sürükle
  function listeBas(e, h) {
    const el = h.el, list = el.parentElement.closest('[data-list]'); if (!list) return;
    const kardes = [...list.querySelectorAll('[data-li]')].filter(x => x.parentElement.closest('[data-list]') === list);
    const i = kardes.indexOf(el); if (i < 0 || kardes.length < 2) return;
    const sx = e.clientX, sy = e.clientY; let oyna = false, hedef = null;
    const mv = ev => {
      if (!oyna) { if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 6) return; oyna = true; surukle = true; ilkSecim = false; el.classList.add('za-li-tut'); }
      document.getSelection().removeAllRanges();
      let en = null, ed = Infinity;
      kardes.forEach(x => { const r = x.getBoundingClientRect(); const d = Math.hypot(Math.max(r.left - ev.clientX, 0, ev.clientX - r.right), Math.max(r.top - ev.clientY, 0, ev.clientY - r.bottom)); if (d < ed) { ed = d; en = x; } });
      if (ed > 60) en = null;
      if (hedef !== en) { if (hedef) hedef.classList.remove('za-li-hedef'); hedef = en; if (hedef && hedef !== el) hedef.classList.add('za-li-hedef'); }
      showOlcu(ev, hedef && hedef !== el ? `${kardes.indexOf(hedef) + 1}. sıraya` : 'Başka bir öğenin üstüne bırak');
    };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      hideOlcu(); el.classList.remove('za-li-tut'); if (hedef) hedef.classList.remove('za-li-hedef');
      if (!oyna) return;
      surukle = null; yut = true; setTimeout(() => { yut = false; }, 0);
      const j = hedef ? kardes.indexOf(hedef) : i;
      if (j === i || j < 0) return;
      const ly = list.dataset.list, spek = { tip: 'liste', yol: ly + '.' + j, ad: 'Öğe' };
      if (h.link) spek.link = ly + '.' + j + '.link';
      P.__zaSecili = spek;
      op('tasi', h.yol, j);
      P.__zaInspect && P.__zaInspect(spek);
    };
    on(window, 'pointermove', mv); on(window, 'pointerup', up); on(window, 'pointercancel', up);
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

  // ---------- Parçalar (ana sayfa, üst menü, iç sayfa başlıkları): sürükle = taşı ----------
  const PARCA = parcaKur();
  function parcaKur() {
    const MOVE = [
      ['.head h1', 'Başlık', 'baslik'],
      ['.head .lead', 'Açıklama', 'aciklama'],
      ['.head .btns', 'Butonlar', 'butonlar'],
      ['.badge', 'Yuvarlak yazı', 'rozet'],
      ['.core', 'İsim', 'isim'],
      ['.ring', 'Dönen kartlar', 'kartlar'],
      ['.stage .glow', 'Pembe ışık', 'pembe'],
      ['.side.left', 'Ses dalgalı kart', 'sol'],
      ['.side.right', 'Etiketli kart', 'sag'],
      ['.foot-l', 'Sol alt yazı', 'altSol'],
      ['.foot-r', 'Sağ alt yazı', 'altSag'],
      // editoryal ana sayfa (kendi konum anahtarları: yörünge düzenindeki kaydırmalar ona taşınmaz)
      ['.ed-pill', 'Üstteki etiket', 'edEtiket'],
      ['.ed-ic h1', 'Başlık', 'edBaslik'],
      ['.ed-ic .lead', 'Açıklama', 'edAciklama'],
      ['.ed-ic .btns', 'Butonlar', 'edButonlar'],
      ['.ed-alt .l', 'Sol alt yazı', 'edAltSol'],
      ['.ed-alt .r', 'Sağ alt yazı', 'edAltSag'],
      ['.ed-hero .ed-serit', 'Kayan hizmetler', 'edSerit']
    ];
    const MOVE_NAV = [['.nav .brand', 'Sol üstteki isim', 'navMarka'], ['.nav .pills', 'Menü', 'navMenu'], ['.nav .nav-r', 'Sağ üst buton', 'navButon']];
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
    const HOME = !!($('.core') || $('.wrap.ed'));
    const PK = Z.sayfaKodu || '';
    const ISIK_KEY = PK || 'anasayfa';
    if (!(HOME || ($('.page-head') && PK)) || !matchMedia('(min-width:1001px)').matches) return null;

    const G = () => { const d = P.__ZA_DRAFT__ || Z.D; return d.gorunum || (d.gorunum = {}); };
    const getG = path => path.split('.').reduce((o, k) => (o == null ? o : o[k]), G());
    const rootCS = () => getComputedStyle(document.documentElement);
    window.__zaDesignAsil = window.__zaDesignAsil || window.__zaDesign;
    const design = () => window.__zaDesignAsil && window.__zaDesignAsil(G());
    window.__zaDesign = v => { window.__zaDesignAsil && window.__zaDesignAsil(v); requestAnimationFrame(place); };
    const GLOB = k => HOME || k.startsWith('nav');
    const yerYolu = k => (GLOB(k) ? 'gorunum.yer.' + k : `gorunum.sayfaYer.${PK}.${k}`);
    const store = k => {
      const g = G();
      if (GLOB(k)) return (g.yer = g.yer || {});
      g.sayfaYer = g.sayfaYer || {};
      return (g.sayfaYer[PK] = g.sayfaYer[PK] || {});
    };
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
    const rect = (el, sel) => {
      const r = el.getBoundingClientRect();
      if (sel !== '.ring') return r;
      const g = G(), w = (+g.yorungeGenislik || 470) + 105, h = (+g.yorungeYukseklik || 135) + 32;
      return { left: r.left - w, right: r.left + w, top: r.top - h, bottom: r.top + h, width: 2 * w, height: 2 * h };
    };
    const items = [...MOVE_NAV, ...(HOME ? MOVE : MOVE_IC)].map(([sel, label, k]) => ({ sel, label, k, el: $(sel) }))
      .filter(it => it.el && !it.el.classList.contains('hide') && getComputedStyle(it.el).display !== 'none');
    items.forEach(it => { if (it.k !== 'pembe') it.el.classList.add('za-tasinir'); });

    // Simetri: gorunum.simetri = kapali | ust | orta | alt (eş kart aynada karşılığına gider, seçilen kenardan hizalanır)
    const simetri = () => G().simetri || 'ust';
    const hizaY = (mr, nt, nb) => { const a = simetri(); return a === 'alt' ? nb - mr.bottom : a === 'orta' ? (nt + nb) / 2 - (mr.top + mr.bottom) / 2 : nt - mr.top; };
    const frameR = () => ($('.frame') || $('.wrap')).getBoundingClientRect();
    const esle = k => {
      const it = items.find(i => i.k === k), mate = ES[k] && items.find(i => i.k === ES[k]);
      if (!it || !mate || simetri() === 'kapali') return;
      const f = frameR(), C = f.left + f.width / 2, r = rect(it.el, it.sel), mr = rect(mate.el, mate.sel), mo = off(mate.k);
      setOff(mate.k, { x: mo.x + (2 * C - r.right - mr.left), y: mo.y + hizaY(mr, r.top, r.bottom) });
      save(mate.k); place();
    };
    window.__zaHizala = esle;

    const isikYolu = () => ((G().sayfaIsik || {})[ISIK_KEY] ? `sayfaIsik.${ISIK_KEY}` : 'isik') + '.boy';
    const BOY = {
      pembe: { yol: isikYolu, min: 30, max: 260, def: 100, orta: true },
      isim: { yol: () => 'isimBoyut', min: 40, max: 160, def: 76, orta: true },
      baslik: { yol: () => 'baslikBoyut', min: 60, max: 150, def: 100, orta: true },
      edBaslik: { yol: () => 'baslikBoyut', min: 60, max: 150, def: 100, orta: true },
      rozet: { yol: () => 'rozetBoyut', min: 60, max: 240, def: 110 },
      sol: { gen: 1 }, sag: { gen: -1 }
    };

    // Sol alttaki küçük araç çubuğu
    let pref = {}; try { pref = JSON.parse(localStorage.getItem('za-hiza') || '{}'); } catch (e) {}
    const keep = () => { try { localStorage.setItem('za-hiza', JSON.stringify(pref)); } catch (e) {} };
    const grid = document.createElement('div'); grid.className = 'za-grid' + (pref.izgara ? ' on' : '');
    const gx = document.createElement('div'); gx.className = 'za-g x';
    const gy = document.createElement('div'); gy.className = 'za-g y';
    const gx2 = document.createElement('div'); gx2.className = 'za-g x';
    const pos = olcu;
    const tools = document.createElement('div'); tools.className = 'za-tools';
    const liste = document.createElement('select'); liste.title = 'Sayfadaki parçalardan birini seç';
    liste.append(new Option('Parçalar ▾', ''), ...items.map(it => new Option(it.label, it.k)));
    liste.addEventListener('change', () => { const it = items.find(i => i.k === liste.value); liste.value = ''; if (it) { sec({ tip: 'parca', k: it.k, it, el: it.el }); it.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } });
    tools.append(liste);
    const tb = (txt, title, onn, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.title = title; if (onn) b.classList.add('on'); b.onclick = () => fn(b); tools.append(b); return b; };
    tb('▦ Izgara', 'Sayfayı 12 sütuna bölen kılavuzu göster; parçalar sütun kenarlarına da yapışır', pref.izgara, b => { pref.izgara = !pref.izgara; b.classList.toggle('on', pref.izgara); grid.classList.toggle('on', pref.izgara); keep(); });
    tb('↺ Yerleri sıfırla', 'Bu sayfadaki bütün parçaları ilk yerlerine döndür', false, () => {
      if (!confirm('Bu sayfadaki bütün parçalar ilk yerine dönsün mü?')) return;
      items.forEach(it => { setOff(it.k, { x: 0, y: 0 }); save(it.k); }); place();
    });
    document.body.append(grid, gx, gy, gx2, tools);
    const fitGrid = () => { const f = frameR(); Object.assign(grid.style, { left: f.left + 40 + 'px', width: f.width - 80 + 'px', top: 0, bottom: 0 }); };

    // Pembe ışık tıklanamaz bir katmandır; alanına (elips) bakılır
    const bul = e => {
      const t = e.target;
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
    const spek = it => ({ tip: 'parca', k: it.k, ad: it.label, yer: yerYolu(it.k), sayfa: ISIK_KEY, boyut: !!BOY[it.k], es: !!(ES[it.k] && items.find(i => i.k === ES[it.k])) });

    const SNAP = 10;
    const bas = (e, h, ayni) => {
      const it = h.it;
      if (!ayni) { sec(h); ilkSecim = true; }
      if (!(ayni && e.target.closest('[data-k]'))) e.preventDefault();
      const { el, sel, k } = it;
      const f = frameR(), C = f.left + f.width / 2;
      const xs = [C, f.left + 40, f.right - 40], ys = [];
      if (pref.izgara) { const w = (f.width - 80 - 220) / 12; for (let i = 0; i <= 12; i++) { const a = f.left + 40 + i * (w + 20); xs.push(a, a - 20); } }
      items.forEach(o => {
        if (o === it) return;
        const r = rect(o.el, o.sel), cx = (r.left + r.right) / 2;
        xs.push(r.left, cx, r.right, 2 * C - r.left, 2 * C - r.right);
        ys.push(r.top, (r.top + r.bottom) / 2, r.bottom);
      });
      const mate = simetri() !== 'kapali' && ES[k] && items.find(o => o.k === ES[k]);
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
        if (s.mate) {
          const nl = s.r.left + dx, nr = s.r.right + dx, nt = s.r.top + dy, nb = s.r.bottom + dy;
          setOff(s.mate.k, { x: s.mo.x + (2 * s.C - nr - s.mr.left), y: s.mo.y + hizaY(s.mr, nt, nb) });
          mx = 2 * s.C - (nl + nr) / 2;
        }
        gx.style.display = lx == null ? 'none' : 'block'; if (lx != null) gx.style.left = lx + 'px';
        gy.style.display = ly == null ? 'none' : 'block'; if (ly != null) gy.style.top = ly + 'px';
        gx2.style.display = mx == null ? 'none' : 'block'; if (mx != null) gx2.style.left = s.C + 'px';
        showOlcu(ev, (lx != null && Math.abs(lx - s.C) < 1 ? 'Tam ortada' : `${Math.round(s.o.x + dx)}, ${Math.round(s.o.y + dy)}`) + (s.mate ? ' · eşi de taşınıyor' : ''));
        place();
      };
      const up = () => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        surukle = null;
        [gx, gy, gx2].forEach(n => { n.style.display = 'none'; }); hideOlcu();
        if (!s.oyna) return;
        yut = true; setTimeout(() => { yut = false; }, 0);
        save(k);
        if (s.mate) save(s.mate.k);
        place();
      };
      on(window, 'pointermove', mv); on(window, 'pointerup', up); on(window, 'pointercancel', up);
    };

    // Köşe tutamaçları: ortadaki parçalar iki yana birden büyür; yan kartlar iç kenarından genişler
    const boyutBas = (e, t) => {
      const it = items.find(i => i.k === secim.k), b = it && BOY[it.k];
      if (!b) return;
      const r0 = rect(it.el, it.sel);
      const yon = t.classList.contains('b') || t.classList.contains('d') ? 1 : -1;
      const x0 = e.clientX;
      let son = null;
      surukle = true;
      if (b.gen) {
        const st = store(it.k)[it.k] || {};
        const mate = simetri() !== 'kapali' && ES[it.k] && items.find(i => i.k === ES[it.k]);
        const mv = ev => {
          const w = Math.max(160, Math.min(420, Math.round(r0.width + (ev.clientX - x0) * yon)));
          const o = off(it.k);
          store(it.k)[it.k] = { ...(store(it.k)[it.k] || st), gen: w };
          if (mate) store(mate.k)[mate.k] = { ...(store(mate.k)[mate.k] || {}), gen: w };
          setOff(it.k, o); son = w;
          showOlcu(ev, 'Genişlik ' + w + ' px' + (mate ? ' · eşi de' : ''));
          place();
        };
        const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); surukle = null; hideOlcu(); if (son != null) { save(it.k); if (mate) { save(mate.k); esle(it.k); } P.__zaInspect && P.__zaInspect(spek(it)); } };
        on(window, 'pointermove', mv); on(window, 'pointerup', up);
        return;
      }
      const yol = b.yol(), v0 = +getG(yol) || b.def;
      const setG = (path, v) => { const ks = path.split('.'); const last = ks.pop(); const o = ks.reduce((a, kk) => (a[kk] = a[kk] || {}), G()); o[last] = v; };
      const mv = ev => {
        const d = (ev.clientX - x0) * yon * (b.orta ? 2 : 1);
        const v = Math.max(b.min, Math.min(b.max, Math.round(v0 * (r0.width + d) / r0.width)));
        setG(yol, v); design(); son = v; place();
        showOlcu(ev, 'Büyüklük %' + Math.round(v / b.def * 100));
      };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); surukle = null; hideOlcu(); if (son != null) { P.__zaSet('gorunum.' + yol, son); P.__zaInspect && P.__zaInspect(spek(it)); } };
      on(window, 'pointermove', mv); on(window, 'pointerup', up);
    };

    // Ok tuşlarıyla piksel piksel it
    const itt = (k, dx, dy) => { const o = off(k); setOff(k, { x: o.x + dx, y: o.y + dy }); save(k); if (ES[k]) esle(k); place(); };

    return { items, bul, bas, boyutBas, rect, spek, fitGrid, it: itt, boyutlu: k => !!BOY[k], bulK: k => items.find(i => i.k === k) };
  }

  // ---------- Önceki seçimi geri getir (panel sayfayı yeniden çizdiyse) ----------
  (function geriGetir() {
    const s = P.__zaSecili;
    if (!s) return;
    let h = null, el;
    if (s.tip === 'parca') { const it = PARCA && PARCA.bulK(s.k); if (it) h = { tip: 'parca', k: it.k, it, el: it.el }; }
    else if ((s.tip === 'kutu' || s.tip === 'yazi') && (el = $(`.pg [data-m="${s.yol}"]`))) h = { ...s, el };
    else if (s.tip === 'oge' && (el = $(`[data-m="${s.yol}"]`))) h = { ...s, el };
    else if (s.tip === 'sayfa' && (el = $(`[data-pg="${s.yol}"]`))) h = { ...s, el };
    else if (s.tip === 'bolum' && (el = $(`[data-s="${s.yol}"]`))) h = { ...s, el };
    else if (s.tip === 'proje' && (el = $(`.pcard[data-p="${s.yol.split('.')[1]}"]`))) h = { ...s, el };
    else if (s.tip === 'liste') {
      const i = s.yol.split('.').pop(), l = s.yol.split('.').slice(0, -1).join('.');
      const list = $$('[data-list]').find(x => x.dataset.list === l);
      el = list && [...list.querySelectorAll('[data-li]')].find(x => x.dataset.li === i && x.parentElement.closest('[data-list]') === list);
      if (el) h = { ...s, el };
    }
    if (h) sec(h, true);
    else { P.__zaSecili = null; P.__zaInspect && P.__zaInspect(null); }
  })();

  // Görseller sürüklenmesin
  $$('img').forEach(i => { i.draggable = false; });
  setTimeout(place, 400);

  let seen = false; try { seen = !!sessionStorage.getItem('za-ipucu2'); sessionStorage.setItem('za-ipucu2', '1'); } catch (e) {}
  if (!seen) tip('Bir şeye tıkla: üstünde düğmeleri çıkar. Sürükle: taşı. Yazıya tıkla: değiştir.', 5000);
  P.__zaFrameReady && P.__zaFrameReady(location.pathname.split('/').pop() + location.search);
  }
})();
