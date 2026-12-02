/* İleri özellikler: kompozit, aylık harita (Ay dönüşü), soru haritası, özet kartı, sesli dinleme, anonim içerik, içerik takvimi,
   hediye kartı, geri bildirim, tekrar gelen danışan, ödeme linki, rapor kalite kontrolü, iş raporu analizi, randevu saatleri. */
"use strict";
const DV = () => Yorum.V.DERIN, BV = b => Yorum.V.BURC[b];
const kopyala = async (t, msg = "Kopyalandı") => { try { await navigator.clipboard.writeText(t); tost(msg); } catch { prompt("Kopyala:", t); } };
function waGonder(id, metin) {
  const m = musteri(id), tel = telNormal(((m || {}).takip || {}).telefon);
  if (tel) window.open(`https://wa.me/${tel}?text=${encodeURIComponent(metin)}`, "_blank", "noopener"); else kopyala(metin, "Telefon kayıtlı değil; metin kopyalandı");
}
const metinHtml = t => String(t || "").split("\n\n").map(p => p.trim()).filter(Boolean)
  .map(p => p.startsWith("## ") ? `<h3 style="margin:16px 0 6px;color:var(--gold)">${e(p.slice(3))}</h3>` : `<p>${e(p)}</p>`).join("");
const tarihSaat = ms => new Date(ms).toLocaleString("tr-TR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

/* =================== KOMPOZİT HARİTA =================== */
const KOMP_EV = { 1: "çift olarak duruşunuz", 2: "ortak paranız ve değerleriniz", 3: "iletişiminiz ve gündelik paylaşımlarınız", 4: "eviniz ve yuva kurma isteğiniz",
  5: "eğlence, romantizm ve yaratıcılığınız", 6: "gündelik düzeniniz ve birbirinize destek olma biçiminiz", 7: "bağlılığınız ve birbirinizi tamamlama biçiminiz",
  8: "yakınlığınız, güveniniz ve ortak kaynaklarınız", 9: "birlikte keşfetme, seyahat ve ortak inançlarınız", 10: "ortak hedefleriniz ve dışarıdaki itibarınız",
  11: "arkadaş çevreniz ve gelecek hayalleriniz", 12: "baş başa sessiz anlarınız ve görünmeyen bağınız" };
const KOMP_GEZ = { gunes: "ilişkinin amacı", ay: "duygusal bağınız", merkur: "iletişiminiz", venus: "sevginiz ve keyifleriniz", mars: "tutkunuz ve tartışmalarınız",
  jupiter: "birlikte büyümeniz", saturn: "bağlılık ve sorumluluklarınız", uranus: "özgürlük alanınız", neptun: "hayalleriniz ve idealleriniz", pluton: "dönüşüm gücünüz",
  yukselen: "dışarıya görünen yüzünüz", mc: "ortak hedefleriniz" };
function kompozit(ha, hb) {
  const NA = Object.fromEntries(ha.noktalar.map(n => [n.anahtar, n])), NB = Object.fromEntries(hb.noktalar.map(n => [n.anahtar, n]));
  const orta = (a, b) => (a + (((b - a + 540) % 360) - 180) / 2 + 360) % 360;
  const cusps = ha.evler && hb.evler ? ha.evler.map((ev, i) => orta(ev.boylam, hb.evler[i].boylam)) : null;
  const nokta = (k, lon) => { const b = Astro.burc_index(lon); return { anahtar: k, ad: NA[k].ad, sembol: NA[k].sembol, boylam: Math.round(lon * 1e4) / 1e4,
    burc: Astro.BURCLAR[b], burc_sembol: Astro.BURC_SEMBOL[b], derece: Astro.derece_str(lon), element: Astro.ELEMENT[b], nitelik: Astro.NITELIK[b], retro: false,
    ev: cusps ? Astro.ev_bul(lon, cusps) : null }; };
  const anahtarlar = ["gunes", "ay", "merkur", "venus", "mars", "jupiter", "saturn", "uranus", "neptun", "pluton", "kdugum", "yukselen", "mc"].filter(k => NA[k] && NB[k]);
  const noktalar = anahtarlar.map(k => nokta(k, orta(NA[k].boylam, NB[k].boylam)));
  const evler = cusps ? cusps.map((c, i) => { const b = Astro.burc_index(c); return { no: i + 1, alan: Astro.EV_ALANLARI[i], burc: Astro.BURCLAR[b], burc_sembol: Astro.BURC_SEMBOL[b],
    derece: Astro.derece_str(c), boylam: Math.round(c * 1e4) / 1e4, gezegenler: noktalar.filter(n => n.ev === i + 1 && !["yukselen", "mc"].includes(n.anahtar)).map(n => ({ ad: n.ad, sembol: n.sembol })) }; }) : null;
  const elementler = { "Ateş": 0, "Toprak": 0, "Hava": 0, "Su": 0 };
  noktalar.filter(n => n.anahtar !== "kdugum" && n.anahtar !== "mc").forEach(n => elementler[n.element]++);
  return { noktalar, evler, acilar: Astro.aci_listesi(noktalar), elementler, nitelikler: {} };
}
function kompozitMetin(k) {
  const N = Object.fromEntries(k.noktalar.map(n => [n.anahtar, n])), P = [];
  const g = N.gunes;
  P.push(`İlişkinizin özü: kompozit Güneş ${BV(g.burc).loc}${g.ev ? ` ve ${g.ev}. evde` : ""}. Bu ilişki ${BV(g.burc).sifat} bir enerji taşıyor` + (g.ev ? `; birlikte en çok ${KOMP_EV[g.ev]} konusunda parlıyorsunuz.` : "."));
  P.push(`Duygusal bağınız: kompozit Ay ${BV(N.ay.burc).loc}; birlikteyken kendinizi güvende hissetmek için ${BV(N.ay.burc).ihtiyac} istiyorsunuz.`
    + ` Sevginiz ${BV(N.venus.burc).yaklasim} bir tarzda akıyor; tutkunuz ve tartışmalarınız ise ${BV(N.mars.burc).yaklasim} bir tonda.`);
  if (N.yukselen) P.push(`Dışarıdan bakan biri sizi ${BV(N.yukselen.burc).sifat} bir çift olarak görür.` + (N.saturn.ev ? ` Satürn ${N.saturn.ev}. evde: ${KOMP_EV[N.saturn.ev]} ilişkinizin sınavı ve aynı zamanda en sağlam temeli.` : ""));
  const yavas = ["saturn", "uranus", "neptun", "pluton"], AK = DV().AD_ANAHTAR;
  const acilar = k.acilar.filter(a => { const x = AK[a.a], y = AK[a.b]; return x && y && x !== "kdugum" && y !== "kdugum" && !(yavas.includes(x) && yavas.includes(y)); });
  const sec = [...acilar.filter(a => a.tur === "uyumlu").slice(0, 2), ...acilar.filter(a => a.tur === "zor").slice(0, 2), ...acilar.filter(a => a.tur === "nötr").slice(0, 1)];
  const ton = { uyumlu: "kendiliğinden uyum içinde; bu, ilişkinizin kolay akan tarafı.", zor: "arasında sürtünme var; en çok emek isteyen ama sizi en çok büyüten konu bu.",
    "nötr": "iç içe geçmiş; ilişkinizin yoğun ve belirleyici bir teması." };
  if (sec.length) P.push("Öne çıkan dinamikler: " + sec.map(a => `${a.a} ${a.aci.toLocaleLowerCase("tr")} ${a.b}: ${KOMP_GEZ[AK[a.a]]} ile ${KOMP_GEZ[AK[a.b]]} ${ton[a.tur]}`).join(" "));
  P.push("Kompozit harita iki kişinin değil, ilişkinin kendi haritasıdır: sinastri birbirinizi nasıl etkilediğinizi, kompozit ise birlikte neye dönüştüğünüzü anlatır.");
  return P.join("\n\n");
}
function kompozitEkrani(id) {
  const x = sinastriler()[id], v = x.veri, a = musteri(v.a), b = musteri(v.b);
  if (!a || !b) { $("#ic").innerHTML = `<div class="uyari">Danışanlardan biri bu cihazda yok; kompozit hesaplanamaz.</div>`; return; }
  const k = kompozit(a.harita, b.harita), t = kompozitMetin(k);
  $("#ic").innerHTML = `<div class="grid g2"><div class="card" style="text-align:center">${Cark.svg(k, 460)}
      <div class="durum" style="margin-top:6px">Kompozit harita: iki haritanın orta noktaları${k.evler ? "" : " (doğum saatlerinden biri bilinmediği için evler yok)"}.</div></div>
    <div class="card ev-yorum" style="border-top:0;margin-top:0">${metinHtml(t)}<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
      <button class="btn k" id="kp-kopya">Kopyala</button><button class="btn k" id="kp-ekle">Sinastri kapanışına ekle</button></div></div></div>`;
  $("#kp-kopya").onclick = () => kopyala(t);
  $("#kp-ekle").onclick = () => { const s = sinastriler()[id]; s.yorumlar = s.yorumlar || {}; s.yorumlar.kapanis = ((s.yorumlar.kapanis || "").trim() + "\n\n" + t).trim(); sinastriKaydet(s); tost("Sinastri yorumlarına eklendi"); };
}

/* =================== AYLIK HARİTA (Ay dönüşü) =================== */
function aylikMetin(m, ms) {
  const k = m.harita.kisi, hL = Astro.haritaUtc(ms, k.enlem, k.boylam, k.tz), N = Object.fromEntries(hL.noktalar.map(n => [n.anahtar, n]));
  const D = DV(), P = [], ay = N.ay;
  P.push(`Bu ayın döngüsü ${tarihSaat(ms)} itibarıyla başlıyor ve yaklaşık 27 gün sürüyor (Ay, doğduğun andaki konumuna döndüğünde yeni bir duygusal döngü başlar).`);
  if (N.yukselen) P.push(`Ayın havası: bu dönemde ${BV(N.yukselen.burc).sifat} bir tavır öne çıkıyor; ${D.BURC_PRATIK[N.yukselen.burc]}.`);
  if (ay.ev) P.push(`Duygusal odağın: ${D.EV_KISA[ay.ev]}. Bu ay seni en çok bu konular besleyecek ya da yoracak.`);
  const kose = hL.noktalar.filter(n => [1, 4, 7, 10].includes(n.ev) && n.anahtar in Yorum.V.GEZ_AD && n.anahtar !== "ay").slice(0, 2);
  if (kose.length) P.push("Öne çıkanlar: " + kose.map(n => `${n.ad} ${n.ev}. evde: ` + Yorum.V.EVY.GEZ_EVDE[n.anahtar].replace("{alan}", D.EV_KISA[n.ev])).join(" "));
  const acilar = hL.acilar.filter(a => (a.a === "Ay" || a.b === "Ay") && a.orb <= 4).slice(0, 2).map(a => {
    const d = a.a === "Ay" ? a.b : a.a, g = D.GZ[D.AD_ANAHTAR[d]]; if (!g) return "";
    return a.tur === "uyumlu" ? `${d} ile ${a.aci.toLocaleLowerCase("tr")}: ${g.destek} bu ay yanında.` : a.tur === "zor" ? `${d} ile ${a.aci.toLocaleLowerCase("tr")}: zaman zaman ${g.engel} gündeme gelebilir.` : `${d} ile kavuşum: ${g.kisa} bu ay duygularına karışıyor.`;
  }).filter(Boolean);
  if (acilar.length) P.push(acilar.join(" "));
  P.push(`Bu ay kendine iyi bakmanın yolu: ${BV(ay.burc).ihtiyac}.`);
  if (m.harita.saat_bilinmiyor) P.push("(Doğum saatin bilinmediği için ayın başlangıç saati birkaç saat kayabilir.)");
  return { metin: P.join("\n\n"), harita: hL };
}
function sAylik(m) {
  const natalAy = m.harita.noktalar.find(n => n.anahtar === "ay").boylam, simdi = Date.now();
  const bu = Astro.ayDonusu(natalAy, simdi - 28 * 864e5), sonraki = Astro.ayDonusu(natalAy, bu + 2 * 864e5);
  const secim = sAylik.secim === "sonraki" ? sonraki : bu, r = aylikMetin(m, secim);
  $("#ic").innerHTML = `<p class="muted" style="margin-bottom:12px;line-height:1.6">Aylık harita (Ay dönüşü): Ay her ~27 günde bir doğum konumuna döner ve o anın haritası bir sonraki ayın duygusal temasını gösterir. Aylık takip ya da abonelik danışanları için.</p>
    <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap"><button class="btn ${secim === bu ? "p" : "k"}" onclick="sAylik.secim='bu';musteriEkrani('${e(m.id)}','aylik')">Bu dönem (${new Date(bu).toLocaleDateString("tr-TR")})</button>
      <button class="btn ${secim === sonraki ? "p" : "k"}" onclick="sAylik.secim='sonraki';musteriEkrani('${e(m.id)}','aylik')">Sonraki (${new Date(sonraki).toLocaleDateString("tr-TR")})</button></div>
    <div class="grid g2"><div class="card" style="text-align:center">${Cark.svg(r.harita, 420)}<div class="durum">Doğum yerine göre hesaplandı.</div></div>
    <div class="card ev-yorum" style="border-top:0;margin-top:0">${metinHtml(r.metin)}<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
      <button class="btn k" id="ay-kopya">Kopyala</button><button class="btn k" id="ay-gonder">💬 Danışana gönder</button></div></div></div>`;
  const tam = `${m.harita.kisi.ad.split(" ")[0]}, bu ayın haritan ✨\n\n${r.metin}\n\n${marka().ad || ""}`.trim();
  $("#ay-kopya").onclick = () => kopyala(tam);
  $("#ay-gonder").onclick = () => waGonder(m.id, tam);
}

/* =================== SORU HARİTASI (horary) =================== */
const SORU_KAT = [["ask", "Aşk / ilişki", 7], ["is", "İş / kariyer", 10], ["para", "Para / satış", 2], ["tasinma", "Ev / taşınma", 4],
  ["kayip", "Kayıp eşya", 2], ["egitim", "Eğitim / yolculuk", 9], ["dilek", "Bir dilek / umut", 11]];
const GEL_YON = { "Koç": "mars", "Boğa": "venus", "İkizler": "merkur", "Yengeç": "ay", "Aslan": "gunes", "Başak": "merkur", "Terazi": "venus",
  "Akrep": "mars", "Yay": "jupiter", "Oğlak": "saturn", "Kova": "saturn", "Balık": "jupiter" };
const GOVDE = { gunes: "Sun", ay: "Moon", merkur: "Mercury", venus: "Venus", mars: "Mars", jupiter: "Jupiter", saturn: "Saturn" };
function ilkTemas(k1, k2, bas, maksGun) {  // iki gezegen arasında, ikisi de burç değiştirmeden önce oluşacak ilk tam açı
  const HEDEF = [[0, 0], [60, 60], [300, 60], [90, 90], [270, 90], [120, 120], [240, 120], [180, 180]];
  const b1 = Astro.burc_index(Astro.boylamMs(GOVDE[k1], bas)), b2 = Astro.burc_index(Astro.boylamMs(GOVDE[k2], bas));
  const fark = ms => Astro.boylamMs(GOVDE[k1], ms) - Astro.boylamMs(GOVDE[k2], ms);
  const g = (d, T) => ((d - T + 540) % 360 + 360) % 360 - 180;
  const adim = (k1 === "ay" || k2 === "ay") ? 3600000 : 6 * 3600000;
  let onceki = fark(bas);
  for (let ms = bas + adim; ms < bas + maksGun * 864e5; ms += adim) {
    if (Astro.burc_index(Astro.boylamMs(GOVDE[k1], ms)) !== b1 || Astro.burc_index(Astro.boylamMs(GOVDE[k2], ms)) !== b2) return null;
    const f = fark(ms);
    for (const [T, a] of HEDEF) { const g0 = g(onceki, T), g1 = g(f, T); if ((g0 < 0) !== (g1 < 0) && Math.abs(g1 - g0) < 20) return { aci: a, ms }; }
    onceki = f;
  }
  return null;
}
function soruYorumla(kat, ms, yer) {
  const h = Astro.haritaUtc(ms, yer.enlem, yer.boylam, yer.tz), N = Object.fromEntries(h.noktalar.map(n => [n.anahtar, n]));
  const [, katAd, evNo] = SORU_KAT.find(x => x[0] === kat), ad = k => Yorum.V.GEZ_AD[k];
  const soran = GEL_YON[N.yukselen.burc], konu = GEL_YON[h.evler[evNo - 1].burc], P = [];
  let puan = 0;
  const ascDer = N.yukselen.boylam % 30;
  P.push(`Soru haritası ${tarihSaat(ms)} için kuruldu. Seni ${ad(soran)} (Yükselen ${N.yukselen.burc}), sorduğun konuyu (${katAd.toLocaleLowerCase("tr")}, ${evNo}. ev) ${ad(konu)} temsil ediyor.`);
  if (ascDer < 3) P.push("Yükselen burcun çok başında: durum henüz olgunlaşmamış, soru biraz erken sorulmuş olabilir.");
  if (ascDer > 27) P.push("Yükselen burcun sonunda: mesele büyük ölçüde belirlenmiş, artık çok az şey değişebilir.");
  if (soran === konu) { P.push("Seni ve konuyu aynı gezegen temsil ediyor: konu büyük ölçüde senin elinde."); puan += 2; }
  else {
    const t = ilkTemas(soran, konu, ms, 60);
    if (t) {
      const gun = Math.max(1, Math.round((t.ms - ms) / 864e5)), ac = { 0: "kavuşum", 60: "altıgen", 90: "kare", 120: "üçgen", 180: "karşıt" }[t.aci];
      if ([60, 120, 0].includes(t.aci)) { puan += 2; P.push(`${ad(soran)} ile ${ad(konu)} yaklaşık ${gun} gün içinde ${ac} yapıyor: konu kendiliğinden yoluna girmeye eğilimli.`); }
      else { puan += 0.5; P.push(`${ad(soran)} ile ${ad(konu)} yaklaşık ${gun} gün içinde ${ac} yapıyor: sonuç gelebilir ama emek, gecikme ya da bir pazarlık gerektirir.`); }
    } else { puan -= 1; P.push(`${ad(soran)} ile ${ad(konu)} yakın zamanda buluşmuyor: şu an için konunun kendiliğinden gerçekleşmesi zor görünüyor.`); }
  }
  let ayTemas = null;
  for (const k of ["gunes", "merkur", "venus", "mars", "jupiter", "saturn"]) { const t = ilkTemas("ay", k, ms, 3); if (t && (!ayTemas || t.ms < ayTemas.ms)) ayTemas = { ...t, k }; }
  if (!ayTemas) { puan -= 1.5; P.push("Ay boşta (burcundan çıkmadan hiçbir gezegenle açı yapmıyor): bu konuda pek bir şey değişmeyebilir; beklenen gelişme olmayabilir."); }
  else {
    const iyi = [60, 120].includes(ayTemas.aci) || (ayTemas.aci === 0 && ["venus", "jupiter", "gunes"].includes(ayTemas.k));
    puan += iyi ? 1 : -0.5;
    P.push(`Ay'ın bir sonraki teması ${ad(ayTemas.k)} ile ${{ 0: "kavuşum", 60: "altıgen", 90: "kare", 120: "üçgen", 180: "karşıt" }[ayTemas.aci]}: olayların gidişatı ${iyi ? "destekleyici" : "biraz sürtünmeli"} bir yöne akıyor.`);
  }
  const sonuc = puan >= 2 ? "Olumlu bir eğilim" : puan >= 0.5 ? "Karışık / şartlı bir eğilim" : "Şu an için zayıf bir eğilim";
  P.unshift(`Sonuç: ${sonuc}.`);
  P.push("Bu bir eğilim okumasıdır; kesin kehanet değildir. Sağlık, hukuk ve büyük finansal kararlar için mutlaka uzman görüşü al.");
  return { harita: h, metin: P.join("\n\n"), sonuc };
}
function soruEkrani() {
  const yer = jOku("dh.konum", { enlem: 41.01, boylam: 28.97, tz: "Europe/Istanbul", ad: "İstanbul" });
  ANA.innerHTML = `<div class="eyebrow">Soru Haritası</div><h1>Bir soru, bir cevap</h1>
    <p class="muted" style="margin:10px 0 16px;line-height:1.6">Danışanın net bir sorusu için sorunun sorulduğu anın haritası kurulur (horary). Soranı Yükselen'in yöneticisi, konuyu ilgili evin yöneticisi temsil eder; ikisinin buluşup buluşmadığına ve Ay'ın gidişatına bakılır. Hızlı ve uygun fiyatlı bir mini ürün olarak sunabilirsin.</p>
    <div class="card"><div class="form">
      <div class="tam"><label>Soru</label><input id="sr-soru" placeholder="Örn. Bu iş başvurusundan olumlu dönüş alacak mıyım?"></div>
      <div><label>Konu</label><select id="sr-kat">${SORU_KAT.map(([v, a]) => `<option value="${v}">${a}</option>`).join("")}</select></div>
      <div><label>Soru zamanı</label><input id="sr-zaman" type="datetime-local"></div>
      <div class="tam"><label>Yer</label><div class="durum">${e(yer.ad)} (${yer.enlem}, ${yer.boylam}) · değiştirmek için Ayarlar → Konum</div></div>
    </div><button class="btn p" style="margin-top:14px" id="sr-git">🔍 Haritayı kur ve yorumla</button></div><div id="sr-sonuc" style="margin-top:16px"></div>`;
  const z = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16); $("#sr-zaman").value = z;
  $("#sr-git").onclick = () => {
    const ms = new Date($("#sr-zaman").value).getTime(); if (isNaN(ms)) return alert("Zamanı gir.");
    try {
      const r = soruYorumla($("#sr-kat").value, ms, yer), soru = $("#sr-soru").value.trim();
      const tam = (soru ? `Soru: ${soru}\n\n` : "") + r.metin;
      $("#sr-sonuc").innerHTML = `<div class="grid g2"><div class="card" style="text-align:center">${Cark.svg(r.harita, 420)}</div>
        <div class="card ev-yorum" style="border-top:0;margin-top:0">${soru ? `<p><b>${e(soru)}</b></p>` : ""}${metinHtml(r.metin)}<button class="btn k" style="margin-top:10px" id="sr-kopya">Kopyala</button></div></div>`;
      $("#sr-kopya").onclick = () => kopyala(tam);
    } catch (x) { console.error(x); alert("Hesaplanamadı: " + x.message); }
  };
}

