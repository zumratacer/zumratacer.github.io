/* Zümra Ataçer — yönetim paneli
   data/site.json dosyasını düzenler, yeni görselleri/videoları hazırlar ve
   "Yayınla" ile hepsini tek seferde GitHub deposuna kaydeder. */
(function () {
  'use strict';
  // Güvenlik: panel başka bir sitenin içine (iframe) gömülemez; gömülürse çalışmaz, kendi sekmesine geçmeye çalışır
  if (window.top !== window.self) {
    document.documentElement.style.display = 'none';
    try { window.top.location = window.location.href; } catch (e) {}
    return;
  }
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
  // Yüklenen ama henüz yayınlanmamış dosyalar tarayıcıda da saklanır (IndexedDB): sayfa yenilenince ya da sekme kapanınca kaybolmaz
  const depo = (() => {
    let db = null;
    const ac = () => db || (db = new Promise((res, rej) => { const r = indexedDB.open('za-panel', 1); r.onupgradeneeded = () => r.result.createObjectStore('dosyalar'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    const is = (mod, f) => ac().then(d => new Promise((res, rej) => { const t = d.transaction('dosyalar', mod); const s = t.objectStore('dosyalar'); const r = f(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); })).catch(() => null);
    return {
      koy: (yol, blob) => is('readwrite', s => s.put(blob, yol)),
      sil: yol => is('readwrite', s => s.delete(yol)),
      temizle: () => is('readwrite', s => s.clear()),
      hepsi: () => ac().then(d => new Promise(res => { const out = []; const t = d.transaction('dosyalar'); const c = t.objectStore('dosyalar').openCursor(); c.onsuccess = () => { const k = c.result; if (k) { out.push([k.key, k.value]); k.continue(); } else res(out); }; c.onerror = () => res(out); })).catch(() => [])
    };
  })();
  // Taslaktaki yollara ait saklı dosyaları geri yükler
  const dosyalariGeriAl = async taslak => {
    const say = { n: 0 };
    for (const [yol, blob] of await depo.hepsi()) {
      if (!taslak.includes(yol)) continue;
      pending[yol] = blob; if (!window.__ZA_MEDIA__[yol]) window.__ZA_MEDIA__[yol] = URL.createObjectURL(blob); say.n++;
    }
    return say.n;
  };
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
    if ($('#drawer').classList.contains('open')) yenile(true);
    if (!pop) yanVarsayilan(); else yenile();
    toast('Geri alındı.');
  }
  window.__zaUndo = geriAl;
  addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); geriAl(); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && secim && !$('.za-pick')) { e.preventDefault(); window.__zaSil(); }
    if (e.key === 'Escape' && $('.za-pick')) $('.za-pick').remove();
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
        // Behance'teki gibi: alanlar düğme düğme seçilir; listede yoksa yazıp Enter'a basınca yeni kategori olur
        const arr = get() || [];
        if (!get()) setP(obj, f.k, arr);
        const ONERI = ['Logo', 'Marka kimliği', 'Görsel tasarım', 'Sosyal medya', 'Ambalaj', 'İllüstrasyon', 'Tipografi', 'Afiş', 'Kitap tasarımı', 'Web', 'UI/UX', 'Fotoğraf', 'Video', 'Hareketli grafik'];
        const kutu = h('div', { class: 'cip-l' });
        const ekle = ad => {
          ad = String(ad || '').trim(); if (!ad) return;
          const kats = data.kategoriler || (data.kategoriler = []);
          let k = kats.find(x => x.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'));
          if (!k) { let kod = slug(ad); if (kod === 'dosya') kod = 'kategori'; while (kats.some(x => x.kod === kod)) kod += '-2'; k = { kod, ad }; kats.push(k); }
          if (!arr.includes(k.kod)) arr.push(k.kod);
          set(arr); ciz();
        };
        const ciz = () => {
          kutu.replaceChildren();
          (data.kategoriler || []).forEach(k => {
            const on = arr.includes(k.kod);
            kutu.append(h('button', { type: 'button', class: 'cip' + (on ? ' on' : ''), text: k.ad, onclick: () => { const j = arr.indexOf(k.kod); if (j < 0) arr.push(k.kod); else arr.splice(j, 1); set(arr); ciz(); } }));
          });
          ONERI.filter(a => !(data.kategoriler || []).some(k => k.ad.toLocaleLowerCase('tr') === a.toLocaleLowerCase('tr')))
            .forEach(a => kutu.append(h('button', { type: 'button', class: 'cip oneri', text: '+ ' + a, title: 'Yeni kategori olarak ekle ve seç', onclick: () => ekle(a) })));
          const inp = h('input', { type: 'text', class: 'cip-yeni', placeholder: '+ Başka alan yaz' });
          inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ekle(inp.value); } });
          kutu.append(inp);
        };
        ciz();
        return h('div', { class: 'fld' }, h('div', { class: 'lab', text: f.l }), kutu,
          hint || h('div', { class: 'hint', text: 'Seçtiklerin Projeler sayfasında filtre olur. Kesikli olanlar öneri: tıklayınca eklenir.' }));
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
    depo.koy(path, blob);
    window.__ZA_MEDIA__[path] = URL.createObjectURL(blob);
    updateStatus();
    return path;
  }

  // ---------- Yayın ayarları ve GitHub ----------
  // Yayın ayarları: "Bu cihazda hatırla" açıksa tarayıcıda kalıcı (localStorage), kapalıysa sekme kapanınca silinir (sessionStorage)
  const oturum = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  };
  const gh = () => {
    try {
      const s = oturum.get('za-gh'); if (s) return JSON.parse(s);
      const l = store.get('za-gh'); if (l) { const o = JSON.parse(l); if (o.hatirla == null) o.hatirla = true; return o; }
    } catch (e) {}
    return {};
  };
  const ghSave = o => {
    const s = JSON.stringify(o);
    if (o.hatirla) { store.set('za-gh', s); oturum.del('za-gh'); } else { oturum.set('za-gh', s); store.del('za-gh'); }
  };
  // Anahtarın bitiş tarihi: GitHub her yanıtta bildirir (okunabiliyorsa saklanır; anahtarın kendisi değil, sadece tarih)
  const sureYaz = r => {
    const v = r.headers.get('github-authentication-token-expiration'); if (!v) return;
    const g = gh(); const t = new Date(v.replace(' UTC', 'Z').replace(' ', 'T').replace(/ ([+-]\d{2})(\d{2})$/, '$1:$2'));
    const iso = isNaN(t) ? v : t.toISOString(); if (g.sure !== iso) { g.sure = iso; ghSave(g); }
  };
  const sureMetni = () => {
    const s = gh().sure; if (!s) return '';
    const t = new Date(s); if (isNaN(t)) return 'Anahtarın bitiş tarihi: ' + s;
    const gun = Math.ceil((t - Date.now()) / 864e5);
    return `Anahtarın bitiş tarihi: ${t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}` + (gun < 0 ? ' (süresi dolmuş)' : ` (${gun} gün kaldı)`);
  };
  function hataGoster(msg) {
    const k = $('#hataKutu'); if (!k) return;
    k.replaceChildren(h('b', { text: 'Yayınlanamadı: ' }), msg + ' ',
      h('button', { class: 'b sm', type: 'button', text: 'Yayın ayarlarını aç', onclick: () => openDrawer('yayin') }),
      h('button', { class: 'b sm ghost', type: 'button', text: 'Kapat ✕', onclick: () => { k.hidden = true; } }));
    k.hidden = false;
  }
  const repoPath = p => { const pre = (gh().klasor || '').replace(/^\/+|\/+$/g, ''); return pre ? `${pre}/${p}` : p; };

  async function api(method, url, body) {
    const g = gh();
    // no-store: GitHub'ın "son durum" yanıtı önbellekten gelirse yayın "not a fast forward" hatası verir
    const r = await fetch(`https://api.github.com/repos/${g.sahip}/${g.depo}${url}`, {
      method, cache: 'no-store', headers: { Authorization: `Bearer ${g.anahtar}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    try { sureYaz(r); } catch (e) {}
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
    // Yayından önce kısa denetim: boş kutular, yarım kalan gönderi satırı (gizli projeler hariç)
    const sorun = [];
    (data.projeler || []).filter(p => !p.gizli).forEach(p => (p.bolumler || []).forEach((b, i) => {
      const ad = `${p.baslik1} ${p.baslik2}`.trim() + ` · ${i + 1}. bölüm`;
      if (b.tur === 'duzen') {
        const n = (DZ[b.duzen] || {}).n;
        const bos = n > 0 ? Array.from({ length: n }, (_, j) => (b.ogeler || [])[j]).filter(o => !(o && o.src)).length : 0;
        if (bos) sorun.push(`${ad}: ${bos} boş kutu`);
        if (n === 0 && !(b.ogeler || []).some(o => o && o.src)) sorun.push(`${ad}: hiç görsel yok`);
        if (b.duzen === 'akis') { const k = (b.ogeler || []).filter(o => o && o.src).length; if (k % 3) sorun.push(`${ad}: ${k} gönderi, son satır yarım`); }
      } else if (b.tur === 'sayfa') {
        const bos = (b.ogeler || []).filter(o => o.tur !== 'yazi' && !o.src).length;
        if (bos) sorun.push(`${ad}: ${bos} boş kutu`);
      }
    }));
    if (sorun.length && !confirm('Yayından önce bir bak:\n\n• ' + sorun.slice(0, 12).join('\n• ') + (sorun.length > 12 ? `\n• … ve ${sorun.length - 12} tane daha` : '') + '\n\nYine de yayınlansın mı?')) { toast('Yayınlanmadı. Boş kutuları doldurup tekrar dene.'); return; }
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
      files.forEach(([p]) => { delete pending[p]; depo.sil(p); });
      baseline = JSON.stringify(data);
      store.del('za-taslak');
      say('Yayınlandı ✓ Site 1–2 dakika içinde güncellenir.');
      updateStatus('Yayınlandı ✓', 'ok');
      const hk = $('#hataKutu'); if (hk) hk.hidden = true;
      const s = gh().sure, gun = s ? Math.ceil((new Date(s) - Date.now()) / 864e5) : null;
      toast(gun != null && gun <= 14 ? `Yayınlandı! Anahtarın ${gun} gün sonra bitiyor; yenisini oluşturmayı unutma.` : 'Yayınlandı! Site 1–2 dakika içinde güncellenir.');
      setTimeout(updateStatus, 4000);
    } catch (e) {
      updateStatus('Yayınlanamadı', 'dirty');
      if (log) log.textContent += 'Hata: ' + e.message + '\n';
      const m = e && e.message === 'Failed to fetch' ? 'İnternete ya da GitHub\'a ulaşılamadı. Bağlantını kontrol edip tekrar dene; değişikliklerin bu tarayıcıda duruyor.' : e.message;
      hataGoster(m + ' Değişikliklerin kaybolmadı.');
      toast('Yayınlanamadı: ' + m);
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
      (() => {
        const c = h('input', { type: 'checkbox' }); c.checked = !!g.hatirla;
        c.addEventListener('change', () => { g.hatirla = c.checked; ghSave(g); toast(c.checked ? 'Anahtar bu cihazda hatırlanacak.' : 'Anahtar sadece bu sekme açıkken saklanacak.'); });
        return h('div', { class: 'fld' }, h('label', { class: 'chk' }, c, 'Bu cihazda hatırla'),
          h('div', { class: 'hint', text: 'Kendi bilgisayarında işaretli bırakabilirsin. Başka birinin bilgisayarındaysan işaretleme: sekmeyi kapatınca anahtar silinir.' }));
      })(),
      (() => {
        const d = h('input', { type: 'date' }); const s = g.sure ? new Date(g.sure) : null;
        if (s && !isNaN(s)) d.value = s.toISOString().slice(0, 10);
        d.addEventListener('change', () => { g.sure = d.value ? new Date(d.value + 'T23:59:00').toISOString() : undefined; ghSave(g); const sb = $('#sureBilgi'); if (sb) sb.textContent = sureMetni() || ''; });
        return h('div', { class: 'fld' }, h('label', { text: 'Anahtarın bitiş tarihi' }), d,
          h('div', { class: 'hint', id: 'sureBilgi', text: sureMetni() || 'Anahtarı oluştururken seçtiğin tarih. GitHub bildirirse kendiliğinden dolar; bitmesine 14 gün kala yayınlarken hatırlatırım.' }));
      })(),
      h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' },
        h('button', { class: 'b', type: 'button', text: 'Bağlantıyı test et', onclick: async () => { try { const r = await api('GET', ''); const sb = $('#sureBilgi'); if (sb && sureMetni()) sb.textContent = sureMetni(); toast(`Bağlandı ✓ ${r.full_name}`); } catch (e) { toast(e.message); } } }),
        h('button', { class: 'b pink', type: 'button', text: 'Şimdi yayınla', onclick: publish }),
        h('button', { class: 'b danger', type: 'button', text: 'Anahtarı bu tarayıcıdan sil', onclick: () => { delete g.anahtar; delete g.sure; ghSave(g); store.del('za-gh'); oturum.del('za-gh'); ghSave(g); select('yayin'); toast('Anahtar silindi.'); } })),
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
          data = JSON.parse(baseline); Object.keys(pending).forEach(k => delete pending[k]); depo.temizle(); store.del('za-taslak'); changed(); select(current); toast('Sitedeki hâline dönüldü.');
        } }))
    ];
  }

  // ---------- Çekmece (Tasarım ve ayarlar) ----------
  // Çekmecede sadece üç şey olur: Tasarım, Ayarlar (tek sayfa) ve tek bir projenin ayarları.
  // Yazılar, görseller, listeler sayfanın üstünde düzenlenir; burada tekrar edilmez.
  let current = 'tasarim', projPath = null;
  const AYAR = [
    ['genel', 'Adın ve iletişim bilgilerin', () => SECTIONS.find(s => s.id === 'genel').fields.map(f => field(data, f))],
    ['tasarim', 'Renkler ve yazı tipi', () => SECTIONS.find(s => s.id === 'tasarim').fields.flatMap(g => g.fields || [g]).map(f => field(data, { ...f, hint: undefined }))],
    ['kategoriler', 'Proje kategorileri', () => [h('p', { class: 'intro', text: 'Projeler sayfasındaki filtre düğmeleri.' }), ...SECTIONS.find(s => s.id === 'kategoriler').fields.map(f => field(data, f))]],
    ['gorunum', 'Google ve paylaşım önizlemesi', () => SECTIONS.find(s => s.id === 'gorunum').fields.map(f => field(data, f))],
    ['yayin', 'Yayın bağlantısı (GitHub)', () => settingsView().slice(1)],
    ['yedek', 'Yedek ve geri alma', () => backupView().slice(1)]
  ];
  function buildSide() { $('#side').style.display = 'none'; }
  // Projeler ve Ayarlar artık yan panel değil, ortada açılan bir pencere
  function openDrawer(id) { $('#drawer').classList.add('open'); document.body.classList.add('modal'); select(id); }
  function closeDrawer() { $('#drawer').classList.remove('open'); document.body.classList.remove('modal'); }
  function select(id) {
    if (id === 'projeler' && !projPath) id = 'genel';
    current = id;
    const open = $('#drawer').classList.contains('open');
    $('#settingsBtn').classList.toggle('on', open && id !== 'tasarim' && id !== 'projeler' && id !== 'yonetim' && id !== 'secim');
    $('#projectsBtn').classList.toggle('on', open && (id === 'yonetim' || id === 'projeler'));
    const main = $('#main'); main.replaceChildren(); main.scrollTop = 0;
    if (id === 'yonetim') { $('#drTitle').textContent = 'Projeler'; projectManager(main); return; }
    if (id === 'secim' && secim && secimGecerli()) { $('#drTitle').textContent = secim.ad || 'Seçili'; secimView(main); return; }
    if (id === 'secim') id = current = 'tasarim';
    if (id === 'tasarim') {
      $('#drTitle').textContent = 'Site geneli';
      const s = SECTIONS.find(x => x.id === 'tasarim');
      const tum = s.fields.flatMap(g => g.fields || [g]).map(f => ({ ...f, hint: undefined }));
      const ANA = ['gorunum.vurgu', 'gorunum.zemin', 'gorunum.tema', 'gorunum.yaziTipi'];
      main.append(h('div', { class: 'group' }, tum.filter(f => ANA.includes(f.k)).map(f => field(data, f))));
      main.append(daha('site', tum.filter(f => !ANA.includes(f.k)).map(f => field(data, f))));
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
  // ---------- Serbest sayfa kütüphanesi (şablonlar, kutu yerleştirme) — önizleme de bunu kullanır ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LIB = (() => {
    const C12 = 12;
    const ORAN = [['16:9', 'Yatay 16:9', 7, 16 / 9], ['3:2', 'Yatay 3:2', 8, 1.5], ['4:3', 'Yatay 4:3', 9, 4 / 3], ['21:9', 'Panorama 21:9', 5, 21 / 9], ['1:1', 'Kare', 12, 1], ['4:5', 'Dikey 4:5', 15, 0.8], ['serbest', 'Serbest (kare hücreler)', 8, 0]];
    const oranOf = b => (b.oran === 'ozel' && +b.ar > 0 ? +b.ar : (ORAN.find(r => r[0] === b.oran) || [])[3]) || C12 / (+b.satir || 8);
    // g = [x, y, w, h, tür(telefon | tarayici | yazi), seçenekler]
    const kutu = (g, o = {}) => {
      o = { ...(g[5] || {}), ...(o || {}) };
      const [x, y, w, hh, tip] = g;
      if (tip === 'yazi') return { tur: 'yazi', metin: o.metin || 'Yeni yazı', x, y, w, h: hh, font: o.font || 'serif', italik: !!o.italik, kalin: !!o.kalin, boyut: o.boyut || 40, hizala: o.hizala || 'sol', dikey: o.dikey || 'orta', renk: o.renk || '', zemin: '' };
      return { src: o.src || '', alt: o.alt || '', kapak: o.kapak || '', x, y, w, h: hh, cerceve: tip || o.cerceve || '', sigdir: !!o.sigdir, konum: o.konum || (tip === 'tarayici' ? '50% 0%' : ''), olcek: o.olcek || 1, zemin: o.zemin || '' };
    };
    const T = (ad, acik, oran, satir, k) => ({ ad, acik, oran, satir, k });
    const SABLON = [
      T('Tam görsel', 'Tek büyük görsel ya da yatay video.', '16:9', 7, [[1, 1, 12, 7]]),
      T('İkili', 'İki eşit görsel yan yana.', '16:9', 7, [[1, 1, 6, 7], [7, 1, 6, 7]]),
      T('İki reels', 'İki dikey video yan yana, ortada.', 'serbest', 7, [[3, 1, 4, 7], [7, 1, 4, 7]]),
      T('Üç reels', 'Üç dikey video yan yana.', 'serbest', 7, [[1, 1, 4, 7], [5, 1, 4, 7], [9, 1, 4, 7]]),
      T('Büyük + iki küçük', 'Solda büyük, sağda üst üste iki görsel.', '3:2', 8, [[1, 1, 8, 8], [9, 1, 4, 4], [9, 5, 4, 4]]),
      T('Mozaik', 'Dört görsel, farklı boylarda.', '3:2', 8, [[1, 1, 5, 8], [6, 1, 7, 4], [6, 5, 3, 4], [9, 5, 4, 4]]),
      T('Üç telefon', 'Üç ekran, telefon çerçevesinde.', '16:9', 7, [[1, 1, 4, 7, 'telefon'], [5, 1, 4, 7, 'telefon'], [9, 1, 4, 7, 'telefon']]),
      T('Tarayıcı + telefon', 'Web sitesi: masaüstü ve mobil birlikte.', '16:9', 7, [[1, 1, 9, 7, 'tarayici'], [10, 1, 3, 7, 'telefon']]),
      T('Gönderi üçlüsü', 'Instagram 4:5 gönderileri ya da bir carousel.', 'serbest', 5, [[1, 1, 4, 5], [5, 1, 4, 5], [9, 1, 4, 5]]),
      T('Gönderi ızgarası', '3×3 Instagram profili gibi.', 'serbest', 15, [0, 1, 2].flatMap(r => [0, 1, 2].map(c => [1 + c * 4, 1 + r * 5, 4, 5]))),
      T('Logo sayfası', 'Büyük logo, yanında iki küçük kutu.', '16:9', 7, [[1, 1, 8, 7], [9, 1, 4, 4], [9, 5, 4, 3]]),
      T('Dört kare', 'Dört eşit görsel yan yana.', 'serbest', 3, [[1, 1, 3, 3], [4, 1, 3, 3], [7, 1, 3, 3], [10, 1, 3, 3]]),
      T('Yazı + görsel', 'Solda başlık ve kısa metin, sağda görsel.', '16:9', 7, [[1, 1, 5, 7, 'yazi', { metin: 'Başlık *italik*', boyut: 56, dikey: 'orta' }], [7, 1, 6, 7]]),
      T('Başlık sayfası', 'Ortada büyük bir başlık; bölümler arası için.', 'serbest', 2, [[1, 1, 12, 2, 'yazi', { metin: 'Bölüm *adı*', boyut: 88, hizala: 'orta', dikey: 'orta' }]])
    ];
    const yeniSayfa = t => ({ tur: 'sayfa', baslik1: '', baslik2: '', not: '', url: '', oran: t.oran, satir: t.satir, bosluk: 12, zemin: '', kose: '', genislik: 100, ogeler: (t.k || []).map(g => kutu(g)) });
    // Satır sayısı değişince satır yüksekliği aynı kalsın (sayfa uzar / kısalır, kutular ezilmez)
    function satirDegis(s, R2) {
      const R = +s.satir || 0;
      if (R && s.oran && s.oran !== 'serbest') { s.ar = +(oranOf(s) * R / R2).toFixed(4); s.oran = 'ozel'; }
      s.satir = R2;
    }
    // Boş yer bul; yoksa sayfa aşağı doğru uzar
    function yerlestir(s, it) {
      s.ogeler = s.ogeler || [];
      const R = s.satir == null ? 8 : +s.satir, w = Math.min(C12, +it.w || 4), hh = +it.h || 4, dolu = new Set();
      s.ogeler.forEach(k => { for (let y = +k.y; y < +k.y + +k.h; y++) for (let x = +k.x; x < +k.x + +k.w; x++) dolu.add(x + ',' + y); });
      const bos = (x, y) => { for (let j = y; j < y + hh; j++) for (let i = x; i < x + w; i++) if (dolu.has(i + ',' + j)) return false; return true; };
      for (let y = 1; y + hh - 1 <= R; y++) for (let x = 1; x + w - 1 <= C12; x++) if (bos(x, y)) { s.ogeler.push({ ...it, x, y, w, h: hh }); return true; }
      satirDegis(s, R + hh);
      s.ogeler.push({ ...it, x: 1, y: R + 1, w, h: hh });
      return true;
    }
    function sabloUygula(b, t) {
      const eski = (b.ogeler || []).filter(o => o.src);
      let j = 0;
      const ogeler = t.k.map(g => (g[4] === 'yazi' ? kutu(g) : kutu(g, eski[j++])));
      const s = { ...b, tur: 'sayfa', oran: t.oran, satir: t.satir, ogeler };
      delete s.ar;
      eski.slice(j).forEach(o => yerlestir(s, kutu([1, 1, 4, 4], o)));
      return s;
    }
    function sayfayaCevir(b) {
      const s = { tur: 'sayfa', baslik1: b.baslik1 || '', baslik2: b.baslik2 || '', not: b.not || '', url: '', oran: 'serbest', satir: 0, bosluk: 12, zemin: '', kose: '', genislik: 100, ogeler: [] };
      const web = b.tur === 'web', vid = b.tur === 'video';
      (b.ogeler || []).forEach((o, i) => yerlestir(s, kutu(web ? [1, 1, i ? 3 : 9, 7, i ? 'telefon' : 'tarayici'] : vid && !o.buyuk ? [1, 1, 4, 7] : vid ? [1, 1, 12, 7] : [1, 1, 4, 4], o)));
      s.satir = Math.max(1, s.satir);
      return s;
    }
    function sketch(t) {
      const R = +t.satir || 8, ar = oranOf({ oran: t.oran, satir: R }), W = 120, H = Math.min(120, W / ar), cw = W / C12, rh = H / R;
      let s = `<rect width="${W}" height="${H.toFixed(2)}" rx="4" fill="#f3f2f1"/>`;
      (t.k || []).forEach(g => {
        const x = (g[0] - 1) * cw + 1.5, y = (g[1] - 1) * rh + 1.5, w = g[2] * cw - 3, hh = g[3] * rh - 3;
        if (g[4] === 'telefon') { const pw = Math.min(w, hh * 9 / 19.5), ph = pw * 19.5 / 9; s += `<rect x="${x + (w - pw) / 2}" y="${y + (hh - ph) / 2}" width="${pw}" height="${ph}" rx="${pw * .15}" fill="#101820" fill-opacity=".85"/>`; }
        else if (g[4] === 'tarayici') s += `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="2" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${Math.min(5, hh * .12)}" fill="#c9c6c2"/>`;
        else if (g[4] === 'yazi') { const n = Math.max(1, Math.min(3, Math.floor(hh / 9))); for (let i = 0; i < n; i++) s += `<rect x="${x + 3}" y="${(y + hh / 2 - n * 4.5 + i * 9 + 2).toFixed(1)}" width="${((w - 6) * (i === n - 1 && n > 1 ? .55 : .9)).toFixed(1)}" height="5" rx="2.5" fill="#101820" fill-opacity=".6"/>`; }
        else s += `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="2" fill="#101820" fill-opacity=".22"/>`;
      });
      return `<svg viewBox="0 0 ${W} ${H.toFixed(2)}" aria-hidden="true">${s}</svg>`;
    }
    return { C12, ORAN, oranOf, kutu, SABLON, yeniSayfa, satirDegis, yerlestir, sabloUygula, sayfayaCevir, sketch };
  })();
  window.__zaSayfaLib = LIB;

  // ---------- Hazır düzenler (bölüm türü "duzen"; çizimi app.js'te) ----------
  const R_ = (x, y, w, hh, ek = 'fill="currentColor"') => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="2" ${ek}/>`;
  const D_ = (id, ad, n, kat, acik, ip, ik) => ({ id, ad, n, kat, acik, ip, ik });
  const DUZEN = [
    D_('logo', 'Logo sunumu', 3, 'marka', 'Logo koyu, açık ve vurgu zeminde; zemin renklerini sen seçersin.', ['Logo (büyük kutu)', 'Logo / sembol', 'Logo / sembol'], R_(0, 2, 27, 26) + R_(29, 2, 15, 12, 'fill="currentColor" opacity=".6"') + R_(29, 16, 15, 12, 'fill="currentColor" opacity=".35"')),
    D_('palet', 'Renk paleti', -1, 'marka', 'Renk kodlarıyla palet; görsel gerekmez.', [], R_(0, 2, 16, 26, 'fill="#101820"') + R_(18, 2, 11, 26, 'fill="#d39aa8"') + R_(31, 2, 7, 26, 'fill="#e9e2d6" stroke="#ccc"') + R_(40, 2, 4, 26, 'fill="#2b3a49"')),
    D_('buyuk', 'Büyük ve iki', 3, 'marka', 'Solda büyük görsel, sağda üst üste iki görsel.', ['Ana görsel', 'Görsel', 'Görsel'], R_(0, 2, 28, 26) + R_(30, 2, 14, 12) + R_(30, 16, 14, 12)),
    D_('mozaik', 'Mozaik', 5, 'marka', 'Bir büyük, dört küçük görsel; uygulamalar ve detaylar için.', ['Ana görsel', 'Görsel', 'Görsel', 'Görsel', 'Görsel'], R_(0, 2, 22, 26) + R_(24, 2, 9, 12) + R_(35, 2, 9, 12) + R_(24, 16, 9, 12) + R_(35, 16, 9, 12)),
    D_('yazili', 'Görsel ve yazı', 1, 'marka', 'Bir görsel ve yanında başlık ile kısa açıklama.', ['Görsel'], R_(0, 3, 24, 24) + R_(28, 8, 16, 3) + R_(28, 14, 12, 2, 'fill="currentColor" opacity=".6"') + R_(28, 18, 14, 2, 'fill="currentColor" opacity=".6"')),
    D_('akis', 'Gönderi akışı', 0, 'sosyal', 'Instagram profili gibi 3 sütun; istediğin kadar gönderi.', ['Gönderi'], [0, 1, 2].map(i => [0, 1].map(j => R_(6 + i * 11, 4 + j * 12, 10, 11)).join('')).join('')),
    D_('yukselen', 'Yükselen üçlü', 3, 'sosyal', 'Üç dik görsel, ortadaki yukarıda; öne çıkan gönderiler için.', ['Dik görsel', 'Dik görsel', 'Dik görsel'], R_(0, 8, 13, 18) + R_(15.5, 3, 13, 18) + R_(31, 8, 13, 18)),
    D_('serit', 'Kayan şerit', 0, 'sosyal', 'Yana kaydırılan görseller; carousel ve seriler için.', ['Görsel'], R_(0, 4, 12, 22) + R_(14, 4, 12, 22) + R_(28, 4, 12, 22) + R_(42, 4, 4, 22, 'fill="currentColor" opacity=".5"')),
    D_('reels', 'Dikey videolar', 0, 'video', 'Reels ve story videoları yan yana.', ['Dikey video'], R_(4, 1, 10, 28) + R_(17, 1, 10, 28) + R_(30, 1, 10, 28)),
    D_('video', 'Tek video', 1, 'video', 'Tek bir yatay video, geniş ve sesi açılabilir.', ['Yatay video'], R_(0, 3, 44, 25) + '<path d="M19 10l8 5-8 5z" fill="#fff"/>'),
    D_('tam', 'Tam sayfa', 1, 'video', 'Tek büyük görsel ya da video, sayfa genişliğinde.', ['Görsel ya da video'], R_(0, 2, 44, 26)),
    D_('kitap', 'Sayfası çevrilen kitap', 0, 'yayin', 'Tıklayınca ya da kaydırınca sayfaları çevrilen kitap; istediğin kadar sayfa. Sayfa oranı ve boyutu ayarlanır.', ['Sayfa'], R_(0, 1, 44, 28, 'fill="currentColor" opacity=".25"') + R_(5, 6, 17, 19) + R_(22, 6, 17, 19, 'fill="currentColor" opacity=".7"') + '<path d="M22 6 Q31 9 34 24 L22 25z" fill="currentColor" opacity=".45"/>'),
    D_('kapak', 'Kitap kapağı', 1, 'yayin', 'Kapak, renkli zemin üstünde kitap gibi gölgeli.', ['Kapak (2:3)'], R_(0, 1, 44, 28, 'fill="currentColor" opacity=".25"') + R_(16, 4, 13, 22)),
    D_('acilim', 'Kitap açılımı', 2, 'yayin', 'Açık kitap gibi çift sayfa, ortada cilt gölgesi.', ['Sol sayfa', 'Sağ sayfa'], R_(0, 1, 44, 28, 'fill="currentColor" opacity=".25"') + R_(6, 5, 16, 20) + R_(22, 5, 16, 20, 'fill="currentColor" opacity=".7"')),
    D_('kaydir', 'Kaydırmalı ikili', 2, 'yayin', 'Büyük dik görsel ve aşağıda küçük görsel ile not.', ['Dik görsel', 'Kare görsel'], R_(0, 1, 24, 26) + R_(28, 9, 16, 16)),
    D_('cihaz', 'Cihaz sahnesi', 2, 'web', 'Tarayıcı penceresi ve önünde telefon.', ['Masaüstü ekran görüntüsü', 'Telefon ekranı'], R_(0, 2, 36, 22, 'fill="currentColor" opacity=".6"') + R_(33, 11, 10, 18)),
    D_('telefon', 'Telefon sahnesi', 3, 'web', 'Renkli zeminde üç telefon ekranı.', ['Telefon ekranı', 'Telefon ekranı', 'Telefon ekranı'], R_(0, 1, 44, 28, 'fill="currentColor" opacity=".3"') + R_(8, 7, 8, 16) + R_(18, 4, 8, 20) + R_(28, 7, 8, 16))
  ];
  const DZ = Object.fromEntries(DUZEN.map(d => [d.id, d]));
  const DZ_KAT = [['marka', 'Marka sunumu'], ['sosyal', 'Sosyal medya'], ['video', 'Video ve tam görsel'], ['yayin', 'Kitap ve yayın'], ['web', 'Web ve ekranlar']];
  const dzIkon = id => `<svg class="dzik" viewBox="-3 -3 50 36" aria-hidden="true">${DZ[id].ik}</svg>`;
  const PALET0 = () => [{ ad: 'Ana renk', hex: '#101820' }, { ad: 'Vurgu', hex: '#d39aa8' }, { ad: 'Zemin', hex: '#e9e2d6' }];
  const bosOge = () => ({ src: '', alt: '', kapak: '' });
  function yeniDuzen(id, b1 = '', b2 = '') {
    const d = DZ[id], b = { tur: 'duzen', duzen: id, baslik1: b1, baslik2: b2, not: '', ogeler: d.n > 0 ? Array.from({ length: d.n }, bosOge) : [] };
    if (id === 'palet') b.renkler = PALET0();
    if (id === 'logo') b.zeminler = ['#101820', '#f4f1ec', '#d39aa8'];
    return b;
  }
  // Düzen değişir; görseller silinmez, sırayla yeni düzenin yuvalarına geçer (fazlası saklanır)
  function duzenDegis(b, id) {
    const n = DZ[id].n, dolu = (b.ogeler || []).filter(o => o && o.src);
    b.duzen = id;
    b.ogeler = n > 0 ? [...dolu, ...Array.from({ length: Math.max(0, n - dolu.length) }, bosOge)] : dolu;
    if (id === 'palet' && !(b.renkler || []).length) b.renkler = PALET0();
    if (id === 'logo' && !b.zeminler) b.zeminler = ['#101820', '#f4f1ec', '#d39aa8'];
  }
  // Dosyaları yerleştir: önce boş yuvalar, sonra sona
  function duzeneKoy(b, ogeler) {
    const n = DZ[b.duzen] ? DZ[b.duzen].n : 0; b.ogeler = b.ogeler || [];
    ogeler.forEach(o => { const j = n > 0 ? b.ogeler.findIndex((x, k) => k < n && !(x && x.src)) : -1; if (j >= 0) b.ogeler[j] = { ...b.ogeler[j], ...o }; else b.ogeler.push(o); });
    return n > 0 ? Math.max(0, b.ogeler.filter(o => o && o.src).length - n) : 0;
  }
  // Hazır düzeni tuvale (serbest sayfaya) çevir: görseller benzer yerleşimle kutulara geçer
  function duzenTuval(b) {
    const d = b.duzen, g = (b.ogeler || []).filter(o => o && o.src);
    const s = { tur: 'sayfa', baslik1: b.baslik1 || '', baslik2: b.baslik2 || '', not: b.not || '', url: '', oran: 'serbest', satir: 0, bosluk: 12, zemin: '', kose: '', genislik: 100, ogeler: [] };
    const koy = (gg, o) => s.ogeler.push(LIB.kutu(gg, o));
    const yer = {
      tam: [[1, 1, 12, 6]], video: [[1, 1, 12, 7]], kapak: [[5, 1, 4, 6]], acilim: [[1, 1, 6, 8], [7, 1, 6, 8]],
      buyuk: [[1, 1, 8, 8], [9, 1, 4, 4], [9, 5, 4, 4]], logo: [[1, 1, 7, 8], [8, 1, 5, 4], [8, 5, 5, 4]],
      kaydir: [[1, 1, 7, 9], [8, 3, 5, 5]], yukselen: [[1, 2, 4, 6], [5, 1, 4, 6], [9, 2, 4, 6]],
      mozaik: [[1, 1, 6, 6], [7, 1, 3, 3], [10, 1, 3, 3], [7, 4, 3, 3], [10, 4, 3, 3]], yazili: [[1, 1, 7, 6]],
      telefon: [[1, 1, 4, 8, 'telefon'], [5, 1, 4, 8, 'telefon'], [9, 1, 4, 8, 'telefon']], cihaz: [[1, 1, 9, 7, 'tarayici'], [10, 1, 3, 7, 'telefon']]
    }[d];
    if (yer) g.forEach((o, i) => { if (yer[i]) koy(yer[i], { ...o, zemin: d === 'logo' ? ((b.zeminler || [])[i] || '') : '', sigdir: d === 'logo' || o.sigdir }); else LIB.yerlestir(s, LIB.kutu([1, 1, 4, 4], o)); });
    else { const w = d === 'reels' ? 4 : 4, hh = d === 'reels' ? 7 : 5; g.forEach((o, i) => koy([1 + (i % 3) * 4, 1 + Math.floor(i / 3) * hh, w, hh], o)); }
    if (d === 'yazili') koy([8, 1, 5, 6, 'yazi'], { metin: `${b.yaziBaslik || 'Başlık'}`, boyut: 44, dikey: 'orta' });
    if (d === 'palet') (b.renkler || []).forEach((r, i) => s.ogeler.push({ tur: 'yazi', metin: `${r.ad}\n${r.hex.toUpperCase()}`, x: 1 + i * 2, y: 1, w: 2, h: 6, font: 'sans', italik: false, kalin: false, boyut: 16, hizala: 'sol', dikey: 'alt', renk: '', zemin: r.hex }));
    s.satir = Math.max(1, ...s.ogeler.map(k => +k.y + +k.h - 1));
    return s;
  }

  // ---------- Şablon seçiciler (sayfa ve proje) ----------
  const kart = (svg, ad, acik, fn) => { const c = h('button', { type: 'button', class: 'c', onclick: fn }); c.innerHTML = svg + `<b>${esc(ad)}</b>` + (acik ? `<small>${esc(acik)}</small>` : ''); return c; };
  function secici(baslik, alt) {
    document.querySelectorAll('.za-pick').forEach(x => x.remove());
    const ov = h('div', { class: 'za-pick' }), box = h('div', { class: 'in' });
    const close = () => ov.remove();
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    box.append(h('button', { class: 'x', type: 'button', text: 'Kapat ✕', onclick: close }), h('h3', { text: baslik }), h('p', { class: 'sub', text: alt }));
    ov.append(box); document.body.append(ov);
    const bolum = (t, sub) => { const g = h('div', { class: 'grid' }); box.append(h('h4', { text: t }), sub ? h('p', { class: 'sub', text: sub }) : '', g); return g; };
    return { close, bolum };
  }
  // Kendi şablonun: tuvaldeki kutuların yerleşimi (görseller olmadan) saklanır
  const kendiSablon = t => { const s = LIB.yeniSayfa(t); if (t.ar) s.ar = t.ar; if (t.bosluk != null) s.bosluk = t.bosluk; if (t.kose) s.kose = t.kose; return s; };
  // arrYol dizisinin index sırasına yeni bölüm ekler; uygulaYol verilirse o tuvale şablon uygular
  function sayfaSec(arrYol, index, uygulaYol) {
    const m = secici(uygulaYol ? 'Şablon uygula' : 'Yeni bölüm',
      uygulaYol ? 'Görsellerin sırayla yeni şablonun kutularına yerleşir; hiçbiri silinmez.' : 'Hazır bir düzen seç: kutular yerinde gelir, görselleri üstlerine bırakırsın. Kendi düzenini kurmak istersen en alttaki tuvali seç.');
    const yerlestirB = (b, mesaj) => {
      let arr = veri(arrYol); if (!Array.isArray(arr)) { arr = []; setP(data, arrYol, arr); }
      const i = Math.min(index ?? arr.length, arr.length);
      arr.splice(i, 0, b);
      const yol = arrYol + '.' + i;
      const sp = b.tur === 'sayfa' ? { tip: 'sayfa', yol, ad: 'Sayfa ' + (i + 1) } : { tip: 'bolum', yol, ad: 'Bölüm ' + (i + 1) };
      uygula(sp); window.__zaInspect(sp);
      setTimeout(() => { try { const el = frame.contentDocument.querySelector(`[data-s="${yol}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }, 80);
      toast(mesaj);
    };
    const ekle = t => {
      m.close();
      if (uygulaYol) { setP(data, uygulaYol, LIB.sabloUygula(veri(uygulaYol), t)); uygula(); return; }
      yerlestirB(t.kendi ? kendiSablon(t) : LIB.yeniSayfa(t), 'Tuval eklendi. Boş kutuya görsel sürükle ya da boş hücrelerde sürükleyerek yeni kutu çiz.');
    };
    if (!uygulaYol) {
      DZ_KAT.forEach(([k, ad]) => {
        const g = m.bolum(ad, '');
        DUZEN.filter(d => d.kat === k).forEach(d => g.append(kart(dzIkon(d.id), d.ad, d.acik, () => { m.close(); yerlestirB(yeniDuzen(d.id, 'Yeni', 'bölüm'), 'Bölüm eklendi. Görselleri kutulara sürükle ya da kutuya çift tıkla.'); })));
      });
      const ks = data.sablonlar || [];
      if (ks.length) {
        const gk = m.bolum('Kendi şablonların', 'Tuvalde "Şablon olarak kaydet" dediğin düzenler.');
        ks.forEach((t, j) => {
          const c = kart(LIB.sketch(t), t.ad, '', () => ekle({ ...t, kendi: true }));
          const sil = h('button', { type: 'button', class: 'sil', text: 'Sil', title: 'Bu şablonu listeden kaldır', onclick: e => { e.stopPropagation(); if (!confirm(`"${t.ad}" şablonu silinsin mi?`)) return; ks.splice(j, 1); changed(false); m.close(); sayfaSec(arrYol, index); } });
          g_ekle(gk, c, sil);
        });
      }
      const g2 = m.bolum('Tuval: kendin kur', 'Boş bir çalışma yüzeyi. Kutuları boş hücrelerde sürükleyerek çizersin; kutular 12 sütunlu ızgaraya oturur.');
      LIB.ORAN.forEach(([v, l, satir]) => { const t = { oran: v, satir, k: [] }; g2.append(kart(LIB.sketch(t), 'Boş tuval · ' + l, '', () => ekle(t))); });
    }
    const g = m.bolum(uygulaYol ? 'Tuval şablonları' : 'Tuval şablonları (sonra serbestçe değiştirilebilir)', 'Kutular yerinde gelir; içlerini doldurman yeterli.');
    LIB.SABLON.forEach(t => g.append(kart(LIB.sketch(t), t.ad, t.acik, () => ekle(t))));
  }
  const g_ekle = (g, c, sil) => { const w = h('div', { class: 'kw' }, c, sil); g.append(w); };
  window.__zaSayfaSec = (yol, i) => sayfaSec(yol, i);
  // [ad, açıklama, [[başlık, italik kısım, düzen]]]; düzen "tuval" = boş serbest sayfa
  const PROJE_SABLON = [
    ['Marka kimliği sunumu', 'Logo, renk paleti, yazı, uygulamalar ve sosyal medya.', [['Logo', '', 'logo'], ['Renk', 'paleti', 'palet'], ['Yazı', 'karakteri', 'yazili'], ['Uygulamalar', '', 'mozaik'], ['Sosyal', 'medya', 'yukselen']]],
    ['Sosyal medya', 'Gönderiler profil gibi, öne çıkanlar ve dikey videolar.', [['Gönderiler', '', 'akis'], ['Öne', 'çıkanlar', 'yukselen'], ['Reels', '', 'reels']]],
    ['Sadece logo', 'Logo tek başına: sunum, animasyon ve varyasyonlar.', [['Logo', '', 'logo'], ['Logo', 'animasyonu', 'tam'], ['Varyasyonlar', '', 'buyuk']]],
    ['Video', 'Tek bir video işi ve ondan kareler.', [['Film', '', 'video'], ['Kareler', '', 'serit']]],
    ['Kitap ve yayın', 'Kapak, iç sayfa açılımları ve detaylar.', [['Kapak', '', 'kapak'], ['İç', 'sayfalar', 'acilim'], ['Bir açılım', 'daha', 'acilim'], ['Detaylar', '', 'kaydir']]],
    ['Web sitesi', 'Tarayıcı ve telefonda arayüz, ekranlar.', [['Ana', 'sayfa', 'cihaz'], ['Mobil', '', 'telefon'], ['Ekranlar', '', 'mozaik']]],
    ['Boş proje', 'Tek boş tuval; düzeni kendin kurarsın.', [['', '', 'tuval']]]
  ];
  const projeBolumu = ([b1, b2, id]) => (id === 'tuval' ? LIB.yeniSayfa({ oran: '16:9', satir: 7, k: [] }) : yeniDuzen(id, b1, b2));
  function projeSec() {
    const m = secici('Yeni proje', 'İşin türüne göre bir başlangıç seç. Bölümler hazır gelir; görsellerini kutulara sürükleyip bırakman yeterli. Her şeyi sonra değiştirebilirsin.');
    const g = m.bolum('Proje şablonları', '');
    PROJE_SABLON.forEach(([ad, acik, bolumler]) => {
      const c = kart(`<div class="yigin dzy">${bolumler.slice(0, 4).map(x => (x[2] === 'tuval' ? LIB.sketch({ oran: '16:9', satir: 7, k: [] }) : dzIkon(x[2]))).join('')}</div>`, ad, acik + ' ' + bolumler.map(x => `${x[0]} ${x[1]}`.trim()).filter(Boolean).join(', '), () => {
        m.close();
        const n = { kod: 'yeni-proje-' + Date.now().toString(36).slice(-4), gizli: true, stil: 'klasik', baslik1: 'Yeni', baslik2: 'proje', kapak: '', kapakKonum: '', ozet: 'Kart üzerindeki kısa açıklama.', kategoriler: [], etiketler: ['Etiket'], aciklama: 'Projeyi anlatan birkaç cümle.', bilgiler: [{ etiket: 'Müşteri', deger: 'Müşteri adı', link: '' }, { etiket: 'Yaptıklarım', deger: 'Logo, sosyal medya…', link: '' }], bolumler: bolumler.map(projeBolumu) };
        data.projeler.push(n); secAyarla(null); changed(false); window.__ZA_DRAFT__ = data; showPreview('proje.html?p=' + n.kod);
        toast('Yeni proje eklendi (gizli). Hazır olunca proje kartından "Görünsün" de.');
        if (current === 'yonetim' && $('#drawer').classList.contains('open')) select('yonetim');
      });
      g.append(c);
    });
  }

  // ---------- Seçili şeyin özellikleri (önizlemede bir şeye tıklayınca) ----------
  let secim = null;
  const veri = yol => getP(data, yol);
  const secimGecerli = () => !secim || secim.tip === 'parca' || veri(secim.yol) != null;
  const anahtar = s => (s ? s.tip + ':' + (s.yol || s.k) : '');
  // Önizlemede bir şey seçilince yan panel açılmaz: seçilenin üstünde küçük bir düğme şeridi çıkar
  window.__zaInspect = s => {
    const ayni = anahtar(s) === anahtar(secim);
    secim = s || null;
    barKur();
    if (secim && secimGecerli()) { if (!ayni || !pop) popAc(secim.ad || 'Seçili', m => secimView(m), null, 'secim'); }
    else if (pop) popKapat();
  };
  function secAyarla(s) { secim = s || null; window.__zaSecili = secim; }
  // şeridi ve açıksa küçük ayar penceresini güncelle
  function yenile(zorla) {
    if (zorla && $('#drawer').classList.contains('open') && !['secim', 'tasarim'].includes(current)) { const m = $('#main'), y = m.scrollTop; select(current); m.scrollTop = y; }
    barKur();
    if (pop && pop.dataset.tur === 'secim') { if (secim && secimGecerli()) { const b = pop.querySelector('.main'), y = b.scrollTop; b.replaceChildren(); secimView(b); b.scrollTop = y; } else popKapat(); }
  }

  // ---------- Düğme şeridi ve küçük ayar penceresi ----------
  // Ayarlar sağdaki sabit panelde açılır: bir şeye tıklayınca onun ayarları, hiçbir şey seçili değilken sitenin ayarları.
  let pop = null;
  const yanEl = $('#yan'), yanMain = $('#yanMain'), yanBas = $('#yanBas'), yanGeri = $('#yanGeri');
  function popKapat() { pop = null; yanVarsayilan(); }
  window.__zaPopAcik = () => false; // seçim yalnızca tıklayınca değişir
  function popAc(baslik, doldur, cip, tur = '') {
    pop = yanEl; pop.dataset.tur = tur;
    yanBas.textContent = baslik; yanGeri.hidden = false;
    yanMain.replaceChildren(); yanMain.scrollTop = 0;
    doldur(yanMain);
  }
  yanGeri.addEventListener('click', () => { const w = fw(); try { w.__zaSecimBirak && w.__zaSecimBirak(); } catch (e) {} secAyarla(null); barKur(); popKapat(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && pop && !e.target.closest('input,textarea,select')) yanGeri.click(); });

  // ---------- Site ayarları (sağ panel, hiçbir şey seçili değilken) ----------
  const accAcik = { projeler: true, bu: true };
  const A = (id, ad, icerik) => {
    const b = h('div', { class: 'acc-b' });
    const d = h('details', { class: 'acc' }, h('summary', { text: ad }), b);
    const doldur = () => { if (b.childElementCount) return; [].concat(icerik()).flat().filter(Boolean).forEach(x => b.append(x)); };
    d.open = !!accAcik[id]; if (d.open) doldur();
    d.addEventListener('toggle', () => { accAcik[id] = d.open; if (d.open) doldur(); });
    return d;
  };
  const altB = t => h('div', { class: 'alt-b', text: t });
  const G = () => data.gorunum || (data.gorunum = {});
  // aç/kapa: değeri false olunca kapalı sayılır (varsayılan açık)
  const ac = (k, l, yenidenCiz = true) => {
    const id = 't' + Math.random().toString(36).slice(2, 8), i = h('input', { type: 'checkbox', id });
    i.checked = getP(data, k) !== false;
    i.addEventListener('change', () => { setP(data, k, i.checked ? true : false); liveDesign(); changed(false); if (yenidenCiz) reloadPreview(); });
    return h('div', { class: 'fld' }, h('label', { class: 'chk', for: id }, i, l));
  };
  const tasarimAlani = k => { const f = SECTIONS.find(s => s.id === 'tasarim').fields.flatMap(g => g.fields || [g]).find(x => x.k === k); return f ? field(data, { ...f, hint: undefined }) : null; };
  const segG = (lab, k, opts, def) => seg(lab, opts, String(getP(data, k) ?? def), v => { setP(data, k, v); liveDesign(); changed(false); reloadPreview(); });
  const renkG = (lab, k, def) => field(data, { k, l: lab, t: 'renk', def });
  const SAYFALAR = [['index.html', 'Ana sayfa'], ['projeler.html', 'Projeler'], ['hakkimda.html', 'Hakkımda'], ['iletisim.html', 'İletişim']];
  const baglantiSec = (deger, fn) => {
    const s = h('select', {}); s.append(new Option('Sayfa seç…', ''));
    SAYFALAR.forEach(([v, l]) => s.append(new Option(l, v, false, v === deger)));
    data.projeler.forEach(p => { const v = 'proje.html?p=' + p.kod; s.append(new Option('Proje: ' + p.baslik1 + ' ' + p.baslik2, v, false, v === deger)); });
    (data.kategoriler || []).forEach(k => { const v = 'projeler.html?k=' + k.kod; s.append(new Option('Kategori: ' + k.ad, v, false, v === deger)); });
    s.addEventListener('change', () => s.value && fn(s.value));
    return s;
  };

  function butonAyarlari() {
    return [
      renkG('Buton rengi', 'gorunum.buton.renk', (data.gorunum && data.gorunum.vurgu) || '#d39aa8'),
      renkG('Buton yazısı', 'gorunum.buton.yazi', '#101820'),
      field(data, { k: 'gorunum.buton.kose', l: 'Köşe', t: 'range', min: 0, max: 40, step: 1, unit: 'px', def: 40 }),
      segG('Üstüne gelince', 'gorunum.buton.efekt', [['kalk', 'Kalksın'], ['buyu', 'Büyüsün'], ['parla', 'Parlasın'], ['yok', 'Hiçbiri']], 'kalk')
    ];
  }
  function projelerListesi() {
    const kod = (curPage.match(/[?&]p=([^&]+)/) || [])[1];
    const w = h('div', { class: 'pliste' });
    data.projeler.forEach(p => {
      const row = h('div', { class: 'prow' + (kod && decodeURIComponent(kod) === p.kod ? ' on' : ''), title: 'Projeyi aç' },
        p.kapak ? h('img', { src: mediaURL(p.kapak), alt: '' }) : h('span', { class: 'th' }),
        h('span', { class: 'ad' }, document.createTextNode(p.baslik1 + ' '), h('i', { text: p.baslik2 })),
        h('small', { text: p.gizli ? 'gizli' : '' }));
      row.addEventListener('click', () => showPreview('proje.html?p=' + encodeURIComponent(p.kod)));
      w.append(row);
    });
    return [w, satirB(dug('+ Yeni proje', () => window.__zaOp('newProject'), 'pink'), dug('Sırala, gizle, kopyala', () => openDrawer('yonetim')))];
  }
  function buProje(p, i) {
    const s = { tip: 'proje', yol: 'projeler.' + i, ad: p.baslik1 + ' ' + p.baslik2 };
    return [
      h('div', { class: 'row' }, field(p, { k: 'baslik1', l: 'Proje adı', t: 'text' }), field(p, { k: 'baslik2', l: 'İtalik kısım', t: 'text' })),
      field(p, { k: 'kategoriler', l: 'Alanlar (kategoriler)', t: 'cats' }),
      seg('Sitede', [['0', 'Görünsün'], ['1', 'Gizli']], p.gizli ? '1' : '0', v => { p.gizli = v === '1'; uygula(); }),
      field(p, PROJE.find(f => f.k === 'stil')),
      field(p, { k: 'kapak', l: 'Kapak görseli', t: 'media', accept: 'image/*' }),
      field(p, { k: 'ozet', l: 'Kart metni', t: 'area' }),
      field(p, { k: 'aciklama', l: 'Proje sayfasındaki açıklama', t: 'area' }),
      field(p, { k: 'etiketler', l: 'Etiketler', t: 'strs' }),
      satirB(dug('⧉ Kopyala', () => { const n = clone(p); n.kod = p.kod + '-kopya-' + Date.now().toString(36).slice(-3); n.gizli = true; data.projeler.splice(i + 1, 0, n); uygula(); toast('Proje kopyalandı (gizli).'); }),
        dug('Sil', () => { if (confirm(`"${p.baslik1} ${p.baslik2}" projesi silinsin mi?`)) { data.projeler.splice(i, 1); changed(false); showPreview('projeler.html'); } }, 'danger'))
    ];
  }
  function menuAlani() {
    const m = data.menu || (data.menu = {}), gz = m.gizle || (m.gizle = {});
    const sabit = [['anasayfa', 'Ana Sayfa'], ['projeler', 'Projeler'], ['hakkimda', 'Hakkımda'], ['iletisim', 'İletişim']].map(([k, d]) => {
      const i = h('input', { type: 'text', value: m[k] || d }); i.addEventListener('input', () => { m[k] = i.value; changed(); });
      const c = h('input', { type: 'checkbox', title: 'Menüde göster' }); c.checked = !gz[k]; c.addEventListener('change', () => { gz[k] = !c.checked; changed(false); reloadPreview(); });
      return h('div', { class: 'mrow', style: 'grid-template-columns:1fr 26px' }, i, h('label', { class: 'chk', title: 'Menüde göster' }, c));
    });
    const ek = h('div');
    const ciz = () => {
      ek.replaceChildren();
      (m.ekstra || []).forEach((e, j) => {
        const ad = h('input', { type: 'text', value: e.ad || '', placeholder: 'Düğme yazısı' }); ad.addEventListener('input', () => { e.ad = ad.value; changed(); });
        const ln = h('input', { type: 'text', value: e.link || '', placeholder: 'Bağlantı' }); ln.addEventListener('input', () => { e.link = ln.value; changed(); });
        const sec = baglantiSec(e.link, v => { e.link = v; ln.value = v; changed(); });
        ek.append(h('div', { class: 'mrow' }, ad, ln, h('button', { class: 'x', type: 'button', text: '✕', title: 'Kaldır', onclick: () => { m.ekstra.splice(j, 1); changed(); ciz(); } })),
          h('div', { class: 'mrow', style: 'grid-template-columns:1fr' }, sec));
      });
    };
    ciz();
    return [altB('Düğmeler · kutucuk: menüde görünsün'), ...sabit, altB('Eklenen düğmeler'), ek,
      satirB(dug('+ Düğme ekle', () => { (m.ekstra || (m.ekstra = [])).push({ ad: 'Yeni düğme', link: 'projeler.html' }); changed(); ciz(); }))];
  }
  function yanVarsayilan() {
    if (!yanMain) return;
    pop = null; yanGeri.hidden = true; yanBas.textContent = 'Site ayarları'; delete yanEl.dataset.tur;
    const y = yanMain.scrollTop; yanMain.replaceChildren();
    const kod = (curPage.match(/[?&]p=([^&]+)/) || [])[1], pi = kod ? data.projeler.findIndex(p => p.kod === decodeURIComponent(kod)) : -1;
    const ana = /^index\.html|^$/.test(curPage);
    const ipucu = h('p', { class: 'hint', style: 'padding:10px 14px 4px;margin:0', text: 'Sayfada bir şeye tıkla: ayarları burada açılır. Sürükleyerek taşıyabilirsin.' });
    yanMain.append(ipucu);
    if (pi >= 0) yanMain.append(A('bu', 'Bu proje', () => buProje(data.projeler[pi], pi)));
    yanMain.append(
      A('projeler', 'Projeler', projelerListesi),
      A('anasayfa', 'Ana sayfa bölümleri', () => [
        ac('gorunum.bolum.isler', 'Seçili işler (kategori kartları)'),
        ac('gorunum.bolum.neler', 'Neler yapıyorum'),
        ac('gorunum.bolum.ilet', 'İletişim'),
        ac('gorunum.bolum.serit', 'Kayan yazı şeridi'),
        ac('gorunum.yanKartlar', 'Yandaki iki kart'),
        ac('gorunum.rozetGoster', 'Dönen yuvarlak yazı'),
        ana ? null : satirB(dug('Ana sayfaya git', () => showPreview('index.html')))
      ]),
      A('menu', 'Üst menü', menuAlani),
      A('renk', 'Renkler ve arka plan', () => [
        tasarimAlani('gorunum.vurgu'),
        segG('Arka plan', 'gorunum.zemin', [['sade', 'Düz'], ['sis', 'Sis'], ['kareli', 'Kareli']], 'sade'),
        tasarimAlani('gorunum.zeminYogunluk'),
        segG('Tema', 'gorunum.tema', [['sistem', 'Cihaza göre'], ['acik', 'Açık'], ['koyu', 'Koyu']], 'sistem')
      ]),
      A('yazi', 'Yazı', () => [tasarimAlani('gorunum.yaziTipi'), tasarimAlani('gorunum.baslikBoyut')]),
      A('buton', 'Butonlar', butonAyarlari),
      A('efekt', 'Efektler', () => [
        ac('gorunum.efekt.imlec', 'İmleci izleyen pembe ışık'),
        ac('gorunum.efekt.kapaklar', '"İşler" kelimesinde dönen proje kapakları'),
        ac('gorunum.efekt.giris', 'Kaydırınca beliren bölümler'),
        field(data, { k: 'gorunum.efekt.seritHiz', l: 'Kayan şeridin hızı', t: 'range', min: 0, max: 200, step: 10, unit: '%', def: 100 }),
        tasarimAlani('gorunum.koseler'), tasarimAlani('gorunum.golge')
      ]),
      A('sayfa', 'Sayfa ve projeler', () => [tasarimAlani('gorunum.sayfaGenisligi'), tasarimAlani('gorunum.projeDuzeni'),
        altB('Kategoriler'), ...SECTIONS.find(s => s.id === 'kategoriler').fields.map(f => field(data, f))]),
      ...AYAR.filter(([id]) => ['genel', 'gorunum', 'yayin', 'yedek'].includes(id)).map(([id, l, body]) => A(id, l, body)),
      A('panel', 'Panel görünümü', () => {
        const i = h('input', { type: 'checkbox', id: 'zaKare' }); i.checked = store.get('za-duz') !== '1';
        i.addEventListener('change', () => { store.set('za-duz', i.checked ? '0' : '1'); stage.classList.toggle('duz', !i.checked); });
        return h('div', { class: 'fld' }, h('label', { class: 'chk', for: 'zaKare' }, i, 'Panelin arkasındaki noktalı zemin'));
      })
    );
    yanMain.scrollTop = y;
  }
  function dzSecici(b) {
    const d = DZ[b.duzen] || DZ.buyuk, ds = h('div', { class: 'dzsec' });
    DZ_KAT.forEach(([k, ad]) => {
      ds.append(h('div', { class: 'dzkat', text: ad }));
      DUZEN.filter(x => x.kat === k).forEach(x => {
        const bt = h('button', { type: 'button', class: 'dzb' + (x.id === d.id ? ' on' : ''), title: x.acik, onclick: () => { if (x.id === d.id) return; duzenDegis(b, x.id); uygula(); if (secim) popAc(secim.ad || 'Bölüm', m => secimView(m), null, 'secim'); toast(x.ad + '. Görsellerin korundu.'); } });
        bt.innerHTML = dzIkon(x.id) + `<span>${esc(x.ad)}</span>`; ds.append(bt);
      });
    });
    return ds;
  }
  function barKur() {
    let w, doc; try { w = frame.contentWindow; doc = frame.contentDocument; } catch (e) { return; }
    if (!doc) return;
    doc.querySelectorAll('.za-bar').forEach(x => x.remove());
    const box = doc.querySelector('.za-sel'); if (box) box.classList.remove('za-barli');
    const s = secim;
    if (!s || !secimGecerli() || !box) return;
    if (s.tip !== 'parca' && w.__zaSecYol && w.__zaSecAnahtar && w.__zaSecAnahtar() !== anahtar(s)) w.__zaSecYol(s);
    if (w.__zaSecAnahtar && w.__zaSecAnahtar() !== anahtar(s)) return;
    const bar = doc.createElement('div'); bar.className = 'za-bar';
    const B = (t, fn, cls = '', title = '') => {
      const b = doc.createElement('button'); b.type = 'button'; b.textContent = t; if (cls) b.className = cls; if (title) b.title = title;
      b.addEventListener('pointerdown', e => e.stopPropagation());
      b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); fn(b); });
      bar.append(b); return b;
    };
    const ara = () => bar.append(doc.createElement('i'));
    // ayar düğmesi: tıklayınca ya da imleç üstünde kısa bir süre durunca ayar penceresi açılır
    const ustundeAc = b => b;
    const ayar = (bas = 'Ayarlar') => B('⚙ Ayarlar', () => popAc(s.ad || bas, m => secimView(m), null, 'secim'), 'ayar', 'Ayarlar sağdaki panelde');
    const sil = (t = 'Sil') => B(t, () => { window.__zaSil(); }, 'sil');
    const gorselSec = async (o, coklu) => { const [f] = await dosyaSec(); if (!f) return; const p = await addFile(f); if (p) { o.src = p; if (!o.alt) o.alt = adOf(f); uygula(); } };
    const tasiB = (geri, ileri) => { B(geri[0], () => { const y = tasi(s.yol, -1); if (y) uygula({ ...s, yol: y, ad: s.tip === 'sayfa' ? sayfaAd(y) : s.ad }); }, '', geri[1]); B(ileri[0], () => { const y = tasi(s.yol, 1); if (y) uygula({ ...s, yol: y, ad: s.tip === 'sayfa' ? sayfaAd(y) : s.ad }); }, '', ileri[1]); };
    const o = s.yol ? veri(s.yol) : null;
    if (s.tip === 'kutu') {
      B(o.src ? '↺ Değiştir' : '+ Görsel', () => gorselSec(o));
      if (o.src) B(o.sigdir ? 'Kutuyu doldur' : 'Tamamı görünsün', () => { o.sigdir = !o.sigdir; uygula(); });
      B('⧉', () => window.__zaCogalt(), '', 'Kopyala'); ara(); ayar(); sil();
    } else if (s.tip === 'yazi') {
      B('A−', () => { o.boyut = Math.max(8, (+o.boyut || 32) - 4); uygula(); }, '', 'Küçült');
      B('A+', () => { o.boyut = Math.min(200, (+o.boyut || 32) + 4); uygula(); }, '', 'Büyüt');
      const HZ = { sol: 'Sola', orta: 'Ortaya', sag: 'Sağa' }, sira = ['sol', 'orta', 'sag'];
      B(HZ[o.hizala || 'sol'], () => { o.hizala = sira[(sira.indexOf(o.hizala || 'sol') + 1) % 3]; uygula(); }, '', 'Hizalamayı değiştir');
      B('İtalik', () => { o.italik = !o.italik; uygula(); }, o.italik ? 'on' : '');
      ara(); ayar(); sil();
    } else if (s.tip === 'oge') {
      const by = ustYol(ustYol(s.yol)), b = veri(by) || {};
      B(o.src ? '↺ Değiştir' : '+ Görsel', () => gorselSec(o));
      if (o.src && b.tur === 'duzen' && b.duzen !== 'logo') B(o.sigdir ? 'Kutuyu doldur' : 'Tamamı görünsün', () => { o.sigdir = !o.sigdir; uygula(); });
      ara(); ayar('Görsel'); if (o.src || b.tur !== 'duzen') sil(b.tur === 'duzen' && (DZ[b.duzen] || {}).n > 0 ? 'Boşalt' : 'Sil');
    } else if (s.tip === 'bolum') {
      if (o.tur === 'duzen') {
        B((DZ[o.duzen] || DZ.buyuk).ad + ' ▾', b => popAc('Düzen', m => m.append(dzSecici(o)), b, 'duzen'), '', 'Düzeni değiştir');
        if ((DZ[o.duzen] || {}).n !== -1) B('+ Görsel', async () => { const fs = await dosyaSec(null, true); if (!fs.length) return; const yeni = []; for (const f of fs) { const p = await addFile(f); if (p) yeni.push({ src: p, alt: adOf(f), kapak: '' }); } const t = duzeneKoy(o, yeni); uygula(); if (t) toast(`${t} görsel kutulara sığmadı; saklandı.`); });
      }
      tasiB(['↑', 'Yukarı taşı'], ['↓', 'Aşağı taşı']); ara(); ayar(); sil();
    } else if (s.tip === 'sayfa') {
      B('+ Görsel', async () => { const fs = await dosyaSec(null, true); if (!fs.length) return; for (const f of fs) { const p = await addFile(f); if (p) LIB.yerlestir(o, LIB.kutu([1, 1, 4, 4], { src: p, alt: adOf(f) })); } uygula(); });
      B('+ Yazı', () => { LIB.yerlestir(o, LIB.kutu([1, 1, 6, 2, 'yazi'])); const sp = { tip: 'yazi', yol: s.yol + '.ogeler.' + (o.ogeler.length - 1), sayfa: s.yol, ad: 'Yazı kutusu' }; uygula(sp); });
      tasiB(['↑', 'Yukarı taşı'], ['↓', 'Aşağı taşı']); ara(); ayar(); sil();
    } else if (s.tip === 'proje') {
      B('Aç', () => showPreview('proje.html?p=' + encodeURIComponent(o.kod)));
      B(o.gizli ? 'Göster' : 'Gizle', () => { o.gizli = !o.gizli; uygula(); toast(o.gizli ? 'Proje gizlendi; sitede görünmeyecek.' : 'Proje sitede görünecek.'); }, o.gizli ? 'on' : '');
      tasiB(['←', 'Öne al'], ['→', 'Arkaya al']); ara(); ayar(); sil();
    } else if (s.tip === 'liste') {
      const lk = s.link ? String(getP(data, s.link) || '') : '';
      if (lk && !/^(https?:|mailto:|tel:|\/\/)/i.test(lk)) B('Aç', () => showPreview(lk), '', 'Bağlandığı sayfayı aç');
      tasiB(['↑', 'Önce'], ['↓', 'Sonra']); if (s.link) { ara(); ayar('Bağlantı'); } sil();
    } else if (s.tip === 'parca') {
      B('⚙ ' + (s.ad || 'Ayarlar'), () => popAc(s.ad || 'Ayarlar', m => secimView(m), null, 'secim'), 'ayar');
    } else return;
    box.append(bar); box.classList.add('za-barli');
    try { w.__zaYerles && w.__zaYerles(); } catch (e) {}
  }
  // veri değişti: geçmişe yaz, önizlemeyi yerinde yeniden çiz, paneli güncelle
  function uygula(yeniSecim) {
    if (yeniSecim !== undefined) secAyarla(yeniSecim);
    changed(false); reloadPreview(); yenile();
  }
  let ciziT = 0, ciziSon = 0;
  function canliCiz() { // kaydırıcı oynarken önizleme saniyede birkaç kez çizilir
    const t = Date.now(); clearTimeout(ciziT);
    if (t - ciziSon > 140) { ciziSon = t; reloadPreview(); } else ciziT = setTimeout(() => { ciziSon = Date.now(); reloadPreview(); }, 150);
  }
  const fw = () => { try { return frame.contentWindow || {}; } catch (e) { return {}; } };

  const grp = (lab, ...k) => h('div', { class: 'group' }, lab ? h('div', { class: 'lab', text: lab }) : null, ...k);
  const satirB = (...k) => h('div', { class: 'btnrow' }, ...k);
  // Az kullanılan ayarlar kapalı bir "Diğer ayarlar" kutusunda durur; açık/kapalı hâli hatırlanır
  const dahaAcik = {};
  const daha = (ad, ...k) => {
    k = k.flat().filter(Boolean); if (!k.length) return null;
    const d = h('details', { class: 'daha' }, h('summary', { text: 'Diğer ayarlar' }), h('div', { class: 'daha-b' }, ...k));
    d.open = !!dahaAcik[ad]; d.addEventListener('toggle', () => { dahaAcik[ad] = d.open; });
    return d;
  };
  const dug = (text, fn, cls = '', title) => h('button', { class: 'b sm ' + cls, type: 'button', text, title, onclick: fn });
  const seg = (lab, opts, cur, fn) => h('div', { class: 'fld' }, lab ? h('div', { class: 'lab', text: lab }) : null,
    h('div', { class: 'seg' }, opts.map(([v, l]) => h('button', { type: 'button', class: String(cur) === String(v) ? 'on' : '', text: l, onclick: () => fn(v) }))));
  const aralik = (lab, yol, min, max, step, unit, def, carp = 1) => {
    const v = veri(yol), cur = v == null || v === '' ? def : Math.round(+v * carp);
    const out = h('output', { text: cur + unit });
    const i = h('input', { type: 'range', min, max, step, value: cur });
    i.addEventListener('input', () => { out.textContent = i.value + unit; setP(data, yol, +i.value / carp); canliCiz(); });
    i.addEventListener('change', () => { changed(false); reloadPreview(); });
    return h('div', { class: 'fld rng' }, h('div', { class: 'rng-h' }, h('label', { text: lab }), out,
      h('button', { class: 'b sm ghost', type: 'button', text: 'Sıfırla', onclick: () => { setP(data, yol, def / carp); uygula(); } })), i);
  };
  const yaziAlani = (lab, yol, cok) => {
    const i = cok ? h('textarea', {}) : h('input', { type: 'text' }); i.value = veri(yol) ?? '';
    i.addEventListener('input', () => { setP(data, yol, i.value); changed(); });
    return h('div', { class: 'fld' }, h('label', { text: lab }), i);
  };
  const renkAlani = (lab, yol, def) => {
    const v = veri(yol);
    const i = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(v || '') ? v : def, class: 'renk' });
    i.addEventListener('input', () => { setP(data, yol, i.value); canliCiz(); });
    i.addEventListener('change', () => { changed(false); reloadPreview(); yenile(); });
    return h('div', { class: 'fld' }, h('label', { text: lab }), h('div', { class: 'btnrow' }, i, v ? dug('Kaldır', () => { setP(data, yol, ''); uygula(); }) : h('span', { class: 'hint', text: 'Şu an yok (şeffaf)' })));
  };
  const dosyaSec = (accept, coklu) => new Promise(res => { const i = h('input', { type: 'file', accept: accept || 'image/*,video/mp4,video/webm' }); i.multiple = !!coklu; i.addEventListener('change', () => res([...i.files])); i.addEventListener('cancel', () => res([])); i.click(); });
  const adOf = f => f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
  const ustYol = p => p.split('.').slice(0, -1).join('.');
  const sonNo = p => +p.split('.').pop();
  const tasi = (yol, d) => { const arr = veri(ustYol(yol)), i = sonNo(yol), j = i + d; if (!arr || j < 0 || j >= arr.length) return null; [arr[i], arr[j]] = [arr[j], arr[i]]; return ustYol(yol) + '.' + j; };
  const silYol = yol => { const arr = veri(ustYol(yol)); if (arr) arr.splice(sonNo(yol), 1); };
  const sayfaAd = yol => 'Sayfa ' + (sonNo(yol) + 1);

  // Delete tuşu ya da "Sil" düğmesi
  window.__zaSil = () => {
    const s = secim; if (!s) return;
    if (s.tip === 'parca') { toast('Bu parça silinemez. Gizlemek için üstündeki ayarlar düğmesine bas.'); return; }
    if (s.tip === 'kutu' || s.tip === 'yazi') {
      silYol(s.yol);
      const b = veri(s.sayfa);
      uygula({ tip: 'sayfa', yol: s.sayfa, ad: sayfaAd(s.sayfa) });
      toast(b && !(b.ogeler || []).length ? 'Kutu silindi; sayfa boş kaldı. Sayfayı da silmek için Delete\'e bir kez daha bas.' : 'Kutu silindi. Geri almak için Ctrl+Z.');
      return;
    }
    if (s.tip === 'sayfa' || s.tip === 'bolum') {
      const b = veri(s.yol) || {}, n = (b.ogeler || []).length;
      if (n && !confirm(`Bu sayfa ve içindeki ${n} kutu silinsin mi? (Ctrl+Z ile geri alabilirsin)`)) return;
      silYol(s.yol); uygula(null); toast('Sayfa silindi. Geri almak için Ctrl+Z.');
      return;
    }
    if (s.tip === 'oge') {
      const by = ustYol(ustYol(s.yol)), b = veri(by) || {};
      if (b.tur === 'duzen' && (DZ[b.duzen] || {}).n > 0) { setP(data, s.yol, bosOge()); uygula(); toast('Kutu boşaltıldı. Geri almak için Ctrl+Z.'); return; }
    }
    if (s.tip === 'proje') { const p = veri(s.yol); if (p && confirm(`"${p.baslik1} ${p.baslik2}" projesi silinsin mi? (Ctrl+Z ile geri alabilirsin)`)) { silYol(s.yol); uygula(null); } return; }
    silYol(s.yol); uygula(null);
  };
  window.__zaCiz = () => { reloadPreview(); yenile(); };
  window.__zaCogalt = () => {
    const s = secim; if (!s || !(s.tip === 'kutu' || s.tip === 'yazi')) return;
    const b = veri(s.sayfa), o = veri(s.yol); if (!b || !o) return;
    LIB.yerlestir(b, clone(o));
    uygula({ ...s, yol: s.sayfa + '.ogeler.' + (b.ogeler.length - 1) });
    toast('Kopyası eklendi.');
  };

  function secimView(main) {
    const s = secim;
    if (s.tip === 'parca') { parcaView(main, s); return; }
    const o = veri(s.yol);
    ({ kutu: kutuView, yazi: yaziView, sayfa: sayfaView, bolum: bolumView, oge: ogeView, liste: listeView, proje: projeView }[s.tip] || (() => {}))(main, s, o);
  }
  const kutuIslem = s => satirB(dug('⧉ Kopyala', () => window.__zaCogalt()), dug('Sil', () => window.__zaSil(), 'danger'));
  const siraIslem = s => grp('Üst üste binince', satirB(
    dug('Öne getir', () => { const arr = veri(ustYol(s.yol)); const [x] = arr.splice(sonNo(s.yol), 1); arr.push(x); uygula({ ...s, yol: ustYol(s.yol) + '.' + (arr.length - 1) }); }),
    dug('Arkaya gönder', () => { const arr = veri(ustYol(s.yol)); const [x] = arr.splice(sonNo(s.yol), 1); arr.unshift(x); uygula({ ...s, yol: ustYol(s.yol) + '.0' }); })));
  const kapakAlani = o => grp('Video kapağı', satirB(dug(o.kapak ? '↺ Kapağı değiştir' : '+ Kapak seç', async () => { const [f] = await dosyaSec('image/*'); if (!f) return; const p = await addFile(f); if (p) { o.kapak = p; uygula(); } }), o.kapak ? dug('Kaldır', () => { o.kapak = ''; uygula(); }) : null));
  const sigdirSec = o => seg('', [['', 'Kutuyu doldur'], ['1', 'Tamamı görünsün']], o.sigdir ? '1' : '', v => { o.sigdir = !!v; uygula(); });
  const konumAlani = s => grp('Görselin kutudaki yeri', aralik('Yakınlaştır', s.yol + '.olcek', 100, 400, 5, '%', 100, 100),
    satirB(dug('✥ Kaydır', () => { const w = fw(); if (w.__zaKaydir) w.__zaKaydir(s.yol); }), veri(s.yol).konum ? dug('Ortala', () => { veri(s.yol).konum = ''; uygula(); }) : null));
  const medyaSatiri = (o, s, bosYazi) => h('div', { class: 'media' }, h('div', { class: 'pv' }, o.src ? preview(o.src) : h('span', { text: 'boş' })),
    h('div', { class: 'ctl' }, h('div', { class: 'btns' },
      dug(o.src ? '↺ Değiştir' : '+ Görsel seç', async () => { const [f] = await dosyaSec(); if (!f) return; const p = await addFile(f); if (p) { o.src = p; if (!o.alt) o.alt = adOf(f); uygula(); } }, o.src ? '' : 'pink'),
      o.src ? dug('Kaldır', () => { o.src = ''; uygula(); }) : bosYazi),
      o.src ? null : h('div', { class: 'hint', text: 'Ya da dosyayı kutuya sürükle.' })));

  function kutuView(main, s, o) {
    const vid = isVideo(o.src);
    main.append(grp(null,
      medyaSatiri(o, s, dug('Yazı kutusu yap', () => { setP(data, s.yol, LIB.kutu([o.x, o.y, o.w, o.h, 'yazi'])); uygula({ ...s, tip: 'yazi', ad: 'Yazı kutusu' }); })),
      o.src ? sigdirSec(o) : null, kutuIslem(s)));
    // Kırpılma denetimi: görselin oranı kutudan çok farklıysa uyar, tek tıkla kutuyu görsele uydur
    if (o.src && !o.cerceve && !o.sigdir) {
      const yer = h('div');
      main.append(yer);
      const bak = () => {
        let fig, md; try { fig = frame.contentDocument.querySelector(`.pg [data-m="${s.yol}"]`); md = fig && fig.querySelector('img,video'); } catch (e) {}
        if (!md) return;
        const nw = md.naturalWidth || md.videoWidth, nh = md.naturalHeight || md.videoHeight;
        if (!nw || !nh) { md.addEventListener(md.tagName === 'IMG' ? 'load' : 'loadedmetadata', bak, { once: true }); return; }
        const oran = nw / nh, kut = fig.clientWidth / fig.clientHeight, fark = Math.max(oran / kut, kut / oran);
        if (fark < 1.18) return;
        const pg = fig.parentElement, gap = parseFloat(getComputedStyle(pg).rowGap) || 0, R = +veri(s.sayfa).satir || 8;
        const satirPx = (pg.clientHeight - gap * (R - 1)) / R;
        yer.replaceChildren(h('div', { class: 'uyari' }, `Görselin yaklaşık %${Math.round((1 - 1 / fark) * 100)}'i kırpılıyor. `,
          dug('Kutuyu görsele uydur', () => {
            const yeniH = Math.max(1, Math.round((fig.clientWidth / oran + gap) / (satirPx + gap)));
            const sb = veri(s.sayfa); o.h = yeniH;
            const alt = +o.y + yeniH - 1; if (alt > (+sb.satir || 8)) LIB.satirDegis(sb, alt);
            uygula(); toast('Kutunun yüksekliği görselin oranına göre ayarlandı.');
          }, 'pink'), ' ', dug('Tamamı görünsün', () => { o.sigdir = true; uygula(); })));
      };
      setTimeout(bak, 60);
    }
    main.append(daha('kutu',
      grp('Çerçeve',
        seg('', [['', 'Yok'], ['telefon', 'Telefon'], ['tarayici', 'Tarayıcı']], o.cerceve || '', v => { o.cerceve = v; if (v === 'tarayici' && !o.konum) o.konum = '50% 0%'; uygula(); }),
        seg('Gölge', [['1', 'Var'], ['0', 'Yok']], (o.golge ?? !!o.cerceve) ? '1' : '0', v => { o.golge = v === '1'; uygula(); })),
      o.src ? konumAlani(s) : null,
      vid ? kapakAlani(o) : null,
      grp('Zemin rengi', renkAlani('', s.yol + '.zemin', '#ffffff')),
      o.src ? grp('Açıklama (Google için)', yaziAlani('', s.yol + '.alt')) : null,
      siraIslem(s)));
  }

  function yaziView(main, s, o) {
    main.append(grp(null, yaziAlani('', s.yol + '.metin', true),
      seg('', [['serif', 'Başlık yazısı'], ['sans', 'Düz yazı']], o.font || 'serif', v => { o.font = v; uygula(); }),
      aralik('Boyut', s.yol + '.boyut', 8, 200, 1, 'px', 32),
      seg('', [['sol', 'Sola'], ['orta', 'Ortaya'], ['sag', 'Sağa']], o.hizala || 'sol', v => { o.hizala = v; uygula(); }),
      kutuIslem(s)));
    main.append(daha('yazi',
      grp('Biçim',
        seg('', [['0', 'Dik'], ['1', 'İtalik']], o.italik ? '1' : '0', v => { o.italik = v === '1'; uygula(); }),
        seg('', [['0', 'Normal'], ['1', 'Kalın']], o.kalin ? '1' : '0', v => { o.kalin = v === '1'; uygula(); }),
        seg('Dikey hiza', [['ust', 'Üste'], ['orta', 'Ortaya'], ['alt', 'Alta']], o.dikey || 'ust', v => { o.dikey = v; uygula(); })),
      grp('Renk', renkAlani('Yazı', s.yol + '.renk', '#101820'), renkAlani('Zemin', s.yol + '.zemin', '#ffffff')),
      siraIslem(s)));
  }

  function sayfaView(main, s, b) {
    const arr = veri(ustYol(s.yol)), i = sonNo(s.yol);
    const R = +b.satir || 8, enAlt = Math.max(1, ...(b.ogeler || []).map(k => +k.y + +k.h - 1));
    const kaydetB = dug('☆ Şablon olarak kaydet', () => {
        const ad = prompt('Bu düzeni şablon olarak kaydet. Adı ne olsun?', 'Benim düzenim'); if (!ad) return;
        const k = (b.ogeler || []).map(o => o.tur === 'yazi'
          ? [+o.x, +o.y, +o.w, +o.h, 'yazi', { metin: o.metin, boyut: o.boyut, font: o.font, italik: o.italik, kalin: o.kalin, hizala: o.hizala, dikey: o.dikey }]
          : [+o.x, +o.y, +o.w, +o.h, o.cerceve || '', { sigdir: !!o.sigdir, zemin: o.zemin || '' }]);
        (data.sablonlar = data.sablonlar || []).push({ ad: ad.slice(0, 40), acik: '', oran: b.oran || 'serbest', ar: b.ar, satir: +b.satir || 8, bosluk: b.bosluk, kose: b.kose || '', k });
        changed(false); toast(`"${ad}" kaydedildi. "Bölüm ekle"de Kendi şablonların altında çıkar.`);
      }, '', 'Kutuların yerleşimini (görseller olmadan) sonra tekrar kullanmak için sakla');
    main.append(grp(null, satirB(
      dug('+ Görsel', async () => { const fs = await dosyaSec(null, true); if (!fs.length) return; for (const f of fs) { const p = await addFile(f); if (p) LIB.yerlestir(b, LIB.kutu([1, 1, 4, 4], { src: p, alt: adOf(f) })); } uygula(); }, 'pink'),
      dug('+ Yazı', () => { LIB.yerlestir(b, LIB.kutu([1, 1, 6, 2, 'yazi'])); const sp = { tip: 'yazi', yol: s.yol + '.ogeler.' + (b.ogeler.length - 1), sayfa: s.yol, ad: 'Yazı kutusu' }; uygula(sp); window.__zaInspect(sp); }),
      dug('⊞ Şablon', () => sayfaSec(null, null, s.yol), '', 'Başka bir şablon uygula; görseller korunur'))));
    const ust = []; const K_ = b.ogeler || [];
    K_.forEach((a, i) => K_.forEach((c, j) => { if (i < j && +a.x < +c.x + +c.w && +c.x < +a.x + +a.w && +a.y < +c.y + +c.h && +c.y < +a.y + +a.h) ust.push([i, j]); }));
    if (ust.length) main.append(h('p', { class: 'uyari', text: `${ust.length} yerde kutular üst üste biniyor.` }));
    const bos = K_.filter(o => o.tur !== 'yazi' && !o.src).length;
    if (bos) main.append(h('p', { class: 'uyari', text: `${bos} boş kutu var; sitede boş görünür.` }));
    const oranSel = h('select', {}, [...LIB.ORAN.map(([v, l]) => h('option', { value: v, text: l })), b.oran === 'ozel' ? h('option', { value: 'ozel', text: 'Elle ayarlandı' }) : null]);
    oranSel.value = b.oran || 'serbest';
    oranSel.addEventListener('change', () => { b.oran = oranSel.value; delete b.ar; uygula(); });
    const boyutG = grp('Boyut',
      aralik('Genişlik', s.yol + '.genislik', 30, 100, 5, '%', 100),
      h('div', { class: 'fld' }, h('label', { text: 'En / boy oranı' }), oranSel),
      h('div', { class: 'fld' }, h('label', { text: `Yükseklik: ${R} satır` }), satirB(
        dug('− Satır', () => { if (R - 1 < enAlt) { toast('En alttaki kutu bu satırda; önce onu yukarı taşı ya da küçült.'); return; } LIB.satirDegis(b, R - 1); uygula(); }),
        dug('+ Satır', () => { LIB.satirDegis(b, R + 1); uygula(); }))));
    const basVar = !!(b.baslik1 || b.baslik2) && !b.baslikGizli;
    const bg = grp('Başlık', seg('', [['1', 'Göster'], ['0', 'Gösterme']], basVar ? '1' : '0', v => {
      if (v === '1') { b.baslikGizli = false; if (!b.baslik1 && !b.baslik2) { b.baslik1 = 'Başlık'; b.baslik2 = 'italik kısım'; } } else b.baslikGizli = true;
      uygula();
    }));
    let basBicim = null;
    if (basVar) {
      bg.append(yaziAlani('', s.yol + '.baslik1'), yaziAlani('İtalik kısım', s.yol + '.baslik2'));
      const parca = (n, lab, defIt) => {
        const st = b['bs' + n] || {}, it = st.italik ?? defIt;
        const set = (k, v) => { b['bs' + n] = { ...(b['bs' + n] || {}), [k]: v }; uygula(); };
        return h('div', { class: 'alt-k' }, h('div', { class: 'lab2', text: lab }),
          h('div', { class: 'seg3' },
            seg('', [['serif', 'Serif'], ['sans', 'Sans']], st.font || 'serif', v => set('font', v)),
            seg('', [['0', 'Dik'], ['1', 'İtalik']], it ? '1' : '0', v => set('italik', v === '1')),
            seg('', [['0', 'Normal'], ['1', 'Kalın']], st.kalin ? '1' : '0', v => set('kalin', v === '1'))));
      };
      basBicim = grp('Başlığın biçimi', parca(1, '1. kısım', false), parca(2, '2. kısım', true), aralik('Boyut', s.yol + '.baslikBoyut', 50, 250, 5, '%', 100));
    }
    main.append(bg);
    const gorunumG = grp('Görünüm',
      seg('Kutular arası boşluk', [['0', 'Yok'], ['6', 'Az'], ['12', 'Orta'], ['24', 'Geniş']], String(b.bosluk ?? 12), v => { b.bosluk = +v; uygula(); }),
      seg('Köşeler', [['', 'Yuvarlak'], ['duz', 'Düz']], b.kose || '', v => { b.kose = v; uygula(); }),
      renkAlani('Sayfa zemini', s.yol + '.zemin', '#ffffff'));
    main.append(grp('', satirB(
      dug('↑ Yukarı', () => { const y = tasi(s.yol, -1); if (y) uygula({ ...s, yol: y, ad: sayfaAd(y) }); }),
      dug('↓ Aşağı', () => { const y = tasi(s.yol, 1); if (y) uygula({ ...s, yol: y, ad: sayfaAd(y) }); }),
      dug('⧉ Kopyala', () => { arr.splice(i + 1, 0, clone(b)); const y = ustYol(s.yol) + '.' + (i + 1); uygula({ ...s, yol: y, ad: sayfaAd(y) }); }),
      dug('Sil', () => window.__zaSil(), 'danger'))));
    main.append(daha('sayfa', boyutG, gorunumG, basBicim, grp('Şablon', satirB(kaydetB))));
  }

  // ---------- Hazır düzenli bölüm ----------
  function duzenView(main, s, b) {
    const d = DZ[b.duzen] || DZ.buyuk, Y = s.yol;
    b.ogeler = b.ogeler || [];
    // Düzen seçici
    const ds = h('div', { class: 'dzsec' });
    DZ_KAT.forEach(([k, ad]) => {
      ds.append(h('div', { class: 'dzkat', text: ad }));
      DUZEN.filter(x => x.kat === k).forEach(x => {
        const bt = h('button', { type: 'button', class: 'dzb' + (x.id === d.id ? ' on' : ''), title: x.acik, onclick: () => { if (x.id === d.id) return; duzenDegis(b, x.id); uygula(); toast(x.ad + ' düzeni. Görsellerin korundu.'); } });
        bt.innerHTML = dzIkon(x.id) + `<span>${esc(x.ad)}</span>`; ds.append(bt);
      });
    });
    const ikS = h('span', { class: 'ik' }); ikS.innerHTML = dzIkon(d.id);
    const dsK = h('details', { class: 'dzac' }, h('summary', {}, ikS, h('b', { text: d.ad }), h('span', { class: 'deg', text: 'Düzeni değiştir' })), ds);
    dsK.open = !!dahaAcik.duzenSec; dsK.addEventListener('toggle', () => { dahaAcik.duzenSec = dsK.open; });
    main.append(grp(null, dsK));
    const tuvalB = satirB(dug('Tuvale çevir', () => { setP(data, Y, duzenTuval(b)); uygula({ tip: 'sayfa', yol: Y, ad: sayfaAd(Y) }); toast('Tuvale çevrildi: kutuları istediğin gibi taşı, boyutlandır.'); }, '', 'Kutular serbest kalır: taşı, boyutlandır, yazı ekle'));
    // Düzene özel ayarlar
    const ay = [];
    if (d.id === 'logo') { const z = b.zeminler || (b.zeminler = ['#101820', '#f4f1ec', '#d39aa8']); ay.push(renkAlani('Büyük kutunun zemini', Y + '.zeminler.0', z[0] || '#101820'), renkAlani('Sağ üst kutunun zemini', Y + '.zeminler.1', z[1] || '#f4f1ec'), renkAlani('Sağ alt kutunun zemini', Y + '.zeminler.2', z[2] || '#d39aa8')); }
    if (d.id === 'telefon') ay.push(renkAlani('Arka plan rengi', Y + '.renk', '#d39aa8'));
    if (d.id === 'kapak' || d.id === 'acilim') ay.push(renkAlani('Zemin rengi', Y + '.renk', '#e9e2d6'));
    if (d.id === 'kitap') ay.push(
      seg('Sayfalar', [['yayilim', 'Her görsel iki sayfaya yayılır'], ['tek', 'Her görsel bir sayfa']], b.mod === 'tek' ? 'tek' : 'yayilim', v => { b.mod = v; uygula(); }),
      seg('Sayfa oranı', [['', 'Görselden'], ['3/4', '3:4'], ['2/3', '2:3'], ['1/1', 'Kare'], ['4/3', 'Yatay']], b.oran || '', v => { b.oran = v; uygula(); }),
      seg('Kitap boyutu', [['60', 'Küçük'], ['80', 'Orta'], ['100', 'Büyük']], String([60, 80, 100].includes(+b.boyut) ? +b.boyut : 100), v => { b.boyut = +v; uygula(); }),
      renkAlani('Zemin rengi', Y + '.renk', '#e9dfd0'));
    if (d.id === 'cihaz') ay.push(yaziAlani('Tarayıcı çubuğunda görünen adres', Y + '.url'));
    if (d.id === 'kaydir') ay.push(yaziAlani('Küçük görselin altındaki not', Y + '.not', true));
    if (d.id === 'akis') {
      const k = b.ogeler.filter(o => o && o.src).length;
      ay.push(yaziAlani('Hesap adı', Y + '.hesap'), yaziAlani('Altındaki yazı', Y + '.hesapAlt'));
      if (k % 3) ay.push(h('p', { class: 'uyari', text: `Son satır yarım: ${3 - k % 3} gönderi daha ekle.` }));
    }
    if (d.id === 'yazili') ay.push(yaziAlani('Başlık (*yıldız* arası italik)', Y + '.yaziBaslik'), yaziAlani('Yazı', Y + '.yaziMetin', true), seg('Görsel', [['0', 'Solda'], ['1', 'Sağda']], b.ters ? '1' : '0', v => { b.ters = v === '1'; uygula(); }));
    if (d.id === 'palet') {
      const r = b.renkler || (b.renkler = PALET0());
      const liste = h('div', { class: 'palr' });
      r.forEach((c, i) => {
        const ci = h('input', { type: 'color', class: 'renk', value: /^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : '#888888' });
        const ad = h('input', { type: 'text', value: c.ad || '', 'aria-label': 'Renk adı' });
        const hx = h('input', { type: 'text', value: (c.hex || '').toUpperCase(), 'aria-label': 'Renk kodu', class: 'hx' });
        ci.addEventListener('input', () => { c.hex = ci.value; hx.value = ci.value.toUpperCase(); canliCiz(); });
        ci.addEventListener('change', () => changed(false));
        ad.addEventListener('input', () => { c.ad = ad.value; changed(); });
        hx.addEventListener('input', () => { const v = hx.value.trim(); if (/^#?[0-9a-f]{6}$/i.test(v)) { c.hex = '#' + v.replace('#', '').toLowerCase(); ci.value = c.hex; changed(); } });
        liste.append(h('div', { class: 'pal' }, ci, ad, hx, h('button', { type: 'button', class: 'b sm ghost', text: '✕', title: 'Rengi sil', onclick: () => { r.splice(i, 1); uygula(); } })));
      });
      ay.push(h('div', { class: 'fld' }, h('label', { text: 'Renkler (ilk renk en geniş çizilir)' }), liste), r.length < 6 ? satirB(dug('+ Renk ekle', () => { r.push({ ad: 'Yeni renk', hex: '#888888' }); uygula(); })) : null);
    }
    if (ay.length) main.append(grp('Ayarlar', ...ay));
    // Görseller
    if (d.n !== -1) {
      const n = d.n, gor = grp('Görseller');
      const say = n > 0 ? n : b.ogeler.length;
      for (let i = 0; i < say; i++) {
        const o = b.ogeler[i] || bosOge(), ip = d.ip[Math.min(i, d.ip.length - 1)];
        const yol = `${Y}.ogeler.${i}`;
        const sec_ = async () => { const [f] = await dosyaSec(); if (!f) return; const p = await addFile(f); if (p) { b.ogeler[i] = { ...(b.ogeler[i] || bosOge()), src: p, alt: (b.ogeler[i] || {}).alt || adOf(f) }; uygula(); } };
        const takas = j => { if (j < 0 || j >= Math.max(say, b.ogeler.length)) return; while (b.ogeler.length <= Math.max(i, j)) b.ogeler.push(bosOge()); [b.ogeler[i], b.ogeler[j]] = [b.ogeler[j], b.ogeler[i]]; uygula(); };
        gor.append(h('div', { class: 'yv' + (o.src ? '' : ' bos') },
          h('button', { type: 'button', class: 'pv', title: o.src ? 'Değiştir' : 'Görsel seç', onclick: sec_ }, o.src ? preview(o.src, true) : h('span', { text: '+' })),
          h('div', { class: 'yt' }, h('b', { text: n > 0 ? `${i + 1}. ${ip}` : (o.alt || `${ip} ${i + 1}`) }), h('small', { text: o.src ? (o.src.split('/').pop()) : 'boş' })),
          h('div', { class: 'yo' },
            o.src ? dug('Ayarlar', () => { const sp = { tip: 'oge', yol, ad: 'Görsel' }; secAyarla(sp); window.__zaInspect(sp); try { const w = fw(); w.__zaSecimBirak && w.__zaSecimBirak(); } catch (e) {} }, 'ghost') : null,
            dug('↑', () => takas(i - 1), 'ghost', 'Öne al'), dug('↓', () => takas(i + 1), 'ghost', 'Arkaya al'),
            o.src || n === 0 ? dug('✕', () => { if (n > 0) b.ogeler[i] = bosOge(); else b.ogeler.splice(i, 1); uygula(); }, 'ghost', n > 0 ? 'Kutuyu boşalt' : 'Kaldır') : null)));
      }
      const fazla = n > 0 ? b.ogeler.slice(n).filter(o => o && o.src).length : 0;
      if (fazla) gor.append(h('p', { class: 'uyari', text: `${fazla} görsel sığmadı (silinmedi).` }));
      gor.append(satirB(dug('+ Görsel ekle', async () => {
        const fs = await dosyaSec(null, true); if (!fs.length) return;
        const yeni = []; for (const f of fs) { const p = await addFile(f); if (p) yeni.push({ src: p, alt: adOf(f), kapak: '' }); }
        const t = duzeneKoy(b, yeni); uygula(); if (t) toast(`${t} görsel kutulara sığmadı; saklandı.`);
      }, 'pink')));
      main.append(gor);
    }
    // Başlık
    const basVar = !b.baslikGizli;
    main.append(grp('Başlık', seg('', [['1', 'Göster'], ['0', 'Gösterme']], basVar ? '1' : '0', v => { b.baslikGizli = v === '0'; if (v === '1' && !b.baslik1 && !b.baslik2) { b.baslik1 = 'Başlık'; } uygula(); }),
      basVar ? yaziAlani('', Y + '.baslik1') : null, basVar ? yaziAlani('İtalik kısım', Y + '.baslik2') : null));
    const arr = veri(ustYol(Y)), i = sonNo(Y);
    main.append(grp('', satirB(
      dug('↑ Yukarı', () => { const y = tasi(Y, -1); if (y) uygula({ ...s, yol: y }); }),
      dug('↓ Aşağı', () => { const y = tasi(Y, 1); if (y) uygula({ ...s, yol: y }); }),
      dug('⧉ Kopyala', () => { arr.splice(i + 1, 0, clone(b)); uygula({ ...s, yol: ustYol(Y) + '.' + (i + 1) }); }),
      dug('Sil', () => window.__zaSil(), 'danger'))));
    main.append(daha('duzen', d.id !== 'kaydir' ? grp('Alt not', yaziAlani('', Y + '.not')) : null, grp('Serbest düzen', tuvalB)));
  }

  function bolumView(main, s, o) {
    if (o.tur === 'duzen') { duzenView(main, s, o); return; }
    main.append(h('div', { class: 'note' }, 'Bu, eski tip otomatik dizilen bir bölüm. ', h('b', { text: 'Serbest sayfaya çevirirsen' }), ' görselleri istediğin gibi taşıyıp boyutlandırabilir, çerçeve ve yazı ekleyebilirsin. Görsellerin silinmez.'));
    main.append(grp('', satirB(dug('Serbest sayfaya çevir', () => { setP(data, s.yol, LIB.sayfayaCevir(o)); uygula({ tip: 'sayfa', yol: s.yol, ad: sayfaAd(s.yol) }); }, 'pink'))));
    const tur = h('select', {}, TUR.map(([v, l]) => h('option', { value: v, text: l })));
    tur.value = o.tur; tur.addEventListener('change', () => { o.tur = tur.value; uygula(); });
    main.append(grp('Bölüm', yaziAlani('Başlık', s.yol + '.baslik1'), yaziAlani('İtalik kısım', s.yol + '.baslik2'),
      h('div', { class: 'fld' }, h('label', { text: 'Diziliş' }), tur),
      satirB(dug('+ Görsel / video ekle', async () => { const fs = await dosyaSec(null, true); for (const f of fs) { const p = await addFile(f); if (p) (o.ogeler = o.ogeler || []).push({ src: p, alt: adOf(f), kapak: '', buyuk: false, koyu: false, logo: false }); } if (fs.length) uygula(); }))));
    main.append(grp('', satirB(
      dug('↑ Yukarı', () => { const y = tasi(s.yol, -1); if (y) uygula({ ...s, yol: y }); }),
      dug('↓ Aşağı', () => { const y = tasi(s.yol, 1); if (y) uygula({ ...s, yol: y }); }),
      dug('Bölümü sil', () => window.__zaSil(), 'danger'))));
  }

  function ogeView(main, s, o) {
    const by = ustYol(ustYol(s.yol)), b = veri(by) || {};
    if (b.tur === 'duzen') {
      const vid = isVideo(o.src);
      main.append(grp(null, medyaSatiri(o, s, null),
        o.src && b.duzen !== 'logo' ? sigdirSec(o) : null,
        satirB(
          dug('← Bölüm', () => { const sp = { tip: 'bolum', yol: by, ad: 'Bölüm ' + (sonNo(by) + 1) }; secAyarla(sp); window.__zaInspect(sp); }),
          dug('Boşalt', () => { const n = (DZ[b.duzen] || {}).n; if (n > 0) { setP(data, s.yol, bosOge()); uygula(); } else { silYol(s.yol); uygula({ tip: 'bolum', yol: by, ad: 'Bölüm' }); } }, 'danger'))));
      main.append(daha('oge',
        o.src && b.duzen !== 'logo' ? grp('Görselin kutudaki yeri', satirB(dug('✥ Kaydır', () => { const w = fw(); if (w.__zaKaydir) w.__zaKaydir(s.yol); }), o.konum ? dug('Ortala', () => { o.konum = ''; uygula(); }) : null)) : null,
        vid ? kapakAlani(o) : null,
        o.src ? grp('Açıklama (Google için)', yaziAlani('', s.yol + '.alt')) : null,
        grp('Sıra', satirB(dug('← Öne', () => { const y = tasi(s.yol, -1); if (y) uygula({ ...s, yol: y }); }), dug('Arkaya →', () => { const y = tasi(s.yol, 1); if (y) uygula({ ...s, yol: y }); })))));
      return;
    }
    main.append(grp(isVideo(o.src) ? 'Video' : 'Görsel', medyaSatiri(o, s, null), yaziAlani('Kısa açıklama (Google ve görme engelliler için)', s.yol + '.alt'),
      seg('Boyut', [['0', 'Normal'], ['1', 'Büyük']], o.buyuk ? '1' : '0', v => { o.buyuk = v === '1'; uygula(); })));
    main.append(grp('', satirB(
      dug('← Öne', () => { const y = tasi(s.yol, -1); if (y) uygula({ ...s, yol: y }); }),
      dug('Arkaya →', () => { const y = tasi(s.yol, 1); if (y) uygula({ ...s, yol: y }); }),
      dug('Sil', () => window.__zaSil(), 'danger'))));
  }

  function listeView(main, s) {
    const g = grp('Öğe');
    if (s.link) g.append(yaziAlani('Bağlantı (https://…, mailto:… ya da boş)', s.link));
    const yeni = y => ({ ...s, yol: y, link: s.link ? y + s.link.slice(s.yol.length) : '' });
    g.append(satirB(
      dug('↑ Önce', () => { const y = tasi(s.yol, -1); if (y) uygula(yeni(y)); }),
      dug('↓ Sonra', () => { const y = tasi(s.yol, 1); if (y) uygula(yeni(y)); }),
      dug('Sil', () => window.__zaSil(), 'danger')));
    main.append(g);
  }

  function projeView(main, s, p) {
    main.append(grp(`${p.baslik1} ${p.baslik2}`,
      h('div', { class: 'media' }, h('div', { class: 'pv' }, p.kapak ? preview(p.kapak) : h('span', { text: 'kapak yok' })),
        h('div', { class: 'ctl' }, h('div', { class: 'btns' },
          dug('Projeyi aç →', () => showPreview('proje.html?p=' + encodeURIComponent(p.kod)), 'pink'),
          dug('Kapak görseli', async () => { const [f] = await dosyaSec('image/*'); if (!f) return; const x = await addFile(f); if (x) { p.kapak = x; uygula(); } })),
          h('div', { class: 'hint', text: 'Projeyi açmak için karta çift tıklayabilirsin.' }))),
      seg('Sitede', [['0', 'Görünsün'], ['1', 'Gizli (taslak)']], p.gizli ? '1' : '0', v => { p.gizli = v === '1'; uygula(); }),
      satirB(dug('← Öne al', () => { const y = tasi(s.yol, -1); if (y) uygula({ ...s, yol: y }); }),
        dug('Arkaya al →', () => { const y = tasi(s.yol, 1); if (y) uygula({ ...s, yol: y }); }),
        dug('⧉ Kopyala', () => { const i = sonNo(s.yol), n = clone(p); n.kod = p.kod + '-kopya-' + Date.now().toString(36).slice(-3); n.gizli = true; data.projeler.splice(i + 1, 0, n); uygula(); toast('Proje kopyalandı (gizli).'); }),
        dug('Sil', () => window.__zaSil(), 'danger'))));
    // sayfada görünmeyen ayarlar: aynı pencerede, açılır başlıklar halinde
    const acc = (ad, alanlar) => h('details', { class: 'acc' }, h('summary', { text: ad }), h('div', { class: 'acc-b' }, alanlar));
    const P_ = PROJE.filter(f => f.k !== 'bolumler' && f.k !== 'gizli');
    const kat = P_.filter(f => /kategori|etiket|stil/.test(f.k || '')), diger = P_.filter(f => !kat.includes(f));
    if (kat.length) main.append(acc('Kategori ve etiketler', kat.map(f => field(p, f))));
    if (diger.length) main.append(acc('Proje bilgileri', diger.map(f => field(p, f))));
  }

  function parcaView(main, s) {
    // editoryal ana sayfanın parçaları kendi konumlarını tutar ama ayarları yörüngedeki karşılıklarıyla aynıdır
    const ED = { edBaslik: 'baslik', edAciklama: 'aciklama', edButonlar: 'butonlar', edEtiket: 'altSol', edAltSag: 'altSag' };
    if (ED[s.k]) s = { ...s, k: ED[s.k] };
    const gv = data.gorunum || (data.gorunum = {});
    const R = (k, l, min, max, step, unit, def, hint, canli = true) => field(data, { k, l, t: 'range', min, max, step, unit, def, hint, canli });
    const tog = (k, l, varsayilanAcik, yenidenCiz) => {
      const id = 't' + Math.random().toString(36).slice(2, 8);
      const i = h('input', { type: 'checkbox', id }); const v = getP(data, k);
      i.checked = varsayilanAcik ? v !== false : !!v;
      i.addEventListener('change', () => { setP(data, k, i.checked); liveDesign(); changed(false); if (yenidenCiz) reloadPreview(); });
      return h('div', { class: 'fld' }, h('label', { class: 'chk', for: id }, i, l));
    };
    const box = grp(s.ad);
    const add = (...el) => box.append(...el);
    const Y = (l, k, cok) => add(yaziAlani(l, k, cok));
    const ana = s.sayfa === 'anasayfa';
    if (s.k === 'pembe') {
      const ozel = !!(gv.sayfaIsik || {})[s.sayfa];
      const base = ozel ? `gorunum.sayfaIsik.${s.sayfa}` : 'gorunum.isik';
      add(seg('Ayarlar nerede geçerli?', [['0', 'Bütün sayfalarda'], ['1', 'Sadece bu sayfada']], ozel ? '1' : '0', v => {
        if (v === '1') { gv.sayfaIsik = gv.sayfaIsik || {}; gv.sayfaIsik[s.sayfa] = { ...(gv.isik || {}) }; } else if (gv.sayfaIsik) delete gv.sayfaIsik[s.sayfa];
        liveDesign(); changed(false); yenile();
      }));
      add(R(base + '.boy', 'Boyut', 30, 260, 5, '%', 100));
      add(R(base + '.yog', 'Yoğunluk', 5, 100, 1, '%', 55));
      add(R(base + '.yum', 'Yumuşaklık', 0, 80, 1, 'px', 0, 'Kenarları ne kadar dağılsın.'));
      add(field(data, { k: base + '.renk', l: 'Renk', t: 'renk', def: '#f4dfe4' }));
      add(tog(`gorunum.isikGizli.${s.sayfa}`, 'Bu sayfada gizle'));
    }
    if (s.k === 'isim') { Y('Ad', 'genel.ad'); Y('Soyad (italik)', 'genel.soyad'); Y('Unvan', 'genel.unvan'); add(R('gorunum.isimBoyut', 'Büyüklük', 40, 160, 1, 'px', 76)); }
    if (s.k === 'baslik' && ana) add(seg('Ana sayfa düzeni', [['yorunge', 'Yörünge · tek ekran'], ['editoryal', 'Editoryal · uzun sayfa']], gv.anaDuzen === 'yorunge' ? 'yorunge' : 'editoryal', v => {
      if (v === 'yorunge') gv.anaDuzen = 'yorunge'; else delete gv.anaDuzen; changed(false); fitStage(); reloadPreview();
    }), h('p', { class: 'hint', text: 'Editoryal: başlığın son kelimesinin üstüne gelince projelerin kapakları dönerek görünür, imleci pembe bir ışık izler; altında işler, hizmetler ve iletişim sıralanır.' }));
    if (s.k === 'baslik') { if (ana) { Y('Başlık', 'anasayfa.baslik1'); Y('İtalik satır', 'anasayfa.baslik2'); } add(R('gorunum.baslikBoyut', 'Başlık büyüklüğü (bütün sayfalarda)', 60, 150, 1, '%', 100)); }
    if (s.k === 'aciklama' && ana) Y('Açıklama', 'anasayfa.aciklama', true);
    if (s.k === 'butonlar') {
      Y('Pembe buton', 'anasayfa.buton1'); Y('Pembe butonun bağlantısı', 'anasayfa.buton1Link');
      Y('İkinci buton', 'anasayfa.buton2'); Y('İkinci butonun bağlantısı', 'anasayfa.buton2Link');
      add(h('p', { class: 'hint', text: 'Bağlantı: projeler.html, hakkimda.html, iletisim.html, projeler.html?k=kategori-kodu ya da https://… adresi.' }));
    }
    if (s.k === 'rozet') { Y('Dönen yazı (sonuna bir boşluk bırak)', 'anasayfa.rozet'); add(R('gorunum.rozetBoyut', 'Büyüklük', 60, 240, 1, 'px', 110)); add(tog('gorunum.rozetGoster', 'Dönen yuvarlak yazıyı göster', true, true)); }
    if (s.k === 'kartlar') {
      add(R('gorunum.yorungeGenislik', 'Halkanın genişliği', 260, 600, 5, 'px', 470, 'Büyütünce kartlar ismin iki yanında daha uzağa açılır.', false));
      add(R('gorunum.yorungeYukseklik', 'Halkanın yüksekliği', 60, 220, 5, 'px', 135, '', false));
      add(R('gorunum.donmeHizi', 'Dönme hızı', 0, 300, 10, '%', 100, '0 yaparsan kartlar durur.', false));
      add(h('p', { class: 'hint', text: 'Kartlardaki yazılar Ayarlar → Hizmetler listesinden ya da kartın üstüne tıklayarak değişir.' }));
    }
    if (s.k === 'sol') { Y('Başlık', 'anasayfa.solKart.baslik'); Y('Metin', 'anasayfa.solKart.metin'); }
    if (s.k === 'sag') { Y('Başlık', 'anasayfa.sagKart.baslik'); Y('Metin', 'anasayfa.sagKart.metin'); add(field(data, { k: 'anasayfa.sagKart.etiketler', l: 'Etiketler', t: 'strs' })); }
    if (s.k === 'sol' || s.k === 'sag') { add(R(`gorunum.yer.${s.k}.gen`, 'Kartın genişliği', 160, 420, 5, 'px', 210)); add(tog('gorunum.yanKartlar', 'Yandaki iki kartı göster', true, true)); }
    if (s.k === 'altSag') { Y('1. satır', 'anasayfa.sagAlt1'); Y('2. satır', 'anasayfa.sagAlt2'); }
    if (s.k === 'edAltSol') { Y('Unvan', 'genel.unvan'); Y('Şehir', 'genel.konum'); }
    if (s.k === 'edSerit') add(h('p', { class: 'hint', text: 'Kayan yazılar hizmetlerinden gelir: hizmet eklemek ya da adını değiştirmek için aşağıdaki "Neler yapıyorum" listesine gel. Şeridi yukarı-aşağı sürükleyerek yerini değiştirebilirsin.' }));
    if (s.k === 'altSol') { Y('Yazı', 'genel.musaitMetin'); add(tog('genel.musait', '"Yeni projelere açığım" yazısını göster', false, true)); }
    if (s.k === 'navButon') { Y('Buton yazısı', 'genel.ctaMetin'); Y('Bağlantısı (boşsa İletişim sayfası)', 'genel.ctaLink'); }
    if (s.k === 'navMarka') { Y('Ad', 'genel.ad'); Y('Soyad', 'genel.soyad'); }
    if (s.k === 'butonlar' || s.k === 'navButon') add(h('div', { class: 'alt-b', text: 'Bütün butonların görünüşü' }), ...butonAyarlari());
    if (s.k === 'navMenu') { add(...menuAlani()); add(h('p', { class: 'hint', text: 'Menüdeki yazıya tıklayıp doğrudan da yazabilirsin; o sayfaya gitmek için çift tıkla.' })); }
    main.append(box);
    // sitenin genel ayarları (eskiden "Ayarlar" düğmesindeydi): sol üstteki ismin penceresinde, açılır başlıklar halinde
    if (s.k === 'navMarka') {
      main.append(h('div', { class: 'grp-bas', text: 'Sitenin genel ayarları' }));
      AYAR.forEach(([, l, body]) => main.append(h('details', { class: 'acc' }, h('summary', { text: l }), h('div', { class: 'acc-b' }, body()))));
      return;
    }
    if (s.es) {
      main.append(grp('Karşıdaki eşi',
        seg('', [['ust', 'Ayna · üstten hizalı'], ['orta', 'Ayna · ortadan'], ['alt', 'Ayna · alttan'], ['kapali', 'Bağımsız']], gv.simetri || 'ust', v => {
          gv.simetri = v; changed(false);
          if (v !== 'kapali') { const w = fw(); if (w.__zaHizala) w.__zaHizala(s.k); }
          yenile();
        }),
        h('p', { class: 'hint', text: 'Ayna açıkken bu kartı taşıyınca karşıdaki kart sayfanın öbür yanına gider ve seçtiğin kenardan aynı hizada durur. Genişlik de ikisinde aynı olur.' })));
    }
    main.append(grp('', satirB(
      dug('↺ İlk yerine döndür', () => { const p = getP(data, s.yer) || {}; setP(data, s.yer, p.gen ? { gen: p.gen } : {}); liveDesign(); changed(false); const w = fw(); if (w.__zaYerles) w.__zaYerles(); }),
      dug('Seçimi bırak', () => { const w = fw(); if (w.__zaSecimBirak) w.__zaSecimBirak(); secAyarla(null); select('tasarim'); }, 'ghost'))));
    main.append(h('details', { class: 'adv' }, h('summary', { text: 'Kısayollar' }), h('p', { class: 'kisayol', text: 'Tıkla = seç · Sürükle = taşı (pembe çizgi = hizada) · Shift = tek yönde · Alt = serbest · Oklar = 1 px it · Seçiliyken yazıya tekrar tıkla = yazıyı değiştir · Esc = bırak · Ctrl+Z = geri al' })));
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
  // Sağ panel hep açık durur (Figma'daki özellikler paneli gibi). Projeler / Ayarlar düğmeleri onu geçici olarak o sayfaya çevirir;
  // ikinci tıklama seçili şeyin ya da sitenin genel ayarlarına geri döner.
  $('#projectsBtn').addEventListener('click', () => { const d = $('#drawer'); if (d.classList.contains('open') && (current === 'yonetim' || current === 'projeler')) closeDrawer(); else openDrawer('yonetim'); });
  $('#settingsBtn').addEventListener('click', () => { const d = $('#drawer'); if (d.classList.contains('open') && !['projeler', 'yonetim'].includes(current)) closeDrawer(); else openDrawer('ayarlar'); });
  $('#drClose').addEventListener('click', closeDrawer);
  $('#perde').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#drawer').classList.contains('open') && !document.querySelector('.za-pick')) closeDrawer(); });
  $('#undoBtn').addEventListener('click', geriAl);

  // ---------- Sahne: sitenin kendisi ----------
  const frame = $('#frame'), stage = $('#stage');
  let curPage = 'index.html', device = 'desk', theme = null;
  function liveDesign() { try { frame.contentWindow.__zaDesign(data.gorunum); } catch (e) {} temaBak(); }
  function fitStage() {
    // Bilgisayar görünümü: site, bu tarayıcı penceresinin gerçek boyutunda çizilir ve sahneye sığacak kadar
    // küçültülür. Böylece önizleme, siteyi tam ekran açınca görünenle birebir aynıdır.
    const desk = device === 'desk';
    stage.classList.toggle('mob', !desk);
    stage.classList.toggle('scaled', desk);
    stage.classList.toggle('full', false);
    if (desk) {
      // genişlik pencere kadar; yükseklik sahnenin tamamını dolduracak kadar (altta boş gri alan kalmaz)
      // (ana sayfa tek ekranlık bir tasarım: orada gerçek pencere yüksekliği korunur)
      // (editoryal ana sayfa uzun bir sayfa: diğer sayfalar gibi kaydırılır)
      const W = Math.max(innerWidth, 1024), ana = /^index\.html|^$/.test(curPage) && ((data && data.gorunum) || {}).anaDuzen === 'yorunge';
      const UST = 28, SH = stage.clientHeight - UST, SW = stage.clientWidth - 24; // üstte çerçeve adı, yanlarda tuval payı
      const sc = ana ? Math.min(SW / W, SH / Math.max(innerHeight, 600), 1) : Math.min(SW / W, 1);
      const H = ana ? Math.max(innerHeight, 600) : Math.max(SH / sc, 400);
      Object.assign(frame.style, { width: W + 'px', height: H + 'px', transform: `scale(${sc})`, left: Math.max(0, (stage.clientWidth - W * sc) / 2) + 'px', top: UST + 'px' });
    } else { Object.assign(frame.style, { width: '', height: '', transform: '', left: '', top: '' }); }
    // Figma'daki çerçeve adı gibi: sayfanın adı ve genişliği tuvalin üstünde
    let ad = stage.querySelector('.artboard-ad');
    if (!ad) { ad = document.createElement('div'); ad.className = 'artboard-ad'; stage.append(ad); }
    const SAYFA = { 'index.html': 'Ana sayfa', 'projeler.html': 'Projeler', 'hakkimda.html': 'Hakkımda', 'iletisim.html': 'İletişim', 'proje.html': 'Proje' };
    const base = (curPage.split('?')[0] || 'index.html'), kod = (curPage.match(/[?&]p=([^&]+)/) || [])[1];
    const pr = kod && ((data && data.projeler) || []).find(p => p.kod === decodeURIComponent(kod));
    ad.textContent = (pr ? `Proje · ${pr.baslik1} ${pr.baslik2}` : SAYFA[base] || base) + (desk ? `  —  ${Math.max(innerWidth, 1024)} px` : '');
    ad.style.left = (desk ? parseFloat(frame.style.left) || 0 : 18) + 'px';
  }
  new ResizeObserver(fitStage).observe(stage);
  // Önizleme sayfası her açılışta tarayıcı önbelleğini atlar (yeni yüklenen tasarım hemen görünsün)
  function showPreview(page) { curPage = page; frame.src = '../' + page + (page.includes('?') ? '&' : '?') + '_t=' + Date.now(); markTab(); secAyarla(null); yanVarsayilan(); }
  function markTab() {
    const base = curPage.split('?')[0];
    const key = base === 'proje.html' ? 'projeler.html' : base;
    document.querySelectorAll('#pages button').forEach(b => b.classList.toggle('on', b.dataset.p === key));
    fitStage();
  }
  // Önizleme baştan yüklenmez: site taslaktan yerinde yeniden çizilir (kaydırma yeri ve seçim korunur)
  function reloadPreview() {
    window.__ZA_DRAFT__ = data;
    clearTimeout(pvTimer);
    try {
      const w = frame.contentWindow;
      if (w.__zaRender) { w.__zaRender(); return; }
    } catch (e) {}
    try {
      const w = frame.contentWindow, y = w.scrollY;
      if (!w.location.href.startsWith(location.origin)) { showPreview(curPage); return; }
      frame.onload = () => setTimeout(() => { try { frame.contentWindow.scrollTo(0, y); } catch (e) {} }, 120);
      w.location.reload();
    } catch (e) { showPreview(curPage); }
  }
  // önizleme koyu mu açık mı? (sitenin zemin rengine bakılır) — ayar pencereleri de ona uyar
  // (sitenin renk geçişi bitene kadar birkaç kez bakılır)
  const temaBak = () => [80, 450, 1100].forEach(t => setTimeout(temaUyumla, t));
  function temaUyumla() {
    try {
      // sitenin zemin rengi değişkeni (--bg) koyuysa önizleme koyu demektir
      const w = frame.contentWindow, d = frame.contentDocument;
      const el = d.querySelector('.wrap, .frame') || d.body;
      const v = (w.getComputedStyle(el).getPropertyValue('--bg') || '').trim();
      const t = d.createElement('i'); t.style.color = v || '#fff'; t.hidden = true; d.body.append(t);
      const c = w.getComputedStyle(t).color.match(/[\d.]+/g).map(Number); t.remove();
      const koyu = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) < 110;
      document.body.classList.toggle('koyu', koyu);
    } catch (e) {}
  }
  frame.addEventListener('load', () => { if (theme) try { frame.contentDocument.documentElement.dataset.tema = theme; } catch (e) {} temaBak(); });
  $('#pages').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showPreview(b.dataset.p); });
  $('#devDesk').addEventListener('click', () => { device = 'desk'; $('#devDesk').classList.add('on'); $('#devMob').classList.remove('on'); fitStage(); });
  $('#devMob').addEventListener('click', () => { device = 'mob'; $('#devMob').classList.add('on'); $('#devDesk').classList.remove('on'); fitStage(); });
  $('#devDesk').classList.add('on');
  $('#themeBtn').addEventListener('click', () => { theme = theme === 'koyu' ? 'acik' : 'koyu'; $('#themeBtn').classList.toggle('on', theme === 'koyu'); try { frame.contentDocument.documentElement.dataset.tema = theme; } catch (e) {} temaBak(); });
  $('#publish').addEventListener('click', () => { openDrawer('yayin'); setTimeout(publish, 0); });

  // ---------- Sayfa üstünde düzenleme için köprü (edit.js bunları çağırır) ----------
  window.__ZA_EDIT__ = true;
  window.__zaFrameReady = page => { curPage = (page || 'index.html').replace(/[?&]_t=\d+/, '').replace(/^([^?]*)&/, '$1?') || 'index.html'; markTab(); };
  window.__zaAddFile = file => addFile(file);
  window.__zaSet = (path, v) => {
    setP(data, path, v); changed(false);
  };
  const tpl = path => {
    const key = path.split('.').filter(k => isNaN(+k)).pop();
    if (/^(etiketler|araclar)$/.test(key)) return 'Yeni';
    if (key === 'paragraflar') return 'Yeni paragraf. Yazmak için tıkla.';
    if (key === 'hizmetler') return { ad: 'Yeni hizmet', aciklama: 'Kısa açıklama.' };
    if (key === 'isler') return { ad: 'Yeni kategori', src: '', link: 'projeler.html' };
    if (key === 'kartlar') return { etiket: 'Yeni', baslik: 'Başlık', metin: 'Açıklama', link: '' };
    if (key === 'bilgiler') return path.startsWith('hakkimda') ? { etiket: 'Başlık', deger: 'Değer', alt: '' } : { etiket: 'Başlık', deger: 'Değer', link: '' };
    if (key === 'bolumler') return yeniDuzen('buyuk', 'Yeni', 'bölüm');
    if (key === 'ogeler') return { src: '', alt: '', kapak: '', buyuk: false, koyu: false, logo: false };
    return '';
  };
  const parentOf = path => { const ks = path.split('.'); const i = +ks.pop(); return [getP(data, ks.join('.')), i]; };
  window.__zaOp = async (op, path, arg) => {
    if (op === 'set') setP(data, path, arg);
    else if (op === 'toggle') setP(data, path, !getP(data, path));
    else if (op === 'del') { const [arr, i] = parentOf(path); arr.splice(i, 1); }
    else if (op === 'move') { const [arr, i] = parentOf(path); const j = i + arg; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; }
    else if (op === 'tasi') { const [arr, i] = parentOf(path); const j = Math.max(0, Math.min(arr.length - 1, +arg)); if (j === i) return; const [x] = arr.splice(i, 1); arr.splice(j, 0, x); }
    else if (op === 'add') { let arr = getP(data, path); if (!Array.isArray(arr)) { arr = []; setP(data, path, arr); } arr.push(tpl(path)); }
    else if (op === 'files') {
      let arr = getP(data, path); if (!Array.isArray(arr)) { arr = []; setP(data, path, arr); }
      for (const f of arg) { const p = await addFile(f); if (p) arr.push(Object.assign(tpl(path), { src: p, alt: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') })); }
    }
    else if (op === 'newProject') { projeSec(); return; }
    else if (op === 'settings') { if (getP(data, path)) { projPath = path; openDrawer('projeler'); } return; }
    changed(false);
    if (current === 'projeler' && $('#drawer').classList.contains('open')) { if (getP(data, projPath)) select('projeler'); else select('yonetim'); }
    reloadPreview();
    yenile();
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
          h('button', { class: 'b sm dark', type: 'button', text: 'Taslağa devam et', onclick: async () => { const n = await dosyalariGeriAl(draft); data = JSON.parse(draft); sonHal = draft; bn.hidden = true; secAyarla(null); changed(false); updateStatus(); reloadPreview(); yenile(true); if (n) toast(`${n} yüklenmiş dosya geri geldi.`); } }),
          h('button', { class: 'b sm', type: 'button', text: 'Taslağı sil', onclick: () => { store.del('za-taslak'); depo.temizle(); bn.hidden = true; } }));
      }
      window.__ZA_DRAFT__ = data;
      document.documentElement.style.setProperty('--accent', (data.gorunum && data.gorunum.vurgu) || '#d39aa8');
      buildSide(); updateStatus(); stage.classList.toggle('duz', store.get('za-duz') === '1'); showPreview('index.html'); fitStage();
      setTimeout(() => toast('Değiştirmek istediğin şeye tıkla. Yazılara tıklayıp doğrudan yazabilirsin.'), 900);
    } catch (e) {
      $('#stage').textContent = 'İçerik dosyası (data/site.json) okunamadı. Paneli sitenin içinden açtığından emin ol.';
      updateStatus('Hata', 'dirty');
    }
  })();
})();