/* Zümra Ataçer — site motoru
   Bütün içerik data/site.json dosyasından gelir; yönetim paneli (/admin) bu dosyayı düzenler. */
(function () {
  'use strict';

  // ---------- Yardımcılar ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // *yıldızlı* kelimeler italik olur
  const fmt = s => esc(s).replace(/\*(.+?)\*/g, '<i>$1</i>');
  const isVideo = p => /\.(mp4|webm|mov)$/i.test(p || '');
  const ext = u => /^(https?:|mailto:|tel:)/i.test(u || '');
  // Güvenli bağlantı: yalnızca https/http, mailto, tel ve site içi adresler; javascript: gibi şemalar '#' olur
  const url = u => { u = String(u || '').trim(); const k = u.replace(/[\s\u0000-\u001f]/g, ''); return /^(https?:|mailto:|tel:)/i.test(k) || !/^[a-z][a-z0-9+.\-]*:/i.test(k) ? u : '#'; };

  // Panelden açılan önizlemede taslak veriyi ve henüz yüklenmemiş dosyaları kullan
  let parentWin = null;
  try { if (window.parent !== window && window.parent.__ZA_DRAFT__) parentWin = window.parent; } catch (e) {}
  const media = p => (parentWin && parentWin.__ZA_MEDIA__ && parentWin.__ZA_MEDIA__[p]) || p;
  // Düzenleme modu: panel siteyi açtığında yazılar tıklanıp değiştirilebilir
  const EDIT = !!(parentWin && parentWin.__ZA_EDIT__);
  const K = p => (EDIT ? ` data-k="${p}"` : '');
  const L = p => (EDIT ? ` data-list="${p}"` : '');
  const LI = i => (EDIT ? ` data-li="${i}"` : '');

  const page = document.body.dataset.page;
  let D;

  // ---------- Tema ----------
  const root = document.documentElement;
  function storedTheme() { try { return localStorage.getItem('tema'); } catch (e) { return null; } }
  function applyTheme(t) { root.dataset.tema = t; }
  function toggleTheme() {
    const t = root.dataset.tema === 'koyu' ? 'acik' : 'koyu';
    applyTheme(t);
    try { localStorage.setItem('tema', t); } catch (e) {}
  }

  // ---------- Ortak parçalar ----------
  const NAV = [['index.html', 'Ana Sayfa', 'anasayfa'], ['projeler.html', 'Projeler', 'projeler'], ['hakkimda.html', 'Hakkımda', 'hakkimda'], ['iletisim.html', 'İletişim', 'iletisim']];
  const sun = '<svg class="gunes" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></svg>';
  const moon = '<svg class="ay" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>';

  const menuAd = (k, t) => ((D.menu || {})[k] || t);
  // Menü: gizlenen hazır düğmeler çıkarılır, panelden eklenen bağlantılar sona eklenir
  const disLink = u => /^https?:\/\//i.test(u || '');
  const menuListe = () => {
    const m = D.menu || {}, gz = m.gizle || {};
    const hazir = NAV.filter(n => !gz[n[2]]).map(([h, t, k]) => ({ h, ad: menuAd(k, t), k }));
    const ek = (m.ekstra || []).map((e, i) => ({ e, i })).filter(({ e }) => e && e.ad && e.link).map(({ e, i }) => ({ h: e.link, ad: e.ad, dis: disLink(e.link), ei: i }));
    return [...hazir, ...ek];
  };
  const linkAttr = l => `href="${esc(url(l.h))}"${l.dis ? ' target="_blank" rel="noopener"' : ''}`;
  function navHTML() {
    const g = D.genel;
    const cur = page === 'proje' ? 'projeler' : page;
    const cl = g.ctaLink || 'iletisim.html';
    const cta = page === 'iletisim' ? `<a class="cta" href="mailto:${esc(g.eposta)}"${K('genel.ctaMetin2')}>${esc(g.ctaMetin2 || 'E-posta gönder ↗')}</a>` : `<a class="cta" href="${esc(url(cl))}"${ext(cl) && !/^mailto:/i.test(cl) ? ' target="_blank" rel="noopener"' : ''}${K('genel.ctaMetin')}>${esc(g.ctaMetin)}</a>`;
    return `<a class="skip" href="#icerik">İçeriğe geç</a>
    <header class="nav">
      <a class="brand" href="index.html"><span${K('genel.ad')}>${esc(g.ad)}</span> <span${K('genel.soyad')}>${esc(g.soyad)}</span><sup>®</sup></a>
      <nav class="pills" aria-label="Ana menü">${menuListe().map(l => `<a ${linkAttr(l)}${l.k && l.k === cur ? ' class="on" aria-current="page"' : ''}>${l.k ? `<span${K('menu.' + l.k)}>${esc(l.ad)}</span>` : `<span${K('menu.ekstra.' + l.ei + '.ad')}>${esc(l.ad)}</span>` + (l.dis ? ' ↗' : '')}</a>`).join('')}</nav>
      <div class="nav-r"><button class="tema-btn" type="button" aria-label="Açık / koyu tema">${sun}${moon}</button>${cta}</div>
    </header>`;
  }

  function footHTML() {
    const g = D.genel;
    const links = menuListe().filter(l => l.k !== page).map(l => `<a ${linkAttr(l)}>${esc(l.ad)}${l.dis ? ' ↗' : ''}</a>`);
    if (g.instagram) links.push(`<a href="${esc(url(g.instagram))}" target="_blank" rel="noopener">Instagram ↗</a>`);
    if (g.behance) links.push(`<a href="${esc(url(g.behance))}" target="_blank" rel="noopener">Behance ↗</a>`);
    return `<footer class="foot">
      ${g.musait ? `<span class="avail"${K('genel.musaitMetin')}>${esc(g.musaitMetin)}</span>` : '<span></span>'}
      <nav>${links.join('')}</nav>
      <span>© ${esc(g.yil)} ${esc(g.ad)} ${esc(g.soyad)} · ${esc(g.konum)}</span>
    </footer>`;
  }

  // b: veri yolu öneki (ör. 'hakkimda') — baslik1 / baslik2 / leadKey alanları düzenlenebilir olur
  const head = (kicker, b1, b2, lead, extra = '', b = '', leadKey = 'aciklama') => `<section class="page-head">
      <div class="glow ic" aria-hidden="true"></div>${extra}<p class="kicker">✦ ${esc(kicker)}</p>
      <h1><span${b ? K(b + '.baslik1') : ''}>${fmt(b1)}</span><i${b ? K(b + '.baslik2') : ''}>${fmt(b2)}</i></h1>
      ${lead || (EDIT && b && leadKey) ? `<p class="lead"${b ? K(b + '.' + leadKey) : ''}>${fmt(lead)}</p>` : ''}
    </section>`;

  const lightbox = '<dialog class="lightbox" id="lightbox" aria-label="Görsel büyütme"><button class="lb-close" type="button">Kapat ✕</button><button class="lb-nav l" type="button" aria-label="Önceki görsel">←</button><img alt=""><button class="lb-nav r" type="button" aria-label="Sonraki görsel">→</button></dialog>';

  function setMeta(title, desc) {
    document.title = title;
    let m = $('meta[name="description"]');
    if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
    m.content = desc || D.seo.aciklama || '';
    const og = (p, v) => { if (!v) return; let t = $(`meta[property="${p}"]`); if (!t) { t = document.createElement('meta'); t.setAttribute('property', p); document.head.appendChild(t); } t.content = v; };
    og('og:title', title);
    og('og:description', m.content);
    og('og:type', 'website');
    if (D.seo.paylasimGorseli) og('og:image', (D.seo.siteAdresi ? D.seo.siteAdresi.replace(/\/$/, '') + '/' : '') + D.seo.paylasimGorseli);
  }
  const fullName = () => `${D.genel.ad} ${D.genel.soyad}`;
  const visibleProjects = () => (EDIT ? D.projeler : D.projeler.filter(p => !p.gizli));
  const pIdx = p => D.projeler.indexOf(p);

  // ---------- Ana sayfa ----------
  // ---------- Ana sayfa: editoryal düzen ----------
  // Uzun sayfa: büyük başlık (son kelimesinin üstüne gelince proje kapakları dönerek görünür), imleci izleyen
  // pembe ışık, hizmet şeridi, seçili işler, neler yapıyorum ve iletişim. Yan kartlar ve dönen rozet korunur.
  // Kategori kartları (ana sayfadaki "Seçili işler" ve Projeler sayfası aynı listeyi kullanır: anasayfa.isler).
  // Liste hiç düzenlenmediyse kategorilerden ve o kategorideki ilk kapaklı projeden türetilir.
  function kategoriIsler(list) {
    const a = D.anasayfa || {};
    if (Array.isArray(a.isler)) return a.isler;
    // sadece içinde görünür proje olan kategoriler (boş kategoriler kart olarak çıkmaz)
    const dolu = (D.kategoriler || []).filter(k => list.some(p => (p.kategoriler || []).includes(k.kod)));
    const isler = dolu.map(k => {
      const p = list.find(x => x.kapak && (x.kategoriler || []).includes(k.kod));
      return { ad: k.ad, src: p ? p.kapak : '', konum: p ? p.kapakKonum || '' : '', link: 'projeler.html?k=' + encodeURIComponent(k.kod) };
    });
    // panelde: türetilen liste taslağa yazılır ki kartlar hemen düzenlenebilsin
    if (EDIT && parentWin) { try { const pd = parentWin.__ZA_DRAFT__; (pd.anasayfa || (pd.anasayfa = {})).isler = JSON.parse(JSON.stringify(isler)); } catch (e) {} }
    return isler;
  }
  const kategoriKart = (c, i) => `<a class="ed-pk" href="${esc(url(c.link || 'projeler.html'))}"${ext(c.link || '') ? ' target="_blank" rel="noopener"' : ''}${LI(i)}${EDIT ? ` data-link="anasayfa.isler.${i}.link"` : ''}>
        <span class="ed-pimg"${EDIT ? ` data-m="anasayfa.isler.${i}"` : ''}>${c.src ? `<img src="${esc(media(c.src))}" alt=""${c.konum ? ` style="object-position:${esc(c.konum)}"` : ''} loading="lazy">` : EDIT ? '<span class="ed-bos">Görsel eklemek için çift tıkla</span>' : ''}</span>
        <span class="ed-pad"><small>${String(i + 1).padStart(2, '0')}</small><b${K(`anasayfa.isler.${i}.ad`)}>${fmt(c.ad)}</b><span aria-hidden="true">→</span></span></a>`;

  function renderHomeEd() {
    const a = D.anasayfa, g = D.genel, C = D.iletisim || {};
    setMeta(`${fullName()} | ${g.unvan}`, D.seo.aciklama);
    const list = visibleProjects();
    // başlığın ikinci satırındaki son kelime "işler" gibi üstüne gelinecek kelime olur (noktalama dışarıda kalır)
    const b2 = String(a.baslik2 || ''), m = b2.match(/^(.*?)(\S+?)([.!?…,;:]*)$/s);
    const bg = D.gorunum.bolum || {}, ef = D.gorunum.efekt || {}, kapakEf = ef.kapaklar !== false;
    const h2 = m && !EDIT && kapakEf
      ? `${fmt(m[1])}<span class="ed-is" tabindex="0" aria-label="${esc(m[2])}: projelerden görseller">${fmt(m[2])}</span>${fmt(m[3])}`
      : fmt(b2);
    const hz = D.hizmetler || [];
    // kayan şerit: bir düz (beyaz), bir italik gri; tek sayıda hizmette desen ek yerinde bozulmasın diye liste iki kez yazılır
    const hzS = hz.length % 2 ? [...hz, ...hz] : hz;
    const serit = hzS.map((s, i) => `<span class="${i % 2 ? 'it' : ''}">${esc(s.ad)}</span><i aria-hidden="true">✦</i>`).join('');
    // ana sayfadaki sabit yazılar: anasayfa.ed içinde tutulur, panelde tıklayınca değişir
    const ed = a.ed || {};
    const T = (k, def) => `<span${K('anasayfa.ed.' + k)}>${esc(ed[k] != null && ed[k] !== '' ? ed[k] : def)}</span>`;
    // seçili işler: kategori kartları (panelden eklenir / değişir); yoksa kategorilerden ve projelerin kapaklarından türetilir
    const isler = kategoriIsler(list);
    const kart = kategoriKart;
    const sat = (k, et, deger, link, ek, dk) => `<div class="ed-sat"><small>${T(k, et)}</small>${EDIT && dk ? `<span${K(dk)}>${esc(deger)}</span>` : link ?`<a href="${esc(url(link))}"${ext(link) && !/^mailto:/i.test(link) ? ' target="_blank" rel="noopener"' : ''}>${esc(deger)}</a>` : `<span>${esc(deger)}</span>`}${ek || ''}</div>`;
    // "işler" kelimesinin üstünde dönen kapaklar: projelerin ve kategori kartlarının görselleri; hiç görsel yoksa proje adlarıyla kartlar
    const kimg = (src, konum) => `<img src="${esc(media(src))}" alt=""${konum ? ` style="object-position:${esc(konum)}"` : ''}>`;
    const goruldu = new Set();
    let kapaklar = [...list.filter(p => p.kapak).map(p => [p.kapak, p.kapakKonum]), ...isler.filter(c => c.src).map(c => [c.src, c.konum])]
      .filter(([s]) => !goruldu.has(s) && goruldu.add(s)).map(([s, k]) => kimg(s, k)).join('');
    if (!kapaklar) kapaklar = (list.length ? list.map(p => `${p.baslik1} ${p.baslik2}`) : isler.map(c => c.ad)).slice(0, 8).map(t => `<span class="ed-kk">${esc(t)}</span>`).join('');
    const b1L = a.buton1Link || 'projeler.html', b2L = a.buton2Link || 'hakkimda.html';
    const hedef = l => `href="${esc(url(l))}"${ext(l) && !/^mailto:/i.test(l) ? ' target="_blank" rel="noopener"' : ''}`;
    document.body.innerHTML = `<div class="ed-isik" aria-hidden="true"></div><div class="wrap ed">${navHTML()}
      <main id="icerik">
      <section class="ed-hero">
        <div class="badge${D.gorunum.rozetGoster === false ? ' hide' : ''}" aria-hidden="true"${EDIT ? ' title="Tıkla: ayarlar · sürükle: taşı"' : ''}>
          <svg viewBox="0 0 100 100"><defs><path id="circ" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0"/></defs>
          <text><textPath href="#circ" textLength="234" lengthAdjust="spacingAndGlyphs">${esc(a.rozet)}</textPath></text></svg>
          <span class="star">✦</span>
        </div>
        <div class="side left${D.gorunum.yanKartlar === false ? ' hide' : ''}"><div class="wave" aria-hidden="true">${[6, 14, 20, 10, 16, 7].map(h => `<i style="height:${h}px"></i>`).join('')}</div><h3${K('anasayfa.solKart.baslik')}>${fmt(a.solKart.baslik)}</h3><p${K('anasayfa.solKart.metin')}>${fmt(a.solKart.metin)}</p></div>
        <div class="side right${D.gorunum.yanKartlar === false ? ' hide' : ''}"><div class="tags"${L('anasayfa.sagKart.etiketler')}>${(a.sagKart.etiketler || []).map((t, i) => `<span${LI(i)}${K('anasayfa.sagKart.etiketler.' + i)}>${esc(t)}</span>`).join('')}</div><h3${K('anasayfa.sagKart.baslik')}>${fmt(a.sagKart.baslik)}</h3><p${K('anasayfa.sagKart.metin')}>${fmt(a.sagKart.metin)}</p></div>
        <div class="ed-ic">
          ${g.musait ? `<span class="ed-pill"><span class="avail"${K('genel.musaitMetin')}>${esc(g.musaitMetin)}</span></span>` : ''}
          <h1><span${K('anasayfa.baslik1')}>${fmt(a.baslik1)}</span><i${EDIT ? K('anasayfa.baslik2') + (kapakEf ? ' class="ed-is-ed"' : '') : ''}>${h2}</i></h1>
          <p class="lead"${K('anasayfa.aciklama')}>${fmt(a.aciklama)}</p>
          <div class="btns">
            <a class="btn pink" ${hedef(b1L)}${K('anasayfa.buton1')}>${esc(a.buton1)}</a>
            <a class="ed-alti" ${hedef(b2L)}${K('anasayfa.buton2')}>${esc(a.buton2 || 'Hakkımda')}</a>
          </div>
        </div>
        <div class="ed-alt"><span class="l"><span${K('genel.unvan')}>${esc(g.unvan)}</span><br>${esc(g.konum ? g.konum + ', Türkiye' : '')}</span><span class="r"><span${K('anasayfa.sagAlt1')}>${esc(a.sagAlt1)}</span><br><span${K('anasayfa.sagAlt2')}>${esc(a.sagAlt2)}</span></span></div>
        ${hz.length && bg.serit !== false ? `<div class="ed-serit" aria-hidden="true"><div class="track">${serit}${serit}</div></div>` : ''}
      </section>
      ${bg.isler !== false && (isler.length || EDIT) ? `<section class="ed-isler" aria-labelledby="ed-isler-b">
        <div class="ed-bas"><h2 id="ed-isler-b">${T('islerB1', 'Seçili')} <i>${T('islerB2', 'işler')}</i></h2><div class="ed-ok"><button type="button" data-d="-1" aria-label="Önceki">←</button><button type="button" data-d="1" aria-label="Sonraki">→</button></div></div>
        <div class="ed-ray" tabindex="0" aria-label="Kategoriler, yana kaydırılabilir"${L('anasayfa.isler')}>${isler.map(kart).join('')}</div>
      </section>` : ''}
      ${hz.length && bg.neler !== false ? `<section class="ed-neler">
        <div><h2>${T('nelerB1', 'Neler')} <i>${T('nelerB2', 'yapıyorum')}</i></h2><p${K('anasayfa.ed.nelerMetin')}>${fmt(ed.nelerMetin || a.solKart.metin)}</p></div>
        <ul${L('hizmetler')}>${hz.map((s, i) => `<li${LI(i)}><small>${String(i + 1).padStart(2, '0')}</small><div><b${K(`hizmetler.${i}.ad`)}>${esc(s.ad)}</b><span${K(`hizmetler.${i}.aciklama`)}>${fmt(s.aciklama)}</span></div></li>`).join('')}</ul>
      </section>` : ''}
      ${bg.ilet === false ? '' : `<section class="ed-ilet">
        <div><p class="kicker">${T('iletEtiket', 'İletişim')}</p><h2><span${K('iletisim.baslik1')}>${fmt(C.baslik1)}</span> <i${K('iletisim.baslik2')}>${fmt(C.baslik2)}</i></h2><p class="lead"${K('iletisim.aciklama')}>${fmt(C.aciklama)}</p>
          ${g.musait ? `<p class="ed-dur"><span class="avail">${esc(g.musaitMetin)}</span>${g.konum ? ` · ${esc(g.konum)}, Türkiye` : ''}</p>` : ''}</div>
        <div class="ed-satlar">
          ${g.eposta ? sat('epostaEt', 'E-posta', g.eposta, 'mailto:' + g.eposta, `<button class="copy" type="button" data-copy="${esc(g.eposta)}">${T('kopyala', 'Adresi kopyala')}</button>`, 'genel.eposta') : ''}
          ${g.behance ? sat('behanceEt', 'Behance', g.behanceAd || g.behance, g.behance, '<span class="ok" aria-hidden="true">↗</span>', 'genel.behanceAd') : ''}
          ${g.instagram ? sat('instagramEt', 'Instagram', g.instagramAd || g.instagram, g.instagram, '<span class="ok" aria-hidden="true">↗</span>', 'genel.instagramAd') : ''}
        </div>
      </section>`}
      </main>
      ${footHTML()}</div>
      ${kapaklar && kapakEf ? `<div class="ed-onizle" aria-hidden="true">${kapaklar}</div>` : ''}`;
  }

  function renderHome() {
    // varsayılan editoryal düzen; panelden "Yörünge" seçilirse eski tek ekranlık düzen
    if ((D.gorunum || {}).anaDuzen !== 'yorunge') return renderHomeEd();
    const a = D.anasayfa, g = D.genel;
    setMeta(`${fullName()} | ${g.unvan}`, D.seo.aciklama);
    const wave = [6, 14, 20, 10, 16, 7].map(h => `<i style="height:${h}px"></i>`).join('');
    document.body.innerHTML = `<div class="frame">${navHTML()}
      <main id="icerik">
      <section class="head">
        <h1><span${K('anasayfa.baslik1')}>${fmt(a.baslik1)}</span><i${K('anasayfa.baslik2')}>${fmt(a.baslik2)}</i></h1>
        <p class="lead"${K('anasayfa.aciklama')}>${fmt(a.aciklama)}</p>
        <div class="btns">
          <a class="btn pink" href="projeler.html"${K('anasayfa.buton1')}>${esc(a.buton1)}</a>
          ${a.buton2 ? `<a class="btn light" href="hakkimda.html"><span class="dot">✦</span><span${K('anasayfa.buton2')}>${esc(a.buton2)}</span></a>` : ''}
        </div>
      </section>
      <div class="badge${D.gorunum.rozetGoster === false ? ' hide' : ''}" aria-hidden="true"${EDIT ? ' title="Tıkla: ayarlar · sürükle: taşı"' : ''}>
        <svg viewBox="0 0 100 100"><defs><path id="circ" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0"/></defs>
        <text><textPath href="#circ" textLength="234" lengthAdjust="spacingAndGlyphs">${esc(a.rozet)}</textPath></text></svg>
        <span class="star">✦</span>
      </div>
      <div class="side left${D.gorunum.yanKartlar === false ? ' hide' : ''}"><div class="wave" aria-hidden="true">${wave}</div><h3${K('anasayfa.solKart.baslik')}>${fmt(a.solKart.baslik)}</h3><p${K('anasayfa.solKart.metin')}>${fmt(a.solKart.metin)}</p></div>
      <div class="side right${D.gorunum.yanKartlar === false ? ' hide' : ''}"><div class="tags"${L('anasayfa.sagKart.etiketler')}>${(a.sagKart.etiketler || []).map((t, i) => `<span${LI(i)}${K('anasayfa.sagKart.etiketler.' + i)}>${esc(t)}</span>`).join('')}</div><h3${K('anasayfa.sagKart.baslik')}>${fmt(a.sagKart.baslik)}</h3><p${K('anasayfa.sagKart.metin')}>${fmt(a.sagKart.metin)}</p></div>
      <div class="stage">
        <div class="glow"></div>
        <div class="core"><b><span${K('genel.ad')}>${esc(g.ad)}</span> <em${K('genel.soyad')}>${esc(g.soyad)}</em></b><span${K('genel.unvan')}>${esc(g.unvan)}</span></div>
        <div class="ring"><div id="spin"></div></div>
        ${[0, 1].map(r => {
          const half = D.hizmetler.map((s, i) => [s, i]).filter((_, i) => i % 2 === r);
          const chips = half.map(([s, i]) => `<span class="mchip"><i class="num">${String(i + 1).padStart(2, '0')}</i>${esc(s.ad)}</span>`).join('');
          return `<div class="marquee${r ? ' rev' : ''}" aria-hidden="true"><div class="track">${chips}${chips}</div></div>`;
        }).join('')}
      </div>
      </main>
      ${g.musait ? `<div class="foot-l"><span class="avail"${K('genel.musaitMetin')}>${esc(g.musaitMetin)}</span></div>` : ''}
      <div class="foot-r"><span class="sp">✦</span><span${K('anasayfa.sagAlt1')}>${esc(a.sagAlt1)}</span><br><span${K('anasayfa.sagAlt2')}>${esc(a.sagAlt2)}</span></div>
    </div>`;
    startRing();
  }

  // Ana sayfa tek ekranlık bir kompozisyon (başlık üstte, isim ve dönen kartlar altta). Kısa ekranlarda
  // (ör. 1366×768 dizüstü) bu parçalar üst üste biniyordu; orada bütün sahne aynı oranda küçültülür.
  // Panelde (düzenlerken) uygulanmaz: orada önizleme zaten pencereye göre ölçeklenir.
  const ANA_H = 940;
  function anaSigdir() {
    const f = $('.frame'); if (!f || EDIT) return;
    const s = innerWidth > 1000 ? Math.min(1, innerHeight / ANA_H) : 1;
    if (s < 0.999) {
      f.style.zoom = s; f.style.height = ANA_H + 'px'; f.style.minHeight = '0';
      f.style.maxWidth = `calc(var(--w,1280px) / ${s.toFixed(4)})`;
      root.style.setProperty('--fw', Math.min(document.documentElement.clientWidth, fwMax) / s - 80 + 'px');
    } else if (f.style.zoom) {
      f.style.zoom = ''; f.style.height = ''; f.style.minHeight = ''; f.style.maxWidth = ''; fitFw();
    }
  }
  let ringGen = 0; // panelde sayfa yeniden çizilince eski dönme döngüsü durur
  function startRing() {
    const gen = ++ringGen;
    const spin = $('#spin');
    if (!spin) return;
    const els = D.hizmetler.map((h, i) => {
      const el = document.createElement('div');
      el.className = 'chip';
      el.innerHTML = EDIT
        ? `<b><i class="num">${String(i + 1).padStart(2, '0')}</i><span${K('hizmetler.' + i + '.ad')}>${esc(h.ad)}</span></b><small${K('hizmetler.' + i + '.aciklama')}>${esc(h.aciklama)}</small>`
        : `<b><i class="num">${String(i + 1).padStart(2, '0')}</i>${esc(h.ad)}</b><small>${esc(String(h.aciklama || '').replace(/\.$/, ''))}</small>`;
      spin.appendChild(el);
      return el;
    });
    if (!els.length) return;
    const g = D.gorunum || {};
    const speed = num(g.donmeHizi, 100) / 100, RX = num(g.yorungeGenislik, 470), RY = num(g.yorungeYukseklik, 135);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || speed === 0;
    let a = 0, last = performance.now(), hold = false;
    // düzenlerken kartın üstüne gelince dönme durur, rahatça tıklanır
    if (EDIT) { spin.addEventListener('mouseover', () => { hold = true; }); spin.addEventListener('mouseout', () => { hold = !!spin.querySelector('[contenteditable="true"]'); }); spin.addEventListener('focusout', () => { hold = false; }); }
    const draw = now => {
      if (gen !== ringGen) return;
      if (!still && !hold) a += (now - last) * 0.00012 * speed;
      last = now;
      if (!spin.offsetParent) { requestAnimationFrame(draw); return; } // telefonda yörünge gizli
      const rx = Math.min(RX, innerWidth * 0.38);
      const ry = Math.min(RY, innerWidth * 0.1);
      els.forEach((el, i) => {
        const t = a + i * (Math.PI * 2 / els.length);
        const depth = Math.cos(t);
        const s = 0.72 + 0.28 * (depth + 1) / 2;
        el.style.transform = `translate(${Math.sin(t) * rx}px, ${depth * ry}px) scale(${s})`;
        el.style.opacity = (0.25 + 0.75 * (depth + 1) / 2).toFixed(2);
        el.style.zIndex = depth > 0 ? 3 : 0;
        el.style.filter = depth < -0.2 ? `blur(${(-depth * 1.5).toFixed(1)}px)` : 'none';
        // arkadaki (yarı saydam, bulanık) kartlarda arka plan bulanıklığı kapalı: yoksa ızgarada kartın izi kalıyor
        const arka = depth < 0;
        if (el._arka !== arka) { el._arka = arka; el.classList.toggle('arka', arka); }
      });
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  // ---------- Projeler ----------
  function renderProjects() {
    const P = D.projelerSayfasi, list = visibleProjects();
    setMeta(`Projeler | ${fullName()}`, P.aciklama);
    const used = new Set(list.flatMap(p => p.kategoriler || []));
    const cats = D.kategoriler.filter(k => used.has(k.kod));
    const grid = D.gorunum.projeDuzeni === 'izgara';
    const card = (p, i) => {
      const x = 'projeler.' + pIdx(p);
      return `<a class="pcard card${i % 2 && !grid ? ' flip' : ''}${p.gizli ? ' gizli' : ''}" href="proje.html?p=${encodeURIComponent(p.kod)}" data-cat="${esc((p.kategoriler || []).join(' '))}"${EDIT ? ` data-p="${pIdx(p)}"` : ''}>
        <div class="pimg"${EDIT ? ` data-img="${x}.kapak"` : ''}>${p.kapak ? `<img src="${esc(media(p.kapak))}" alt="${esc(p.baslik1 + ' ' + p.baslik2)}"${p.kapakKonum ? ` style="object-position:${esc(p.kapakKonum)}"` : ''}${i ? ' loading="lazy"' : ''}>` : ''}</div>
        <div class="pinfo">
          <span class="num">${String(i + 1).padStart(2, '0')}</span>
          <h2><span${K(x + '.baslik1')}>${esc(p.baslik1)}</span> <i${K(x + '.baslik2')}>${esc(p.baslik2)}</i></h2>
          <p${K(x + '.ozet')}>${fmt(p.ozet)}</p>
          <div class="tags">${(p.kategoriler || []).map(k => (D.kategoriler.find(c => c.kod === k) || {}).ad).filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('')}</div>
          <span class="more">Projeyi incele</span>
        </div></a>`;
    };
    // projeler.html: kategori kartları (ana sayfadaki "Seçili işler" ile aynı liste);
    // projeler.html?k=kod: o kategorinin projeleri (filtre düğmeleriyle başka kategoriye geçilebilir)
    const kq = new URLSearchParams(location.search).get('k');
    const isler = kategoriIsler(list);
    if (!kq && (isler.length || EDIT)) {
      document.body.innerHTML = `<div class="wrap">${navHTML()}<main id="icerik">
        ${head('Projeler', P.baslik1, P.baslik2, P.aciklama, '', 'projelerSayfasi')}
        <div class="kgrid"${L('anasayfa.isler')}>${isler.map(kategoriKart).join('')}</div>
        <p class="kgrid-tum"><a href="projeler.html?k=hepsi">${esc((D.projelerSayfasi || {}).tumMetin || 'Bütün projeleri gör')}</a></p>
        </main>${footHTML()}</div>`;
      return;
    }
    const kat = D.kategoriler.find(k => k.kod === kq);
    const gl = kat && !list.some(p => (p.kategoriler || []).includes(kat.kod)) ? [] : list;
    document.body.innerHTML = `<div class="wrap">${navHTML()}<main id="icerik">
      ${head('Projeler', kat ? kat.ad : P.baslik1, kat ? '' : P.baslik2, kat ? '' : P.aciklama, '', kat ? '' : 'projelerSayfasi')}
      ${isler.length ? '<p class="kgeri"><a href="projeler.html">← Bütün kategoriler</a></p>' : ''}
      ${cats.length > 1 ? `<nav class="filters" id="filters" aria-label="Kategoriler"><button class="on" type="button" data-f="hepsi">Tümü</button>${cats.map(k => `<button type="button" data-f="${esc(k.kod)}"${K('kategoriler.' + D.kategoriler.indexOf(k) + '.ad')}>${esc(k.ad)}</button>`).join('')}</nav>` : ''}
      <div class="plist${grid ? ' izgara' : ''}">${gl.map(card).join('') || `<p class="empty">${kat ? 'Bu kategoride henüz proje yok.' : 'Henüz proje eklenmedi.'}</p>`}</div>
      </main>${footHTML()}</div>`;

    const filters = $('#filters');
    if (filters) {
      const cards = $$('.pcard[data-cat]');
      filters.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        $$('button', filters).forEach(x => x.classList.toggle('on', x === b));
        const f = b.dataset.f;
        let n = 0;
        cards.forEach(c => {
          const show = f === 'hepsi' || c.dataset.cat.split(' ').includes(f);
          c.hidden = !show;
          if (show) c.classList.toggle('flip', !grid && n++ % 2 === 1);
        });
      });
      // ana sayfadaki kategori kartından gelindiyse (projeler.html?k=kod) o filtre seçili açılır
      const k = new URLSearchParams(location.search).get('k');
      const kb = k && $$('button', filters).find(x => x.dataset.f === k);
      if (kb) kb.click();
    }
  }

  // ---------- Proje detay ----------
  const LAYOUT = { logo: 'g-2', kare: 'g-kimlik', gonderi: 'g-post', video: 'g-reels', 'logo-varyasyon': 'g-pmlogo', kitap: 'g-kitap', foto: 'g-foto', sunum: 'g-sunum' };

  function mediaEl(o, eager) {
    const src = esc(media(o.src));
    if (!o.src) return EDIT ? '<span class="bos">Görsel seç</span>' : '';
    const pos = /^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/.test(o.konum || '') ? ` style="object-position:${o.konum}"` : '';
    if (isVideo(o.src)) {
      return `<video src="${src}"${pos}${o.kapak ? ` poster="${esc(media(o.kapak))}"` : ''} muted loop playsinline ${o.buyuk ? '' : 'autoplay '}${EDIT ? '' : 'controls '}preload="metadata" aria-label="${esc(o.alt)}"></video>`;
    }
    return `<img src="${src}" alt="${esc(o.alt)}"${pos}${eager ? '' : ' loading="lazy"'}>`;
  }

  function sectionHTML(b, n, x) {
    // x: 'projeler.i.bolumler.j' veri yolu
    const items = b.ogeler || [];
    const S = EDIT ? ` data-s="${x}"` : '';
    const M = k => (EDIT ? ` data-m="${x}.ogeler.${k}"` : '');
    const note = b.not || EDIT ? `<p class="hint"${K(x + '.not')}>${fmt(b.not)}</p>` : '';
    // Başlığın iki parçası ayrı ayrı biçimlenebilir: b.bs1 / b.bs2 = {font, italik, kalin}, b.baslikBoyut (%)
    const bsz = +b.baslikBoyut > 0 && +b.baslikBoyut !== 100 ? `font-size:${Math.max(40, Math.min(300, +b.baslikBoyut))}%;` : '';
    const ys = (s, it) => {
      s = s || {};
      const st = bsz + (s.font === 'sans' ? 'font-family:var(--sans);' : '') + ((s.italik ?? it) ? 'font-style:italic;' : 'font-style:normal;') + (s.kalin ? 'font-weight:600;' : '');
      return st === 'font-style:' + (it ? 'italic;' : 'normal;') ? '' : ` style="${st}"`;
    };
    const h = `<div class="block-h"><span class="num">${String(n).padStart(2, '0')}</span><h2><span${ys(b.bs1, false)}${K(x + '.baslik1')}>${fmt(b.baslik1)}</span> <i${ys(b.bs2, true)}${K(x + '.baslik2')}>${fmt(b.baslik2)}</i></h2></div>`;
    if (b.tur === 'web') {
      const [desk, mob] = items;
      return `<section class="block card"${S}>${h}<div class="web">
        ${desk ? `<div class="browser"${M(0)}><div class="browser-bar"><i></i><i></i><i></i><span${K(x + '.url')}>${esc(b.url)}</span></div>
          <div class="browser-view" tabindex="0" aria-label="${esc(desk.alt)}, kaydırılabilir"><img src="${esc(media(desk.src))}" alt="${esc(desk.alt)}" loading="lazy"></div></div>` : ''}
        ${mob ? `<div class="phone"${M(1)}><img src="${esc(media(mob.src))}" alt="${esc(mob.alt)}" loading="lazy"></div>` : ''}
        </div>${note}</section>`;
    }
    if (b.tur === 'sahne' || b.tur === 'hikaye') {
      const hk = b.tur === 'hikaye';
      const nav = hk && !EDIT ? '<div class="hk-nav"><button type="button" data-d="-1" aria-label="Önceki sahneler">←</button><button type="button" data-d="1" aria-label="Sonraki sahneler">→</button></div>' : '';
      const figs = items.map((o, i) => {
        const no = (String(o.src || '').match(/(\d+)\.\w+$/) || [])[1];
        const lbl = hk ? `<span class="sno">Sahne ${no || String(i + 1).padStart(2, '0')}</span>` : '';
        return `<figure style="--i:${i}"${M(i)}>${lbl}${mediaEl(o, n === 1)}${o.alt ? `<figcaption>${esc(o.alt)}</figcaption>` : ''}</figure>`;
      }).join('');
      return `<section class="block card kagit"${S}>${h.replace('</div>', nav + '</div>')}<div class="g ${hk ? 'g-hikaye' : 'g-sahne'}${EDIT ? '' : ' zoom'}">${figs}</div>${note}</section>`;
    }
    if (b.tur === 'sayfa') return sayfaHTML(b, n, x, h, note, S, M);
    if (b.tur === 'duzen') return duzenHTML(b, n, x, h, note, S, M);
    let cls = LAYOUT[b.tur] || 'g-post';
    if (b.tur === 'video' && items.length === 2 && !items.some(o => o.buyuk)) cls += ' g-reels-2';
    const zoom = b.tur !== 'video' && b.tur !== 'logo-varyasyon' && b.tur !== 'sunum' ? ' zoom' : '';
    const figs = items.map((o, i) => {
      const c = [];
      if (o.buyuk) c.push(b.tur === 'video' ? 'film' : (b.tur === 'foto' ? 'wide' : 'big'));
      if (o.logo) c.push('g-logo');
      if (o.koyu) c.push('dark');
      if (b.tur === 'logo-varyasyon') { if (i === 0) c.push('wide'); if (i === 3 && items.length === 4) c.push('span2'); }
      return `<figure${c.length ? ` class="${c.join(' ')}"` : ''} style="--i:${i}"${M(i)}>${mediaEl(o, n === 1 && i < 3)}</figure>`;
    }).join('');
    const cols = +b.sutun > 0 ? ` cols" style="--cols:${+b.sutun}` : '';
    return `<section class="block card${b.tur === 'kitap' ? ' kagit' : ''}"${S}>${h}<div class="g ${cls}${EDIT ? '' : zoom}${cols}">${figs}</div>${note}</section>`;
  }

  // ---------- Serbest sayfa: 12 sütunlu ızgara, kutular istenen hücrelere oturur ----------
  const ORANLAR = { '16:9': 16 / 9, '3:2': 1.5, '4:3': 4 / 3, '21:9': 21 / 9, '1:1': 1, '4:5': 0.8 };
  const renk = v => (/^#[0-9a-f]{3,8}$/i.test(v || '') ? v : '');
  // Videolarda ses düğmesi (videolar sessiz başlar; tıklanan videonun sesi açılır, diğerleri susar)
  const SES = '<button class="ses" type="button" aria-label="Sesi aç" aria-pressed="false" title="Sesi aç / kapat">'
    + '<svg class="k" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>'
    + '<svg class="a" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg></button>';
  function sayfaHTML(b, n, x, h, note, S, M) {
    const C = 12, R = Math.max(1, Math.min(60, Math.round(+b.satir) || 8));
    // oran 'ozel': sayfanın alt kenarı sürüklenince en/boy oranı serbestçe saklanır
    const ar = (b.oran === 'ozel' && +b.ar > 0 ? +b.ar : ORANLAR[b.oran]) || C / R;
    const gap = b.bosluk === '' || b.bosluk == null ? 12 : Math.max(0, Math.min(60, +b.bosluk || 0));
    const gen = Math.max(30, Math.min(100, +b.genislik || 100)); // sayfa genişliği %: içerik orantılı küçülür
    const st = `--ar:${ar.toFixed(4)};--sr:${R};--gap:${gap}px${renk(b.zemin) ? `;--pz:${renk(b.zemin)}` : ''}${gen < 100 ? `;width:${gen}%` : ''}`;
    const cl = (v, a, z) => Math.max(a, Math.min(z, Math.round(+v) || a));
    const figs = (b.ogeler || []).map((o, i) => {
      const X = cl(o.x, 1, C), Y = cl(o.y, 1, R), W = cl(o.w, 1, C - X + 1), H = cl(o.h, 1, R - Y + 1);
      const area = `grid-area:${Y} / ${X} / span ${H} / span ${W}${renk(o.zemin) ? `;--bz:${renk(o.zemin)}` : ''}`;
      if (o.tur === 'yazi') {
        // Yazı kutusu: yazı boyutu sayfa genişliğine orantılıdır (1200 px genişlikte o.boyut px)
        const fs = Math.max(6, Math.min(400, +o.boyut || 32));
        const ys = [`font-size:calc(100cqw * ${(fs / 1200).toFixed(5)})`, o.font === 'sans' ? 'font-family:var(--sans)' : 'font-family:var(--serif)',
          o.italik ? 'font-style:italic' : '', o.kalin ? 'font-weight:600' : '', renk(o.renk) ? 'color:' + renk(o.renk) : '',
          'text-align:' + ({ orta: 'center', sag: 'right' }[o.hizala] || 'left'), 'justify-content:' + ({ orta: 'center', alt: 'flex-end' }[o.dikey] || 'flex-start')].filter(Boolean).join(';');
        const metin = fmt(o.metin).replace(/\n/g, '<br>');
        return `<figure class="yz${o.golge ? ' gl' : ''}" style="${area};${ys}"${M(i)}><p${K(`${x}.ogeler.${i}.metin`)}>${metin}</p></figure>`;
      }
      const pos = /^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/.test(o.konum || '') ? o.konum : '';
      const sc = Math.max(1, Math.min(4, +o.olcek || 1));
      const ms = [pos ? `object-position:${pos}` : '', sc > 1 ? `transform:scale(${sc});transform-origin:${pos || '50% 50%'}` : ''].filter(Boolean).join(';');
      const sa = ms ? ` style="${ms}"` : '';
      let md = '';
      if (o.src) md = isVideo(o.src)
        ? `<video src="${esc(media(o.src))}"${sa}${o.kapak ? ` poster="${esc(media(o.kapak))}"` : ''} muted loop playsinline autoplay preload="metadata" aria-label="${esc(o.alt)}"></video>${EDIT ? '' : SES}`
        : `<img src="${esc(media(o.src))}" alt="${esc(o.alt)}"${sa}${n === 1 ? '' : ' loading="lazy"'}>`;
      else if (EDIT) md = '<span class="bos">Görsel bırak<br>ya da çift tıkla</span>';
      const fr = o.cerceve === 'telefon' ? 'tel' : o.cerceve === 'tarayici' ? 'tar' : '';
      if (fr === 'tel') md = `<div class="cv">${md}</div>`;
      if (fr === 'tar') md = `<div class="cv"><div class="bar"><i></i><i></i><i></i></div><div class="vw">${md}</div></div>`;
      // gölge: çerçevelerde varsayılan açık, düz kutularda kapalı
      const golge = o.golge ?? !!fr;
      const c = [fr, o.sigdir ? 'sig' : '', golge ? 'gl' : '', !o.src ? 'bosk' : ''].filter(Boolean).join(' ');
      return `<figure${c ? ` class="${c}"` : ''} style="${area}"${M(i)}>${md}</figure>`;
    }).join('');
    const bas = (b.baslik1 || b.baslik2) && !b.baslikGizli;
    return `<section class="block sayfa-b${b.kose === 'duz' ? ' duz' : ''}"${S}>${bas ? h : ''}<div class="pg${renk(b.zemin) ? ' zem' : ''}" style="${st}"${EDIT ? ` data-pg="${x}"` : ''}>${figs}</div>${b.not ? note : ''}</section>`;
  }

  // ---------- Hazır düzenler: her düzenin kendi yerleşimi var, görseller sırayla yuvalara oturur ----------
  // Sabit yuvalı düzenler (n) ve sınırsız düzenler (0). Telefonda her düzen kendine göre dizilir (ui.css, @container).
  const DUZEN_N = { kitap: 0, tam: 1, logo: 3, video: 1, buyuk: 3, kaydir: 2, yukselen: 3, mozaik: 5, akis: 0, reels: 0, serit: 0, palet: -1, yazili: 1, telefon: 3, cihaz: 2, kapak: 1, acilim: 2 };
  function duzenHTML(b, n, x, h, note, S, M) {
    const d = DUZEN_N[b.duzen] != null ? b.duzen : 'buyuk', N = DUZEN_N[d];
    const o = b.ogeler || [];
    const ilk = n === 1;
    // tek yuva: görsel / video ya da (panelde) boş kutu
    const yuva = (i, ek = '', st = '') => {
      const it = o[i] || {}, src = it.src;
      const sty = st ? ` style="${st}"` : '';
      if (!src) return EDIT ? `<figure class="sl bos${ek}"${sty}${M(i)}><span class="bos">Görsel bırak<br>ya da çift tıkla</span></figure>` : `<figure class="sl bos${ek}"${sty} aria-hidden="true"></figure>`;
      const pos = /^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/.test(it.konum || '') ? ` style="object-position:${it.konum}"` : '';
      const md = isVideo(src)
        ? `<video src="${esc(media(src))}"${pos}${it.kapak ? ` poster="${esc(media(it.kapak))}"` : ''} muted loop playsinline autoplay preload="metadata" aria-label="${esc(it.alt)}"></video>${EDIT ? '' : SES}`
        : `<img src="${esc(media(src))}" alt="${esc(it.alt)}"${pos}${ilk && i < 3 ? '' : ' loading="lazy"'}>`;
      return `<figure class="sl${it.sigdir ? ' c' : ''}${ek}"${sty}${M(i)}>${md}</figure>`;
    };
    // sınırsız düzenlerde: dolu öğeler + panelde sona "ekle" kutusu
    const hepsi = (f = i => yuva(i)) => {
      const idx = o.map((it, i) => i).filter(i => EDIT || (o[i] && o[i].src));
      return idx.map(f).join('') + (EDIT ? `<figure class="sl bos ek" data-ek="${x}"><span class="bos">+ Görsel ekle<br>bırak ya da çift tıkla</span></figure>` : '');
    };
    const sabit = (k, f = i => yuva(i)) => Array.from({ length: k }, (_, i) => f(i)).join('');
    const rk = (v, def) => renk(v) || def;
    let ic = '';
    switch (d) {
      case 'tam': ic = `<div class="dz-tam">${yuva(0)}</div>`; break;
      case 'logo': { const z = b.zeminler || []; ic = `<div class="dz-logo">${sabit(3, i => yuva(i, ' c', `--bz:${rk(z[i], ['#101820', '#f4f1ec', '#d39aa8'][i])}`))}</div>`; break; }
      case 'video': ic = `<div class="dz-video">${yuva(0)}</div>`; break;
      case 'buyuk': ic = `<div class="dz-buyuk">${sabit(3)}</div>`; break;
      case 'kaydir': ic = `<div class="dz-kaydir">${yuva(0)}<div>${yuva(1)}${b.not || EDIT ? `<p class="dz-not"${K(x + '.not')}>${fmt(b.not)}</p>` : ''}</div></div>`; break;
      case 'yukselen': ic = `<div class="dz-yukselen">${sabit(3)}</div>`; break;
      case 'mozaik': ic = `<div class="dz-mozaik">${sabit(5)}</div>`; break;
      case 'akis': {
        const av = b.avatar || (o.find(it => it && it.src && !isVideo(it.src)) || {}).src;
        ic = `<div class="dz-akis"><header><span class="av">${av ? `<img src="${esc(media(av))}" alt="" loading="lazy">` : ''}</span><div><b${K(x + '.hesap')}>${esc(b.hesap || (EDIT ? 'hesap adı' : ''))}</b><small${K(x + '.hesapAlt')}>${esc(b.hesapAlt)}</small></div></header><div class="gr">${hepsi()}</div></div>`;
        break;
      }
      case 'reels': { const k = o.filter(it => it && it.src).length + (EDIT ? 1 : 0); ic = `<div class="dz-reels" style="--n:${Math.max(2, Math.min(4, k))}">${hepsi()}</div>`; break; }
      case 'serit': ic = `<div class="dz-serit" tabindex="0" aria-label="Yana kaydırılabilir görseller">${hepsi()}</div>`; break;
      case 'palet': {
        const r = (b.renkler || []).filter(c => renk(c.hex));
        const ac = hx => { const v = parseInt(hx.slice(1).padEnd(6, hx.slice(-1)), 16); return ((v >> 16 & 255) * 299 + (v >> 8 & 255) * 587 + (v & 255) * 114) / 1000 > 150; };
        ic = `<div class="dz-palet">${r.map((c, i) => `<div style="background:${c.hex};color:${ac(c.hex) ? '#101820' : '#f4f1ec'};flex:${[2.2, 1.4, 1, 1, .7, .6][i] || .6}"><b>${esc(c.ad)}</b><span>${esc(c.hex.toUpperCase())}</span></div>`).join('')}</div>`;
        break;
      }
      case 'yazili': ic = `<div class="dz-yazili${b.ters ? ' ters' : ''}">${yuva(0)}<div><h3${K(x + '.yaziBaslik')}>${fmt(b.yaziBaslik || (EDIT ? 'Başlık *yaz*' : ''))}</h3><p${K(x + '.yaziMetin')}>${fmt(b.yaziMetin || (EDIT ? 'Kısa bir açıklama yaz.' : ''))}</p></div></div>`; break;
      case 'telefon': ic = `<div class="dz-telefon" style="--sz:${rk(b.renk, 'var(--accent)')}">${sabit(3, i => `<div class="ph">${yuva(i)}</div>`)}</div>`; break;
      case 'cihaz': ic = `<div class="dz-cihaz"><div class="br"><div class="bar"><i></i><i></i><i></i><span${K(x + '.url')}>${esc(b.url || (EDIT ? 'site.com' : ''))}</span></div>${yuva(0)}</div><div class="ph">${yuva(1)}</div></div>`; break;
      case 'kapak': ic = `<div class="dz-kapak" style="--kz:${rk(b.renk, '#e9e2d6')}">${yuva(0)}</div>`; break;
      case 'kitap': {
        // Sayfası çevrilen kitap: "yayilim" = her görsel iki sayfaya yayılır, "tek" = her görsel bir sayfa
        const g = o.filter(it => it && it.src && !isVideo(it.src)).map(it => ({ s: media(it.src), a: it.alt || '' }));
        const mod = b.mod === 'tek' ? 'tek' : 'yayilim';
        const oran = /^\d+(\.\d+)?\/\d+(\.\d+)?$/.test(b.oran || '') ? b.oran : '';
        const boy = [50, 60, 70, 80, 90, 100].includes(+b.boyut) ? +b.boyut : 100;
        ic = `<div class="dz-kitap" style="--kz:${rk(b.renk, '#e9dfd0')};--kb:${boy}%" data-mod="${mod}" data-oran="${oran}" data-k="${esc(JSON.stringify(g))}">`
          + `<div class="kb" tabindex="0" role="group" aria-roledescription="kitap" aria-label="Kitap: sayfayı çevirmek için tıkla, kaydır ya da ok tuşlarını kullan"><div class="ky sol"></div><div class="ky sag"></div></div>`
          + `<div class="kn"><button type="button" data-d="-1" aria-label="Önceki sayfa">←</button><span class="ks" aria-live="polite"></span><button type="button" data-d="1" aria-label="Sonraki sayfa">→</button></div>`
          + (EDIT ? `<div class="dz-serit kitap-sr">${hepsi()}</div>` : '') + `</div>`;
        break;
      }
      case 'acilim': ic =`<div class="dz-acilim" style="--kz:${rk(b.renk, '#e9e2d6')}"><div class="kt">${sabit(2)}</div></div>`; break;
    }
    const bas = (b.baslik1 || b.baslik2) && !b.baslikGizli;
    const zoom = EDIT || ['video', 'reels', 'palet', 'logo', 'kitap'].includes(d) ? '' : ' zoom';
    return `<section class="block dz-b"${S}>${bas || EDIT ? h : ''}<div class="dz${zoom}" data-dz="${d}"${EDIT ? ` data-dzs="${x}"` : ''}>${ic}</div>${b.not && d !== 'kaydir' ? note : ''}</section>`;
  }

  function renderProject() {
    const list = visibleProjects();
    const kod = new URLSearchParams(location.search).get('p');
    const i = list.findIndex(p => p.kod === kod);
    const p = list[i];
    if (!p) {
      setMeta(`Proje bulunamadı | ${fullName()}`);
      document.body.innerHTML = `<div class="wrap">${navHTML()}<main id="icerik">${head('Projeler', 'Bu proje', 'bulunamadı.', 'Aradığınız proje kaldırılmış ya da adı değişmiş olabilir.')}
        <p style="text-align:center"><a class="btn dark" href="projeler.html">Tüm projeler →</a></p></main>${footHTML()}</div>`;
      return;
    }
    setMeta(`${p.baslik1} ${p.baslik2} | ${fullName()}`, p.ozet);
    const x = 'projeler.' + pIdx(p);
    const meta = (p.bilgiler || []).map((m, j) => (m.deger || EDIT) ? `<div${LI(j)}${EDIT ? ` data-link="${x}.bilgiler.${j}.link"` : ''}><dt${K(`${x}.bilgiler.${j}.etiket`)}>${esc(m.etiket)}</dt><dd>${m.link && !EDIT ? `<a href="${esc(url(m.link))}"${ext(m.link) ? ' target="_blank" rel="noopener"' : ''}>${esc(m.deger)}</a>` : `<span${K(`${x}.bilgiler.${j}.deger`)}>${esc(m.deger)}</span>`}</dd></div>` : '').join('');
    const prev = list[(i - 1 + list.length) % list.length], next = list[(i + 1) % list.length];
    const link = (q, cls, label) => `<a class="next card ${cls}" href="proje.html?p=${encodeURIComponent(q.kod)}"><span><small>${label}</small><b>${esc(q.baslik1)} ${esc(q.baslik2)}</b></span><span class="arrow">${cls === 'prev' ? '←' : '→'}</span></a>`;
    document.body.innerHTML = `<div class="wrap">${navHTML()}<main id="icerik">
      ${head(`Proje ${String(i + 1).padStart(2, '0')}`, p.baslik1, p.baslik2, p.aciklama, '<a class="back" href="projeler.html">← Tüm projeler</a>', x).replace('</section>', `${meta || EDIT ? `<dl class="meta"${L(x + '.bilgiler')}>${meta}</dl>` : ''}</section>`)}
      <div${EDIT ? ` data-sections="${x}.bolumler"` : ''}>${(p.bolumler || []).map((b, n) => sectionHTML(b, n + 1, `${x}.bolumler.${n}`)).join('')}</div>
      ${list.length > 1 ? `<nav class="pnav" aria-label="Diğer projeler">${list.length > 2 ? link(prev, 'prev', 'Önceki proje') : ''}${link(next, '', 'Sonraki proje')}</nav>` : ''}
      </main>${footHTML()}</div>${lightbox}`;
    if (list.length === 2) $('.pnav').style.gridTemplateColumns = '1fr';
    document.body.dataset.stil = STILLER.includes(p.stil) ? p.stil : 'klasik';
  }
  const STILLER = ['klasik', 'kagit', 'endustri', 'dergi', 'sade'];

  // ---------- Hakkımda ----------
  function renderAbout() {
    const H = D.hakkimda;
    setMeta(`Hakkımda | ${fullName()}`, `${fullName()} hakkında: eğitim, deneyim, hizmetler ve kullandığı araçlar.`);
    document.body.innerHTML = `<div class="wrap">${navHTML()}<main id="icerik">
      ${head('Hakkımda', H.baslik1, H.baslik2, '', '', 'hakkimda', '')}
      <div class="about-grid">
        <div class="about-text card"><p class="big"${K('hakkimda.giris')}>${fmt(H.giris)}</p><div${L('hakkimda.paragraflar')}>${(H.paragraflar || []).map((t, i) => `<p${LI(i)}${K('hakkimda.paragraflar.' + i)}>${fmt(t)}</p>`).join('')}</div></div>
        <dl class="facts card"${L('hakkimda.bilgiler')}>${(H.bilgiler || []).map((b, i) => `<div${LI(i)}><dt${K(`hakkimda.bilgiler.${i}.etiket`)}>${esc(b.etiket)}</dt><dd><span${K(`hakkimda.bilgiler.${i}.deger`)}>${esc(b.deger)}</span>${b.alt || EDIT ? `<small${K(`hakkimda.bilgiler.${i}.alt`)}>${esc(b.alt)}</small>` : ''}</dd></div>`).join('')}</dl>
      </div>
      <div class="sec-h"><p class="kicker">✦ Hizmetler</p><h2${K('hakkimda.hizmetBaslik')}>${fmt(H.hizmetBaslik)}</h2></div>
      <ul class="svc"${L('hizmetler')}>${D.hizmetler.map((s, i) => `<li class="card"${LI(i)}><h3><span class="num">${String(i + 1).padStart(2, '0')}</span><span${K(`hizmetler.${i}.ad`)}>${esc(s.ad)}</span></h3><p${K(`hizmetler.${i}.aciklama`)}>${fmt(s.aciklama)}</p></li>`).join('')}</ul>
      <div class="sec-h"><p class="kicker">✦ Araçlar</p><h2${K('hakkimda.aracBaslik')}>${fmt(H.aracBaslik)}</h2></div>
      <div class="tools"${L('hakkimda.araclar')}>${(H.araclar || []).map((t, i) => `<span${LI(i)}${K('hakkimda.araclar.' + i)}>${esc(t)}</span>`).join('')}</div>
      </main>${footHTML()}</div>`;
  }

  // ---------- İletişim ----------
  function renderContact() {
    const C = D.iletisim, g = D.genel;
    setMeta(`İletişim | ${fullName()}`, `${fullName()} ile iletişime geçin.`);
    document.body.innerHTML = `<div class="wrap">${navHTML()}<main id="icerik">
      ${head('İletişim', C.baslik1, C.baslik2, C.aciklama, '', 'iletisim')}
      <div class="contact-card card">
        <a class="mail" href="mailto:${esc(g.eposta)}"${K('genel.eposta')}>${esc(g.eposta)}</a>
        <div><button class="copy" type="button" data-copy="${esc(g.eposta)}">Adresi kopyala</button></div>
        ${g.musait ? `<div><span class="avail"${K('genel.musaitMetin')}>${esc(g.musaitMetin)}</span></div>` : ''}
      </div>
      <div class="cgrid"${L('iletisim.kartlar')}>${(C.kartlar || []).map((k, i) => {
        const p = `iletisim.kartlar.${i}`;
        const inner = `<small${K(p + '.etiket')}>${esc(k.etiket)}</small><b${K(p + '.baslik')}>${esc(k.baslik)}</b><p${K(p + '.metin')}>${fmt(k.metin)}</p>`;
        if (EDIT) return `<div class="card"${LI(i)} data-link="${p}.link">${inner}</div>`;
        return k.link ? `<a class="card" href="${esc(url(k.link))}"${/^https?:/i.test(k.link) ? ' target="_blank" rel="noopener"' : ''}>${inner}</a>` : `<div class="card">${inner}</div>`;
      }).join('')}</div>
      </main>${footHTML()}</div>`;
  }

  // ---------- Ortak davranışlar ----------
  function behaviours() {
    // tema düğmesi
    $$('.tema-btn').forEach(b => b.addEventListener('click', toggleTheme));

    // e-posta kopyala
    $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Kopyalandı ✓'; }
      catch (e) { b.textContent = b.dataset.copy; }
      setTimeout(() => { b.textContent = 'Adresi kopyala'; }, 1800);
    }));

    // yukarı çık
    if (page !== 'anasayfa') {
      const t = document.createElement('button');
      t.className = 'totop'; t.type = 'button'; t.setAttribute('aria-label', 'Sayfanın başına dön'); t.textContent = '↑';
      document.body.appendChild(t);
      t.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
      const on = () => t.classList.toggle('on', scrollY > 600);
      if (totopOn) removeEventListener('scroll', totopOn);
      totopOn = on;
      addEventListener('scroll', on, { passive: true }); on();
    }

    // kaydırınca beliren kartlar
    if ('IntersectionObserver' in window && page !== 'anasayfa' && !EDIT) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
      $$('.block, .pcard, .svc li, .cgrid > *, .about-grid > *, .contact-card, .pnav').forEach(el => {
        if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('reveal'); io.observe(el); }
      });
    }

    // görsel büyütme (oklarla gezinilebilir)
    const lb = $('#lightbox');
    if (lb) {
      $('.lb-nav.l', lb).addEventListener('click', e => { e.stopPropagation(); lbShow(lbIdx - 1); });
      $('.lb-nav.r', lb).addEventListener('click', e => { e.stopPropagation(); lbShow(lbIdx + 1); });
      lb.addEventListener('click', e => { if (!e.target.closest('.lb-nav')) lb.close(); });
      lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') lbShow(lbIdx - 1); if (e.key === 'ArrowRight') lbShow(lbIdx + 1); });
    }

    // belgeye bağlı dinleyiciler bir kez eklenir (panelde sayfa yeniden çizilse de çoğalmaz)
    if (!bhOnce) {
      bhOnce = true;
      document.addEventListener('click', e => {
        const t = e.target.closest('.zoom img'), lbx = $('#lightbox');
        if (!t || !lbx) return;
        lbList = $$('.zoom img'); lbShow(lbList.indexOf(t)); lbx.showModal();
      });
      // sahne şeridi okları
      document.addEventListener('click', e => {
        const b = e.target.closest('.hk-nav button');
        if (!b) return;
        const g = b.closest('section').querySelector('.g-hikaye');
        g.scrollBy({ left: +b.dataset.d * g.clientWidth * 0.8, behavior: 'smooth' });
      });
      // video ses düğmesi: tıklanan videonun sesi açılır, diğerleri susar
      document.addEventListener('click', e => {
        const b = e.target.closest('.ses'); if (!b) return;
        const v = b.parentElement.querySelector('video'); if (!v) return;
        const ac = v.muted;
        $$('.ses').forEach(x => { const w = x.parentElement.querySelector('video'); if (w && w !== v) w.muted = true; sesIsaret(x, false); });
        v.muted = !ac; if (ac) { v.play().catch(() => {}); }
        sesIsaret(b, ac);
      });
    }
    // sesi olmayan videolarda düğme gizlenir (tarayıcı söyleyebiliyorsa)
    $$('.ses').forEach(b => {
      const v = b.parentElement.querySelector('video'); if (!v) return;
      const bak = () => {
        let sesli = null;
        if ('mozHasAudio' in v) sesli = v.mozHasAudio;
        else if (v.audioTracks) sesli = v.audioTracks.length > 0;
        else if ('webkitAudioDecodedByteCount' in v) sesli = v.webkitAudioDecodedByteCount > 0;
        if (sesli === false) b.hidden = true;
      };
      const tu = () => { if (v.currentTime > 0.6) { v.removeEventListener('timeupdate', tu); bak(); } };
      v.addEventListener('timeupdate', tu);
    });

    // sayfası çevrilen kitaplar
    $$('.dz-kitap').forEach(kitapKur);

    // editoryal ana sayfa
    if ($('.wrap.ed')) edKur();

    // önizlemede bağlantılar panelin içinde kalsın
    if (parentWin) $$('a[target="_blank"]').forEach(a => a.removeAttribute('target'));
  }
  let bhOnce = false, totopOn = null, lbList = [], lbIdx = 0;

  // ---------- Editoryal ana sayfa davranışları ----------
  let edGen = 0;
  function edKur() {
    const gen = ++edGen;
    const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ince = matchMedia('(hover: hover) and (pointer: fine)').matches;
    // seçili işler: oklar
    const ray = $('.ed-ray');
    $$('.ed-ok button').forEach(b => { b.onclick = () => ray && ray.scrollBy({ left: +b.dataset.d * ray.clientWidth * 0.8, behavior: az ? 'auto' : 'smooth' }); });
    // imleci izleyen pembe ışık ve "işler" üstünde dönen proje kapakları
    const isik = $('.ed-isik'), oz = $('.ed-onizle'), kel = $('.ed-is') || $('.ed-is-ed');
    if (!ince) { if (isik) isik.hidden = true; return; }
    let mx = innerWidth / 2, my = innerHeight / 3, ix = mx, iy = my, ox = mx, oy = my, acik = false, sira = 0, sonDegis = 0;
    const imgs = oz ? [...oz.children] : [];
    const goster = i => imgs.forEach((im, k) => { im.classList.toggle('on', k === i); im.classList.toggle('once', k === (i - 1 + imgs.length) % imgs.length && imgs.length > 1); });
    if (imgs.length) goster(0);
    const ac = v => { acik = v; if (oz) oz.classList.toggle('acik', v); if (kel) kel.classList.toggle('on', v); if (v) sonDegis = 0; };
    document.onpointermove = e => { mx = e.clientX; my = e.clientY; if (isik) isik.classList.add('var'); };
    if (kel && oz) {
      kel.onpointerenter = () => ac(true);
      kel.onpointerleave = () => ac(false);
      kel.onfocus = () => { const r = kel.getBoundingClientRect(); mx = r.left + r.width / 2; my = r.top - 40; ox = mx; oy = my; ac(true); };
      kel.onblur = () => ac(false);
      // sayfa kaydırılınca kelime imlecin altından kayar ama pointerleave gelmez; kartı kapat
      addEventListener('scroll', () => { if (gen === edGen && acik && document.activeElement !== kel && !kel.matches(':hover')) ac(false); }, { passive: true });
    }
    const kare = t => {
      if (gen !== edGen) return;
      const k = az ? 1 : 0.12;
      ix += (mx - ix) * k; iy += (my - iy) * k;
      if (isik) isik.style.transform = `translate(${ix}px, ${iy}px)`;      if (oz) {
        ox += (mx - ox) * (az ? 1 : 0.18); oy += (my - oy) * (az ? 1 : 0.18);
        oz.style.transform = `translate(${ox + 28}px, ${oy - 150}px)`;
        if (acik && imgs.length > 1 && t - sonDegis > (az ? 1400 : 650)) { if (sonDegis) { sira = (sira + 1) % imgs.length; goster(sira); } sonDegis = t; }
      }
      requestAnimationFrame(kare);
    };
    requestAnimationFrame(kare);
  }

  // ---------- Sayfası çevrilen kitap ----------
  function kitapKur(el) {
    let g = []; try { g = JSON.parse(el.dataset.k || '[]'); } catch (e) {}
    const kb = $('.kb', el), sol = $('.ky.sol', kb), sag = $('.ky.sag', kb), ks = $('.ks', el), [geriB, ileriB] = $$('.kn button', el);
    if (!g.length) { kb.classList.add('bos'); ks.textContent = EDIT ? 'Aşağıdan sayfa ekle' : ''; geriB.disabled = ileriB.disabled = true; return; }
    const yay = el.dataset.mod !== 'tek';
    // her açılım: sol ve sağ sayfa ({s, p: görselin hangi yarısı} ya da boş)
    const ac = [];
    if (yay) g.forEach(x => ac.push({ L: { s: x.s, a: x.a, p: '0% 50%' }, R: { s: x.s, a: '', p: '100% 50%' } }));
    else { ac.push({ L: null, R: g[0] }); for (let i = 1; i < g.length; i += 2) ac.push({ L: g[i], R: g[i + 1] || null }); }
    // sayfa oranı: ayardan ya da ilk görselden
    const or = v => kb.style.setProperty('--or', v);
    if (el.dataset.oran) { const [a, b] = el.dataset.oran.split('/'); or(+a / +b); }
    else { or(yay ? 1200 / 1792 : 3 / 4); const im = new Image(); im.onload = () => or((yay ? im.naturalWidth / 2 : im.naturalWidth) / im.naturalHeight); im.src = g[0].s; }
    const sayfa = (x, kap) => {
      kap.replaceChildren();
      if (!x) { kap.classList.add('yok'); return; }
      kap.classList.remove('yok');
      const im = document.createElement('img'); im.src = x.s; im.alt = x.a || ''; if (x.p) im.style.objectPosition = x.p; im.draggable = false; kap.append(im);
    };
    let i = +(el.dataset.i || 0), mesgul = false;
    if (i >= ac.length) i = ac.length - 1;
    const yaz = () => {
      sayfa(ac[i].L, sol); sayfa(ac[i].R, sag);
      kb.classList.toggle('tekyan', !ac[i].L || !ac[i].R);
      ks.textContent = `${i + 1} / ${ac.length}`; geriB.disabled = i === 0; ileriB.disabled = i === ac.length - 1;
      el.dataset.i = i;
      [ac[i + 1], ac[i - 1]].forEach(a => a && [a.L, a.R].forEach(x => { if (x) new Image().src = x.s; }));
    };
    const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cevir = d => {
      const j = i + d; if (mesgul || j < 0 || j >= ac.length) return;
      if (az) { i = j; yaz(); return; }
      mesgul = true;
      const yap = document.createElement('div'); yap.className = 'kl ' + (d > 0 ? 'ileri' : 'geri');
      const on = document.createElement('div'), arka = document.createElement('div'); on.className = 'on'; arka.className = 'arka';
      yap.append(on, arka);
      if (d > 0) { sayfa(ac[i].R, on); sayfa(ac[j].L, arka); sayfa(ac[j].R, sag); }
      else { sayfa(ac[i].L, on); sayfa(ac[j].R, arka); sayfa(ac[j].L, sol); }
      kb.append(yap);
      requestAnimationFrame(() => requestAnimationFrame(() => yap.classList.add('dondu')));
      let bitti = false;
      const son = () => { if (bitti) return; bitti = true; i = j; yaz(); yap.remove(); mesgul = false; };
      yap.addEventListener('transitionend', son); setTimeout(son, 1100);
    };
    geriB.onclick = e => { e.stopPropagation(); cevir(-1); };
    ileriB.onclick = e => { e.stopPropagation(); cevir(1); };
    kb.onkeydown = e => { if (e.key === 'ArrowRight') { e.preventDefault(); cevir(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); cevir(-1); } };
    let x0 = null;
    kb.onpointerdown = e => { x0 = e.clientX; };
    kb.onpointerup = e => {
      if (x0 == null) return; const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { cevir(dx < 0 ? 1 : -1); return; }
      const r = kb.getBoundingClientRect(); cevir(e.clientX > r.left + r.width / 2 ? 1 : -1);
    };
    yaz();
  }
  const sesIsaret = (b, acik) => { b.classList.toggle('acik', acik); b.setAttribute('aria-pressed', acik ? 'true' : 'false'); b.setAttribute('aria-label', acik ? 'Sesi kapat' : 'Sesi aç'); };
  function lbShow(i) {
    const img = $('#lightbox img'); if (!img || !lbList.length) return;
    lbIdx = (i + lbList.length) % lbList.length; const t = lbList[lbIdx]; img.src = t.currentSrc || t.src; img.alt = t.alt;
  }

  // ---------- Tasarım ayarları (panelden) ----------
  const FONTS = { 'Instrument Serif': 'Instrument+Serif', 'Playfair Display': 'Playfair+Display', 'Fraunces': 'Fraunces', 'Cormorant Garamond': 'Cormorant+Garamond', 'DM Serif Display': 'DM+Serif+Display' };
  const num = (x, d) => (x === '' || x == null || isNaN(+x) ? d : +x);
  const YERLER = ['baslik', 'aciklama', 'butonlar', 'rozet', 'isim', 'kartlar', 'pembe', 'sol', 'sag', 'altSol', 'altSag', 'navMarka', 'navMenu', 'navButon', 'edEtiket', 'edBaslik', 'edAciklama', 'edButonlar', 'edAltSol', 'edAltSag', 'edSerit'];
  const IC_YERLER = ['geri', 'ust', 'baslik', 'aciklama', 'bilgi', 'filtre', 'pembe'];
  // her iç sayfanın ve her projenin konumları ayrı saklanır
  const SAYFA_KODU = page === 'proje' ? 'proje-' + (new URLSearchParams(location.search).get('p') || '') : page;
  // sayfanın iç genişliği (kaydırma çubuğu hariç, kenar boşlukları düşülmüş)
  let fwMax = 1280;
  const fitFw = max => { if (max) fwMax = max; root.style.setProperty('--fw', Math.min(document.documentElement.clientWidth, fwMax) - 80 + 'px'); };
  // İç sayfalardaki pembe ışık, başlığın tam ortasına oturur (başlığın üstünde geri bağlantısı ya da bilgi kutuları olsa da)
  // Yatayda da yazının kendisine göre ortalanır (başlık sola yaslıysa ışık da solda, yazının arkasında durur)
  const glowOrtala = () => {
    const ph = $('.page-head'), t = ph && $('h1', ph); if (!t) return;
    // açılış animasyonundaki kaymalardan etkilenmesin diye yerleşim (offset) değerleri kullanılır
    let x = 0, y = 0, el = t;
    while (el && el !== ph) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    if (el !== ph) { const pr = ph.getBoundingClientRect(), tr = t.getBoundingClientRect(); x = tr.left - pr.left; y = tr.top - pr.top; }
    const rg = document.createRange(); rg.selectNodeContents(t);
    const tr = t.getBoundingClientRect(), rr = rg.getBoundingClientRect(), sc = tr.width / (t.offsetWidth || 1) || 1;
    const w = Math.min(t.offsetWidth, rr.width / sc), al = getComputedStyle(t).textAlign;
    const cx = al === 'center' ? t.offsetWidth / 2 : al === 'right' || al === 'end' ? t.offsetWidth - w / 2 : w / 2;
    const cy = rr.height ? (rr.top - tr.top + rr.height / 2) / sc : t.offsetHeight / 2;
    ph.style.setProperty('--gly', Math.round(y + cy) + 'px');
    ph.style.setProperty('--glx', Math.round(x + cx) + 'px');
  };
  addEventListener('resize', () => { fitFw(); glowOrtala(); anaSigdir(); });
  function applyDesign(v) {
    const s = root.style;
    if (v.vurgu) s.setProperty('--accent', v.vurgu);
    s.setProperty('--r', num(v.koseler, 22) + 'px');
    s.setProperty('--gk', num(v.golge, 100) / 100);
    s.setProperty('--hs', num(v.baslikBoyut, 100) / 100);
    s.setProperty('--w', num(v.sayfaGenisligi, 1280) + 'px');
    s.setProperty('--name', num(v.isimBoyut, 76) + 'px');
    s.setProperty('--rozet', num(v.rozetBoyut, 110) + 'px');
    root.dataset.zemin = v.zemin === 'kareli' ? 'sis' : (v.zemin || 'sade');
    if (v.zemin === 'kareli') root.dataset.kare = '1'; else delete root.dataset.kare;
    s.setProperty('--zg', num(v.zeminYogunluk, 100) / 100);
    // Ana sayfa parçalarının konumu: gorunum.yer.<parça> = {x, y}; eski tek tek alanlar yedek olarak okunur
    const yer = v.yer || {};
    const eski = { isim: [0, v.isimKonum], kartlar: [0, v.kartKonum], pembe: [0, v.pembeKonum], sol: [v.solKartX, v.solKartY], sag: [v.sagKartX, v.sagKartY] };
    // Yatay kaydırma sayfa genişliğine orantılıdır: x, kaydedildiği andaki iç genişliğe (w) bölünüp
    // o anki iç genişlikle (--fw) çarpılır. Böylece her ekranda aynı oranda yerleşir. w yoksa 1520 sayılır.
    fitFw(num(v.sayfaGenisligi, 1280));
    // Orantı, parçanın sayfa içinde kayabileceği boş alana göredir (iç genişlik − parçanın eni):
    // sağ kenara dayanan bir kart her ekranda sağ kenara dayalı kalır.
    const EN = { sol: 210, sag: 210, rozet: 110 }; // eski kayıtlarda parçanın eni bilinmiyorsa
    const yatay = (x, w, e, k) => {
      x = num(x, 0); if (!x) return '0px';
      const en = num(e, EN[k] || 0), bos = Math.max(num(w, 1520) - en, 1);
      return `calc((var(--fw) - ${en}px) * ${(x / bos).toFixed(5)})`;
    };
    YERLER.forEach(k => {
      const p = yer[k] || {}, e = eski[k] || [];
      s.setProperty(`--${k}-x`, yatay(num(p.x, num(e[0], 0)), p.w, p.e, k));
      s.setProperty(`--${k}-y`, num(p.y, num(e[1], 0)) + 'px');
      if (p.gen) s.setProperty(`--${k}-gen`, num(p.gen, 210) + 'px'); else s.removeProperty(`--${k}-gen`);
    });
    // İç sayfa başlık parçaları: gorunum.sayfaYer.<sayfa>.<parça> = {x, y, w}
    const sy = ((v.sayfaYer || {})[SAYFA_KODU]) || {};
    IC_YERLER.forEach(k => {
      const p = sy[k] || {};
      s.setProperty(`--s-${k}-x`, yatay(p.x, p.w, p.e, k));
      s.setProperty(`--s-${k}-y`, num(p.y, 0) + 'px');
    });
    // Pembe ışık: genel ayar + istenirse sayfaya özel ayar; sayfa bazında gizlenebilir
    const isk = { ...(v.isik || {}), ...(((v.sayfaIsik || {})[SAYFA_KODU]) || {}) };
    s.setProperty('--gb', num(isk.boy, 100) / 100);
    s.setProperty('--gy', num(isk.yog, 55) / 100);
    s.setProperty('--gyum', num(isk.yum, 0) + 'px');
    if (renk(isk.renk)) s.setProperty('--gr', isk.renk); else s.removeProperty('--gr');
    if ((v.isikGizli || {})[SAYFA_KODU]) root.dataset.isikYok = '1'; else delete root.dataset.isikYok;
    s.setProperty('--glowic', v.isikIc === false ? 'none' : 'block');
    // butonlar: renk, yazı rengi, köşe ve üstüne gelince efekt
    const bt = v.buton || {};
    if (renk(bt.renk)) s.setProperty('--btn', bt.renk); else s.removeProperty('--btn');
    if (renk(bt.yazi)) s.setProperty('--btn-ink', bt.yazi); else s.removeProperty('--btn-ink');
    if (bt.kose != null && bt.kose !== '') s.setProperty('--btn-r', num(bt.kose, 40) + 'px'); else s.removeProperty('--btn-r');
    root.dataset.btnEfekt = bt.efekt || 'kalk';
    // genel efektler
    const ef = v.efekt || {};
    if (ef.imlec === false) root.dataset.imlecYok = '1'; else delete root.dataset.imlecYok;
    if (ef.giris === false) root.dataset.girisYok = '1'; else delete root.dataset.girisYok;
    const hiz = num(ef.seritHiz, 100);
    s.setProperty('--serit-sure', hiz > 0 ? (46 * 100 / hiz).toFixed(1) + 's' : '46s');
    s.setProperty('--serit-oyna', hiz > 0 ? 'running' : 'paused');
    const f = v.yaziTipi && FONTS[v.yaziTipi];
    if (f && v.yaziTipi !== 'Instrument Serif') {
      const href = `https://fonts.googleapis.com/css2?family=${f}:ital@0;1&display=swap`;
      if (!$(`link[href="${href}"]`)) {
        const l = document.createElement('link');
        l.rel = 'stylesheet'; l.href = href;
        document.head.appendChild(l);
      }
      s.setProperty('--serif', `"${v.yaziTipi}",Georgia,serif`);
    } else s.removeProperty('--serif');
  }

  window.__zaDesign = v => applyDesign(v || {}); // panel önizlemesi için

  // ---------- Başlat ----------
  async function load() {
    if (parentWin) return JSON.parse(JSON.stringify(parentWin.__ZA_DRAFT__));
    const r = await fetch('data/site.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('site.json okunamadı');
    return r.json();
  }

  function boot(first) {
    const v = D.gorunum = D.gorunum || {};
    applyDesign(v);
    if (first && !storedTheme() && (v.tema === 'acik' || v.tema === 'koyu')) applyTheme(v.tema);
    const y = scrollY;
    ({ anasayfa: renderHome, projeler: renderProjects, proje: renderProject, hakkimda: renderAbout, iletisim: renderContact }[page] || renderHome)();
    behaviours();
    fitFw(); // içerik gelince kaydırma çubuğu çıkmış olabilir
    anaSigdir();
    glowOrtala(); if (document.fonts) document.fonts.ready.then(glowOrtala);
    // başlığın açılış animasyonu bitince son yerine göre bir kez daha ortala
    const phEl = $('.page-head'); if (phEl) { phEl.addEventListener('animationend', glowOrtala); setTimeout(glowOrtala, 1600); }
    document.body.classList.add('ready');
    if (!first) scrollTo(0, y);
    if (EDIT) {
      window.__ZA = { D, page, parent: parentWin, sayfaKodu: page === 'anasayfa' ? '' : SAYFA_KODU };
      if (window.__zaEditInit) window.__zaEditInit();
      else {
        const s = document.createElement('script');
        s.src = 'edit.js?v=' + Date.now();
        document.head.appendChild(s);
      }
    }
  }
  // Panel bir şeyi değiştirince sayfa baştan yüklenmez; taslaktan yeniden çizilir (kaydırma yeri korunur)
  if (EDIT) window.__zaRender = () => {
    if (!D) return;
    try { D = JSON.parse(JSON.stringify(parentWin.__ZA_DRAFT__)); } catch (e) { return; }
    if (window.__zaEditAbort) window.__zaEditAbort.abort();
    boot(false);
  };

  load().then(data => {
    D = data;
    boot(true);
  }).catch(err => {
    document.body.innerHTML = '<p style="padding:40px;font-family:sans-serif">Sayfa yüklenemedi. Lütfen yenileyin.</p>';
    console.error(err);
  });
})();