/* =================== ÖZET KARTI, SESLİ DİNLEME, ANONİM İÇERİK (Final sekmesine) =================== */
function finalParcala(t) {
  const b = {}; let cur = null;
  for (const p of String(t || "").split("\n\n").map(x => x.trim()).filter(Boolean)) { if (p.startsWith("## ")) { cur = p.slice(3); b[cur] = []; } else if (cur) b[cur].push(p); }
  return b;
}
const ilkCumle = p => { const m = /^(.{20,220}?[.!?])(\s|$)/.exec(p || ""); return m ? m[1] : (p || "").slice(0, 200); };
function ozetMaddeleri(m) {
  const t = (m.yorumlar.final || "").trim() || Yorum.finalTaslak(m.harita, m.yorumlar, Yorum.notlarBirlesik(m.yorumlar, m.notlar)), B = finalParcala(t);
  const mesaj = [ilkCumle((B["Kısaca sen"] || [])[0]), ilkCumle(((B["En güçlü yanların"] || [])[0] || "").replace(/^En büyük kozların şunlar\.\s*/, "")), ilkCumle((B["Hayatın sana çağrısı"] || [])[0])].filter(Boolean);
  const top = ((B["Toparlarsak"] || [])[0] || ""), oneri = [];
  const mm = /önerim var: (.*?)\.\s*Unutma/.exec(top);
  if (mm) mm[1].split(/;\s*/).map(x => x.replace(/^(birincisi|ikincisi|üçüncüsü),\s*/, "").trim()).filter(Boolean).forEach(x => oneri.push(x));
  return { mesaj, oneri: oneri.slice(0, 3) };
}
async function ozetKarti(id) {
  const m = musteri(id), { mesaj, oneri } = ozetMaddeleri(m), W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H;
  try { await Promise.all([document.fonts.load('500 80px "Cormorant Garamond"'), document.fonts.load('400 34px Inter'), document.fonts.load('600 34px Inter')]); } catch { }
  const x = c.getContext("2d"), g = x.createRadialGradient(W * 0.85, 0, 50, W * 0.85, 0, 1400); g.addColorStop(0, "#2a3170"); g.addColorStop(0.6, "#0f1226"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) { x.fillStyle = i % 9 ? "rgba(255,255,255,.6)" : "#d8b46a"; x.beginPath(); x.arc((i * 7919) % W, (i * 104729) % H, (i % 3) * 0.6 + 0.6, 0, 6.3); x.fill(); }
  x.strokeStyle = "rgba(216,180,106,.5)"; x.lineWidth = 2; x.strokeRect(40, 40, W - 80, H - 80);
  const sar = (t, xx, y, w, f, renk, lh) => { x.font = f; x.fillStyle = renk; const k = t.split(" "); let s = ""; for (const w_ of k) { if (x.measureText(s + w_).width > w && s) { x.fillText(s.trim(), xx, y); y += lh; s = ""; } s += w_ + " "; } if (s.trim()) { x.fillText(s.trim(), xx, y); y += lh; } return y; };
  x.fillStyle = "#d8b46a"; x.font = '600 30px Inter'; x.fillText((marka().ad || "DOĞUM HARİTASI").toLocaleUpperCase("tr"), 100, 150);
  let y = sar(`${m.harita.kisi.ad.split(" ")[0]}, haritanın özeti`, 100, 260, 880, '500 84px "Cormorant Garamond"', "#f3eee3", 92);
  y += 30; x.fillStyle = "#d8b46a"; x.font = '600 32px Inter'; x.fillText("3 ANA MESAJ", 100, y); y += 60;
  mesaj.forEach((t, i) => { x.fillStyle = "#d8b46a"; x.font = '500 54px "Cormorant Garamond"'; x.fillText(String(i + 1), 100, y + 8); y = sar(t, 160, y, 820, '400 36px Inter', "#ece6f5", 50) + 26; });
  y += 20; x.fillStyle = "#d8b46a"; x.font = '600 32px Inter'; x.fillText("3 ÖNERİ", 100, y); y += 60;
  oneri.forEach(t => { x.fillStyle = "#d8b46a"; x.font = '600 36px Inter'; x.fillText("✦", 100, y); y = sar(t.slice(0, 1).toLocaleUpperCase("tr") + t.slice(1) + ".", 160, y, 820, '400 36px Inter', "#ece6f5", 50) + 22; });
  x.fillStyle = "#a9a4bb"; x.font = '400 28px Inter'; x.fillText([marka().instagram, marka().whatsapp].filter(Boolean).join(" · "), 100, H - 110);
  const blob = await new Promise(r => c.toBlob(r, "image/png"));
  return new File([blob], `${slug(m.harita.kisi.ad)}-ozet-karti.png`, { type: "image/png" });
}
let _ses = null;
function sesliDinle(id, btn) {
  if (!("speechSynthesis" in window)) return alert("Bu tarayıcı sesli okumayı desteklemiyor.");
  if (speechSynthesis.speaking) { speechSynthesis.cancel(); btn.textContent = "🔊 Dinle"; return; }
  const m = musteri(id), t = ((m.yorumlar.final || "").trim() || Yorum.finalTaslak(m.harita, m.yorumlar, Yorum.notlarBirlesik(m.yorumlar, m.notlar))).replace(/^## (.*)$/gm, "$1.");
  const u = new SpeechSynthesisUtterance(t); u.lang = "tr-TR"; u.rate = 0.95;
  const tr = speechSynthesis.getVoices().find(v => /^tr/i.test(v.lang)); if (tr) u.voice = tr;
  u.onend = () => btn.textContent = "🔊 Dinle"; speechSynthesis.speak(u); btn.textContent = "⏹ Durdur";
}
function anonimIcerik(m) {
  const h = m.harita, [k] = Derin.baskinGezegen(h), n = h.noktalar.find(x => x.anahtar === k), D = DV(), ad = Yorum.V.GEZ_AD[k];
  const evMetin = n.ev ? Yorum.V.EVY.GEZ_EVDE[k].replace("{alan}", D.EV_KISA[n.ev]) : "";
  return `Geçenlerde bir danışanımla haritasındaki ${ad} yerleşimini konuştuk ✨\n\n${ad} haritasında ${BV(n.burc).loc}${n.ev ? ` ve ${n.ev}. evdeydi` : ""}; haritanın en baskın gezegeniydi. ${D.BASKIN[k]}\n\n`
    + (n.ev ? `Haritasında ${ad} ${n.ev}. evde olanlar için: ${evMetin.slice(0, 1).toLocaleUpperCase("tr") + evMetin.slice(1)}\n\n` : "")
    + `Senin haritanda ${ad} hangi evde? Yorumlara yaz 👇\n\n(Danışanımın izniyle, kimlik bilgisi paylaşılmadan.)\n\n#astroloji #doğumharitası #${ad.toLocaleLowerCase("tr").replace(/[^a-zçğıöşü]/g, "")}`;
}
function finalEk(m) {
  const kutu = document.createElement("div");
  kutu.className = "card"; kutu.style.marginTop = "14px";
  kutu.innerHTML = `<h3 style="margin-bottom:8px">Final yorumdan üret</h3><div style="display:flex;gap:8px;flex-wrap:wrap">
    <button class="btn k" id="fe-kart">🖼 Özet kartı (hikâye)</button><button class="btn k" id="fe-ses">🔊 Dinle</button><button class="btn k" id="fe-anon">📣 Anonim içerik taslağı</button></div>
    <p class="durum" style="margin-top:8px;line-height:1.6">Özet kartı: 3 ana mesaj ve 3 öneriden oluşan 1080×1920 görsel; danışana gönderebilir ya da izniyle hikâyede paylaşabilirsin. Dinle: telefonun Türkçe sesiyle okur (ses dosyası için Mac panelindeki “Sesli final”).</p><div id="fe-sonuc"></div>`;
  $("#ic").appendChild(kutu);
  $("#fe-kart").onclick = async ev => { ev.target.disabled = true; try { const f = await ozetKarti(m.id); const u = URL.createObjectURL(f);
    $("#fe-sonuc").innerHTML = `<img src="${u}" style="width:220px;border-radius:10px;margin-top:10px;display:block"><button class="btn p" id="fe-pay" style="margin-top:8px">📤 Paylaş / kaydet</button>`;
    $("#fe-pay").onclick = () => PDF.paylasVeyaIndir(f); } catch (x) { alert("Kart üretilemedi: " + x.message); } ev.target.disabled = false; };
  $("#fe-ses").onclick = ev => sesliDinle(m.id, ev.target);
  $("#fe-anon").onclick = () => { const t = anonimIcerik(m); $("#fe-sonuc").innerHTML = `<textarea rows="10" style="margin-top:10px">${e(t)}</textarea><div class="durum">Paylaşmadan önce danışanından izin al.</div><button class="btn k" style="margin-top:6px" id="fe-ak">Kopyala</button>`;
    $("#fe-ak").onclick = () => kopyala($("#fe-sonuc textarea").value); };
}

/* =================== İÇERİK TAKVİMİ (gökyüzü olayları) =================== */
function gokOlaylari(basMs, gun = 30) {
  const G = Yorum.V.GOK, out = [], son = basMs + gun * 864e5;
  const GEZ = [["gunes", "Güneş", "Sun"], ["merkur", "Merkür", "Mercury"], ["venus", "Venüs", "Venus"], ["mars", "Mars", "Mars"], ["jupiter", "Jüpiter", "Jupiter"],
    ["saturn", "Satürn", "Saturn"], ["uranus", "Uranüs", "Uranus"], ["neptun", "Neptün", "Neptune"], ["pluton", "Plüton", "Pluto"]];
  const L = (b, ms) => Astro.boylamMs(b, ms), hiz = (b, ms) => { let v = L(b, ms + 6 * 3600000) - L(b, ms - 6 * 3600000); if (v > 180) v -= 360; if (v < -180) v += 360; return v; };
  const ince = (f, a, b) => { const fa = f(a); for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (f(m) === fa) a = m; else b = m; } return b; };
  for (const [k, ad, b] of GEZ) {
    const adim = ["gunes", "merkur", "venus", "mars"].includes(k) ? 12 * 3600000 : 864e5;
    for (let t = basMs; t < son; t += adim) {
      const t2 = Math.min(t + adim, son);
      if (Astro.burc_index(L(b, t)) !== Astro.burc_index(L(b, t2))) { const tt = ince(x => Astro.burc_index(L(b, x)), t, t2); out.push({ tur: "gecis", k, ad, ms: tt, burc: Astro.BURCLAR[Astro.burc_index(L(b, tt + 60000))], retro: hiz(b, tt) < 0 }); }
      if (k !== "gunes" && (hiz(b, t) < 0) !== (hiz(b, t2) < 0)) { const tt = ince(x => hiz(b, x) < 0, t, t2); out.push({ tur: hiz(b, t2) < 0 ? "retro" : "direkt", k, ad, ms: tt, burc: Astro.BURCLAR[Astro.burc_index(L(b, tt))] }); }
    }
  }
  const el = ms => ((L("Moon", ms) - L("Sun", ms)) % 360 + 360) % 360;
  for (let t = basMs; t < son; t += 6 * 3600000) {
    const a = el(t), b = el(t + 6 * 3600000);
    if (a > 300 && b < 60) { const tt = ince(x => el(x) < 180, t, t + 6 * 3600000); out.push({ tur: "yeniay", k: "ay", ad: "Ay", ms: tt, burc: Astro.BURCLAR[Astro.burc_index(L("Moon", tt))] }); }
    else if (a < 180 && b >= 180) { const tt = ince(x => el(x) < 180, t, t + 6 * 3600000); out.push({ tur: "dolunay", k: "ay", ad: "Ay", ms: tt, burc: Astro.BURCLAR[Astro.burc_index(L("Moon", tt))] }); }
  }
  try {
    const A_ = window.Astronomy; let s = A_.SearchGlobalSolarEclipse(new Date(basMs));
    while (s.peak.date.getTime() < son) { for (const o of out) if (o.tur === "yeniay" && Math.abs(o.ms - s.peak.date.getTime()) < 864e5) o.tur = "gunes_tutulmasi"; s = A_.NextGlobalSolarEclipse(s.peak); }
    let l = A_.SearchLunarEclipse(new Date(basMs));
    while (l.peak.date.getTime() < son) { if (l.kind !== "penumbral") for (const o of out) if (o.tur === "dolunay" && Math.abs(o.ms - l.peak.date.getTime()) < 864e5) o.tur = "ay_tutulmasi"; l = A_.NextLunarEclipse(l.peak); }
  } catch (x) { console.warn(x); }
  out.sort((a, b) => a.ms - b.ms);
  return out.map(o => ({ ...o, ...gokMetin(o) }));
}
function gokMetin(o) {
  const G = Yorum.V.GOK, B = BV(o.burc), g = new Date(o.ms).toLocaleDateString("tr-TR"), k = o.k, ad = o.ad, b = o.burc, ilk = s => s.slice(0, 1).toLocaleUpperCase("tr") + s.slice(1);
  let bas, m, et = `#astroloji #burçlar #${G.ASCII[b]} #doğumharitası #gökyüzü`;
  if (o.tur === "gecis") {
    if (k === "gunes") { bas = `${b} sezonu başlıyor`; m = `${g} itibarıyla Güneş ${G.YONELME[b]} geçiyor ve ${b} sezonu başlıyor ☀️\n\nÖnümüzdeki bir ay boyunca kolektif enerji ${B.sifat} bir tona bürünüyor. ${ilk(B.isik)} öne çıkarken ${B.golge} eğilimine dikkat etmekte fayda var.\n\nSenin haritanda ${b} hangi evde? Yorumlara yaz 👇`; }
    else { bas = `${ad} ${G.YONELME[b]} geçiyor`; m = `${g} itibarıyla ${ad} ${G.YONELME[b]} geçiyor ✨\n\n${G.TEMA[k]} bu dönemde ${B.sifat} bir karakter kazanıyor. ${ilk(B.isik)} temaları gündemimize giriyor.` + (o.retro ? " (Gezegen geri hareketli olarak geçiş yapıyor.)" : "") + `\n\nSenin haritanda ${b} hangi evinde? Bu geçiş en çok orayı etkiler 👇`; }
    et += ` #${G.ASCII[b]}burcu`;
  } else if (o.tur === "retro") { bas = `${ad} Retrosu başlıyor`; m = `${g} tarihinde ${ad} ${b} burcunda geri harekete başlıyor ℞\n\n${G.RETRO[k]}\n\nBu retroyu nasıl geçirmeyi planlıyorsun? 👇`; et += " #retro #" + (k === "merkur" ? "merkürretrosu" : "retrodönemi"); }
  else if (o.tur === "direkt") { bas = `${ad} düz harekete geçiyor`; m = `${g} itibarıyla ${ad} ${b} burcunda yeniden düz harekete geçiyor ➡️\n\n${G.TEMA[k]} alanında bekleyen konular yeniden akmaya başlıyor. Retro boyunca gözden geçirdiklerini artık hayata geçirebilirsin.`; et += " #retrobitti"; }
  else if (o.tur === "yeniay" || o.tur === "gunes_tutulmasi") { const tut = o.tur === "gunes_tutulmasi"; bas = `${b} burcunda ${tut ? "Güneş Tutulması" : "Yeni Ay"}`;
    m = `${g} tarihinde ${b} burcunda ${tut ? "Güneş Tutulması (Yeni Ay)" : "Yeni Ay"} gerçekleşiyor 🌑\n\nYeni başlangıçlar ve niyetler için güçlü bir an. Bu ay ${B.isik} temalarında niyet tutabilirsin.` + (tut ? " Tutulmalar kader kapısı gibidir; beklenmedik yeni başlangıçlara açık ol." : "") + "\n\nBu yeni ay için niyetin ne? 👇"; et += " #yeniay #niyet" + (tut ? " #güneştutulması" : ""); }
  else { const tut = o.tur === "ay_tutulmasi"; bas = `${b} burcunda ${tut ? "Ay Tutulması" : "Dolunay"}`;
    m = `${g} tarihinde ${b} burcunda ${tut ? "Ay Tutulması (Dolunay)" : "Dolunay"} gerçekleşiyor 🌕\n\nTamamlanma, farkındalık ve bırakma zamanı. ${ilk(B.ihtiyac)} konuları gün yüzüne çıkabilir.` + (tut ? " Tutulma enerjisiyle bazı kapanışlar hızlanabilir." : "") + "\n\nBu dolunayda neyi bırakıyorsun? 👇"; et += " #dolunay" + (tut ? " #aytutulması" : ""); }
  return { baslik: bas, metin: m, etiketler: et };
}
function icerikEkrani() {
  ANA.innerHTML = `<div class="eyebrow">İçerik Takvimi</div><h1>Önümüzdeki 30 günün gökyüzü</h1><p class="muted" style="margin:10px 0 16px">Burç geçişleri, retrolar, yeni ay, dolunay ve tutulmalar için hazır gönderi metinleri. Görselleri Mac'teki İçerik Stüdyosu üretir.</p><div id="ik" class="durum">Hesaplanıyor…</div>`;
  setTimeout(() => {
    const L = gokOlaylari(Date.now(), 30); window._ik = L;
    setTimeout(() => { try { icerikEk(); } catch (x) { console.error(x); } }, 0);
    $("#ik").outerHTML = `<div>${L.map((o, i) => `<div class="card" style="margin-bottom:10px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>${e(o.baslik)}</b>
      <span class="durum">${tarihSaat(o.ms)}</span><span class="sp" style="flex:1"></span><button class="btn k" onclick="kopyala(_ik[${i}].metin+'\\n\\n'+_ik[${i}].etiketler)">Kopyala</button></div>
      <div class="durum" style="white-space:pre-wrap;margin-top:8px;color:var(--ink);line-height:1.6">${e(o.metin)}</div><div class="durum" style="margin-top:6px">${e(o.etiketler)}</div></div>`).join("") || '<div class="durum">Bu dönemde olay yok.</div>'}</div>`;
  }, 30);
}

