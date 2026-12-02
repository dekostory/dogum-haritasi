/* Uzman hesapları — telefonda ve Mac'teki Uzman sayfasında (arac/web/uzman.html) AYNI dosya çalışır; metinler iki yerde birebir aynıdır.
   Yılın evi (profeksiyon), hayat çizelgesi, tutulmalar, Chiron/Ceres/Juno, taşınma haritası, belirsiz doğum saati,
   tarih seçimi (elektif), çocuk haritası, ekip haritası, aylık abonelik bülteni. DOM'a dokunmaz. */
(function (G) {
  "use strict";
  const V = () => G.Yorum.V, D = () => V().DERIN, EVY = () => V().EVY, B = b => V().BURC[b];
  const YON = { "Koç": "mars", "Boğa": "venus", "İkizler": "merkur", "Yengeç": "ay", "Aslan": "gunes", "Başak": "merkur", "Terazi": "venus",
    "Akrep": "mars", "Yay": "jupiter", "Oğlak": "saturn", "Kova": "saturn", "Balık": "jupiter" };
  const GOVDE = { gunes: "Sun", ay: "Moon", merkur: "Mercury", venus: "Venus", mars: "Mars", jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus",
    neptun: "Neptune", pluton: "Pluto", kdugum: "NODE" };
  const EK_AD = { kdugum: "Kuzey Ay Düğümü", chiron: "Chiron", ceres: "Ceres", juno: "Juno", yukselen: "Yükselen", mc: "Tepe Noktası (MC)" };
  const AD = k => (V().GEZ_AD || {})[k] || EK_AD[k] || k;
  const N_ = h => Object.fromEntries(h.noktalar.map(n => [n.anahtar, n]));
  const dogumMs = h => Date.parse(h.yerel_zaman);
  const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  const ayYil = ms => { const d = new Date(ms); return `${AYLAR[d.getMonth()]} ${d.getFullYear()}`; };
  const gunAy = ms => { const d = new Date(ms); return `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()}`; };
  const sd = (x, a = 0) => (((x - a) % 360) + 540) % 360 - 180;  // işaretli açı farkı, -180..180
  const norm = x => ((x % 360) + 360) % 360;
  const p2 = n => String(n).padStart(2, "0");
  const ACI_AD = { 0: "kavuşum", 60: "altıgen", 90: "kare", 120: "üçgen", 180: "karşıt", 240: "üçgen", 270: "kare", 300: "altıgen" };
  const ELEMENTLER = ["Ateş", "Toprak", "Hava", "Su"];
  const EV_O = { 1: "kendini ifade etme ve beden", 2: "para ve sahip olunanlar", 3: "iletişim, öğrenme ve kardeşler", 4: "ev ve aile", 5: "oyun, yaratıcılık ve aşk",
    6: "günlük düzen ve sağlık", 7: "ilişkiler ve ortaklıklar", 8: "derin bağlar ve ortak kaynaklar", 9: "keşif, eğitim ve yolculuk", 10: "hedefler ve toplumdaki yer",
    11: "arkadaşlar ve topluluklar", 12: "iç dünya ve hayal gücü" };  // üçüncü kişi dili (çocuk, ekip)
  const elementi = burc => Astro.ELEMENT[Astro.BURCLAR.indexOf(burc)];
  const ilkAd = h => String(h.kisi.ad || "").split(" ")[0];
  function belirtme(ad) {  // Ayşe'yi, Ali'yi, Umut'u, Gül'ü
    const k = ad.toLocaleLowerCase("tr"), sesli = [...k].filter(c => "aeıioöuü".includes(c)).pop() || "e";
    const ek = { a: "ı", ı: "ı", e: "i", i: "i", o: "u", u: "u", ö: "ü", ü: "ü" }[sesli];
    return `${ad}'${"aeıioöuü".includes(k.slice(-1)) ? "y" : ""}${ek}`;
  }
  function dt(s) { const [g, a, y] = String(s).split(".").map(Number); return { y, m: a, d: g }; }
  function yas(h, ms = Date.now()) {
    const b = dt(h.kisi.tarih), d = new Date(ms);
    let y = d.getFullYear() - b.y;
    if (d.getMonth() + 1 < b.m || (d.getMonth() + 1 === b.m && d.getDate() < b.d)) y--;
    return Math.max(0, y);
  }
  const evDe = (n, cusps) => (cusps ? Astro.ev_bul(n, cusps) : null);
  const cuspsOf = h => (h.evler ? h.evler.map(e => e.boylam) : null);

  /* =================== 1. YILIN EVİ (profeksiyon) =================== */
  const PROF_TEMA = {
    1: "kendini yeniden tanımlama yılı; beden, imaj ve yeni başlangıçlar öne çıkıyor",
    2: "para, gelir ve öz değer yılı; kazandığını ve neye değer verdiğini düzene sokuyorsun",
    3: "öğrenme ve iletişim yılı; kurslar, yazışmalar, kısa yolculuklar, kardeşler ve yakın çevre gündemde",
    4: "ev, aile ve kökler yılı; taşınma, evde düzen değişikliği ya da aileyle ilgili kararlar gündeme gelebilir",
    5: "aşk, keyif ve yaratıcılık yılı; flört, hobiler, çocuklarla ilgili konular ve kendini ifade etmek öne çıkıyor",
    6: "düzen ve sağlık yılı; iş rutinlerini, alışkanlıklarını ve gündelik temponu yeniliyorsun",
    7: "ilişkiler ve ortaklıklar yılı; evlilik, iş ortaklığı ya da önemli birebir bağlar sahnede",
    8: "derin dönüşüm yılı; ortak para, borç-kredi, güven ve bırakılması gerekenler gündemde",
    9: "ufuk genişletme yılı; eğitim, seyahat, yurt dışı ve hayata bakışını değiştiren deneyimler",
    10: "kariyer ve görünürlük yılı; hedeflerin, iş hayatındaki yerin ve itibarın öne çıkıyor",
    11: "arkadaşlar ve gelecek hayalleri yılı; ekipler, topluluklar ve uzun vadeli planlar",
    12: "iç dünya ve dinlenme yılı; kapanışlar, geri çekilme ve ruhsal toparlanma ile yeni döngüye hazırlık",
  };
  function retroDonemleri(k, bas, son) {
    if (!["merkur", "venus", "mars", "jupiter", "saturn"].includes(k)) return [];
    const out = []; let r0 = null, once = Astro.boylamMs(GOVDE[k], bas);
    for (let ms = bas + 864e5; ms <= son; ms += 864e5) {
      const l = Astro.boylamMs(GOVDE[k], ms), geri = sd(l, once) < 0;
      if (geri && r0 === null) r0 = ms; if (!geri && r0 !== null) { out.push([r0, ms]); r0 = null; }
      once = l;
    }
    if (r0 !== null) out.push([r0, son]);
    return out;
  }
  function profeksiyon(h, y) {
    const N = N_(h), asc = N.yukselen, kok = asc || N.gunes;
    const bi = (Astro.burc_index(kok.boylam) + y) % 12, burc = Astro.BURCLAR[bi], ev = (y % 12) + 1, yon = YON[burc], n = N[yon];
    const b = dt(h.kisi.tarih), bas = new Date(b.y + y, b.m - 1, b.d).getTime(), son = new Date(b.y + y + 1, b.m - 1, b.d - 1).getTime();
    const P = [];
    P.push(`${y}. yaşın (${gunAy(bas)} – ${gunAy(son)}) ${ev}. evin yılı: ${PROF_TEMA[ev]}.` + (asc ? "" : " (Doğum saatin bilinmediği için Güneş burcundan hesaplandı.)"));
    P.push(`Yılın burcu ${burc}: bu yıl ${B(burc).sifat} bir tavır işine yarar; ${B(burc).ihtiyac} sana iyi gelir.`);
    let t = `Yılın yöneticisi ${AD(yon)}: bu yıl ${D().GZ[yon].ilke} başrolde.`;
    if (n) {
      t += ` Doğum haritanda ${AD(yon)} ${B(n.burc).loc}` + (n.ev ? ` ve ${n.ev}. evde; yani yılın olayları en çok ${D().EV_KISA[n.ev]} üzerinden akar.` : ".");
      const o = G.Derin.onur(yon, n.burc);
      if (o && EVY().ONUR[o]) t += " " + EVY().ONUR[o].replace("{ad}", AD(yon));
      if (n.retro) t += ` Doğumda geri hareketli olduğu için bu yılın konularını içeriden, kendi hızında olgunlaştırırsın.`;
    }
    P.push(t);
    const icinde = h.noktalar.filter(x => x.burc === burc && x.anahtar in D().GZ && x.anahtar !== yon);
    if (icinde.length) P.push(`Doğum haritanda bu burçta ${icinde.map(x => AD(x.anahtar)).join(", ")} var: bu yıl ${icinde.map(x => D().GZ[x.anahtar].kisa).join(" ve ")} da uyanıyor ve olayların bir parçası oluyor.`);
    const rd = retroDonemleri(yon, bas, son);
    if (rd.length) P.push(`${AD(yon)} bu yıl ${rd.map(([a, z]) => `${gunAy(a)} – ${gunAy(z)}`).join(" ve ")} arasında geri hareket ediyor: bu haftalarda yılın konularında yavaşlamak, gözden geçirmek ve eski bir meseleyi tamamlamak doğal.`);
    else if (["gunes", "ay"].includes(yon)) P.push(`${AD(yon)} hiç geri hareket etmez: bu yıl temalar düz bir çizgide ilerler, ertelemek yerine akışla gitmek işine yarar.`);
    return { yas: y, ev, burc, yonetici: yon, bas, son, metin: P.join("\n\n") };
  }

  /* =================== 2. HAYAT ÇİZELGESİ =================== */
  const DONGU = {
    "saturn|saturn|90": ["Satürn karesi (büyüme)", "Kurduğun düzenin ilk ciddi sınavı: sorumluluklar artar, eksikler görünür olur; emekle aşılan bir eşik.", "Bu dönemde sorumluluklarının arttığı ya da bir şeyi zorlanarak yoluna koyduğun bir süreç oldu mu?"],
    "saturn|saturn|180": ["Satürn karşıtlığı", "Ara değerlendirme dönemi: emeklerinin karşılığını görür, dışarıdan gelen baskıyla neyin gerçekten sana ait olduğunu tartarsın.", "Bu dönemde bir otoriteyle, işle ya da sorumlulukla yüzleştiğin bir süreç yaşadın mı?"],
    "saturn|saturn|270": ["Satürn karesi (olgunlaşma)", "Bir dönemi kapatma ve yükü hafifletme zamanı; artık işine yaramayan sorumlulukları bırakırsın.", "Bu dönemde bir şeyi bırakıp yükünü hafiflettiğin oldu mu?"],
    "saturn|saturn|0": ["Satürn dönüşü", "Yetişkinliğin büyük sınavı: kim olduğuna ve neyi kalıcı kılmak istediğine dair ciddi kararlar. İş, ilişki ya da yaşam düzeninde bir şeyi bitirip daha sağlam bir şey kurmak çok yaygındır.", "Bu yıllarda bir şeyi bitirip daha sağlam bir düzen kurdun mu (iş, ilişki, ev)?"],
    "jupiter|jupiter|0": ["Jüpiter dönüşü", "12 yılda bir gelen büyüme ve fırsat penceresi: yeni bir okul, yolculuk, iş ya da inanç alanında genişleme.", "Bu dönemde yeni bir fırsat, okul, yolculuk ya da büyüme yaşadın mı?"],
    "uranus|uranus|90": ["Uranüs karesi (bağımsızlık)", "Kendi yolunu çizme isteği: aileden, eski kalıplardan ya da beklentilerden kopup bağımsızlaşma.", "Bu yıllarda aileden ya da beklentilerden ayrılıp kendi yolunu seçtiğin bir an oldu mu?"],
    "uranus|uranus|180": ["Uranüs karşıtlığı (orta yaş uyanışı)", "Hayatın ikinci yarısına geçiş: \u201cgerçekten istediğim hayat bu mu?\u201d sorusu; ani değişiklikler, yeni özgürlükler ve cesur kararlar.", "Bu dönemde hayatını kökten değiştiren cesur bir karar verdin mi?"],
    "uranus|uranus|270": ["Uranüs karesi (özgürleşme)", "Yeni bir özgürlük dönemi: yaşam tarzını sadeleştirme, yeni ilgi alanları ve kendine daha çok alan açma.", "Bu dönemde hayatına yeni bir özgürlük ya da beklenmedik bir değişim girdi mi?"],
    "neptun|neptun|90": ["Neptün karesi", "Hayallerle gerçeklerin sorgulandığı dönem: anlam arayışı ve idealleri yeniden tanımlama; bazen bir hayal kırıklığının ardından daha derin bir yön.", "Bu dönemde bir hayalin ya da inancın sarsıldığı, sonra daha derin bir anlam bulduğun oldu mu?"],
    "pluton|pluton|90": ["Plüton karesi", "Derin bir dönüşüm eşiği: güç, kontrol ve bırakma konularında köklü değişim; eski bir kimliğin yerini daha güçlü birine bırakması.", "Bu dönemde seni derinden dönüştüren bir kayıp, kriz ya da yeniden doğuş yaşadın mı?"],
    "kdugum|kdugum|0": ["Ay düğümü dönüşü", "Hayat yönünü tazeleyen dönem: yönünü belirleyen karşılaşmalar ve fırsatlar.", "Bu dönemde hayatının yönünü değiştiren önemli bir karşılaşma ya da fırsat oldu mu?"],
    "kdugum|kdugum|180": ["Ay düğümü ters dönüşü", "Eski alışkanlıklarla yeni yönün arasında seçim dönemi; bırakma ve tercih yapma zamanı.", "Bu dönemde eski bir alışkanlığı ya da çevreyi geride bıraktın mı?"],
    "chiron|chiron|0": ["Chiron dönüşü", "Eski yaraların bilgeliğe dönüştüğü olgunluk dönemi; yaşadıklarından öğrendiklerini başkalarına aktarma isteği.", "Bu dönemde eski bir yaranla barıştığın ya da başkalarına yol göstermeye başladığın oldu mu?"],
  };
  const TAD = { saturn: "Satürn", uranus: "Uranüs", neptun: "Neptün", pluton: "Plüton" };
  function hayatCizelgesi(h, yilSay = 90) {
    const N = N_(h), b0 = dogumMs(h), ADIM = 15 * 864e5, son = b0 + yilSay * 365.25 * 864e5;
    const govdeler = ["jupiter", "saturn", "uranus", "neptun", "pluton", "kdugum"].concat(G.Uzman && G.Uzman._ast ? ["chiron"] : []);
    const zaman = [], seri = {};
    for (let ms = b0; ms <= son; ms += ADIM) zaman.push(ms);
    for (const k of govdeler) seri[k] = zaman.map(ms => (k === "chiron" ? astBoylam("chiron", ms) : Astro.boylamMs(GOVDE[k], ms)));
    const kural = [];
    [["saturn", [90, 180, 270, 0]], ["jupiter", [0]], ["uranus", [90, 180, 270]], ["neptun", [90]], ["pluton", [90]], ["kdugum", [0, 180]], ["chiron", [0]]]
      .forEach(([k, acilar]) => { if (!seri[k]) return; const c = k === "chiron" ? astBoylam("chiron", b0) : N[k].boylam; acilar.forEach(a => kural.push({ t: k, c, a, anahtar: `${k}|${k}|${a}` })); });
    for (const t of ["saturn", "uranus", "neptun", "pluton"])
      for (const hk of ["gunes", "ay", "yukselen", "mc"]) {
        if (!N[hk]) continue;
        (t === "saturn" ? [0] : [0, 90, 180, 270]).forEach(a => kural.push({ t, c: N[hk].boylam, a, hedef: N[hk].ad, hk }));
      }
    const out = [];
    for (const r of kural) {
      const L = seri[r.t], vurus = [];
      for (let i = 1; i < L.length; i++) {
        const d0 = sd(L[i - 1] - r.c, r.a), d1 = sd(L[i] - r.c, r.a);
        if ((d0 < 0) !== (d1 < 0) && Math.abs(d1 - d0) < 30 && !(d0 === 0 && i === 1)) vurus.push(zaman[i - 1] + ADIM * Math.abs(d0) / Math.abs(d1 - d0));
      }
      const gruplar = [];
      for (const v of vurus) { const g = gruplar[gruplar.length - 1]; if (g && v - g[g.length - 1] < 500 * 864e5) g.push(v); else gruplar.push([v]); }
      for (const g of gruplar) {
        if (g[0] - b0 < 300 * 864e5) continue;
        const ilk = g[0], sonV = g[g.length - 1], yas_ = Math.floor((ilk - b0) / (365.25 * 864e5));
        let baslik, metin, soru, tur;
        if (r.anahtar) { [baslik, metin, soru] = DONGU[r.anahtar]; tur = "dongu"; }
        else {
          const aci = ACI_AD[r.a], tr = r.a === 0 ? "nötr" : "zor", tema = V().HEDEF_TEMA[r.hedef] || "hayatının önemli bir alanı";
          baslik = `${TAD[r.t]} ${aci} ${r.hedef === "Tepe Noktası (MC)" ? "MC" : r.hedef}`;
          metin = (V().TRANSIT_TON[`${TAD[r.t]}|${tr}`] || "").replace("{t}", tema);
          soru = `Bu dönemde ${tema} alanında belirgin bir değişim yaşadın mı?`; tur = r.t;
        }
        out.push({ ms: ilk, son: sonV, yas: yas_, baslik, metin, soru, tur, gecmis: sonV < Date.now() });
      }
    }
    return out.sort((a, b) => a.ms - b.ms);
  }
  function cizelgeMetni(L, h, secenek = {}) {
    const simdi = Date.now(), ileri = secenek.ileriYil || 25;
    const gec = L.filter(x => x.gecmis && x.tur === "dongu" && simdi - x.ms < 40 * 365.25 * 864e5);
    const gel = L.filter(x => !x.gecmis && x.ms - simdi < ileri * 365.25 * 864e5);
    const tarih = x => (ayYil(x.ms) === ayYil(x.son) ? ayYil(x.ms) : `${ayYil(x.ms)} – ${ayYil(x.son)}`);
    const P = [`## Hayatının zaman çizelgesi`, `Gökyüzündeki büyük döngüler herkesin hayatında benzer yaşlarda kapıları açar ve kapatır. Aşağıda senin haritana göre bu eşiklerin tarihleri var.`];
    if (gec.length) { P.push("## Geriye dönüp bakınca"); gec.forEach(x => P.push(`${tarih(x)} (${x.yas} yaş) · ${x.baslik}: ${x.metin}`)); }
    if (gel.length) { P.push("## Önündeki eşikler"); gel.forEach(x => P.push(`${tarih(x)} (${x.yas} yaş) · ${x.baslik}: ${x.metin}`)); }
    return P.join("\n\n");
  }

  /* =================== 3. TUTULMALAR =================== */
  const TUT_TUR = { total: "tam", annular: "halkalı", partial: "parçalı", penumbral: "yarı gölge", hybrid: "melez" };
  function tutulmaListesi(basMs, adet = 8) {
    const A = G.Astronomy, out = [];
    let s = A.SearchGlobalSolarEclipse(new Date(basMs)), l = A.SearchLunarEclipse(new Date(basMs));
    while (out.length < adet) {
      if (s.peak.date <= l.peak.date) { out.push({ tur: "gunes", tip: s.kind, ms: +s.peak.date, boylam: Astro.boylamMs("Sun", +s.peak.date) }); s = A.NextGlobalSolarEclipse(s.peak); }
      else { out.push({ tur: "ay", tip: l.kind, ms: +l.peak.date, boylam: Astro.boylamMs("Moon", +l.peak.date) }); l = A.NextLunarEclipse(l.peak); }
    }
    return out;
  }
  function tutulmalar(h, adet = 8, basMs = Date.now()) {
    const N = N_(h), cusps = cuspsOf(h), gunesBi = Astro.burc_index(N.gunes.boylam);
    const hedefler = ["gunes", "ay", "merkur", "venus", "mars", "jupiter", "saturn", "yukselen", "mc", "kdugum"].filter(k => N[k]);
    return tutulmaListesi(basMs, adet).map(t => {
      const ev = cusps ? Astro.ev_bul(t.boylam, cusps) : ((Astro.burc_index(t.boylam) - gunesBi + 12) % 12) + 1;
      const burc = Astro.BURCLAR[Astro.burc_index(t.boylam)];
      const temas = hedefler.map(k => ({ k, f: Math.abs(sd(t.boylam - N[k].boylam)) })).filter(x => x.f <= 3 || Math.abs(x.f - 180) <= 3)
        .map(x => ({ k: x.k, aci: x.f <= 3 ? "kavuşum" : "karşıt", orb: Math.round((x.f <= 3 ? x.f : Math.abs(x.f - 180)) * 10) / 10 }));
      const ad = t.tur === "gunes" ? "Güneş tutulması" : "Ay tutulması", tip = TUT_TUR[t.tip] || t.tip;
      const P = [`${gunAy(t.ms)} · ${tip} ${ad}, ${burc} ${Astro.derece_str(t.boylam)}: ${ev}. evinde (${D().EV_KISA[ev]})${cusps ? "" : ", Güneş burcuna göre"}.`];
      P.push(t.tur === "gunes"
        ? `Güneş tutulmaları yeni bir sayfa açar: önümüzdeki altı ayda ${D().EV_KISA[ev]} konusunda yeni bir başlangıç, karar ya da fırsat belirebilir.`
        : `Ay tutulmaları bir şeyi tamamlar ve görünür kılar: ${D().EV_KISA[ev]} konusunda bir süreç sonuçlanabilir, bir duygu netleşebilir ya da bırakman gereken bir şey ortaya çıkabilir.`);
      if (temas.length) P.push(`Bu tutulma doğrudan haritandaki ${temas.map(x => `${AD(x.k)} (${x.aci}, ${x.orb}°)`).join(", ")} noktasına denk geliyor: senin için özellikle önemli bir dönüm noktası; ${temas.map(x => (D().GZ[x.k] || {}).kisa || V().HEDEF_TEMA[AD(x.k)] || "bu alan").join(" ve ")} konusunda belirgin bir değişim hissedebilirsin.`);
      return { ...t, ev, burc, temas, onemli: temas.length > 0, ad, tipAd: tip, metin: P.join(" ") };
    });
  }

  /* =================== 4. CHIRON, CERES, JUNO =================== */
  const CHIRON = {
    "Koç": "kendini ortaya koymak ve \u201cvar olmaya hakkım var\u201d hissi; şifan, cesaretini başkaları için de kullandığında açılır",
    "Boğa": "değerli olmak, güvende hissetmek ve bedeninle barışık olmak; şifan, kendi değerini kendin belirlediğinde gelir",
    "İkizler": "anlaşılmamak, sesini duyuramamak ya da \u201cyeterince bilmiyorum\u201d hissi; şifan, sözcüklerinle başkalarına yol gösterdiğinde gelir",
    "Yengeç": "aidiyet, aile ve duygusal yuva; şifan, başkalarına güvenli bir liman olmayı öğrendiğinde açılır",
    "Aslan": "görülmemek ve takdir edilmemek; şifan, kendi ışığını onay beklemeden yaktığında gelir",
    "Başak": "yetersizlik ve kusursuz olma baskısı; şifan, küçük ve gerçekçi adımlarla hem kendine hem başkalarına iyi geldiğinde açılır",
    "Terazi": "ilişkide dengeyi bulamamak, ya fazla vermek ya da yalnız kalmak; şifan, adil ve eşit ilişkiler kurduğunda gelir",
    "Akrep": "güven, ihanet ve kontrol konuları; şifan, derinliğe korkmadan inip başkalarının dönüşümüne eşlik ettiğinde açılır",
    "Yay": "anlam, inanç ve özgürlük arayışında yaşanan hayal kırıklıkları; şifan, kendi bilgeliğini paylaştığında gelir",
    "Oğlak": "başarı, otorite ve \u201cyeterince iyi değilim\u201d baskısı; şifan, kendi başarı tanımını yaptığında gelir",
    "Kova": "farklı olmak, dışlanmak ve bir gruba ait olamamak; şifan, farklılığını başkaları için bir köprüye çevirdiğinde açılır",
    "Balık": "sınırların belirsizliği, fazla hissetmek ve kaybolmak; şifan, şefkatini sınırlarla birlikte kullandığında gelir",
  };
  const CERES = {
    "Koç": "harekete geçebildiğinde ve kendi başına bir şey başardığında beslenirsin; sevgini cesaretlendirerek gösterirsin",
    "Boğa": "güzel yemek, dokunuş, doğa ve rahatlıkla beslenirsin; sevgini somut bakım ve istikrarla gösterirsin",
    "İkizler": "konuşmak, öğrenmek ve merakını doyurmakla beslenirsin; sevgini sohbet ve ilgiyle gösterirsin",
    "Yengeç": "ev, aile ve duygusal yakınlıkla beslenirsin; sevgini koruyup kollayarak gösterirsin",
    "Aslan": "takdir, oyun ve yaratıcılıkla beslenirsin; sevgini cömertlik ve coşkuyla gösterirsin",
    "Başak": "düzen, faydalı olmak ve sağlıklı rutinlerle beslenirsin; sevgini pratik yardım ve özenle gösterirsin",
    "Terazi": "uyum, güzellik ve eşlikle beslenirsin; sevgini incelik ve ortaklıkla gösterirsin",
    "Akrep": "derin bağ, mahremiyet ve güvenle beslenirsin; sevgini sadakat ve tutkuyla gösterirsin",
    "Yay": "özgürlük, yolculuk ve anlamla beslenirsin; sevgini cesaret veren bir iyimserlikle gösterirsin",
    "Oğlak": "hedef koymak, yapı kurmak ve başarmakla beslenirsin; sevgini sorumluluk alarak gösterirsin",
    "Kova": "özgür alan, arkadaşlık ve fikir paylaşımıyla beslenirsin; sevgini bağımsızlığa saygı duyarak gösterirsin",
    "Balık": "sessizlik, sanat, hayal ve ruhsal bağla beslenirsin; sevgini şefkat ve sezgiyle gösterirsin",
  };
  const JUNO = {
    "Koç": "heyecanı ve bağımsızlığı koruyan, birbirini cesaretlendiren bir ortaklık", "Boğa": "sadık, istikrarlı ve güven veren; yakınlığın önemli olduğu bir ortaklık",
    "İkizler": "konuşmanın hiç bitmediği, zihinsel olarak eşleşen bir ortaklık", "Yengeç": "yuva kuran, duygusal güven veren, aile gibi bir ortaklık",
    "Aslan": "seni hayranlıkla gören, sadık ve cömert bir ortaklık", "Başak": "gündelik hayatta destek olan, güvenilir ve özenli bir ortaklık",
    "Terazi": "eşit, adil ve uyumlu; iki kişinin gerçekten takım olduğu bir ortaklık", "Akrep": "derin, tutkulu ve tamamen dürüst; yarım bağlılık kabul etmeyen bir ortaklık",
    "Yay": "özgürlüğü kısıtlamayan, birlikte keşfeden ve benzer inançları paylaşan bir ortaklık", "Oğlak": "ciddi, uzun vadeli ve ortak hedeflere dayanan bir ortaklık",
    "Kova": "arkadaşlık temelli, bireyselliğe saygılı ve alışılmışın dışında bir ortaklık", "Balık": "ruhsal bağı olan, şefkatli ve romantik bir ortaklık",
  };
  let _ast = null;
  async function astYukle(kok = "") {
    if (!_ast) { _ast = await (await fetch(kok + "veri/asteroid.json")).json(); G.Uzman._ast = true; }
    return _ast;
  }
  function astBoylam(k, ms) {  // Swiss Ephemeris tablosundan (5 günlük) Catmull-Rom; hata < 0.01°
    const s = _ast.seri[k], x = (ms / 864e5 + 2440587.5 - _ast.bas_jd) / _ast.adim;
    let i = Math.floor(x); i = Math.max(1, Math.min(i, s.length - 3)); const t = x - i;
    const p = [s[i - 1] / 100, s[i] / 100, s[i + 1] / 100, s[i + 2] / 100];
    for (let j = 1; j < 4; j++) { while (p[j] - p[j - 1] > 180) p[j] -= 360; while (p[j] - p[j - 1] < -180) p[j] += 360; }
    return norm(p[1] + 0.5 * t * (p[2] - p[0] + t * (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3] + t * (3 * (p[1] - p[2]) + p[3] - p[0]))));
  }
  function asteroidler(h) {
    const ms = dogumMs(h), cusps = cuspsOf(h), N = N_(h);
    const nok = ["chiron", "ceres", "juno"].map(k => {
      const l = astBoylam(k, ms), bi = Astro.burc_index(l);
      return { anahtar: k, ad: AD(k), sembol: { chiron: "⚷", ceres: "⚳", juno: "⚵" }[k], boylam: Math.round(l * 1e4) / 1e4, burc: Astro.BURCLAR[bi],
        derece: Astro.derece_str(l), ev: evDe(l, cusps), retro: sd(astBoylam(k, ms + 864e5), l) < 0 };
    });
    const [ch, ce, ju] = nok, P = [];
    const yer = n => `${B(n.burc).loc}${n.ev ? ` ve ${n.ev}. evde` : ""}${n.retro ? " (geri hareketli)" : ""}`;
    P.push(`## Chiron: yaran ve şifan`);
    P.push(`Chiron'a \u201cyaralı şifacı\u201d denir: hayatta en hassas olduğun nokta, aynı zamanda başkalarına en çok yardım edebildiğin yerdir. Seninki ${yer(ch)}: en hassas konun ${CHIRON[ch.burc]}.` + (ch.ev ? ` Bu yara ve şifa en çok ${D().EV_KISA[ch.ev]} alanında yaşanır.` : ""));
    const temas = ["gunes", "ay", "merkur", "venus", "mars", "yukselen", "mc"].filter(k => N[k]).map(k => {
      const f = Math.abs(sd(ch.boylam - N[k].boylam)); const a = f <= 5 ? "kavuşum" : Math.abs(f - 180) <= 5 ? "karşıt" : Math.abs(f - 90) <= 4 ? "kare" : null;
      return a ? { k, a } : null; }).filter(Boolean);
    if (temas.length) P.push(temas.map(x => `Chiron, ${AD(x.k)} ile ${x.a}: ${(D().GZ[x.k] || {}).kisa || V().HEDEF_TEMA[AD(x.k)] || "bu alan"} konusunda hassasiyetin yüksek; bu aynı zamanda başkalarına en çok şifa verebildiğin konu.`).join(" "));
    P.push(`## Ceres: kendini nasıl beslersin`);
    P.push(`Ceres ${yer(ce)}: ${CERES[ce.burc]}.` + (ce.ev ? ` Kendine iyi bakmanın en doğal alanı ${D().EV_KISA[ce.ev]}.` : ""));
    P.push(`## Juno: bağlılıkta ne ararsın`);
    P.push(`Juno ${yer(ju)}: uzun bir ilişkide aradığın şey ${JUNO[ju.burc]}. Bu ihtiyaç karşılanmadığında ilişki ne kadar tatlı olursa olsun içinde bir eksiklik hissedersin.`);
    return { noktalar: nok, metin: P.join("\n\n") };
  }

  /* =================== 5. TAŞINMA HARİTASI =================== */
  function tasinma(h, yer) {
    if (h.saat_bilinmiyor) return { hata: "Taşınma haritası için doğum saati gerekli (evler ve Yükselen saate bağlı)." };
    const r = Astro.haritaUtc(dogumMs(h), yer.enlem, yer.boylam, yer.tz), N0 = N_(h), N1 = N_(r), P = [];
    const a1 = N1.yukselen.burc, m1 = N1.mc.burc;
    P.push(`${yer.ad} için haritan: Yükselen ${a1}${N0.yukselen && N0.yukselen.burc !== a1 ? ` (doğduğun yerde ${N0.yukselen.burc})` : ""}. Orada insanlar seni ${B(a1).sifat} biri olarak görür; gündelik hayatına ${B(a1).yaklasim} bir tempo hâkim olur.`);
    P.push(`Tepe noktan (kariyer ve itibar) ${m1}${N0.mc && N0.mc.burc !== m1 ? ` (doğduğun yerde ${N0.mc.burc})` : ""}: orada işte ve toplumda ${B(m1).isik} ile öne çıkarsın.`);
    const gez = ["gunes", "ay", "merkur", "venus", "mars", "jupiter", "saturn", "uranus", "neptun", "pluton"];
    const kose = gez.filter(k => [1, 4, 7, 10].includes(N1[k].ev));
    if (kose.length) P.push("Orada öne çıkan gezegenlerin: " + kose.map(k => `${AD(k)} ${N1[k].ev}. evde${N0[k].ev !== N1[k].ev ? ` (doğduğun yerde ${N0[k].ev}. evdeydi)` : ""}: ${EVY().GEZ_EVDE[k].replace("{alan}", D().EV_KISA[N1[k].ev])}`).join(" "));
    const degisen = ["gunes", "ay", "venus", "jupiter"].filter(k => N0[k].ev !== N1[k].ev && !kose.includes(k));
    if (degisen.length) P.push(degisen.map(k => `${AD(k)} ${N0[k].ev}. evden ${N1[k].ev}. eve geçiyor: ${D().GZ[k].kisa} orada daha çok ${D().EV_KISA[N1[k].ev]} konusuna akar.`).join(" "));
    let puan = 0; const not = [];
    for (const k of ["gunes", "venus", "jupiter"]) { const e = N1[k].ev; if ([1, 4, 7, 10].includes(e)) { puan += 2; not.push(`${AD(k)} köşede`); } else if ([2, 5, 9, 11].includes(e)) puan += 1; }
    for (const k of ["saturn", "mars", "pluton"]) { const e = N1[k].ev; if ([1, 4, 7, 10].includes(e)) { puan -= 1.5; not.push(`${AD(k)} köşede`); } }
    const etiket = puan >= 3 ? "Akışı kolay, destekleyici bir yer" : puan >= 0 ? "Dengeli bir yer" : "Emek isteyen ama güçlendiren bir yer";
    P.push(`Genel izlenim: ${etiket.toLocaleLowerCase("tr")}. Taşınma haritası, yeni yerde hayatının hangi alanlarının öne çıkacağını gösterir; doğum haritan değişmez, yalnızca vurgular yer değiştirir.`);
    return { harita: r, metin: P.join("\n\n"), puan, etiket, yukselen: a1, mc: m1, kose: kose.map(k => `${AD(k)} ${N1[k].ev}.`), not };
  }

  /* =================== 6. BELİRSİZ DOĞUM SAATİ =================== */
  function belirsizSaat(h, bas = "00:00", son = "23:59", adim = 10) {
    const k = h.kisi, t = dt(k.tarih), dk = s => { const [a, b] = String(s).split(":").map(Number); return a * 60 + (b || 0); };
    let d0 = dk(bas), d1 = dk(son); if (d1 < d0) [d0, d1] = [d1, d0];
    const saat = x => `${p2(Math.floor(x / 60))}:${p2(x % 60)}`, ornek = [];
    for (let x = d0; x <= d1; x += adim) ornek.push(x); if (ornek[ornek.length - 1] !== d1) ornek.push(d1);
    const H = ornek.map(x => [x, N_(Astro.harita_hesapla(t, [Math.floor(x / 60), x % 60], k.enlem, k.boylam, k.tz))]);
    const araliklar = key => { const out = []; for (const [x, N] of H) { const b = N[key].burc, s = out[out.length - 1]; if (s && s.burc === b) s.son = x; else out.push({ burc: b, bas: x, son: x }); } return out; };
    const evler = key => [...new Set(H.map(([, N]) => N[key].ev))].sort((a, b) => a - b);
    const gez = ["gunes", "ay", "merkur", "venus", "mars", "jupiter", "saturn", "uranus", "neptun", "pluton"];
    const sabit = gez.filter(g => araliklar(g).length === 1), P = [];
    P.push(`## Belirsiz saat raporu`);
    P.push(`Doğum saatin ${saat(d0)} ile ${saat(d1)} arasında. Bu aralığı ${adim} dakikalık adımlarla taradım: bazı yerleşimler kesin, bazıları olasılık.`);
    P.push(`## Kesin olanlar`);
    P.push(`Bu aralığın tamamında aynı kalanlar: ${sabit.map(g => `${AD(g)} ${H[0][1][g].burc}`).join(", ")}. Bunlar hakkında kesin konuşabilirsin.`);
    const ay = araliklar("ay");
    if (ay.length > 1) P.push(`Ay bu aralıkta burç değiştiriyor: ${ay.map((a, i) => `${i ? `${saat(a.bas)}'den sonra` : `${saat(a.son)}'e kadar`} ${a.burc}`).join(", ")}. Duygusal doğanı anlatan bu nokta için iki ihtimali de konuş: ${ay.map(a => `${a.burc} ise ${B(a.burc).ihtiyac} ister`).join("; ")}.`);
    const toplam = H.length, asc = araliklar("yukselen"), say = {};
    H.forEach(([, N]) => say[N.yukselen.burc] = (say[N.yukselen.burc] || 0) + 1);
    P.push(`## Yükselen olasılıkları`);
    P.push(asc.map(a => `${a.burc} (%${Math.max(1, Math.round(say[a.burc] / toplam * 100))}, ${a.bas === a.son ? saat(a.bas) + " civarı" : saat(a.bas) + "–" + saat(a.son)}): ${B(a.burc).sifat} bir ilk izlenim; hayata ${B(a.burc).yaklasim} bir tavırla yaklaşır.`).join("\n\n"));
    const gEv = evler("gunes"), aEv = evler("ay");
    P.push(`## Evler`);
    P.push(`Güneş ${gEv.join(", ")}. evlerden birinde olabilir (${gEv.map(e => EV_O[e]).join(" / ")}). Ay ${aEv.join(", ")}. evlerden birinde (${aEv.map(e => EV_O[e]).join(" / ")}). Ev yorumlarını kesin yazmak yerine olasılık olarak anlat.`);
    P.push(`## Saati nasıl daraltırsın`);
    P.push(`Danışana şunları sor: insanlar seni ilk tanıdığında genelde ne der (Yükselen)? Hayatındaki büyük olayların (evlilik, taşınma, iş değişikliği, kayıplar) tarihleri neler? Bu tarihlerle Saat Bulucu en olası saati sıralar.`);
    return { metin: P.join("\n\n"), yukselenler: asc.map(a => ({ ...a, yuzde: Math.round(say[a.burc] / toplam * 100), basS: saat(a.bas), sonS: saat(a.son) })), sabit };
  }

  /* =================== 7. TARİH SEÇİMİ (elektif) =================== */
  const AMAC = {
    dugun: { ad: "Düğün / nikâh", ev: 7, iyi: ["Boğa", "Yengeç", "Terazi", "Balık", "Aslan"], kotu: ["Akrep", "Oğlak", "Koç"], retro: { venus: 4, merkur: 1.5, mars: 1 } },
    acilis: { ad: "İş / dükkân açılışı", ev: 10, iyi: ["Boğa", "Aslan", "Başak", "Oğlak", "Yay"], kotu: ["Akrep", "Balık"], retro: { merkur: 3, mars: 2, venus: 1 } },
    sozlesme: { ad: "Sözleşme / imza", ev: 3, iyi: ["İkizler", "Başak", "Terazi", "Oğlak", "Boğa"], kotu: ["Akrep", "Balık"], retro: { merkur: 4, mars: 1 } },
    lansman: { ad: "Lansman / duyuru", ev: 10, iyi: ["Koç", "İkizler", "Aslan", "Yay", "Kova"], kotu: ["Akrep", "Oğlak"], retro: { merkur: 3, mars: 2, venus: 1 } },
    tasinma: { ad: "Taşınma / ev alma", ev: 4, iyi: ["Boğa", "Yengeç", "Aslan", "Başak", "Oğlak"], kotu: ["Akrep", "Koç"], retro: { merkur: 2, venus: 1, mars: 1 } },
    bulusma: { ad: "Önemli bir buluşma / ilk randevu", ev: 5, iyi: ["Boğa", "Yengeç", "Aslan", "Terazi", "Balık"], kotu: ["Akrep", "Oğlak"], retro: { venus: 3, merkur: 1 } },
    genel: { ad: "Genel yeni başlangıç", ev: 1, iyi: ["Boğa", "Yengeç", "Aslan", "Yay"], kotu: ["Akrep", "Oğlak"], retro: { merkur: 2, mars: 1.5, venus: 1 } },
  };
  function ayOlaylari(bas, son) {
    const S = 3600e3, hedef = ["gunes", "merkur", "venus", "mars", "jupiter", "saturn"], ACI = [0, 60, 90, 120, 180, 240, 270, 300];
    const temas = [], giris = [];
    let ay0 = Astro.boylamMs("Moon", bas); const p0 = {}; hedef.forEach(g => p0[g] = Astro.boylamMs(GOVDE[g], bas));
    for (let ms = bas + S; ms <= son; ms += S) {
      const ay = Astro.boylamMs("Moon", ms);
      if (Astro.burc_index(ay) !== Astro.burc_index(ay0)) giris.push(ms);
      for (const g of hedef) {
        const p = Astro.boylamMs(GOVDE[g], ms);
        for (const A of ACI) { const a = sd(ay0 - p0[g], A), b = sd(ay - p, A); if (a < 0 && b >= 0 && b - a < 30) temas.push({ ms, g, aci: A > 180 ? 360 - A : A }); }
        p0[g] = p;
      }
      ay0 = ay;
    }
    return { temas, giris };
  }
  function tarihSecimi(o) {
    const C = AMAC[o.amac] || AMAC.genel, yer = o.yer, gun = Math.min(Math.max(+o.gun || 30, 1), 120);
    const [y0, m0, d0] = o.bas.split("-").map(Number), s0 = +o.saatBas || 9, s1 = Math.max(s0, +o.saatSon || 18);
    const basMs = Date.UTC(y0, m0 - 1, d0) - 864e5, sonMs = basMs + (gun + 4) * 864e5;
    const { temas, giris } = ayOlaylari(basMs, sonMs);
    const tut = tutulmaListesi(basMs - 6 * 864e5, 4).filter(t => t.ms < sonMs + 6 * 864e5);
    const NN = o.h ? N_(o.h) : null, slotlar = [], gunler = [];
    for (let i = 0; i < gun; i++) {
      const g = new Date(Date.UTC(y0, m0 - 1, d0 + i)), tarih = { y: g.getUTCFullYear(), m: g.getUTCMonth() + 1, d: g.getUTCDate() };
      let enIyi = null;
      for (let s = s0; s <= s1; s++) {
        const r = Astro.harita_hesapla(tarih, [s, 0], yer.enlem, yer.boylam, yer.tz), ms = Date.parse(r.yerel_zaman), N = N_(r), arti = [], eksi = [];
        let puan = 0;
        const sonrakiGiris = giris.find(x => x > ms) || Infinity, sonraki = temas.find(x => x.ms > ms && x.ms < sonrakiGiris);
        if (!sonraki) { puan -= 6; eksi.push("Ay boşta: başlatılan işler beklenen sonucu vermeyebilir"); }
        else {
          const iyi = [60, 120].includes(sonraki.aci) || (sonraki.aci === 0 && ["venus", "jupiter"].includes(sonraki.g));
          const kotu = [90, 180].includes(sonraki.aci) && ["mars", "saturn"].includes(sonraki.g);
          if (iyi && ["venus", "jupiter"].includes(sonraki.g)) { puan += 3; arti.push(`Ay'ın bir sonraki teması ${AD(sonraki.g)} ile ${ACI_AD[sonraki.aci]}: destekli bir sonuç`); }
          else if (iyi) { puan += 1.5; arti.push(`Ay'ın bir sonraki teması ${AD(sonraki.g)} ile ${ACI_AD[sonraki.aci]}`); }
          else if (kotu) { puan -= 2; eksi.push(`Ay'ın bir sonraki teması ${AD(sonraki.g)} ile ${ACI_AD[sonraki.aci]}: gecikme ya da sürtünme`); }
        }
        const uz = norm(N.ay.boylam - N.gunes.boylam);
        if (uz < 12 || uz > 348) { puan -= 2; eksi.push("Ay, Güneş'e çok yakın (yeni ay civarı)"); }
        else if (uz < 180) { puan += 1; arti.push("Ay büyüyor: başlangıçlar için uygun"); }
        if (C.iyi.includes(N.ay.burc)) { puan += 2; arti.push(`Ay ${N.ay.burc} burcunda: bu iş için uygun`); }
        if (C.kotu.includes(N.ay.burc)) { puan -= 2; eksi.push(`Ay ${N.ay.burc} burcunda: bu iş için zayıf`); }
        for (const [k, c] of Object.entries(C.retro)) if (N[k].retro) { puan -= c; eksi.push(`${AD(k)} geri hareketli`); }
        for (const k of ["venus", "jupiter"]) if ([1, 10].includes(N[k].ev)) { puan += 2; arti.push(`${AD(k)} ${N[k].ev}. evde (güçlü ve görünür)`); }
          else if (N[k].ev === C.ev) { puan += 1.5; arti.push(`${AD(k)} amacın evinde (${C.ev}. ev)`); }
        for (const k of ["saturn", "mars"]) if ([1, 7].includes(N[k].ev) || N[k].ev === C.ev) { puan -= 1.5; eksi.push(`${AD(k)} ${N[k].ev}. evde`); }
        const ascY = N[YON[N.yukselen.burc]];
        if (ascY && ascY.retro) { puan -= 1; eksi.push(`Yükselen'in yöneticisi ${AD(YON[N.yukselen.burc])} geri hareketli`); }
        if (tut.some(t => Math.abs(t.ms - ms) < 5 * 864e5)) { puan -= 3; eksi.push("Tutulmaya 5 günden yakın"); }
        if (NN) {
          const yakin = (a, b, acilar, orb) => acilar.some(x => Math.abs(Math.abs(sd(a - b)) - x) <= orb);
          for (const k of ["gunes", "ay", "venus", "jupiter"]) if (NN[k] && yakin(N.ay.boylam, NN[k].boylam, [0, 60, 120], 5)) { puan += 1; arti.push(`Ay, danışanın ${AD(k)}'ine destek veriyor`); break; }
          for (const k of ["venus", "jupiter", "gunes"]) if (NN[k] && yakin(N.yukselen.boylam, NN[k].boylam, [0], 5)) { puan += 1; arti.push(`Yükselen, danışanın ${AD(k)}'ine denk geliyor`); }
          for (const k of ["saturn", "mars"]) if (NN[k] && yakin(N.yukselen.boylam, NN[k].boylam, [0], 5)) { puan -= 1; eksi.push(`Yükselen, danışanın ${AD(k)}'ine denk geliyor`); }
          for (const k of ["saturn", "mars"]) for (const hk of ["gunes", "ay"]) if (NN[hk] && yakin(N[k].boylam, NN[hk].boylam, [90, 180], 1.5)) { puan -= 1; eksi.push(`O gün ${AD(k)}, danışanın ${AD(hk)}'ine gergin açıda`); }
        }
        const sl = { ms, tarih: `${p2(tarih.d)}.${p2(tarih.m)}.${tarih.y}`, saat: `${p2(s)}:00–${p2(s + 1)}:00`, puan: Math.round(puan * 10) / 10, arti, eksi,
          yukselen: N.yukselen.burc, ayBurc: N.ay.burc };
        sl.yildiz = puan <= -2 ? 1 : puan < 1 ? 2 : puan < 3 ? 3 : puan < 5 ? 4 : 5;
        slotlar.push(sl); if (!enIyi || sl.puan > enIyi.puan) enIyi = sl;
      }
      gunler.push(enIyi);
    }
    const enIyiler = gunler.slice().sort((a, b) => b.puan - a.puan || a.ms - b.ms).slice(0, 8);
    const uyari = [];
    for (const k of Object.keys(C.retro)) { const rd = retroDonemleri(k, basMs, sonMs); rd.forEach(([a, z]) => uyari.push(`${AD(k)} geri hareketi: ${gunAy(a)} – ${gunAy(z)}`)); }
    tut.forEach(t => uyari.push(`${t.tur === "gunes" ? "Güneş" : "Ay"} tutulması: ${gunAy(t.ms)} (öncesi ve sonrası 5 gün önerilmez)`));
    return { amac: C.ad, enIyiler, gunler, uyari };
  }
  function secimMetni(s, yerAd) {
    const P = [`${s.amac} için en uygun zamanlar (${yerAd}):`];
    s.enIyiler.forEach((x, i) => P.push(`${i + 1}. ${x.tarih} saat ${x.saat} ${"★".repeat(x.yildiz)}${"☆".repeat(5 - x.yildiz)}\n${x.arti.slice(0, 3).map(a => "+ " + a).join("\n")}${x.eksi.length ? "\n" + x.eksi.slice(0, 2).map(a => "− " + a).join("\n") : ""}`));
    if (s.uyari.length) P.push("Dikkat edilecek dönemler:\n" + s.uyari.join("\n"));
    P.push("Not: Seçim astrolojisi bir eğilim aracıdır; pratik koşullar (resmi işlemler, mekân, katılımcılar) her zaman önce gelir.");
    return P.join("\n\n");
  }

  /* =================== 8. ÇOCUK HARİTASI =================== */
  const COCUK_AY = {
    "Koç": "Duygularını hemen ve yüksek sesle yaşar, çabuk da geçer. Sakinleşmesi için önce hareket etmesine izin verin (koşmak, zıplamak), sonra konuşun.",
    "Boğa": "Rutin ve tanıdık şeyler ona güven verir. Sarılmak, sevdiği yemek ve yavaş bir tempo onu en hızlı sakinleştirir; ani değişikliklere önceden hazırlayın.",
    "İkizler": "Duygusunu anlatabildiğinde rahatlar. Ne hissettiğini kelimelerle söylemesine yardım edin; kitaplar, sohbet ve merakını yönlendirmek onu yatıştırır.",
    "Yengeç": "Çok hassas ve sezgiseldir; evin havasını hemen hisseder. Fiziksel yakınlık, güvenli bir köşe ve \u201cburadayım\u201d mesajı ona iyi gelir.",
    "Aslan": "Görülmek ve önemsenmek ister. Üzgünken onu dinleyip takdir etmeniz, kendini ifade etmesine alan açmanız toparlanmasını sağlar.",
    "Başak": "Kaygısını düzen kurarak yönetir. Ne olacağını önceden bilmek, küçük görevler ve net planlar onu sakinleştirir; sert eleştiriden kaçının.",
    "Terazi": "Huzursuz ortamlardan çok etkilenir. Gerginliği uzak tutmak, adil davranmak ve güzel, uyumlu bir ortam onu dengeler.",
    "Akrep": "Duygularını derinde yaşar ve kolay açmaz. Güven duyduğunda açılır; sözünüzü tutmanız ve mahremiyetine saygı göstermeniz çok önemlidir.",
    "Yay": "Sıkışınca huzursuzlanır. Açık havada vakit, macera ve mizah onu rahatlatır; kurallarınızın nedenini açıklayın.",
    "Oğlak": "Yaşından olgun görünebilir ve duygularını saklayabilir. Başarabileceği sorumluluklar ve \u201cağlamak da güçlü olmaktır\u201d mesajı ona iyi gelir.",
    "Kova": "Kendine ait bir alan ister. Duygularını mantıkla konuşmayı sever; onu zorlamadan, arkadaşça bir dille yaklaşın.",
    "Balık": "Sünger gibi her şeyi emer; hayal dünyası çok zengindir. Müzik, masal, resim ve sakin bir ortam onu toparlar; korkularını ciddiye alın.",
  };
  const COCUK_MERKUR = {
    "Koç": "hızlı ve deneyerek öğrenir; kısa, hareketli ve biraz rekabetli etkinlikler onu motive eder.",
    "Boğa": "yavaş ama kalıcı öğrenir; dokunarak, tekrar ederek ve kendi temposunda çalışmaya ihtiyacı var.",
    "İkizler": "çok meraklıdır, aynı anda birçok şeye ilgi duyar; soru sormasına izin verin, kısa ve çeşitli etkinlikler seçin.",
    "Yengeç": "güvendiği bir ortamda ve bağ kurduğu bir öğretmenle en iyi öğrenir; hikâyeler ve anılar ona kalıcı gelir.",
    "Aslan": "sahne aldığında ve takdir gördüğünde parlar; anlatmasına, sunmasına ve yaratıcı projeler yapmasına fırsat verin.",
    "Başak": "ayrıntıya dikkat eder; adım adım, düzenli ve net yönergelerle öğrenir; hata yapma korkusunu hafifletin.",
    "Terazi": "birlikte, karşılıklı konuşarak öğrenir; grup çalışması ve güzel materyaller ona iyi gelir; karar verirken acele ettirmeyin.",
    "Akrep": "bir konunun derinine inmeyi sever; \u201cneden\u201d sorularına dürüst cevaplar ve araştırma fırsatı verin.",
    "Yay": "büyük resmi ve anlamı görünce öğrenir; geziler, keşif ve hikâyeler ona ilham verir; ezberden çabuk sıkılır.",
    "Oğlak": "hedef ve yapıyla öğrenir; somut kazanımlar ve ilerlemesini görebileceği bir plan onu motive eder.",
    "Kova": "kendi yöntemini bulmak ister; deney, teknoloji ve sıra dışı fikirlerle çok iyi öğrenir; kuralları sorgulayarak yaklaşır.",
    "Balık": "hayal gücü ve sezgiyle öğrenir; görsel, müzikli ve hikâyeli anlatımlar ona çok iyi gelir; dikkat dağınıklığına sabır gösterin.",
  };
  const COCUK_MARS = {
    "Ateş": "Enerjisi yüksek ve ani; öfkesi çabuk parlar, çabuk geçer. Her gün fiziksel olarak boşalabileceği bir alan (spor, park, dans) şart.",
    "Toprak": "Enerjisi istikrarlı ama inatçı olabilir; zorlandığında direnir. Ona seçenek sunmak ve kendi hızına saygı duymak çatışmayı azaltır.",
    "Hava": "Enerjisini konuşarak ve tartışarak dışa vurur; öfkesini kelimelerle ifade eder. Adil bir konuşma ortamı ve kuralların nedenini açıklamak onu yumuşatır.",
    "Su": "Öfkesini içine atabilir ya da ağlayarak gösterebilir; kırgınlığı uzun sürebilir. Duygusunu adlandırmasına yardım etmek ve sakin bir sarılma çok işe yarar.",
  };
  const COCUK_VENUS = {
    "Ateş": "Sevgiyi coşkuyla, birlikte yapılan heyecanlı etkinliklerle hisseder; oyunda öncülük etmeyi sever.",
    "Toprak": "Sevgiyi dokunma, birlikte geçirilen sakin zaman ve somut küçük hediyelerle hisseder; elle yapılan oyunları sever.",
    "Hava": "Sevgiyi sohbet, ilgi ve arkadaşlarla paylaşılan oyunlarla hisseder; kelime ve rol oyunlarını sever.",
    "Su": "Sevgiyi şefkat, sarılma ve duygusal yakınlıkla hisseder; hayali oyunları, masalları ve sanatı sever.",
  };
  const COCUK_SATURN = {
    "Ateş": "Kurallara nedenini anladığında ve biraz özgürlük alanı kaldığında uyar; kısa ve net kurallar koyun.",
    "Toprak": "Düzen ve öngörülebilirlikle rahat eder; tutarlı rutinler ve emeğinin karşılığını görmek ona iyi gelir.",
    "Hava": "Kuralları konuşarak kabul eder; kuralların adil olduğunu hissetmesi önemli, kuralları birlikte koymayı deneyin.",
    "Su": "Sert disiplinden çok etkilenir; sınırları sevgiyle ve yumuşak bir tonla koymak, ceza yerine açıklama yapmak işe yarar.",
  };
  const COCUK_BASKIN = {
    "Ateş": "girişken, cesur ve lider ruhlu; spor, sahne ve yeni deneyimler yeteneklerini ortaya çıkarır",
    "Toprak": "sabırlı, becerikli ve somut işlerde başarılı; el işleri, yapı oyunları ve doğa ile yetenekleri gelişir",
    "Hava": "konuşkan, meraklı ve sosyal; dil, yazı, oyun ve arkadaş ortamları yeteneklerini besler",
    "Su": "duyarlı, sezgisi güçlü ve yaratıcı; müzik, resim, hayvanlar ve hikâyeler yeteneklerini açığa çıkarır",
  };
  const COCUK_EKSIK = {
    "Ateş": "Haritasında ateş az: özgüvenini ve cesaretini desteklemek için küçük başarılarını kutlayın, yeni şeyler denemesini teşvik edin.",
    "Toprak": "Haritasında toprak az: rutinler, el işleri, bahçe ve doğada geçirilen vakit onu topraklar.",
    "Hava": "Haritasında hava az: duygularını ve fikirlerini konuşabileceği sohbetler, kitaplar ve arkadaş ortamları ona iyi gelir.",
    "Su": "Haritasında su az: duyguları birlikte adlandırmayı pratik edin; hayvanlarla ve sanatla bağ kurması empatisini besler.",
  };
  function cocukMetni(h) {
    const N = N_(h), ad = ilkAd(h), g = N.gunes, P = [];
    const el = h.elementler || {}, sirali = ELEMENTLER.slice().sort((a, b) => (el[b] || 0) - (el[a] || 0)), baskin = sirali[0], eksik = ELEMENTLER.filter(x => !el[x]);
    P.push("## Mizacı");
    let t = `${ad} ${B(g.burc).sifat} bir çocuk. En güzel hali ${B(g.burc).isik} ile ortaya çıkar; zorlandığında ise ${B(g.burc).golge} görülebilir.`;
    if (N.yukselen) t += ` Yeni ortamlara ${B(N.yukselen.burc).yaklasim} bir tavırla girer; insanlar onu ilk anda ${B(N.yukselen.burc).sifat} biri olarak görür.`;
    P.push(t);
    P.push("## Duygusal ihtiyaçları ve sakinleşmesi");
    P.push(`Ay ${B(N.ay.burc).loc}. ${COCUK_AY[N.ay.burc]}` + (h.saat_bilinmiyor && h.ay_aralik && h.ay_aralik.burc_degisiyor ? ` (Doğum saati bilinmediği için Ay ${h.ay_aralik.son.split(" ")[0]} burcunda da olabilir.)` : ""));
    P.push("## Nasıl öğrenir");
    P.push(`Merkür ${B(N.merkur.burc).loc}: ${ad} ${COCUK_MERKUR[N.merkur.burc]}` + (N.merkur.retro ? " Doğumda Merkür geri hareketli: düşünmek için biraz daha zamana ihtiyaç duyabilir; acele ettirmemek ona iyi gelir." : ""));
    P.push("## Enerjisi ve öfkesi");
    P.push(`Mars ${B(N.mars.burc).loc}. ${COCUK_MARS[elementi(N.mars.burc)]}`);
    P.push("## Sevgi dili ve oyun");
    P.push(`Venüs ${B(N.venus.burc).loc}. ${COCUK_VENUS[elementi(N.venus.burc)]}`);
    P.push("## Sınırlar ve kurallar");
    P.push(COCUK_SATURN[elementi(N.saturn.burc)]);
    P.push("## Doğal yetenekleri");
    P.push(`Haritasında ${baskin.toLocaleLowerCase("tr")} elementi ağır basıyor: ${ad} ${COCUK_BASKIN[baskin]}.` + (N.jupiter.ev ? ` Jüpiter ${N.jupiter.ev}. evde: ${EV_O[N.jupiter.ev]} alanında şanslı ve hevesli; bu alanda fırsat sunmak onu çiçek gibi açar.` : ""));
    P.push("## Ebeveyn olarak ipuçları");
    const ip = [];
    eksik.forEach(x => ip.push(COCUK_EKSIK[x]));
    if (N.ay.burc !== g.burc) ip.push(`Dışarıdan ${B(g.burc).sifat} görünse de duygusal olarak ${B(N.ay.burc).ihtiyac} ister: davranışına değil, ihtiyacına cevap verin.`);
    ip.push(`Her çocuk haritasından çok daha fazlasıdır: bu okuma bir kalıp değil, ${belirtme(ad)} daha iyi anlamanız için bir pusuladır.`);
    P.push(ip.join("\n\n"));
    return P.join("\n\n");
  }

  /* =================== 9. EKİP / ŞİRKET HARİTASI =================== */
  const ROL = {
    "Ateş": "başlatıcı ve motivasyon kaynağı: yeni işleri başlatır, ekibi heyecanlandırır",
    "Toprak": "uygulayıcı ve güvence: planı somut işe döker, takvimi ve bütçeyi tutar",
    "Hava": "fikir ve iletişim insanı: bağlantı kurar, fikir üretir, ekibi konuşturur",
    "Su": "ekibin nabzı: insanların ne hissettiğini sezer, ilişkileri ve müşteri bağını korur",
  };
  const TEMPO = {
    "Ateş": "hızlı ve atak; uzun bekleyişlerde sabırsızlanır", "Toprak": "istikrarlı ve dayanıklı; acele ettirilmekten hoşlanmaz",
    "Hava": "çok yönlü; aynı anda birkaç işi idare eder ama rutinden sıkılır", "Su": "motivasyonu duyguya bağlı; inandığı işte çok güçlü çalışır",
  };
  const EKIP_EKSIK = {
    "Ateş": "Ekipte ateş az: başlatma cesareti ve satış enerjisi zayıf kalabilir; hedefleri kutlamak ve hızlı kararlar için birini sorumlu tutun.",
    "Toprak": "Ekipte toprak az: planlar uygulamada dağılabilir; net takvim, bütçe ve takip sistemi şart.",
    "Hava": "Ekipte hava az: bilgi akışı tıkanabilir; düzenli toplantı ve yazılı bir iletişim kanalı kurun.",
    "Su": "Ekipte su az: insanların ve müşterilerin duygusal sinyalleri kaçabilir; geri bildirime ve empatiye zaman ayırın.",
  };
  const EKIP_FAZLA = {
    "Ateş": "Ateş baskın: hız ve coşku yüksek; tükenmeye ve aceleci kararlara dikkat.", "Toprak": "Toprak baskın: güvenilir ve sağlam; ama yeniliğe direnç gösterebilir.",
    "Hava": "Hava baskın: fikir bol; uygulama ve işi bitirme zayıf kalabilir.", "Su": "Su baskın: bağlılık ve sezgi güçlü; ama kararlar duygusal olabilir, veriye de bakın.",
  };
  const uyumEl = (a, b) => (a === b ? 2 : ((a === "Ateş" && b === "Hava") || (a === "Hava" && b === "Ateş") || (a === "Toprak" && b === "Su") || (a === "Su" && b === "Toprak")) ? 1.5 : 0.5);
  function ekip(liste) {
    const kisiler = liste.map(({ ad, h }) => {
      const N = N_(h), el = h.elementler || {}, baskin = ELEMENTLER.slice().sort((a, b) => (el[b] || 0) - (el[a] || 0))[0];
      return { ad: ad.split(" ")[0], tam: ad, h, N, baskin, marsEl: elementi(N.mars.burc) };
    });
    const toplam = {}; ELEMENTLER.forEach(x => toplam[x] = kisiler.reduce((s, k) => s + ((k.h.elementler || {})[x] || 0), 0));
    const P = ["## Ekip haritası"];
    P.push(`${kisiler.length} kişinin haritasına göre ekibin enerji dağılımı: ${ELEMENTLER.map(x => `${x} ${toplam[x]}`).join(", ")}.`);
    const sir = ELEMENTLER.slice().sort((a, b) => toplam[b] - toplam[a]), ort = Object.values(toplam).reduce((a, b) => a + b, 0) / 4;
    const notlar = [EKIP_FAZLA[sir[0]]]; ELEMENTLER.filter(x => toplam[x] < ort * 0.5).forEach(x => notlar.push(EKIP_EKSIK[x]));
    P.push(notlar.join(" "));
    P.push("## Kim ne getiriyor");
    kisiler.forEach(k => P.push(`${k.tam}: ${ROL[k.baskin]}. İletişimi ${B(k.N.merkur.burc).yaklasim}; çalışma temposu ${TEMPO[k.marsEl]}.` + (k.N.saturn.ev ? ` Sorumluluğu en ciddiye aldığı alan: ${EV_O[k.N.saturn.ev]}.` : "")));
    const ikili = [];
    for (let i = 0; i < kisiler.length; i++) for (let j = i + 1; j < kisiler.length; j++) {
      const a = kisiler[i], b = kisiler[j];
      const p = uyumEl(elementi(a.N.gunes.burc), elementi(b.N.gunes.burc)) + uyumEl(elementi(a.N.ay.burc), elementi(b.N.ay.burc)) + uyumEl(elementi(a.N.merkur.burc), elementi(b.N.merkur.burc));
      const ilet = uyumEl(elementi(a.N.merkur.burc), elementi(b.N.merkur.burc));
      ikili.push({ a: a.ad, b: b.ad, puan: p, etiket: p >= 4.5 ? "çok kolay" : p >= 3 ? "iyi" : "emek ister",
        not: ilet >= 1.5 ? "kolay anlaşırlar" : "iletişimde net ve yazılı olmak iyi gelir" });
    }
    if (ikili.length) { P.push("## İkili uyumlar"); P.push(ikili.map(x => `${x.a} – ${x.b}: ${x.etiket}; ${x.not}.`).join("\n\n")); }
    P.push("Not: Bir şirketin ya da markanın kuruluş tarihini de kişi gibi ekleyip ekibe dahil edebilirsin; böylece işin kendi haritası da tabloya girer.");
    return { kisiler: kisiler.map(k => ({ ad: k.tam, baskin: k.baskin, rol: ROL[k.baskin] })), toplam, ikili, metin: P.join("\n\n") };
  }

  /* =================== 10. AYLIK ABONELİK BÜLTENİ =================== */
  function ayEvreleri(basMs, gun = 31) {
    const A = G.Astronomy, out = [];
    for (const [hedef, ad] of [[0, "Yeni ay"], [180, "Dolunay"]]) {
      let t = A.SearchMoonPhase(hedef, new Date(basMs), gun);
      while (t && +t.date < basMs + gun * 864e5) { out.push({ ad, ms: +t.date, boylam: Astro.boylamMs("Moon", +t.date) }); t = A.SearchMoonPhase(hedef, new Date(+t.date + 864e5), gun); }
    }
    return out.sort((a, b) => a.ms - b.ms);
  }
  function bultenMetni(m, basMs = Date.now()) {
    const h = m.harita, N = N_(h), cusps = cuspsOf(h), gunesBi = Astro.burc_index(N.gunes.boylam), P = [];
    const evi = l => (cusps ? Astro.ev_bul(l, cusps) : ((Astro.burc_index(l) - gunesBi + 12) % 12) + 1);
    const d = new Date(basMs), baslik = `${AYLAR[d.getMonth()]} ${d.getFullYear()}`;
    if (typeof G.aylikMetin === "function") {
      const bas = Astro.ayDonusu(N.ay.boylam, basMs - 28 * 864e5);
      P.push(`## ${baslik}: ayın teması`, G.aylikMetin(m, bas).metin);
    }
    P.push("## Yeni ay ve dolunay");
    P.push(ayEvreleri(basMs, 31).map(x => { const ev = evi(x.boylam), b = Astro.BURCLAR[Astro.burc_index(x.boylam)];
      return x.ad === "Yeni ay" ? `${gunAy(x.ms)} · Yeni ay ${b} burcunda, senin ${ev}. evinde: ${D().EV_KISA[ev]} konusunda niyet koymak ve küçük bir başlangıç yapmak için güzel bir gün.`
        : `${gunAy(x.ms)} · Dolunay ${b} burcunda, senin ${ev}. evinde: ${D().EV_KISA[ev]} konusunda bir şey netleşebilir ya da tamamlanabilir.`; }).join("\n\n"));
    const gor = new Set(), L = [], bugun = new Date(basMs).toISOString().slice(0, 10);
    for (const t of Astro.transitler(h.noktalar, bugun, 30, 1.0)) {
      const a = t.transit + "|" + t.hedef; if (gor.has(a)) continue; gor.add(a);
      const s = (V().TRANSIT_TON[`${t.transit}|${t.tur}`] || "").replace("{t}", V().HEDEF_TEMA[t.hedef] || "ilgili");
      if (s) L.push(`${t.transit} ${t.aci_sembol} ${t.hedef}: ${s}`);
    }
    if (L.length) { P.push("## Bu ay seni etkileyen gökyüzü"); P.push(L.slice(0, 4).join("\n\n")); }
    const tt = tutulmalar(h, 2, basMs).filter(t => t.ms < basMs + 35 * 864e5);
    if (tt.length) { P.push("## Tutulma"); P.push(tt.map(t => t.metin).join("\n\n")); }
    return { baslik, metin: P.join("\n\n") };
  }

  /* =================== Takvim (.ics) =================== */
  function icsUtc(ms) { const d = new Date(ms); return `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}00Z`; }
  const icsKac = s => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  function gorusmeIcs(ad, basMs, dakika = 60, aciklama = "") {
    const uid = "dh-" + basMs + "-" + Math.random().toString(36).slice(2, 8) + "@dogum-haritasi";
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Dogum Haritasi//TR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT", `UID:${uid}`,
      `DTSTAMP:${icsUtc(Date.now())}`, `DTSTART:${icsUtc(basMs)}`, `DTEND:${icsUtc(basMs + dakika * 60000)}`,
      `SUMMARY:${icsKac(`Doğum haritası görüşmesi · ${ad}`)}`, `DESCRIPTION:${icsKac(aciklama)}`,
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${icsKac("Yarın: doğum haritası görüşmesi")}`, "END:VALARM",
      "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", `DESCRIPTION:${icsKac("1 saat sonra: doğum haritası görüşmesi")}`, "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
  }
  function googleTakvimLinki(baslik, basMs, dakika = 60, aciklama = "") {
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(baslik) + "&dates=" + icsUtc(basMs) + "/" + icsUtc(basMs + dakika * 60000)
      + "&details=" + encodeURIComponent(aciklama);
  }

  G.Uzman = { _ast: false, yas, profeksiyon, hayatCizelgesi, cizelgeMetni, tutulmaListesi, tutulmalar, astYukle, astBoylam, asteroidler, tasinma, belirsizSaat,
    AMAC, tarihSecimi, secimMetni, cocukMetni, ekip, ayEvreleri, bultenMetni, gorusmeIcs, googleTakvimLinki, dogumMs, gunAy, ayYil };
})(typeof window !== "undefined" ? window : globalThis);
