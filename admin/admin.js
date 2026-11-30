/* Zümra Ataçer — yönetim paneli
   data/site.json dosyasını düzenler, yeni görselleri/videoları hazırlar ve
   "Yayınla" ile hepsini tek seferde GitHub deposuna kaydeder. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(c => c != null && el.append(c.nodeType ? c : document.createTextNode(c)));
    return el;
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); };
  const slug = s => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'dosya';
  const isVideo = p => /\.(mp4|webm|mov)$/i.test(p || '');

  // ---------- Durum ----------
  let data, baseline;
  const pending = {};                 // yol -> Blob (henüz GitHub'a gitmemiş dosyalar)
  window.__ZA_MEDIA__ = {};           // yol -> önizleme adresi
  const mediaURL = p => window.__ZA_MEDIA__[p] || (p ? '../' + p : '');

  // ---------- Alan tanımları ----------
  const TUR = [
    ['gonderi', 'Gönderi ızgarası (4:5, 3 sütun)'],
    ['kare', 'Kare ızgara (Büyük = 2×2)'],
    ['logo', 'Logo + görsel (2 sütun, Logo kutusu işaretli olan ortalanır)'],
    ['logo-varyasyon', 'Logo varyasyonları (ilki büyük; Koyu = siyah zemin)'],
    ['video', 'Video (dikey reels; Büyük = yatay, tam genişlik)'],
    ['kitap', 'Görsel seçkisi (kâğıt zemin, Büyük = 2×2)'],
    ['sahne', 'Büyük sahne (tek görsel + açıklama, kâğıt zemin)'],
    ['hikaye', 'Sahne şeridi (yana kayan, numaralı, kâğıt zemin)'],
    ['foto', 'Fotoğraf ızgarası (Büyük = geniş)'],
    ['web', 'Web sitesi (1. öğe masaüstü, 2. öğe telefon ekranı)'],
    ['sunum', 'Sunum sayfaları (Behance gibi: tam genişlik, kırpmadan alt alta)']
  ];
  const OGE = [
    { k: 'src', l: 'Görsel / video', t: 'media' },
    { k: 'alt', l: 'Açıklama (görme engelliler ve Google için)', t: 'text' },
    { k: 'kapak', l: 'Video kapağı (isteğe bağlı)', t: 'media', show: o => isVideo(o.src), accept: 'image/*' },
    { k: 'buyuk', l: 'Büyük göster', t: 'bool' },
    { k: 'koyu', l: 'Koyu zemin', t: 'bool' },
    { k: 'logo', l: 'Logo kutusu (beyaz zeminde ortala)', t: 'bool' }
  ];
  const BOLUM = [
    { row: [{ k: 'tur', l: 'Düzen', t: 'select', opts: TUR }, { k: 'sutun', l: 'Sütun sayısı', t: 'select', opts: [['', 'Otomatik'], ['2', '2 sütun'], ['3', '3 sütun'], ['4', '4 sütun'], ['5', '5 sütun']] }] },
    { row: [{ k: 'baslik1', l: 'Başlık', t: 'text' }, { k: 'baslik2', l: 'Başlığın italik kısmı', t: 'text' }] },
    { k: 'url', l: 'Tarayıcı çubuğunda yazacak adres', t: 'text', show: b => b.tur === 'web' },
    { k: 'not', l: 'Alt not (isteğe bağlı)', t: 'text' },
    { k: 'ogeler', l: 'Görseller ve videolar', t: 'list', bulk: true, title: o => o.alt || o.src || 'Yeni öğe', thumb: o => o.kapak || o.src,
      yeni: () => ({ src: '', alt: '', kapak: '', buyuk: false, koyu: false, logo: false }), fields: OGE }
  ];
  const PROJE = [
    { row: [{ k: 'baslik1', l: 'Proje adı', t: 'text' }, { k: 'baslik2', l: 'Adın italik kısmı', t: 'text' }] },
    { k: 'stil', l: 'Sayfa stili', t: 'select', opts: [['klasik', 'Klasik: beyaz kartlar, yumuşak geçiş'], ['kagit', 'Masal kâğıdı: sıcak kâğıt zemin, süzülen görseller'], ['endustri', 'Endüstriyel: koyu bloklar, keskin köşeler, yandan kayan girişler'], ['dergi', 'Dergi: kartsız, çizgili başlıklar, büyüyerek beliren görseller'], ['sade', 'Sade: bol boşluk, yalnızca görseller, hafif soluklaşma']], hint: 'Her stilin kendi renkleri ve kaydırınca oynayan animasyonları var. Seçince önizleme hemen değişir.' },
    { k: 'gizli', l: 'Sitede gizle (hazır olana kadar taslak olarak kalsın)', t: 'bool' },
    { k: 'kapak', l: 'Kapak görseli (Projeler sayfasındaki kart)', t: 'media', accept: 'image/*' },
    { k: 'ozet', l: 'Kart metni (kısa)', t: 'area' },
    { k: 'kategoriler', l: 'Kategoriler (filtrede görünür)', t: 'cats' },
    { k: 'aciklama', l: 'Proje sayfasındaki açıklama', t: 'area' },
    { adv: 'Etiketler, bilgi kutuları ve gelişmiş ayarlar', fields: [
      { k: 'etiketler', l: 'Etiketler', t: 'strs' },
      { k: 'bilgiler', l: 'Bilgi kutuları (Müşteri, Yaptıklarım, Canlı site…)', t: 'list', title: m => `${m.etiket}: ${m.deger}`,
        yeni: () => ({ etiket: '', deger: '', link: '' }),
        fields: [{ row: [{ k: 'etiket', l: 'Etiket', t: 'text' }, { k: 'deger', l: 'Değer', t: 'text' }] }, { k: 'link', l: 'Bağlantı (isteğe bağlı)', t: 'text' }] },
      { k: 'kod', l: 'Adres kodu', t: 'text', hint: p => `Sayfa adresi: proje.html?p=${p.kod || '…'} — Türkçe karakter ve boşluk kullanma.`, clean: slug },
      { k: 'kapakKonum', l: 'Kapak kırpma noktası', t: 'text', hint: 'Örn. "center top" ya da "0 0". Boş bırakırsan ortalanır.' }
    ] },
    { k: 'bolumler', l: 'Bölümler', t: 'list', title: b => `${b.baslik1} ${b.baslik2}`.trim() || 'Yeni bölüm', sub: b => (TUR.find(t => t[0] === b.tur) || [, ''])[1].split(' (')[0] + ` · ${(b.ogeler || []).length} öğe`,
      yeni: () => ({ tur: 'gonderi', baslik1: 'Yeni', baslik2: 'bölüm', url: '', not: '', ogeler: [] }), fields: BOLUM }
  ];

  const SECTIONS = [
    { id: 'genel', l: 'Genel bilgiler', pv: 'index.html', intro: 'Adın, unvanın ve iletişim adreslerin. Sitenin her yerinde kullanılır.', fields: [
      { row: [{ k: 'genel.ad', l: 'Ad', t: 'text' }, { k: 'genel.soyad', l: 'Soyad', t: 'text' }] },
      { row: [{ k: 'genel.unvan', l: 'Unvan', t: 'text' }, { k: 'genel.konum', l: 'Şehir', t: 'text' }] },
      { k: 'genel.eposta', l: 'E-posta', t: 'text' },
      { k: 'genel.musait', l: '"Yeni projelere açığım" yazısını göster', t: 'bool' },
      { k: 'genel.musaitMetin', l: 'Müsaitlik yazısı', t: 'text' },
      { k: 'genel.ctaMetin', l: 'Sağ üstteki buton yazısı', t: 'text' },
      { group: 'Üst menü yazıları', fields: [
        { row: [{ k: 'menu.anasayfa', l: '1. düğme', t: 'text' }, { k: 'menu.projeler', l: '2. düğme', t: 'text' }] },
        { row: [{ k: 'menu.hakkimda', l: '3. düğme', t: 'text' }, { k: 'menu.iletisim', l: '4. düğme', t: 'text' }] },
        { row: [{ k: 'menu.gizle.projeler', l: '2. düğmeyi gizle', t: 'bool' }, { k: 'menu.gizle.hakkimda', l: '3. düğmeyi gizle', t: 'bool' }] },
        { row: [{ k: 'menu.gizle.iletisim', l: '4. düğmeyi gizle', t: 'bool' }, { k: 'menu.gizle.anasayfa', l: '1. düğmeyi gizle', t: 'bool' }] },
        { k: 'menu.ekstra', l: 'Eklenen menü düğmeleri (sona eklenir)', t: 'list', title: m => m.ad || 'Yeni düğme', sub: m => m.link || 'bağlantı yok',
          yeni: () => ({ ad: 'Yeni düğme', link: '' }),
          fields: [{ row: [{ k: 'ad', l: 'Düğme yazısı', t: 'text' }, { k: 'link', l: 'Bağlantı', t: 'text', hint: 'Örnek: proje.html?p=ozupak · https://behance.net/… (dış bağlantı yeni sekmede açılır)' }] }] }
      ] },
      { row: [{ k: 'genel.instagram', l: 'Instagram adresi', t: 'text' }, { k: 'genel.instagramAd', l: 'Instagram kullanıcı adı', t: 'text' }] },
      { row: [{ k: 'genel.behance', l: 'Behance adresi', t: 'text' }, { k: 'genel.behanceAd', l: 'Behance görünen ad', t: 'text' }] },
      { k: 'genel.yil', l: 'Telif yılı (alt bilgide)', t: 'text' }
    ] },
    { id: 'anasayfa', l: 'Ana sayfa', pv: 'index.html', intro: 'Yazılarda *yıldız* arasına aldığın kelimeler italik görünür.', fields: [
      { row: [{ k: 'anasayfa.baslik1', l: 'Büyük başlık', t: 'text' }, { k: 'anasayfa.baslik2', l: 'Başlığın italik satırı', t: 'text' }] },
      { k: 'anasayfa.aciklama', l: 'Başlık altı yazı', t: 'area' },
      { row: [{ k: 'anasayfa.buton1', l: 'Pembe buton', t: 'text' }, { k: 'anasayfa.buton2', l: 'İkinci buton (boş = gizli)', t: 'text' }] },
      { k: 'anasayfa.rozet', l: 'Dönen yuvarlak yazı', t: 'text', hint: 'Sonuna bir boşluk bırak ki baş ve son birleşmesin.' },
      { group: 'Sol kart', fields: [{ k: 'anasayfa.solKart.baslik', l: 'Başlık', t: 'text' }, { k: 'anasayfa.solKart.metin', l: 'Metin', t: 'text' }] },
      { group: 'Sağ kart', fields: [{ k: 'anasayfa.sagKart.etiketler', l: 'Etiketler', t: 'strs' }, { k: 'anasayfa.sagKart.baslik', l: 'Başlık', t: 'text' }, { k: 'anasayfa.sagKart.metin', l: 'Metin', t: 'text' }] },
      { row: [{ k: 'anasayfa.sagAlt1', l: 'Sağ alt yazı (1. satır)', t: 'text' }, { k: 'anasayfa.sagAlt2', l: 'Sağ alt yazı (2. satır)', t: 'text' }] }
    ] },
    { id: 'hizmetler', l: 'Hizmetler', pv: 'index.html', intro: 'Ana sayfada isminin etrafında dönen kartlar ve Hakkımda sayfasındaki hizmet listesi.', fields: [
      { k: 'hizmetler', l: 'Hizmetler', t: 'list', title: s => s.ad, yeni: () => ({ ad: 'Yeni hizmet', aciklama: '' }),
        fields: [{ k: 'ad', l: 'Hizmet', t: 'text' }, { k: 'aciklama', l: 'Kısa açıklama', t: 'text' }] }
    ] },
    { id: 'projeler', l: 'Projeler', pv: 'projeler.html', intro: 'Projeleri ekle, sırala, gizle. Her proje kendi sayfasına sahip olur; bölümlere görsel ve video ekleyebilirsin.', fields: [
      { group: 'Projeler sayfasının başı', fields: [{ row: [{ k: 'projelerSayfasi.baslik1', l: 'Başlık', t: 'text' }, { k: 'projelerSayfasi.baslik2', l: 'İtalik kısım', t: 'text' }] }, { k: 'projelerSayfasi.aciklama', l: 'Açıklama', t: 'area' }] },
      { k: 'projeler', l: 'Projeler', t: 'list', project: true, title: p => `${p.baslik1} ${p.baslik2}`, badge: p => p.gizli ? 'gizli' : '', thumb: p => p.kapak,
        yeni: () => ({ kod: 'yeni-proje-' + Date.now().toString(36).slice(-4), gizli: true, baslik1: 'Yeni', baslik2: 'proje', kapak: '', kapakKonum: '', ozet: '', kategoriler: [], etiketler: [], aciklama: '', bilgiler: [{ etiket: 'Müşteri', deger: '', link: '' }, { etiket: 'Yaptıklarım', deger: '', link: '' }], bolumler: [] }),
        fields: PROJE }
    ] },
    { id: 'kategoriler', l: 'Kategoriler', pv: 'projeler.html', intro: 'Projeler sayfasındaki filtre düğmeleri. Hiçbir projede kullanılmayan kategori sitede görünmez.', fields: [
      { k: 'kategoriler', l: 'Kategoriler', t: 'list', title: k => k.ad, yeni: () => ({ kod: 'kategori-' + Date.now().toString(36).slice(-3), ad: 'Yeni kategori' }),
        fields: [{ row: [{ k: 'ad', l: 'Görünen ad', t: 'text' }, { k: 'kod', l: 'Kod', t: 'text', clean: slug }] }] }
    ] },
    { id: 'hakkimda', l: 'Hakkımda', pv: 'hakkimda.html', fields: [
      { row: [{ k: 'hakkimda.baslik1', l: 'Başlık', t: 'text' }, { k: 'hakkimda.baslik2', l: 'İtalik kısım', t: 'text' }] },
      { k: 'hakkimda.giris', l: 'Büyük giriş cümlesi', t: 'area', hint: '*yıldız* arası italik olur.' },
      { k: 'hakkimda.paragraflar', l: 'Paragraflar', t: 'strs', area: true },
      { k: 'hakkimda.bilgiler', l: 'Sağdaki bilgi kartı', t: 'list', title: b => `${b.etiket}: ${b.deger}`, yeni: () => ({ etiket: '', deger: '', alt: '' }),
        fields: [{ row: [{ k: 'etiket', l: 'Etiket', t: 'text' }, { k: 'deger', l: 'Değer', t: 'text' }] }, { k: 'alt', l: 'Alt satır', t: 'text' }] },
      { row: [{ k: 'hakkimda.hizmetBaslik', l: 'Hizmetler başlığı', t: 'text' }, { k: 'hakkimda.aracBaslik', l: 'Araçlar başlığı', t: 'text' }] },
      { k: 'hakkimda.araclar', l: 'Kullandığın araçlar', t: 'strs' }
    ] },
    { id: 'iletisim', l: 'İletişim', pv: 'iletisim.html', fields: [
      { row: [{ k: 'iletisim.baslik1', l: 'Başlık', t: 'text' }, { k: 'iletisim.baslik2', l: 'İtalik kısım', t: 'text' }] },
      { k: 'iletisim.aciklama', l: 'Açıklama', t: 'area' },
      { k: 'iletisim.kartlar', l: 'İletişim kartları', t: 'list', title: k => `${k.etiket}: ${k.baslik}`, yeni: () => ({ etiket: '', baslik: '', metin: '', link: '' }),
        fields: [{ row: [{ k: 'etiket', l: 'Küçük üst yazı', t: 'text' }, { k: 'baslik', l: 'Büyük yazı', t: 'text' }] }, { k: 'metin', l: 'Alt metin', t: 'text' }, { k: 'link', l: 'Bağlantı (mailto:, https://… ya da boş)', t: 'text' }] }
    ] },
    { id: 'tasarim', l: 'Tasarım', pv: 'index.html', design: true, intro: 'Kaydırıcıları oynattıkça sağdaki önizleme anında değişir. Beğenmezsen "Sıfırla" ile ilk hâline dön.', fields: [
      { group: 'Renk ve tema', fields: [
        { k: 'gorunum.vurgu', l: 'Vurgu rengi', t: 'color', hint: 'Butonlar, numaralar ve küçük süsler bu rengi kullanır.' },
        { k: 'gorunum.zemin', l: 'Arka plan', t: 'select', opts: [['sade', 'Sade (düz renk)'], ['sis', 'Pembe sis ve ince doku'], ['kareli', 'Pembe sis ve soluk kareli defter']], hint: 'Pembe sis köşelerde çok soluk bir renk geçişi ve fark edilmeyecek kadar ince bir gren ekler. Kareli seçenek bunun altına defter gibi çok silik kareler koyar. Renk, vurgu renginden gelir.' },
        { k: 'gorunum.zeminYogunluk', l: 'Arka planın belirginliği', t: 'range', min: 20, max: 200, step: 5, unit: '%', def: 100, hint: 'Sis ve karelerin ne kadar belli olacağı. "Sade" seçiliyken etkisizdir.' },
        { k: 'gorunum.tema', l: 'Varsayılan tema', t: 'select', opts: [['sistem', 'Ziyaretçinin cihazına göre'], ['acik', 'Her zaman açık'], ['koyu', 'Her zaman koyu']] }
      ] },
      { group: 'Yazı', fields: [
        { k: 'gorunum.yaziTipi', l: 'Başlık yazı tipi', t: 'select', opts: [['Instrument Serif', 'Instrument Serif (şu anki)'], ['Playfair Display', 'Playfair Display'], ['Fraunces', 'Fraunces'], ['Cormorant Garamond', 'Cormorant Garamond'], ['DM Serif Display', 'DM Serif Display']] },
        { k: 'gorunum.baslikBoyut', l: 'Başlık büyüklüğü', t: 'range', min: 70, max: 130, step: 1, unit: '%', def: 100 }
      ] },
      { group: 'Şekiller', fields: [
        { k: 'gorunum.koseler', l: 'Köşe yuvarlaklığı', t: 'range', min: 0, max: 40, step: 1, unit: 'px', def: 22 },
        { k: 'gorunum.golge', l: 'Gölge', t: 'range', min: 0, max: 200, step: 5, unit: '%', def: 100 },
        { k: 'gorunum.sayfaGenisligi', l: 'Sayfa genişliği', t: 'range', min: 1000, max: 1600, step: 20, unit: 'px', def: 1280 }
      ] },
      { group: 'Projeler sayfası', fields: [
        { k: 'gorunum.projeDuzeni', l: 'Proje kartlarının dizilişi', t: 'select', opts: [['sirali', 'Büyük kartlar, sağlı sollu'], ['izgara', 'İkili ızgara']] }
      ] }
    ] },
    { id: 'gorunum', l: 'SEO ve paylaşım', pv: 'index.html', fields: [
      { k: 'seo.aciklama', l: 'Google açıklaması', t: 'area', hint: 'Arama sonuçlarında ve paylaşımlarda görünen 1–2 cümle.' },
      { k: 'seo.siteAdresi', l: 'Site adresi (domain alınca)', t: 'text', hint: 'Örn. https://ornekalanadi.com — paylaşım görselinin doğru görünmesi için.' },
      { k: 'seo.paylasimGorseli', l: 'Paylaşım görseli (WhatsApp, LinkedIn önizlemesi)', t: 'media', accept: 'image/*' }
    ] }
  ];

  // ---------- Yol okuma / yazma ----------
  const getP = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const setP = (o, path, v) => { const ks = path.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => (a[k] = a[k] ?? {}), o); t[last] = v; };

  // ---------- Değişiklik takibi ----------
  let pvTimer, saveTimer;
  // Geri al: her değişiklikten önceki hâl saklanır (art arda gelen küçük değişiklikler tek adım sayılır)
  const gecmis = []; let sonHal = null, sonZaman = 0;
  function gecmiseYaz() {
    const now = JSON.stringify(data);
    if (sonHal !== null && now !== sonHal) {
      const t = Date.now();
      if (t - sonZaman > 700 || !gecmis.length) gecmis.push(sonHal);
      sonZaman = t; if (gecmis.length > 80) gecmis.shift();
    }
    sonHal = now;
    const b = document.getElementById('undoBtn'); if (b) b.disabled = !gecmis.length;
  }
  function geriAl() {
    if (!gecmis.length) { toast('Geri alınacak bir şey yok.'); return; }
    const s = gecmis.pop(); data = JSON.parse(s); sonHal = s; sonZaman = 0;
    window.__ZA_DRAFT__ = data;
    clearTimeout(saveTimer); saveTimer = setTimeout(() => store.set('za-taslak', JSON.stringify(data)), 300);
    $('#undoBtn').disabled = !gecmis.length;
    updateStatus(); reloadPreview();
    if ($('#drawer').classList.contains('open')) { if (current === 'secim') closeDrawer(); else select(current); }
    toast('Geri alındı.');
  }
  window.__zaUndo = geriAl;
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !e.target.closest('input,textarea,select,[contenteditable="true"]')) { e.preventDefault(); geriAl(); }
  });
  function changed(rerenderPreview = true) {
    gecmiseYaz();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => store.set('za-taslak', JSON.stringify(data)), 300);
    updateStatus();
    if (rerenderPreview) { clearTimeout(pvTimer); pvTimer = setTimeout(reloadPreview, 450); }
  }
  function isDirty() { return JSON.stringify(data) !== baseline || Object.keys(pending).length > 0; }
  function updateStatus(text, cls) {
    const s = $('#status');
    if (text) { s.textContent = text; s.className = 'status ' + (cls || ''); return; }
    const n = Object.keys(pending).length;
    if (isDirty()) { s.textContent = 'Yayınlanmamış değişiklik' + (n ? ` · ${n} yeni dosya` : ''); s.className = 'status dirty'; }
    else { s.textContent = 'Sitedekiyle aynı'; s.className = 'status ok'; }
  }
  addEventListener('beforeunload', e => { if (Object.keys(pending).length) { e.preventDefault(); e.returnValue = ''; } });

  // ---------- Form çizimi ----------
  function field(obj, f, onAny) {
    if (f.note) return h('p', { class: 'note', text: f.note });
    if (f.row) return h('div', { class: 'row' }, f.row.map(x => field(obj, x, onAny)));
    if (f.group) return h('div', { class: 'group' }, h('div', { class: 'lab', text: f.group }), f.fields.map(x => field(obj, x, onAny)));
    if (f.adv) return h('details', { class: 'adv' }, h('summary', { text: f.adv }), h('div', {}, f.fields.map(x => field(obj, x, onAny))));
    const get = () => getP(obj, f.k);
    const set = v => { setP(obj, f.k, v); onAny && onAny(f.t === 'media' && f.k === 'src'); changed(); };
    const hintTxt = typeof f.hint === 'function' ? f.hint(obj) : f.hint;
    const hint = hintTxt ? h('div', { class: 'hint', text: hintTxt }) : null;
    const id = 'f' + Math.random().toString(36).slice(2, 8);
    const wrap = (ctl) => h('div', { class: 'fld' }, f.t === 'bool' ? null : h('label', { for: id, text: f.l }), ctl, hint);

    switch (f.t) {
      case 'text': {
        const i = h('input', { type: 'text', id, value: get() ?? '' });
        i.addEventListener('input', () => set(i.value));
        if (f.clean) i.addEventListener('change', () => { i.value = f.clean(i.value); set(i.value); if (hint && typeof f.hint === 'function') hint.textContent = f.hint(obj); });
        return wrap(i);
      }
      case 'area': {
        const i = h('textarea', { id }); i.value = get() ?? '';
        i.addEventListener('input', () => set(i.value));
        return wrap(i);
      }
      case 'bool': {
        const i = h('input', { type: 'checkbox', id }); i.checked = !!get();
        i.addEventListener('change', () => set(i.checked));
        return h('div', { class: 'fld' }, h('label', { class: 'chk', for: id }, i, f.l), hint);
      }
      case 'range': {
        const cur = get() ?? f.def;
        const out = h('output', { text: cur + f.unit });
        const i = h('input', { type: 'range', id, min: f.min, max: f.max, step: f.step, value: cur });
        i.addEventListener('input', () => { out.textContent = i.value + f.unit; setP(obj, f.k, +i.value); liveDesign(); changed(false); });
        i.addEventListener('change', () => changed(!f.canli));
        const reset = h('button', { class: 'b sm ghost', type: 'button', text: 'Sıfırla', onclick: () => { i.value = f.def; i.dispatchEvent(new Event('input')); changed(); } });
        return h('div', { class: 'fld rng' }, h('div', { class: 'rng-h' }, h('label', { for: id, text: f.l }), out, reset), i, hint);
      }
      case 'color': {
        const i = h('input', { type: 'color', id, value: get() || '#d39aa8', style: 'width:64px;height:36px;border:1px solid var(--line);border-radius:8px;padding:2px;background:#fff' });
        i.addEventListener('input', () => { setP(obj, f.k, i.value); document.documentElement.style.setProperty('--accent', i.value); liveDesign(); changed(false); });
        i.addEventListener('change', () => changed());
        const reset = h('button', { class: 'b sm', type: 'button', text: 'Varsayılan pembe', onclick: () => { i.value = '#d39aa8'; i.dispatchEvent(new Event('input')); } });
        return wrap(h('div', { style: 'display:flex;gap:10px;align-items:center' }, i, reset));
      }
      case 'renk': {
        const i = h('input', { type: 'color', id, value: get() || f.def || '#e7a3b8', style: 'width:64px;height:36px;border:1px solid var(--line);border-radius:8px;padding:2px;background:#fff' });
        i.addEventListener('input', () => { setP(obj, f.k, i.value); liveDesign(); changed(false); });
        const reset = h('button', { class: 'b sm', type: 'button', text: 'Varsayılan', onclick: () => { setP(obj, f.k, ''); i.value = f.def || '#e7a3b8'; liveDesign(); changed(false); } });
        return wrap(h('div', { style: 'display:flex;gap:10px;align-items:center' }, i, reset));
      }
      case 'select': {
        const i = h('select', { id }, f.opts.map(([v, l]) => h('option', { value: v, text: l })));
        i.value = get() ?? f.opts[0][0];
        i.addEventListener('change', () => { set(i.value); onAny && onAny(true); });
        return wrap(i);
      }
      case 'strs': {
        const box = h('div', { class: 'strs' });
        const draw = () => {
          box.replaceChildren();
          const arr = get() || [];
          arr.forEach((v, i) => {
            const inp = f.area ? h('textarea', {}) : h('input', { type: 'text' });
            inp.value = v;
            inp.addEventListener('input', () => { arr[i] = inp.value; set(arr); });
            box.append(h('div', { class: 'it' }, inp,
              h('button', { class: 'b sm', type: 'button', title: 'Yukarı', text: '↑', onclick: () => { if (i) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; set(arr); draw(); } } }),
              h('button', { class: 'b sm danger', type: 'button', title: 'Sil', text: '✕', onclick: () => { arr.splice(i, 1); set(arr); draw(); } })));
          });
          box.append(h('button', { class: 'b sm', type: 'button', text: '+ Ekle', onclick: () => { arr.push(''); set(arr); draw(); const l = box.querySelectorAll('input,textarea'); l[l.length - 1].focus(); } }));
          if (!get()) setP(obj, f.k, arr);
        };
        draw();
        return h('div', { class: 'fld' }, h('div', { class: 'lab', text: f.l }), box, hint);
      }
      case 'cats': {
        const arr = get() || [];
        if (!get()) setP(obj, f.k, arr);
        return h('div', { class: 'fld' }, h('div', { class: 'lab', text: f.l }), h('div', { class: 'cats' }, data.kategoriler.map(k => {
          const i = h('input', { type: 'checkbox' }); i.checked = arr.includes(k.kod);
          i.addEventListener('change', () => { const j = arr.indexOf(k.kod); if (i.checked && j < 0) arr.push(k.kod); if (!i.checked && j >= 0) arr.splice(j, 1); set(arr); });
          return h('label', { class: 'chk' }, i, k.ad);
        })), hint);
      }
      case 'media': return mediaField(obj, f, set, get, hint);
      case 'list': return listField(obj, f, get, set);
    }
    return h('div');
  }

  function preview(path, small) {
    const u = mediaURL(path);
    if (!path) return h('span', { text: 'boş' });
    return isVideo(path) ? h('video', { src: u, muted: true, preload: 'metadata' }) : h('img', { src: u, alt: '', loading: small ? 'lazy' : null });
  }

  function mediaField(obj, f, set, get, hint) {
    const pv = h('div', { class: 'pv' });
    const inp = h('input', { type: 'text', placeholder: 'img/… ya da video/…' });
    const badge = h('span', { class: 'new' });
    const refresh = () => { pv.replaceChildren(preview(get())); inp.value = get() || ''; badge.textContent = pending[get()] ? 'Yeni — Yayınla deyince yüklenecek' : ''; };
    inp.addEventListener('change', () => { set(inp.value.trim()); refresh(); });
    const file = h('input', { type: 'file', accept: f.accept || 'image/*,video/mp4,video/webm', hidden: true });
    file.addEventListener('change', async () => {
      if (!file.files[0]) return;
      const p = await addFile(file.files[0]);
      if (p) { set(p); refresh(); }
      file.value = '';
    });
    refresh();
    return h('div', { class: 'fld' }, h('div', { class: 'lab', text: f.l }),
      h('div', { class: 'media' }, pv, h('div', { class: 'ctl' }, inp,
        h('div', { class: 'btns' }, h('button', { class: 'b sm', type: 'button', text: 'Bilgisayardan seç', onclick: () => file.click() }),
          get() ? h('button', { class: 'b sm danger', type: 'button', text: 'Kaldır', onclick: () => { set(''); refresh(); } }) : null), badge)), hint);
  }

  // Liste (proje, bölüm, görsel…)
  const openState = new WeakSet();
  function listField(obj, f, get) {
    const box = h('div', { class: 'items' });
    let arr = get();
    if (!Array.isArray(arr)) { arr = []; setP(obj, f.k, arr); }
    const draw = () => {
      box.replaceChildren();
      arr.forEach((it, i) => {
        const titleEl = h('span', { class: 't' });
        const setTitle = () => {
          titleEl.replaceChildren(f.title(it) || '—');
          if (f.sub) titleEl.append(h('span', { style: 'color:var(--muted);font-weight:400', text: '  ·  ' + f.sub(it) }));
        };
        setTitle();
        const thumb = f.thumb ? h('span', { class: 'thumb', style: 'display:grid;place-items:center;overflow:hidden' }, preview(f.thumb(it), true)) : null;
        if (thumb) [...thumb.children].forEach(c => c.style.cssText = 'width:100%;height:100%;object-fit:cover');
        const badgeTxt = f.badge && f.badge(it);
        const mv = (d, e) => { e.preventDefault(); const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; changed(); draw(); };
        const ops = h('span', { class: 'ops' },
          h('button', { type: 'button', title: 'Yukarı taşı', text: '↑', onclick: e => mv(-1, e) }),
          h('button', { type: 'button', title: 'Aşağı taşı', text: '↓', onclick: e => mv(1, e) }),
          h('button', { type: 'button', title: 'Kopyasını oluştur', text: '⧉', onclick: e => { e.preventDefault(); const c = clone(it); if (c.kod) c.kod += '-kopya'; arr.splice(i + 1, 0, c); changed(); draw(); } }),
          h('button', { type: 'button', title: 'Sil', text: '✕', style: 'color:var(--bad)', onclick: e => { e.preventDefault(); if (confirm(`"${f.title(it) || 'Bu öğe'}" silinsin mi?`)) { arr.splice(i, 1); changed(); draw(); } } }));
        const body = h('div', { class: 'body' });
        const det = h('details', {}, h('summary', {}, thumb, titleEl, badgeTxt ? h('span', { class: 'gizli', text: badgeTxt }) : null, ops), body);
        let built = false;
        const build = () => {
          if (built) return; built = true;
          const fill = () => { body.replaceChildren(...f.fields.filter(x => !x.show || x.show(it)).map(x => field(it, x, rebuild => { setTitle(); if (rebuild === true) { body.replaceChildren(); built = false; build(); } }))); };
          fill();
        };
        det.addEventListener('toggle', () => {
          if (det.open) { openState.add(it); build(); if (f.project) showPreview('proje.html?p=' + encodeURIComponent(it.kod)); }
          else openState.delete(it);
        });
        if (openState.has(it)) { det.open = true; build(); }
        box.append(det);
      });
    };
    draw();
    const add = h('button', { class: 'b sm', type: 'button', text: '+ Yeni ekle', onclick: () => { const n = f.yeni(); arr.push(n); openState.add(n); changed(); draw(); } });
    let bulk = null;
    if (f.bulk) {
      const fi = h('input', { type: 'file', multiple: true, accept: 'image/*,video/mp4,video/webm', hidden: true });
      fi.addEventListener('change', async () => {
        for (const file of fi.files) {
          const p = await addFile(file);
          if (p) arr.push(Object.assign(f.yeni(), { src: p, alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') }));
        }
        fi.value = ''; changed(); draw();
      });
      bulk = h('button', { class: 'b sm', type: 'button', text: '⇪ Birden çok dosya ekle', onclick: () => fi.click() });
      bulk.append(fi);
    }
    return h('div', { class: 'fld list' }, h('div', { class: 'lab', text: f.l }), box, h('div', { class: 'addrow' }, add, bulk));
  }

  // ---------- Dosya hazırlama ----------
  async function addFile(file) {
    const vid = file.type.startsWith('video/');
    const img = file.type.startsWith('image/');
    if (!vid && !img) { toast('Sadece görsel ya da video yüklenebilir.'); return null; }
    const mb = file.size / 1048576;
    if (vid && mb > 95) { toast(`Video çok büyük (${mb.toFixed(0)} MB). 95 MB altına sıkıştırıp tekrar dene.`); return null; }
    if (vid && mb > 25 && !confirm(`Bu video ${mb.toFixed(0)} MB. Büyük videolar siteyi yavaşlatır; 10–20 MB civarına sıkıştırman daha iyi olur. Yine de eklensin mi?`)) return null;
    let blob = file, extn = (file.name.match(/\.([a-z0-9]+)$/i) || [, vid ? 'mp4' : 'jpg'])[1].toLowerCase();
    if (img && !/svg|gif/.test(file.type)) {
      try {
        const keepPng = file.type === 'image/png' && file.size < 1.5 * 1048576;
        if (!keepPng) {
          const bmp = await createImageBitmap(file);
          const max = 2400, sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
          const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
          const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(bmp, 0, 0, c.width, c.height);
          const out = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86));
          if (out && out.size < file.size) { blob = out; extn = 'jpg'; }
        }
      } catch (e) { /* olduğu gibi kullan */ }
    }
    const path = `${vid ? 'video' : 'img'}/yuklenen/${slug(file.name.replace(/\.[^.]+$/, ''))}-${Date.now().toString(36)}.${extn}`;
    pending[path] = blob;
    window.__ZA_MEDIA__[path] = URL.createObjectURL(blob);
    updateStatus();
    return path;
  }

  // ---------- Yayın ayarları ve GitHub ----------
  const gh = () => { try { return JSON.parse(store.get('za-gh') || '{}'); } catch (e) { return {}; } };
  const ghSave = o => store.set('za-gh', JSON.stringify(o));
  const repoPath = p => { const pre = (gh().klasor || '').replace(/^\/+|\/+$/g, ''); return pre ? `${pre}/${p}` : p; };

  async function api(method, url, body) {
    const g = gh();
    // no-store: GitHub'ın "son durum" yanıtı önbellekten gelirse yayın "not a fast forward" hatası verir
    const r = await fetch(`https://api.github.com/repos/${g.sahip}/${g.depo}${url}`, {
      method, cache: 'no-store', headers: { Authorization: `Bearer ${g.anahtar}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    if (!r.ok) {
      let msg = r.status + ''; try { msg += ' ' + (await r.json()).message; } catch (e) {}
      if (r.status === 401) msg = 'Erişim anahtarı geçersiz ya da süresi dolmuş.';
      if (r.status === 404) msg = 'Depo bulunamadı: kullanıcı adı / depo adı yanlış ya da anahtarın bu depoya izni yok.';
      if (r.status === 403) msg = 'İzin yok: anahtara "Contents: Read and write" izni verilmeli.';
      throw new Error(msg);
    }
    return r.status === 204 ? null : r.json();
  }
  const b64 = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.onerror = rej; fr.readAsDataURL(blob); });

  async function publish() {
    const g = gh();
    if (!g.sahip || !g.depo || !g.anahtar) { toast('Önce yayın ayarlarını doldur.'); select('yayin'); return; }
    if (!isDirty()) { toast('Yayınlanacak bir değişiklik yok.'); return; }
    const btn = $('#publish'); btn.disabled = true;
    const log = $('#publog');
    const say = t => { updateStatus(t, 'dirty'); if (log) log.textContent += t + '\n'; };
    try {
      const branch = g.dal || 'main';
      say('Depoya bağlanılıyor…');
      const ref = await api('GET', `/git/ref/heads/${encodeURIComponent(branch)}`);
      const head = await api('GET', `/git/commits/${ref.object.sha}`);
      const tree = [];
      const files = Object.entries(pending);
      for (let i = 0; i < files.length; i++) {
        const [p, blob] = files[i];
        say(`Dosya yükleniyor (${i + 1}/${files.length}): ${p}`);
        const bl = await api('POST', '/git/blobs', { content: await b64(blob), encoding: 'base64' });
        tree.push({ path: repoPath(p), mode: '100644', type: 'blob', sha: bl.sha });
      }
      say('İçerik kaydediliyor…');
      const js = await api('POST', '/git/blobs', { content: JSON.stringify(data, null, 2) + '\n', encoding: 'utf-8' });
      tree.push({ path: repoPath('data/site.json'), mode: '100644', type: 'blob', sha: js.sha });
      const nt = await api('POST', '/git/trees', { base_tree: head.tree.sha, tree });
      const when = new Date().toLocaleString('tr-TR');
      const cm = await api('POST', '/git/commits', { message: `Panelden güncelleme · ${when}`, tree: nt.sha, parents: [ref.object.sha] });
      await api('PATCH', `/git/refs/heads/${encodeURIComponent(branch)}`, { sha: cm.sha });
      files.forEach(([p]) => delete pending[p]);
      baseline = JSON.stringify(data);
      store.del('za-taslak');
      say('Yayınlandı ✓ Site 1–2 dakika içinde güncellenir.');
      updateStatus('Yayınlandı ✓', 'ok');
      toast('Yayınlandı! Site 1–2 dakika içinde güncellenir.');
      setTimeout(updateStatus, 4000);
    } catch (e) {
      updateStatus('Yayınlanamadı', 'dirty');
      if (log) log.textContent += 'Hata: ' + e.message + '\n';
      toast('Yayınlanamadı: ' + e.message);
    } finally { btn.disabled = false; }
  }

  function settingsView() {
    const g = gh();
    const inp = (k, l, type = 'text', ph = '', hint = '') => {
      const i = h('input', { type, value: g[k] || '', placeholder: ph, autocomplete: type === 'password' ? 'off' : null });
      i.addEventListener('input', () => { g[k] = i.value.trim(); ghSave(g); });
      return h('div', { class: 'fld' }, h('label', { text: l }), i, hint ? h('div', { class: 'hint', text: hint }) : null);
    };
    const log = h('div', { class: 'log', id: 'publog' });
    return [
      h('h2', {}, 'Yayın ', h('i', { text: 'ayarları' })),
      h('p', { class: 'intro', text: 'Panel, değişikliklerini doğrudan GitHub deposuna kaydeder; GitHub Pages siteyi otomatik günceller. Bu ayarlar sadece bu tarayıcıda saklanır, sitede görünmez.' }),
      h('div', { class: 'note' },
        h('b', { text: 'İlk kurulum (bir kez yapılır)' }),
        h('ol', { style: 'margin-top:8px' },
          h('li', {}, 'GitHub\'da sağ üstten profil fotoğrafı → ', h('code', { text: 'Settings' }), ' → en altta ', h('code', { text: 'Developer settings' }), ' → ', h('code', { text: 'Personal access tokens' }), ' → ', h('code', { text: 'Fine-grained tokens' }), ' → ', h('code', { text: 'Generate new token' }), '.'),
          h('li', {}, 'Ad ver, süreyi seç. ', h('code', { text: 'Repository access' }), ' kısmında ', h('code', { text: 'Only select repositories' }), ' deyip sadece site deposunu seç.'),
          h('li', {}, h('code', { text: 'Permissions → Repository permissions → Contents' }), ' iznini ', h('code', { text: 'Read and write' }), ' yap ve anahtarı oluştur.'),
          h('li', {}, 'Çıkan anahtarı aşağıya yapıştır. Anahtarı kimseyle paylaşma; süresi dolunca yenisini oluşturup buraya yapıştırman yeterli.'))),
      h('div', { class: 'row' }, inp('sahip', 'GitHub kullanıcı adın'), inp('depo', 'Depo (repository) adı')),
      h('div', { class: 'row' }, inp('dal', 'Dal (branch)', 'text', 'main'), inp('klasor', 'Site klasörü (isteğe bağlı)', 'text', '', 'Site dosyaları deponun içinde bir klasördeyse adını yaz; kökteyse boş bırak.')),
      inp('anahtar', 'Erişim anahtarı (token)', 'password', 'github_pat_…'),
      h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' },
        h('button', { class: 'b', type: 'button', text: 'Bağlantıyı test et', onclick: async () => { try { const r = await api('GET', ''); toast(`Bağlandı ✓ ${r.full_name}`); } catch (e) { toast(e.message); } } }),
        h('button', { class: 'b pink', type: 'button', text: 'Şimdi yayınla', onclick: publish }),
        h('button', { class: 'b danger', type: 'button', text: 'Anahtarı bu tarayıcıdan sil', onclick: () => { delete g.anahtar; ghSave(g); select('yayin'); toast('Anahtar silindi.'); } })),
      log
    ];
  }

  function backupView() {
    const fi = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
    fi.addEventListener('change', async () => {
      try { const d = JSON.parse(await fi.files[0].text()); if (!d.genel || !d.projeler) throw 0; data = d; changed(); select('yedek'); toast('Yedek yüklendi. Kontrol edip yayınlayabilirsin.'); }
      catch (e) { toast('Bu dosya geçerli bir site yedeği değil.'); }
    });
    return [
      h('h2', {}, 'Yedek ', h('i', { text: 've geri alma' })),
      h('p', { class: 'intro', text: 'Taslağın bu tarayıcıda otomatik saklanır. İstersen tüm içeriği dosya olarak indirip saklayabilirsin.' }),
      h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' },
        h('button', { class: 'b', type: 'button', text: 'İçeriği indir (site.json)', onclick: () => {
          const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })), download: 'site.json' }); a.click();
        } }),
        h('button', { class: 'b', type: 'button', text: 'Yedekten yükle', onclick: () => fi.click() }), fi,
        h('button', { class: 'b danger', type: 'button', text: 'Değişiklikleri at, sitedekine dön', onclick: () => {
          if (!confirm('Yayınlanmamış bütün değişiklikler silinsin mi?')) return;
          data = JSON.parse(baseline); Object.keys(pending).forEach(k => delete pending[k]); store.del('za-taslak'); changed(); select(current); toast('Sitedeki hâline dönüldü.');
        } }))
    ];
  }

  // ---------- Çekmece (Tasarım ve ayarlar) ----------
  // Çekmecede sadece üç şey olur: Tasarım, Ayarlar (tek sayfa) ve tek bir projenin ayarları.
  // Yazılar, görseller, listeler sayfanın üstünde düzenlenir; burada tekrar edilmez.
  let current = 'tasarim', projPath = null;
  const AYAR = [
    ['genel', 'Adın ve iletişim bilgilerin', () => SECTIONS.find(s => s.id === 'genel').fields.map(f => field(data, f))],
    ['kategoriler', 'Proje kategorileri', () => [h('p', { class: 'intro', text: 'Projeler sayfasındaki filtre düğmeleri.' }), ...SECTIONS.find(s => s.id === 'kategoriler').fields.map(f => field(data, f))]],
    ['gorunum', 'Google ve paylaşım önizlemesi', () => SECTIONS.find(s => s.id === 'gorunum').fields.map(f => field(data, f))],
    ['yayin', 'Yayın bağlantısı (GitHub)', () => settingsView().slice(1)],
    ['yedek', 'Yedek ve geri alma', () => backupView().slice(1)]
  ];
  function buildSide() { $('#side').style.display = 'none'; }
  function openDrawer(id) { $('#drawer').classList.add('open'); select(id); setTimeout(fitStage, 260); }
  function closeDrawer() { $('#drawer').classList.remove('open'); setTimeout(fitStage, 260); }
  function select(id) {
    if (id === 'projeler' && !projPath) id = 'genel';
    current = id;
    const open = $('#drawer').classList.contains('open');
    $('#designBtn').classList.toggle('on', open && id === 'tasarim');
    $('#settingsBtn').classList.toggle('on', open && id !== 'tasarim' && id !== 'projeler' && id !== 'yonetim' && id !== 'secim');
    $('#projectsBtn').classList.toggle('on', open && (id === 'yonetim' || id === 'projeler'));
    const main = $('#main'); main.replaceChildren(); main.scrollTop = 0;
    if (id === 'yonetim') { $('#drTitle').textContent = 'Projeler'; projectManager(main); return; }
    if (id === 'secim' && secim) { $('#drTitle').textContent = secim.ad; secimView(main); return; }
    if (id === 'secim') id = current = 'tasarim';
    if (id === 'tasarim') {
      $('#drTitle').textContent = 'Site geneli';
      const s = SECTIONS.find(x => x.id === 'tasarim');
      main.append(h('p', { class: 'intro', text: 'Bu ayarlar bütün sayfalarda geçerli. Tek bir parçayı (isim, pembe ışık, kartlar…) değiştirmek için önizlemede o parçaya tıkla; ayarları burada belirir.' }));
      s.fields.forEach(f => main.append(field(data, f)));
      return;
    }
    if (id === 'projeler') {
      const p = getP(data, projPath);
      $('#drTitle').textContent = 'Proje ayarları';
      main.append(h('button', { class: 'b sm ghost', type: 'button', text: '← Tüm projeler', onclick: () => select('yonetim') }));
      main.append(h('p', { class: 'intro', text: `“${p.baslik1} ${p.baslik2}” projesinin sayfada görünmeyen ayarları. Yazılar ve görseller sayfanın üstünde düzenlenir.` }));
      PROJE.filter(f => f.k !== 'bolumler').forEach(f => main.append(field(p, f)));
      return;
    }
    $('#drTitle').textContent = 'Ayarlar';
    main.append(h('p', { class: 'intro', text: 'Sayfada görünmeyen ayarlar burada. Yazıları ve görselleri değiştirmek için siteye tıklaman yeterli.' }));
    AYAR.forEach(([k, l, body]) => {
      const d = h('details', { class: 'acc' }, h('summary', { text: l }), h('div', { class: 'acc-b' }, body()));
      if (k === id) { d.open = true; setTimeout(() => d.scrollIntoView({ block: 'start' }), 30); }
      main.append(d);
    });
  }
  // ---------- Seçili parçanın özellikleri (önizlemede bir parçaya tıklayınca) ----------
  let secim = null;
  window.__zaInspect = s => {
    secim = s;
    if (!s) { if (current === 'secim' && $('#drawer').classList.contains('open')) closeDrawer(); return; }
    const m = $('#main'), y = current === 'secim' ? m.scrollTop : 0;
    openDrawer('secim'); m.scrollTop = y;
  };
  function secimView(main) {
    const s = secim, gv = data.gorunum || (data.gorunum = {});
    const R = (k, l, min, max, step, unit, def, hint, canli = true) => field(data, { k, l, t: 'range', min, max, step, unit, def, hint, canli });
    const tog = (k, l, varsayilanAcik, yenidenCiz) => {
      const id = 't' + Math.random().toString(36).slice(2, 8);
      const i = h('input', { type: 'checkbox', id }); const v = getP(data, k);
      i.checked = varsayilanAcik ? v !== false : !!v;
      i.addEventListener('change', () => { setP(data, k, i.checked); liveDesign(); changed(!!yenidenCiz); });
      return h('div', { class: 'fld' }, h('label', { class: 'chk', for: id }, i, l));
    };
    const yenile = () => { const m = $('#main'), y = m.scrollTop; select('secim'); m.scrollTop = y; };
    main.append(h('p', { class: 'intro', text: 'Önizlemede sürükleyerek taşı' + (s.boyut ? ', köşedeki kare tutamaçlardan büyüt / küçült' : '') + '. Burada değiştirdiğin her şey anında görünür.' }));
    const box = h('div', { class: 'group' }, h('div', { class: 'lab', text: s.ad }));
    const add = (...el) => box.append(...el);
    if (s.k === 'pembe') {
      const ozel = !!(gv.sayfaIsik || {})[s.sayfa];
      const base = ozel ? `gorunum.sayfaIsik.${s.sayfa}` : 'gorunum.isik';
      add(h('div', { class: 'tabs', style: 'margin-bottom:14px;display:flex' },
        h('button', { type: 'button', class: ozel ? '' : 'on', style: 'flex:1', text: 'Tüm sayfalarda aynı', onclick: () => { if (gv.sayfaIsik) delete gv.sayfaIsik[s.sayfa]; liveDesign(); changed(false); yenile(); } }),
        h('button', { type: 'button', class: ozel ? 'on' : '', style: 'flex:1', text: 'Sadece bu sayfa', onclick: () => { gv.sayfaIsik = gv.sayfaIsik || {}; gv.sayfaIsik[s.sayfa] = { ...(gv.isik || {}) }; liveDesign(); changed(false); yenile(); } })));
      add(R(base + '.boy', 'Boyut', 30, 260, 5, '%', 100));
      add(R(base + '.yog', 'Yoğunluk', 5, 100, 1, '%', 55));
      add(R(base + '.yum', 'Yumuşaklık', 0, 80, 1, 'px', 0, 'Kenarları ne kadar dağılsın.'));
      add(field(data, { k: base + '.renk', l: 'Renk', t: 'renk', def: '#f4dfe4' }));
      add(tog(`gorunum.isikGizli.${s.sayfa}`, 'Bu sayfada gizle'));
      add(h('p', { class: 'hint', style: 'font-size:12px;color:var(--muted);margin:0 0 12px', text: ozel ? 'Bu sayfanın ışığı kendine ait; diğer sayfalar etkilenmez.' : 'Boyut, yoğunluk ve renk bütün sayfalardaki ışığa uygulanır. Yeri her sayfada ayrı.' }));
    }
    if (s.k === 'isim') add(R('gorunum.isimBoyut', 'İsmin büyüklüğü', 40, 160, 1, 'px', 76));
    if (s.k === 'baslik') add(R('gorunum.baslikBoyut', 'Başlık büyüklüğü (bütün sayfalarda)', 60, 150, 1, '%', 100));
    if (s.k === 'kartlar') {
      add(R('gorunum.yorungeGenislik', 'Halkanın genişliği', 260, 600, 5, 'px', 470, 'Büyütünce kartlar ismin iki yanında daha uzağa açılır.', false));
      add(R('gorunum.yorungeYukseklik', 'Halkanın yüksekliği', 60, 220, 5, 'px', 135, '', false));
      add(R('gorunum.donmeHizi', 'Dönme hızı', 0, 300, 10, '%', 100, '0 yaparsan kartlar durur.', false));
    }
    if (s.k === 'sol' || s.k === 'sag') {
      add(R(`gorunum.yer.${s.k}.gen`, 'Kartın genişliği', 160, 420, 5, 'px', 210));
      add(tog('gorunum.yanKartlar', 'Yandaki iki kartı göster', true, true));
    }
    if (s.k === 'rozet') add(tog('gorunum.rozetGoster', 'Dönen yuvarlak yazıyı göster', true, true));
    add(h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 12px' },
      h('button', { class: 'b sm', type: 'button', text: '↺ İlk yerine döndür', onclick: () => { const p = getP(data, s.yer) || {}; setP(data, s.yer, p.gen ? { gen: p.gen } : {}); liveDesign(); changed(false); try { frame.contentWindow.__zaYerles && frame.contentWindow.__zaYerles(); } catch (e) {} } }),
      h('button', { class: 'b sm ghost', type: 'button', text: 'Seçimi bırak', onclick: () => { try { frame.contentWindow.__zaSecimBirak && frame.contentWindow.__zaSecimBirak(); } catch (e) {} closeDrawer(); } })));
    main.append(box);
    main.append(h('p', { class: 'note', text: 'İpucu: Tıkla = seç · Sürükle = taşı (pembe çizgi = hizada) · Shift = tek yönde · Alt = hizalamadan serbest · Seçiliyken yazıya tekrar tıkla = yazıyı değiştir · Esc = seçimi bırak · Ctrl+Z = geri al' }));
  }

  // ---------- Projeler yöneticisi: sırala, gizle, stil seç, kopyala, sil ----------
  const STIL_AD = { klasik: 'Klasik', kagit: 'Masal kâğıdı', endustri: 'Endüstriyel', dergi: 'Dergi', sade: 'Sade' };
  function projectManager(main) {
    const list = data.projeler;
    const redraw = () => { const y = main.scrollTop; select('yonetim'); main.scrollTop = y; };
    const commit = () => { changed(false); reloadPreview(); redraw(); };
    const gizli = list.filter(p => p.gizli).length;
    main.append(h('p', { class: 'intro', text: 'Projeler sayfasında bu sırayla görünürler. Sırayı değiştirmek için soldaki ⠿ işaretinden tutup sürükle.' }));
    main.append(h('div', { class: 'pm-top' },
      h('span', { class: 'cnt', text: `${list.length} proje${gizli ? ` · ${gizli} gizli` : ''}` }),
      h('button', { class: 'b sm pink', type: 'button', text: '+ Yeni proje', onclick: () => window.__zaOp('newProject') })));
    let from = null;
    list.forEach((p, i) => {
      const src = p.kapak ? ((window.__ZA_MEDIA__ || {})[p.kapak] || '../' + p.kapak) : '';
      const stil = h('select', { title: 'Sayfa stili' });
      Object.entries(STIL_AD).forEach(([v, l]) => stil.append(new Option('Stil: ' + l, v, false, (p.stil || 'klasik') === v)));
      stil.addEventListener('change', () => { p.stil = stil.value; commit(); showPreview('proje.html?p=' + encodeURIComponent(p.kod)); });
      const row = h('div', { class: 'pm-row', draggable: 'true' },
        h('span', { class: 'grip', title: 'Sürükleyerek sırala', text: '⠿' }),
        src ? h('img', { class: 'th', src, alt: '' }) : h('span', { class: 'th' }),
        h('div', {}, h('div', { class: 'nm' }, document.createTextNode(p.baslik1 + ' '), h('i', { text: p.baslik2 }), h('span', { class: 'st' + (p.gizli ? ' off' : ''), text: p.gizli ? 'Gizli' : 'Yayında' }))),
        h('div', { class: 'ops' },
          h('button', { class: 'b sm', type: 'button', text: 'Aç', onclick: () => showPreview('proje.html?p=' + encodeURIComponent(p.kod)) }),
          h('button', { class: 'b sm', type: 'button', text: 'Ayarlar', onclick: () => { projPath = 'projeler.' + i; select('projeler'); } }),
          stil,
          h('button', { class: 'b sm', type: 'button', text: p.gizli ? 'Göster' : 'Gizle', onclick: () => { p.gizli = !p.gizli; commit(); } }),
          h('button', { class: 'b sm', type: 'button', text: '↑', title: 'Yukarı', onclick: () => { if (i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; commit(); } } }),
          h('button', { class: 'b sm', type: 'button', text: '↓', title: 'Aşağı', onclick: () => { if (i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; commit(); } } }),
          h('button', { class: 'b sm', type: 'button', text: 'Kopyala', title: 'Bu projenin bir kopyasını gizli olarak ekle', onclick: () => {
            const c = JSON.parse(JSON.stringify(p));
            c.kod = p.kod + '-kopya-' + Date.now().toString(36).slice(-3); c.gizli = true; c.baslik2 = (p.baslik2 + ' (kopya)').trim();
            list.splice(i + 1, 0, c); commit(); toast('Kopya gizli olarak eklendi.');
          } }),
          h('button', { class: 'b sm danger', type: 'button', text: 'Sil', onclick: () => { if (confirm(`"${p.baslik1} ${p.baslik2}" projesi silinsin mi? (Yayınlamadan önce Yedek bölümünden geri alabilirsin.)`)) { list.splice(i, 1); commit(); } } })));
      row.addEventListener('dragstart', e => { from = i; row.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; });
      row.addEventListener('dragend', () => row.classList.remove('drag'));
      row.addEventListener('dragover', e => { e.preventDefault(); row.classList.add('over'); });
      row.addEventListener('dragleave', () => row.classList.remove('over'));
      row.addEventListener('drop', e => {
        e.preventDefault(); row.classList.remove('over');
        if (from == null || from === i) return;
        const [m] = list.splice(from, 1); list.splice(i, 0, m); from = null; commit();
        if (!curPage.startsWith('proje.html')) showPreview('projeler.html');
      });
      main.append(row);
    });
  }
  $('#projectsBtn').addEventListener('click', () => { const d = $('#drawer'); if (d.classList.contains('open') && current === 'yonetim') closeDrawer(); else { openDrawer('yonetim'); if (!curPage.startsWith('proje')) showPreview('projeler.html'); } });
  $('#designBtn').addEventListener('click', () => { const d = $('#drawer'); if (d.classList.contains('open') && current === 'tasarim') closeDrawer(); else openDrawer('tasarim'); });
  $('#settingsBtn').addEventListener('click', () => { const d = $('#drawer'); if (d.classList.contains('open') && current !== 'tasarim' && current !== 'projeler') closeDrawer(); else openDrawer('ayarlar'); });
  $('#drClose').addEventListener('click', closeDrawer);
  $('#undoBtn').addEventListener('click', geriAl);

  // ---------- Sahne: sitenin kendisi ----------
  const frame = $('#frame'), stage = $('#stage');
  let curPage = 'index.html', device = 'desk', theme = null;
  function liveDesign() { try { frame.contentWindow.__zaDesign(data.gorunum); } catch (e) {} }
  function fitStage() {
    // Bilgisayar görünümü: site, bu tarayıcı penceresinin gerçek boyutunda çizilir ve sahneye sığacak kadar
    // küçültülür. Böylece önizleme, siteyi tam ekran açınca görünenle birebir aynıdır.
    const desk = device === 'desk';
    stage.classList.toggle('mob', !desk);
    stage.classList.toggle('scaled', desk);
    stage.classList.toggle('full', false);
    if (desk) {
      const W = Math.max(innerWidth, 1024), H = Math.max(innerHeight, 600);
      const sc = Math.min(stage.clientWidth / W, stage.clientHeight / H, 1);
      Object.assign(frame.style, { width: W + 'px', height: H + 'px', transform: `scale(${sc})`, left: Math.max(0, (stage.clientWidth - W * sc) / 2) + 'px', top: '0px' });
    } else { Object.assign(frame.style, { width: '', height: '', transform: '', left: '', top: '' }); }
  }
  new ResizeObserver(fitStage).observe(stage);
  // Önizleme sayfası her açılışta tarayıcı önbelleğini atlar (yeni yüklenen tasarım hemen görünsün)
  function showPreview(page) { curPage = page; frame.src = '../' + page + (page.includes('?') ? '&' : '?') + '_t=' + Date.now(); markTab(); }
  function markTab() {
    const base = curPage.split('?')[0];
    const key = base === 'proje.html' ? 'projeler.html' : base;
    document.querySelectorAll('#pages button').forEach(b => b.classList.toggle('on', b.dataset.p === key));
  }
  function reloadPreview() {
    window.__ZA_DRAFT__ = data;
    try {
      const w = frame.contentWindow, y = w.scrollY;
      if (!w.location.href.startsWith(location.origin)) { showPreview(curPage); return; }
      frame.onload = () => setTimeout(() => { try { frame.contentWindow.scrollTo(0, y); } catch (e) {} }, 120);
      w.location.reload();
    } catch (e) { showPreview(curPage); }
  }
  frame.addEventListener('load', () => { if (theme) try { frame.contentDocument.documentElement.dataset.tema = theme; } catch (e) {} });
  $('#pages').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showPreview(b.dataset.p); });
  $('#devDesk').addEventListener('click', () => { device = 'desk'; $('#devDesk').classList.add('on'); $('#devMob').classList.remove('on'); fitStage(); });
  $('#devMob').addEventListener('click', () => { device = 'mob'; $('#devMob').classList.add('on'); $('#devDesk').classList.remove('on'); fitStage(); });
  $('#devDesk').classList.add('on');
  $('#themeBtn').addEventListener('click', () => { theme = theme === 'koyu' ? 'acik' : 'koyu'; $('#themeBtn').classList.toggle('on', theme === 'koyu'); try { frame.contentDocument.documentElement.dataset.tema = theme; } catch (e) {} });
  $('#publish').addEventListener('click', () => { openDrawer('yayin'); setTimeout(publish, 0); });

  // ---------- Sayfa üstünde düzenleme için köprü (edit.js bunları çağırır) ----------
  window.__ZA_EDIT__ = true;
  window.__zaFrameReady = page => { curPage = (page || 'index.html').replace(/[?&]_t=\d+/, '').replace(/^([^?]*)&/, '$1?') || 'index.html'; markTab(); };
  window.__zaAddFile = file => addFile(file);
  window.__zaSet = (path, v) => {
    setP(data, path, v); changed(false);
    if (path.startsWith('gorunum.') && current === 'tasarim' && $('#drawer').classList.contains('open')) { const m = $('#main'), y = m.scrollTop; select('tasarim'); m.querySelectorAll('details.adv').forEach(d => { d.open = true; }); m.scrollTop = y; }
  };
  const tpl = path => {
    const key = path.split('.').filter(k => isNaN(+k)).pop();
    if (/^(etiketler|araclar)$/.test(key)) return 'Yeni';
    if (key === 'paragraflar') return 'Yeni paragraf. Yazmak için tıkla.';
    if (key === 'hizmetler') return { ad: 'Yeni hizmet', aciklama: 'Kısa açıklama.' };
    if (key === 'kartlar') return { etiket: 'Yeni', baslik: 'Başlık', metin: 'Açıklama', link: '' };
    if (key === 'bilgiler') return path.startsWith('hakkimda') ? { etiket: 'Başlık', deger: 'Değer', alt: '' } : { etiket: 'Başlık', deger: 'Değer', link: '' };
    if (key === 'bolumler') return { tur: 'gonderi', baslik1: 'Yeni', baslik2: 'bölüm', url: '', not: '', sutun: '', ogeler: [] };
    if (key === 'ogeler') return { src: '', alt: '', kapak: '', buyuk: false, koyu: false, logo: false };
    return '';
  };
  const parentOf = path => { const ks = path.split('.'); const i = +ks.pop(); return [getP(data, ks.join('.')), i]; };
  window.__zaOp = async (op, path, arg) => {
    if (op === 'set') setP(data, path, arg);
    else if (op === 'toggle') setP(data, path, !getP(data, path));
    else if (op === 'del') { const [arr, i] = parentOf(path); arr.splice(i, 1); }
    else if (op === 'move') { const [arr, i] = parentOf(path); const j = i + arg; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; }
    else if (op === 'add') { let arr = getP(data, path); if (!Array.isArray(arr)) { arr = []; setP(data, path, arr); } arr.push(tpl(path)); }
    else if (op === 'files') {
      let arr = getP(data, path); if (!Array.isArray(arr)) { arr = []; setP(data, path, arr); }
      for (const f of arg) { const p = await addFile(f); if (p) arr.push(Object.assign(tpl(path), { src: p, alt: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') })); }
    }
    else if (op === 'newProject') {
      const n = { kod: 'yeni-proje-' + Date.now().toString(36).slice(-4), gizli: true, baslik1: 'Yeni', baslik2: 'proje', kapak: '', kapakKonum: '', ozet: 'Kart üzerindeki kısa açıklama.', kategoriler: [], etiketler: ['Etiket'], aciklama: 'Projeyi anlatan birkaç cümle.', bilgiler: [{ etiket: 'Müşteri', deger: 'Müşteri adı', link: '' }, { etiket: 'Yaptıklarım', deger: 'Logo, sosyal medya…', link: '' }], bolumler: [tpl('bolumler')] };
      data.projeler.push(n); changed(false); window.__ZA_DRAFT__ = data; showPreview('proje.html?p=' + n.kod);
      toast('Yeni proje eklendi. Hazır olunca Projeler sayfasından "Göster" de.');
      if (current === 'yonetim' && $('#drawer').classList.contains('open')) select('yonetim');
      return;
    }
    else if (op === 'settings') { if (getP(data, path)) { projPath = path; openDrawer('projeler'); } return; }
    changed(false);
    if (current === 'projeler' && $('#drawer').classList.contains('open')) { if (getP(data, projPath)) select('projeler'); else closeDrawer(); }
    reloadPreview();
  };

  // ---------- Başlat ----------
  (async function init() {
    try {
      const r = await fetch('../data/site.json', { cache: 'no-cache' });
      const live = await r.json();
      baseline = JSON.stringify(live);
      data = live; sonHal = baseline;
      const draft = store.get('za-taslak');
      if (draft && draft !== baseline) {
        const bn = $('#banner'); bn.hidden = false;
        bn.append('Bu tarayıcıda yayınlanmamış bir taslağın var.',
          h('button', { class: 'b sm dark', type: 'button', text: 'Taslağa devam et', onclick: () => { data = JSON.parse(draft); sonHal = draft; bn.hidden = true; changed(); } }),
          h('button', { class: 'b sm', type: 'button', text: 'Taslağı sil', onclick: () => { store.del('za-taslak'); bn.hidden = true; } }));
      }
      window.__ZA_DRAFT__ = data;
      document.documentElement.style.setProperty('--accent', (data.gorunum && data.gorunum.vurgu) || '#d39aa8');
      buildSide(); updateStatus(); fitStage(); showPreview('index.html');
    } catch (e) {
      $('#stage').textContent = 'İçerik dosyası (data/site.json) okunamadı. Paneli sitenin içinden açtığından emin ol.';
      updateStatus('Hata', 'dirty');
    }
  })();
})();