/* =================== HEDİYE KARTI =================== */
const HEDIYE = "dh.hediyeler";
const hediyeler = () => jOku(HEDIYE, {});
function hediyeKaydet(h) { const t = hediyeler(); h.guncelleme = new Date().toISOString(); t[h.kod] = h; jYaz(HEDIYE, t); senkronZamanla(); }
async function hediyeGorsel(h) {
  const W = 1600, H = 1000, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  try { await Promise.all([document.fonts.load('500 96px "Cormorant Garamond"'), document.fonts.load('400 24px Inter')]); } catch { }
  const g = x.createRadialGradient(W * 0.85, 0, 50, W * 0.85, 0, 1200); g.addColorStop(0, "#2a3170"); g.addColorStop(0.6, "#0f1226"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 120; i++) { x.fillStyle = i % 9 ? "rgba(255,255,255,.6)" : "#d8b46a"; x.beginPath(); x.arc((i * 7919) % W, (i * 104729) % H, (i % 3) * 0.6 + 0.6, 0, 6.3); x.fill(); }
  x.strokeStyle = "rgba(216,180,106,.55)"; x.lineWidth = 2; x.strokeRect(34, 34, W - 68, H - 68);
  const mk = marka(), P = PAKET_AD[h.paket] || h.paket;
  x.fillStyle = "#d8b46a"; x.font = '500 20px Inter'; x.fillText(("HEDİYE · " + (mk.ad || "Kişiye Özel Astroloji")).toLocaleUpperCase("tr"), 120, 150);
  x.fillStyle = "#f3eee3"; x.font = '500 96px "Cormorant Garamond"'; x.fillText("Doğum Haritası", 120, 270); x.fillStyle = "#d8b46a"; x.font = 'italic 500 96px "Cormorant Garamond"'; x.fillText("Okuması", 120, 370);
  let y = 450; if (h.alici) { x.fillStyle = "#f3eee3"; x.font = '500 40px "Cormorant Garamond"'; x.fillText(`Sevgili ${h.alici},`, 120, y); y += 56; }
  x.font = '400 26px Inter'; x.fillStyle = "#d7d1e3"; let s = ""; for (const w of (h.mesaj || "Doğduğun anın gökyüzünü keşfetmen için küçük bir hediye.").split(" ")) { if (x.measureText(s + w).width > 820 && s) { x.fillText(s, 120, y); y += 40; s = ""; } s += w + " "; } x.fillText(s, 120, y);
  if (h.gonderen) { x.fillStyle = "#a9a4bb"; x.font = '400 22px Inter'; x.fillText("— " + h.gonderen, 120, y + 50); }
  x.setLineDash([8, 6]); x.strokeStyle = "#d8b46a"; x.strokeRect(120, 800, 420, 100); x.setLineDash([]);
  x.fillStyle = "#d8b46a"; x.font = '500 14px Inter'; x.fillText("HEDİYE KODU", 146, 832); x.fillStyle = "#f3eee3"; x.font = '500 38px Menlo, monospace'; x.fillText(h.kod, 146, 878);
  x.fillStyle = "#a9a4bb"; x.font = '400 20px Inter'; x.fillText(`${P} · Son kullanım: ${h.son_tarih}`, 600, 838);
  const il = [mk.whatsapp, mk.instagram].filter(Boolean).join(" · "); if (il) x.fillText("Randevu için: " + il, 600, 872);
  const blob = await new Promise(r => c.toBlob(r, "image/png"));
  return new File([blob], `hediye-${h.kod}.png`, { type: "image/png" });
}
function hediyeEkrani() {
  const L = Object.values(hediyeler()).sort((a, b) => (b.guncelleme || "").localeCompare(a.guncelleme || ""));
  ANA.innerHTML = `<div class="eyebrow">Hediye Kartları</div><h1>Hediye okuması sat</h1>
    <div class="card" style="margin-top:14px"><div class="form">
      <div><label>Alıcı</label><input id="hd-alici"></div><div><label>Gönderen</label><input id="hd-gonderen"></div>
      <div><label>Paket</label><select id="hd-paket">${Object.entries(PAKET_AD).map(([v, a]) => `<option value="${v}" ${v === "detayli" ? "selected" : ""}>${a}</option>`).join("")}</select></div>
      <div><label>Geçerlilik (ay)</label><input id="hd-ay" type="number" value="6" min="1"></div>
      <div><label>Ücret</label><input id="hd-ucret" inputmode="decimal"></div><div><label>Ödeme</label><select id="hd-odeme"><option value="bekliyor">Bekliyor</option><option value="alindi">Alındı</option></select></div>
      <div class="tam"><label>Kart mesajı</label><textarea id="hd-mesaj" rows="3" placeholder="Doğduğun anın gökyüzünü keşfetmen için küçük bir hediye."></textarea></div></div>
      <button class="btn p" style="margin-top:12px" onclick="hediyeOlustur()">🎁 Kartı oluştur</button><div id="hd-sonuc"></div></div>
    <h3 style="margin:18px 0 8px">Kartlar</h3>${L.map(h => `<div class="card" style="margin-bottom:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <b style="font-family:Menlo,monospace">${e(h.kod)}</b><span class="durum">${e(h.alici || "—")} · ${e(PAKET_AD[h.paket] || h.paket)} · son ${e(h.son_tarih)} · ${h.durum === "aktif" ? "aktif" : "kullanıldı" + (h.kullanan ? ": " + e(h.kullanan) : "")} · ödeme ${h.odeme === "alindi" ? "alındı" : "bekliyor"}</span>
      <span class="sp" style="flex:1"></span><button class="btn k" onclick="hediyePaylas('${e(h.kod)}')">📤 Kart</button>
      ${h.odeme !== "alindi" ? `<button class="btn k" onclick="hediyeAlan('${e(h.kod)}','odeme','alindi')">Ödeme alındı</button>` : ""}
      ${h.durum === "aktif" ? `<button class="btn k" onclick="hediyeKullan('${e(h.kod)}')">Kullanıldı</button>` : ""}</div>`).join("") || '<div class="durum">Henüz kart yok.</div>'}`;
}
async function hediyeOlustur() {
  const ab = "ABCDEFGHJKLMNPRSTUVYZ23456789", r = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), v => ab[v % ab.length]).join("");
  const ay = Math.max(1, +$("#hd-ay").value || 6), son = new Date(); son.setDate(son.getDate() + 30 * ay);
  const h = { kod: `DH-${r()}-${r()}`, alici: $("#hd-alici").value.trim(), gonderen: $("#hd-gonderen").value.trim(), paket: $("#hd-paket").value, mesaj: $("#hd-mesaj").value.trim(),
    ucret: $("#hd-ucret").value, odeme: $("#hd-odeme").value, tarih: bugunTR(), son_tarih: `${p2(son.getDate())}.${p2(son.getMonth() + 1)}.${son.getFullYear()}`, durum: "aktif", kullanan: "" };
  hediyeKaydet(h); hediyeEkrani(); hediyePaylas(h.kod);
}
async function hediyePaylas(kod) { const f = await hediyeGorsel(hediyeler()[kod]); PDF.paylasVeyaIndir(f); }
function hediyeAlan(kod, a, v) { const h = hediyeler()[kod]; h[a] = v; hediyeKaydet(h); hediyeEkrani(); }
function hediyeKullan(kod) { const k = prompt("Kim kullandı? (danışan adı)"); if (k === null) return; const h = hediyeler()[kod]; h.durum = "kullanildi"; h.kullanan = k; hediyeKaydet(h); hediyeEkrani(); }

/* =================== GERİ BİLDİRİM, TEKRAR GELEN, ÖDEME LİNKİ =================== */
const raporTarihi = m => { const g = ((m.takip || {}).gecmis || []).filter(x => x.durum === "rapor_gonderildi").pop(); return g ? trTarih(g.zaman) : null; };
function geriBildirimHtml(m) {
  const t = m.takip || {};
  return `<div style="margin-top:16px"><label>⭐ Danışanın geri bildirimi</label><textarea id="gb-metin" rows="3" placeholder="Raporla ilgili söyledikleri…">${e(t.geribildirim || "")}</textarea>
    <label class="chk" style="margin-top:6px"><input type="checkbox" id="gb-ref" ${t.referans ? "checked" : ""}> İzin verdi: isimsiz referans olarak paylaşılabilir</label>
    <div class="durum" style="margin-top:4px">${t.geribildirim_istendi ? `Geri bildirim ${e(t.geribildirim_istendi)} tarihinde istendi.` : ""}</div></div>`;
}
document.addEventListener("change", ev => {
  if (ev.target.id !== "gb-metin" && ev.target.id !== "gb-ref") return;
  const id = decodeURIComponent(location.hash).split("/")[1], m = musteri(id); if (!m) return;
  m.takip = { ...(m.takip || {}), geribildirim: $("#gb-metin").value, referans: $("#gb-ref").checked }; kaydet(m); tost("Geri bildirim kaydedildi");
});
function odemeLinkiGonder(id) {
  const m = musteri(id), p = m.harita.kisi.paket, link = (marka().odeme_linkleri || {})[p];
  if (!link) { if (confirm("Bu paket için ödeme linki girilmemiş. Ayarlar'a gidilsin mi?")) git("#ayarlar"); return; }
  mesajGonder("odeme_link", id, { paket: PAKET_AD[p], link });
}
function geriBildirimIste(id) { const m = musteri(id); m.takip = { ...(m.takip || {}), geribildirim_istendi: bugunTR() }; kaydet(m); mesajGonder("memnuniyet", id); bugunEkrani(); }
function tekrarTeklif(id, sure, teklif) { const m = musteri(id); m.takip = { ...(m.takip || {}), son_teklif: bugunTR() };
  kaydet(m); mesajGonder("tekrar", id, { sure, teklif, indirim: marka().sadakat_indirim || 15 }); bugunEkrani(); }
function bugunEk2() {
  const grid = ANA.querySelector(".grid.g2"); if (!grid) return;
  const simdi = new Date(), gun = d => Math.round((simdi - d) / 864e5), t = Object.values(tumu());
  const gb = t.filter(m => { const tk = m.takip || {}, r = raporTarihi(m); return r && gun(r) >= 3 && !tk.geribildirim_istendi && !tk.geribildirim && !tk.arsiv; });
  const tek = [];
  for (const m of t) {
    const tk = m.takip || {}, r = raporTarihi(m) || (m.olusturma ? new Date(m.olusturma) : null); if (!r) continue;
    const son = trTarih(tk.son_teklif); if (son && gun(son) < 60) continue;
    const g = gun(r), ay = Math.floor(g / 30.4);
    if (m.harita.kisi.paket === "premium" && g >= 330) tek.push([m, `${ay} ay`, "yeni 12 aylık dönem okuması"]);
    else if (g >= 300) tek.push([m, `${ay} ay`, "bu yılın takip okuması"]);
  }
  const satir = (m, sag, buton) => `<div style="display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--soft)"><div style="flex:1;min-width:0;cursor:pointer" onclick="git('#m/${e(m.id)}/takip')">${e(m.harita.kisi.ad)}<div class="durum">${sag}</div></div>${buton}</div>`;
  grid.insertAdjacentHTML("beforeend", `<div class="card"><h3 style="margin-bottom:10px">⭐ Geri bildirim istenecekler</h3>${gb.map(m => satir(m, `Rapor ${gun(raporTarihi(m))} gün önce gönderildi`, `<button class="btn k" onclick="geriBildirimIste('${e(m.id)}')">💬 İste</button>`)).join("") || '<div class="durum">Bekleyen yok.</div>'}</div>
    <div class="card"><h3 style="margin-bottom:10px">🔁 Geri dönme zamanı gelenler</h3>${tek.map(([m, s, k]) => satir(m, `${s} oldu · ${k}`, `<button class="btn k" onclick="tekrarTeklif('${e(m.id)}','${e(s)}','${e(k)}')">💬 Teklif</button>`)).join("") || '<div class="durum">Şu an yok. Okumanın üzerinden 10 ay geçen danışanlar burada görünür (sadakat indirimi: %' + (marka().sadakat_indirim || 15) + ').</div>'}</div>`);
  try { bugunEk3(); } catch (x) { console.error(x); }
}

/* =================== AYARLAR EKLERİ =================== */
function ayarEkHtml() {
  const mk = marka(), L = mk.odeme_linkleri || {}, k = jOku("dh.konum", { enlem: 41.01, boylam: 28.97, tz: "Europe/Istanbul", ad: "İstanbul" });
  return `<div class="card"><h3 style="margin-bottom:6px">💳 Ödeme linkleri ve sadakat indirimi</h3>
    <p class="durum" style="margin-bottom:10px;line-height:1.6">Shopier, iyzico, PayTR ya da Papara'da her paket için oluşturduğun ödeme linkini yapıştır. Takip sekmesindeki “💳 Ödeme linki” düğmesi bunu WhatsApp mesajıyla gönderir. (Ödemenin otomatik “alındı” işaretlenmesi için ödeme sağlayıcısının bildirim servisi gerekir; şimdilik ödeme gelince elle işaretle.)</p>
    ${Object.entries(PAKET_AD).map(([p, a]) => `<label>${a}</label><input id="ol-${p}" value="${e(L[p] || "")}" placeholder="https://…">`).join("")}
    <label>Eski danışanlara sadakat indirimi (%)</label><input id="ol-ind" type="number" value="${e(mk.sadakat_indirim || 15)}">
    <button class="btn p" style="margin-top:10px" onclick="odemeAyarKaydet()">Kaydet</button></div>
    <div class="card"><h3 style="margin-bottom:6px">📍 Soru haritası konumu</h3><p class="durum" style="margin-bottom:8px">Soru haritaları bu konuma göre kurulur (genelde senin bulunduğun şehir).</p>
    <div class="grid g3"><div><label>Şehir</label><input id="kn-ad" value="${e(k.ad)}"></div><div><label>Enlem</label><input id="kn-enlem" value="${k.enlem}"></div><div><label>Boylam</label><input id="kn-boylam" value="${k.boylam}"></div></div>
    <button class="btn k" style="margin-top:10px" onclick="jYaz('dh.konum',{ad:$('#kn-ad').value,enlem:+$('#kn-enlem').value,boylam:+$('#kn-boylam').value,tz:'Europe/Istanbul'});tost('Konum kaydedildi')">Kaydet</button></div>`;
}
function odemeAyarKaydet() {
  const m = { ...jOku(MARKA, {}) }; m.odeme_linkleri = {};
  Object.keys(PAKET_AD).forEach(p => { const v = $("#ol-" + p).value.trim(); if (v) m.odeme_linkleri[p] = v; });
  m.sadakat_indirim = +$("#ol-ind").value || 15; m.guncelleme = new Date().toISOString(); jYaz(MARKA, m); senkronZamanla(); tost("Kaydedildi");
}

/* =================== RAPOR KALİTE KONTROLÜ =================== */
function kaliteKontrol(m) {
  const y = m.yorumlar, ad = Object.fromEntries(ALANLAR), parca = [];
  for (const [k] of ALANLAR) {
    if (k === "acilar") (y.acilar || []).forEach(a => parca.push([`Açı: ${a.aci}`, a.yorum || ""]));
    else if (k === "transitler") (y.transitler || []).forEach(t => parca.push([`Dönem: ${t.donem}`, t.anlam || ""]));
    else if (Array.isArray(y[k])) y[k].forEach(x => parca.push([ad[k], x || ""]));
    else if (typeof y[k] === "string") parca.push([ad[k], y[k]]);
  }
  const sorun = [], cumle = new Map(), kendi = m.harita.kisi.ad.split(" ")[0].toLocaleLowerCase("tr");
  const digerAdlar = [...new Set(Object.values(tumu()).filter(x => x.id !== m.id).map(x => x.harita.kisi.ad.split(" ")[0]).filter(a => a.length >= 3 && a.toLocaleLowerCase("tr") !== kendi))];
  for (const [yer, t] of parca) {
    const metin = t.replace(/^## .*$/gm, "");
    for (const c of metin.split(/(?<=[.!?])\s+/)) { const n = c.toLocaleLowerCase("tr").replace(/\s+/g, " ").trim(); if (n.length >= 45) { if (!cumle.has(n)) cumle.set(n, []); cumle.get(n).push(yer); } }
    for (const p of metin.split("\n\n")) if (p.length > 1100) sorun.push(["uzun", `${yer}: çok uzun paragraf (${p.length} karakter); bölmeyi düşün.`]);
    for (const a of digerAdlar) if (new RegExp(`(^|[^\\p{L}])${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}]|$)`, "u").test(t)) sorun.push(["isim", `${yer}: başka bir danışanın adı geçiyor (“${a}”). Kopyala-yapıştır kalıntısı olabilir.`]);
    const IK = ["zaman","adım","yavaş","ara","gün","yer","sık","tek","ayrı","renk","kat","sıra","iki","birer","kendi","yan","bol","ince","uzun","derin","çeşit","türlü","için","an","dalga","parça"];
    const tk = [...metin.matchAll(/(^|[^\p{L}])(\p{L}{2,}) \2(?=[^\p{L}]|$)/giu)].find(x => !IK.includes(x[2].toLocaleLowerCase("tr")));
    if (tk) sorun.push(["yazim", `${yer}: tekrarlanan kelime (“${tk[2]} ${tk[2]}”).`]);
    if (/ {2,}| ,| \.(?!\.)|(?<!\.)\.\.(?!\.)/.test(metin)) sorun.push(["yazim", `${yer}: boşluk/noktalama hatası (çift boşluk, “ ,” ya da “..”).`]);
    if (/undefined|null|NaN|\{[a-z_]+\}|\[[^\]]{2,}\]/.test(t)) sorun.push(["kalinti", `${yer}: doldurulmamış yer tutucu ya da köşeli parantez kalmış.`]);
    if (/[^\d.][.!?] \p{Ll}/u.test(metin)) sorun.push(["yazim", `${yer}: nokta sonrası küçük harfle başlayan cümle var.`]);
  }
  for (const [c, yerler] of cumle) if (yerler.length > 1 && !(yerler.length === 2 && yerler.includes(ad.final) && yerler.some(x => x.startsWith("Açı:")))) sorun.push(["tekrar", `Aynı cümle ${yerler.length} kez geçiyor (${[...new Set(yerler)].join(", ")}): “${c.slice(0, 90)}…”`]);
  return sorun;
}
function kaliteHtml(m) {
  const s = kaliteKontrol(m);
  return s.length ? `<div class="uyari" style="margin-bottom:12px"><b>🔍 Kalite kontrolü: ${s.length} uyarı</b><ul style="margin:6px 0 0 18px;line-height:1.6">${s.slice(0, 12).map(x => `<li>${e(x[1])}</li>`).join("")}</ul>${s.length > 12 ? `<div class="durum">…ve ${s.length - 12} uyarı daha</div>` : ""}</div>`
    : `<div class="bilgi" style="margin-bottom:12px">🔍 Kalite kontrolü: tekrar eden cümle, başka danışan adı, yer tutucu ya da yazım sorunu bulunmadı.</div>`;
}

/* =================== İŞ RAPORU ANALİZİ =================== */
function isRaporuEk() {
  const paket = {}, kaynak = {};
  for (const m of Object.values(tumu())) {
    const t = m.takip || {}, p = m.harita.kisi.paket, k = t.kaynak || "Belirtilmemiş", u = ucretSayi(t.ucret), alindi = t.odeme === "alindi";
    const P = paket[p] = paket[p] || { adet: 0, ucretli: 0, ucretToplam: 0, tahsil: 0, teslim: [] };
    P.adet++; if (u) { P.ucretli++; P.ucretToplam += u; } if (alindi) P.tahsil += u;
    const r = raporTarihi(m), bas = m.olusturma ? new Date(m.olusturma) : null; if (r && bas) P.teslim.push(Math.max(0, Math.round((r - bas) / 864e5)));
    const K = kaynak[k] = kaynak[k] || { adet: 0, odeme: 0, gelir: 0 }; K.adet++; if (alindi) { K.odeme++; K.gelir += u; }
  }
  const ort = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : "—";
  ANA.insertAdjacentHTML("beforeend", `<div class="grid g2" style="margin-top:14px"><div class="card"><h3 style="margin-bottom:10px">Paket analizi</h3><table><tr><th>Paket</th><th>Adet</th><th>Ort. ücret</th><th>Tahsilat</th><th>Teslim</th></tr>
    ${Object.entries(paket).map(([p, x]) => `<tr><td>${e(PAKET_AD[p] || p)}</td><td>${x.adet}</td><td>${x.ucretli ? tl(x.ucretToplam / x.ucretli) : "—"}</td><td>${tl(x.tahsil)}</td><td>${ort(x.teslim)}${x.teslim.length ? " gün" : ""}</td></tr>`).join("")}</table></div>
    <div class="card"><h3 style="margin-bottom:10px">Kaynak dönüşümü</h3><table><tr><th>Kaynak</th><th>Kişi</th><th>Ödeyen</th><th>Dönüşüm</th><th>Gelir</th></tr>
    ${Object.entries(kaynak).sort((a, b) => b[1].gelir - a[1].gelir).map(([k, x]) => `<tr><td>${e(k)}</td><td>${x.adet}</td><td>${x.odeme}</td><td>%${Math.round(x.odeme / x.adet * 100)}</td><td>${tl(x.gelir)}</td></tr>`).join("")}</table></div></div>
    <div class="card" style="margin-top:14px"><h3 style="margin-bottom:10px">⭐ Referanslar (paylaşım izni verilenler)</h3>${Object.values(tumu()).filter(m => (m.takip || {}).referans && (m.takip || {}).geribildirim).map(m =>
      `<div style="border-left:2px solid var(--gold);padding:6px 10px;margin-bottom:8px"><div style="white-space:pre-wrap">“${e(m.takip.geribildirim)}”</div><div class="durum">— ${e(m.harita.kisi.ad.split(" ")[0][0])}. · ${e(PAKET_AD[m.harita.kisi.paket])}</div></div>`).join("") || '<div class="durum">Henüz yok. Takip sekmesinde geri bildirimi yazıp “isimsiz referans” kutusunu işaretle.</div>'}</div>`);
}

/* =================== RANDEVU SAATLERİ (başvuru formu) =================== */
function randevuKart() {
  const b = basvuruAyar(); if (!b || !b.url) return "";
  return `<div class="card"><h3 style="margin-bottom:6px">🗓 Online randevu saatleri</h3>
    <p class="durum" style="margin-bottom:8px;line-height:1.6">Başvuru formunda danışanın seçebileceği görüşme saatleri. Her satıra bir saat yaz (örn. <code>2026-12-05 14:00</code>). Seçilen saat başvuruyla birlikte gelir, danışanı eklediğinde görüşme tarihi otomatik dolar ve o saat formdan kalkar. <b>Not:</b> Formu bu güncellemeden önce kurduysan Apps Script'teki kodu Ayarlar → Online başvuru formu'ndaki yeni kodla değiştirip “Yeni dağıtım” yap.</p>
    <textarea id="rd-saat" rows="5" placeholder="2026-12-05 14:00\n2026-12-05 16:00">${e((jOku("dh.randevu", []) || []).join("\n"))}</textarea>
    <button class="btn p" style="margin-top:8px" onclick="randevuYayinla()">Saatleri yayınla</button></div>`;
}
async function randevuYayinla() {
  const b = basvuruAyar(), L = $("#rd-saat").value.split("\n").map(s => s.trim()).filter(s => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(s)).sort();
  jYaz("dh.randevu", L);
  try { await fetch(b.url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ islem: "saatler", anahtar: b.anahtar, saatler: L }) });
    tost(`${L.length} saat yayınlandı`); } catch { alert("Gönderilemedi; internet bağlantısını kontrol et."); }
}
