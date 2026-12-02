/* Geliştirmeler: hazır mesajlar, fırsat takvimi, iş raporu, yorum kütüphanesi (öğrenen), saat bulucu. */
"use strict";

/* =================== HAZIR MESAJLAR =================== */
const MESAJ_SIRA = ["gorusme", "rapor", "odeme", "odeme_link", "memnuniyet", "dogumgunu", "yillik", "tekrar", "transit"];
const mesajVarsayilan = () => Yorum.V.DERIN.MESAJ_VARSAYILAN;
function mesajSablon(k) { const o = (marka().mesajlar || {})[k]; return (o && o.trim()) || mesajVarsayilan()[k][1]; }
function mesajDoldur(k, ad, ek = {}) {
  let t = mesajSablon(k).split("{ad}").join((ad || "").split(" ")[0]).split("{marka}").join(marka().ad || "");
  for (const [a, v] of Object.entries(ek)) t = t.split("{" + a + "}").join(v == null ? "" : String(v));
  return t;
}
function telNormal(t) {
  let d = String(t || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0") && d.length === 11) d = "90" + d.slice(1);
  if (d.length === 10 && d.startsWith("5")) d = "90" + d;
  return d;
}
async function mesajGonder(k, id, ek = {}) {
  const m = musteri(id); if (!m) return;
  const metin = mesajDoldur(k, m.harita.kisi.ad, ek), tel = telNormal((m.takip || {}).telefon);
  if (tel) { window.open(`https://wa.me/${tel}?text=${encodeURIComponent(metin)}`, "_blank", "noopener"); return; }
  try { await navigator.clipboard.writeText(metin); tost("Telefon kayıtlı değil; mesaj kopyalandı"); } catch { prompt("Mesajı kopyala:", metin); }
}
function gorusmeMetni(t) { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleString("tr-TR", { day: "numeric", month: "long", weekday: "long", hour: "2-digit", minute: "2-digit" }); }
function mesajButonlari(m) {
  const t = m.takip || {}, V = mesajVarsayilan(), dg = sonrakiDogumGunu(m.harita.kisi.tarih);
  const b = (k, ek = {}) => `<button class="btn k" onclick='mesajGonder("${k}","${e(m.id)}",${e(JSON.stringify(ek))})'>${e(V[k][0])}</button>`;
  const list = [];
  if (t.gorusme) list.push(b("gorusme", { tarih: gorusmeMetni(t.gorusme) }));
  list.push(b("rapor"));
  if (t.odeme === "bekliyor") { list.push(b("odeme")); list.push(`<button class="btn k" onclick="odemeLinkiGonder('${e(m.id)}')">💳 Ödeme linki</button>`); }
  if (["rapor_gonderildi", "tamamlandi"].includes(t.durum)) list.push(`<button class="btn k" onclick="geriBildirimIste('${e(m.id)}')">⭐ Geri bildirim iste</button>`);
  if (dg && dg.gun <= 30) list.push(b(dg.gun <= 1 ? "dogumgunu" : "yillik"));
  else list.push(b("yillik"));
  return `<div style="margin-top:16px"><div class="durum" style="margin-bottom:6px">💬 Hazır mesajlar ${telNormal(t.telefon) ? "(WhatsApp'ta açılır)" : "(telefon kayıtlı değil: mesaj kopyalanır)"} · <a href="#ayarlar">metinleri düzenle</a></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">${list.join("")}</div></div>${geriBildirimHtml(m)}`;
}
function mesajKart() {
  const V = mesajVarsayilan(), kayit = marka().mesajlar || {};
  return `<div class="card"><h3 style="margin-bottom:6px">💬 Hazır mesajlar</h3>
    <p class="durum" style="margin-bottom:10px;line-height:1.6">Danışan kartındaki ve Bugün ekranındaki mesaj düğmeleri bu metinleri kullanır. Kullanabileceğin yer tutucular: {ad} (ilk ad), {marka}, {tarih}; dönem teklifinde ayrıca {gezegen}, {alan}, {sure}. Boş bırakırsan varsayılan metin kullanılır.</p>
    ${MESAJ_SIRA.map(k => `<label>${e(V[k][0])}</label><textarea id="ms-${k}" rows="3" placeholder="${e(V[k][1])}">${e(kayit[k] || "")}</textarea>`).join("")}
    <button class="btn p" style="margin-top:12px" onclick="mesajKaydet()">Mesajları kaydet</button></div>`;
}
function mesajKaydet() {
  const m = { ...jOku(MARKA, {}) }, ms = {};
  MESAJ_SIRA.forEach(k => { const v = $("#ms-" + k).value.trim(); if (v) ms[k] = v; });
  m.mesajlar = ms; m.guncelleme = new Date().toISOString(); jYaz(MARKA, m); senkronZamanla(); tost("Mesajlar kaydedildi");
}

/* =================== FIRSAT TAKVİMİ (Bugün ekranına) =================== */
let _yavas = null;
function yavasTablo() {
  const bugun = new Date().toISOString().slice(0, 10);
  if (!_yavas || _yavas.gun !== bugun) _yavas = { gun: bugun, t: Astro.yavasTablo(bugun, 45) };
  return _yavas.t;
}
function firsatlar() {
  const tablo = yavasTablo(), D = Yorum.V.DERIN, out = [];
  for (const m of Object.values(tumu())) {
    for (const g of Astro.evGirisleri(m.harita, tablo)) {
      const [alan, teklif] = D.EV_TEKLIF[String(g.ev)];
      out.push({ m, g, alan, teklif, sure: D.GEZ_SURE[g.transit] || "" });
    }
  }
  return out.sort((a, b) => a.g.tarih.localeCompare(b.g.tarih));
}
function isOzet() {
  const r = isRaporuVeri(), ay = new Date().toISOString().slice(0, 7);
  return { buAy: (r.aylar.find(x => x.ay === ay) || {}).gelir || 0, bekleyen: r.bekleyen, sayi: r.bekleyenSayi };
}
const tl = n => Math.round(n).toLocaleString("tr-TR") + " ₺";
function bugunEk() {
  const grid = ANA.querySelector(".grid.g2");
  if (!grid) return;
  const f = firsatlar(), o = isOzet();
  const satirlar = f.map(({ m, g, alan, teklif, sure }) => `<div style="padding:9px 0;border-bottom:1px solid var(--soft)">
      <div style="display:flex;gap:8px;align-items:center"><div style="flex:1;min-width:0;cursor:pointer" onclick="git('#m/${e(m.id)}/takip')">
        <div>${e(m.harita.kisi.ad)}${(m.takip || {}).arsiv ? ' <span class="durum">· arşivde</span>' : ""}</div>
        <div class="durum">${e(ay_tr(g.tarih))} · ${e(g.transit)} ${g.ev}. eve giriyor (${e(alan)}) → <span style="color:var(--gold)">${e(teklif)}</span></div></div>
      <button class="btn k" onclick='mesajGonder("transit","${e(m.id)}",${e(JSON.stringify({ gezegen: g.transit, alan, sure, tarih: ay_tr(g.tarih) }))})'>💬 Teklif et</button></div></div>`);
  grid.insertAdjacentHTML("afterbegin", `<div class="card" style="grid-column:1/-1"><h3 style="margin-bottom:4px">🔭 Fırsat takvimi (45 gün)</h3>
    <p class="durum" style="margin-bottom:6px">Yavaş gezegenlerin danışanlarının evlerine girdiği tarihler. Arşivdekiler dahil; dönem okuması teklif etmek için iyi zamanlar.</p>
    ${satirlar.length ? satirlar.join("") : '<div class="durum">Önümüzdeki 45 günde ev değiştiren yavaş gezegen yok.</div>'}</div>`);
  ANA.querySelector("h1").insertAdjacentHTML("afterend", `<div class="bilgi" style="margin-top:12px;display:flex;gap:14px;flex-wrap:wrap;align-items:center">
    <span>Bu ay tahsilat: <b>${tl(o.buAy)}</b></span><span>Bekleyen: <b>${tl(o.bekleyen)}</b>${o.sayi ? ` (${o.sayi} kişi)` : ""}</span>
    <span class="sp" style="flex:1"></span><a class="btn k" href="#israpor">📊 İş raporu</a><a class="btn k" href="#saat">🕰 Saat bulucu</a><a class="btn k" href="#kutuphane">✍️ Kütüphanem</a><a class="btn k" href="#soru">❓ Soru haritası</a><a class="btn k" href="#icerik">📣 İçerik</a><a class="btn k" href="#hediye">🎁 Hediye</a></div>`);
  bugunEk2();
}

/* =================== İŞ RAPORU =================== */
const ucretSayi = u => { const s = String(u || "").replace(/[^\d,.]/g, ""); if (!s) return 0;
  const n = parseFloat(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : (/^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s)); return isNaN(n) ? 0 : n; };
const trTarih = s => { const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(s || ""); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
function isRaporuVeri() {
  const aylik = {}, paket = {}, kaynak = {}, sureler = [], satirlar = []; let bekleyen = 0, bekleyenSayi = 0;
  for (const m of Object.values(tumu())) {
    const t = { odeme: "bekliyor", gecmis: [], ...(m.takip || {}) }, k = m.harita.kisi;
    const bas = [m.olusturma ? new Date(m.olusturma) : null, t.gecmis.length ? trTarih(t.gecmis[0].zaman) : null].filter(Boolean).sort((a, b) => a - b)[0] || new Date(m.guncelleme || Date.now());
    const teslimG = t.gecmis.find(g => g.durum === "rapor_gonderildi"), teslim = teslimG ? trTarih(teslimG.zaman) : null;
    if (teslim) sureler.push(Math.max(0, Math.round((teslim - bas) / 864e5)));
    const u = ucretSayi(t.ucret);
    if (t.odeme === "alindi" && u) { const d = trTarih(t.odeme_tarihi) || bas; const a = `${d.getFullYear()}-${p2(d.getMonth() + 1)}`; aylik[a] = (aylik[a] || 0) + u; }
    for (const [a, x] of Object.entries(t.abone_odemeler || {})) { const n = ucretSayi(x); if (n) aylik[a] = (aylik[a] || 0) + n; }  // abonelik bülteni ödemeleri
    if (t.odeme === "bekliyor" && t.durum !== "basvuru" && t.durum !== "tamamlandi" && !t.arsiv && u) { bekleyen += u; bekleyenSayi++; }
    paket[k.paket] = (paket[k.paket] || 0) + 1;
    const kk = t.kaynak || "Belirtilmemiş"; kaynak[kk] = (kaynak[kk] || 0) + 1;
    satirlar.push({ "Ad": k.ad, "Doğum": k.tarih, "Paket": PAKET_AD[k.paket] || k.paket, "Kaynak": t.kaynak || "", "Ücret": t.ucret || "", "Ödeme": t.odeme,
      "Ödeme tarihi": t.odeme_tarihi || "", "Durum": DURUM_AD[t.durum] || t.durum || "", "Arşiv": t.arsiv ? "evet" : "",
      "Kayıt": `${p2(bas.getDate())}.${p2(bas.getMonth() + 1)}.${bas.getFullYear()}`, "Teslim": teslim ? `${p2(teslim.getDate())}.${p2(teslim.getMonth() + 1)}.${teslim.getFullYear()}` : "",
      "Telefon": t.telefon || "", "E-posta": t.eposta || "" });
  }
  const b = new Date(), aylar = [];
  for (let i = 11; i >= 0; i--) { const d = new Date(b.getFullYear(), b.getMonth() - i, 1), a = `${d.getFullYear()}-${p2(d.getMonth() + 1)}`;
    aylar.push({ ay: a, etiket: `${AYK[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`, gelir: aylik[a] || 0 }); }
  return { aylar, toplam: Object.values(aylik).reduce((x, y) => x + y, 0), paket, kaynak, bekleyen, bekleyenSayi,
    ortTeslim: sureler.length ? Math.round(sureler.reduce((x, y) => x + y, 0) / sureler.length * 10) / 10 : null, satirlar };
}
function isRaporuEkrani() {
  const r = isRaporuVeri(), mx = Math.max(1, ...r.aylar.map(a => a.gelir));
  const stat = (b, v) => `<div class="card"><div class="durum">${b}</div><div style="font-size:24px;margin-top:4px;color:var(--gold)">${v}</div></div>`;
  const cubuk = (o, ad = x => x) => { const top = Math.max(1, ...Object.values(o)); return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) =>
    `<div class="row"><span>${e(ad(k))}</span><span style="color:var(--gold)">${v}</span></div><div class="bar"><i style="width:${Math.round(v / top * 100)}%"></i></div>`).join("") || '<div class="durum">Veri yok.</div>'; };
  ANA.innerHTML = `<div class="eyebrow">İş Raporu</div><h1>Gelir ve danışan özeti</h1>
    <div class="grid g2" style="margin-top:16px">${stat("Toplam tahsilat", tl(r.toplam))}${stat("Bekleyen tahsilat", tl(r.bekleyen) + (r.bekleyenSayi ? ` · ${r.bekleyenSayi} kişi` : ""))}
      ${stat("Danışan", r.satirlar.length)}${stat("Ortalama teslim", r.ortTeslim == null ? "—" : r.ortTeslim + " gün")}</div>
    <div class="card" style="margin-top:14px"><h3 style="margin-bottom:4px">Aylık tahsilat (son 12 ay)</h3><p class="durum" style="margin-bottom:12px">Ödemesi “alındı” işaretlenen danışanlar, ödeme tarihine göre.</p>
      <div style="display:flex;align-items:flex-end;gap:4px;height:150px">${r.aylar.map(a => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:0" title="${e(a.etiket)}: ${tl(a.gelir)}">
        <div class="durum" style="font-size:10px;margin-bottom:2px">${a.gelir ? Math.round(a.gelir / 1000 * 10) / 10 + "b" : ""}</div>
        <div style="width:100%;background:var(--gold);border-radius:4px 4px 0 0;height:${Math.round(a.gelir / mx * 110)}px;min-height:${a.gelir ? 3 : 0}px"></div>
        <div class="durum" style="font-size:10px;margin-top:4px;white-space:nowrap">${e(a.etiket.split(" ")[0])}</div></div>`).join("")}</div></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3 style="margin-bottom:10px">Paketler</h3>${cubuk(r.paket, k => PAKET_AD[k] || k)}</div>
      <div class="card"><h3 style="margin-bottom:10px">Danışanlar nereden geliyor?</h3>${cubuk(r.kaynak)}</div></div>
    <div style="margin-top:14px"><button class="btn" onclick="isRaporuCsv()">⬇ Excel'e aktar (CSV)</button></div>`;
  isRaporuEk();
}
function isRaporuCsv() {
  const r = isRaporuVeri().satirlar; if (!r.length) return tost("Danışan yok");
  const k = Object.keys(r[0]), q = v => `"${String(v).replace(/"/g, '""')}"`;
  const csv = "﻿" + [k.join(";"), ...r.map(x => k.map(a => q(x[a])).join(";"))].join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = `dogum-haritasi-is-raporu-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
}

/* =================== YORUM KÜTÜPHANESİ (senin kalemin öğrenir) =================== */
const KUTUPHANE = "dh.kutuphane";
const KUT_GEZ = ["gunes", "ay", "yukselen", "merkur", "venus", "mars", "jupiter", "saturn", "uranus", "neptun", "pluton"];
const KUT_ALAN = [...KUT_GEZ, "element_yorumu", "evler_yorumu", "iliskiler", "kariyer", "yasam_yolu"];
const kutuphane = () => jOku(KUTUPHANE, []);
function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0"); }
const _taslakOnbellek = {};
function taslakOnbellek(m) {
  const a = m.id + "|" + m.harita.yerel_zaman;
  if (!_taslakOnbellek[a]) { const y = JSON.parse(JSON.stringify(m.yorumlar)); _taslakOnbellek[a] = Yorum.taslaklar(m.harita, y, ""); }
  return _taslakOnbellek[a];
}
function kutuphaneOgren(m, yollar) {  // yollar: bu düzenlemede değişen alanlar (ör. "venus", "acilar.2.yorum")
  const T = taslakOnbellek(m), y = m.yorumlar, N = Object.fromEntries(m.harita.noktalar.map(n => [n.anahtar, n]));
  const lst = kutuphane(), simdi = new Date().toISOString(); let degisti = false;
  const ekle = (alan, metin, aci, taslak) => {
    metin = String(metin || "").trim();
    if (metin.length < 80 || metin === String(taslak || "").trim()) return;
    const id = "o" + fnv(`oto|${m.id}|${alan}|${aci || ""}`);
    const n = KUT_GEZ.includes(alan) ? N[alan] : null;
    const kayit = { id, alan, metin, kaynak: "otomatik · " + m.harita.kisi.ad, mid: m.id, tarih: bugunTR(), guncelleme: simdi,
      ...(n ? { burc: n.burc, ev: n.ev || null } : {}), ...(aci ? { aci } : {}) };
    const i = lst.findIndex(x => x.id === id);
    if (i >= 0) { if (lst[i].metin === metin) return; lst[i] = kayit; } else lst.push(kayit);
    degisti = true;
  };
  for (const a of KUT_ALAN) if (yollar.has(a)) ekle(a, y[a], null, T[a]);
  (y.acilar || []).forEach((x, i) => { if (yollar.has(`acilar.${i}.yorum`)) ekle("acilar", x.yorum, x.aci, (T.acilar[i] || {}).yorum); });
  if (degisti) { jYaz(KUTUPHANE, lst); senkronZamanla(); }
}
function kutuphaneOner(m, alan, aci, limit = 4) {
  const n = KUT_GEZ.includes(alan) ? m.harita.noktalar.find(x => x.anahtar === alan) : null;
  return kutuphane().filter(x => x.alan === alan && x.mid !== m.id && (!aci || x.aci === aci)).map(x => {
    let p = 1 + (aci ? 5 : 0);
    if (n) { p += x.burc === n.burc ? 3 : 0; p += n.ev && x.ev === n.ev ? 2 : 0; }
    return [p, x];
  }).filter(([p]) => !n || p >= 4).sort((a, b) => b[0] - a[0]).slice(0, limit).map(x => x[1]);
}
function kutuphaneButon(m, alan, yol, aci) {
  const o = kutuphaneOner(m, alan, aci);
  if (!o.length) return "";
  return `<details class="kut" style="margin-top:6px"><summary class="durum" style="cursor:pointer;color:var(--gold)">✍️ Senin kaleminden (${o.length})</summary>
    ${o.map(x => `<div style="border-left:2px solid var(--gold);padding:6px 10px;margin-top:6px"><div class="durum" style="white-space:pre-wrap;color:var(--ink)">${e(x.metin)}</div>
      <div class="durum" style="margin-top:4px">${e(x.kaynak || "")}${x.burc ? " · " + e(x.burc) : ""}${x.ev ? " · " + x.ev + ". ev" : ""}
      <button class="btn k" style="margin-left:6px" onclick="kutuphaneKullan('${e(m.id)}','${e(yol)}','${e(x.id)}')">Kullan</button></div></div>`).join("")}</details>`;
}
function kutuphaneKullan(id, yol, kid) {
  const x = kutuphane().find(k => k.id === kid), m = musteri(id); if (!x || !m) return;
  const p = yol.split("."); let o = m.yorumlar;
  for (let i = 0; i < p.length - 1; i++) o = o[isNaN(p[i]) ? p[i] : +p[i]];
  const son = isNaN(p[p.length - 1]) ? p[p.length - 1] : +p[p.length - 1];
  if (String(o[son] || "").trim() && !confirm("Bu bölümdeki metin kütüphanedeki metinle değiştirilecek. Devam?")) return;
  o[son] = x.metin; kaydet(m); const sc = window.scrollY; musteriEkrani(id, "yorum"); window.scrollTo(0, sc); tost("Metin eklendi; bu danışana göre düzenlemeyi unutma");
}
function kutuphaneEkrani() {
  const lst = kutuphane().slice().sort((a, b) => (b.guncelleme || "").localeCompare(a.guncelleme || ""));
  const ad = Object.fromEntries(ALANLAR);
  ANA.innerHTML = `<div class="eyebrow">Yorum Kütüphanem</div><h1>Senin kalemin</h1>
    <p class="muted" style="margin:10px 0 16px;line-height:1.6">Bir bölümün taslağını değiştirip kendi cümlelerinle yazdığında metnin buraya otomatik kaydedilir. Aynı yerleşim (aynı burç ve ev ya da aynı açı) başka bir danışanda çıktığında Yorumlar sekmesinde “✍️ Senin kaleminden” olarak önerilir. Eşitleme açıksa Mac'teki kütüphaneyle birleşir.</p>
    ${lst.length ? lst.map(x => `<div class="card" style="margin-bottom:10px"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <b>${e(ad[x.alan] || x.alan)}</b><span class="durum">${x.aci ? e(x.aci) : ""}${x.burc ? e(x.burc) : ""}${x.ev ? " · " + x.ev + ". ev" : ""} · ${e(x.kaynak || "")} · ${e(x.tarih || "")}</span>
      <span class="sp" style="flex:1"></span><button class="btn k" onclick="kutuphaneSil('${e(x.id)}')">Sil</button></div>
      <div class="durum" style="white-space:pre-wrap;margin-top:8px;color:var(--ink);line-height:1.6">${e(x.metin)}</div></div>`).join("")
      : '<div class="bos">Kütüphanen henüz boş. Yorumlar sekmesinde bir taslağı kendi dilinle yeniden yazdığında burada birikmeye başlar.</div>'}`;
}
function kutuphaneSil(id) {
  if (!confirm("Bu metin kütüphaneden silinsin mi?")) return;
  jYaz(KUTUPHANE, kutuphane().filter(x => x.id !== id)); mezar("k:" + id); senkronZamanla(); kutuphaneEkrani();
}

/* =================== SAAT BULUCU (doğum saati düzeltme yardımcısı) =================== */
const OLAY_TUR = [["iliski", "Evlilik / ciddi ilişki başlangıcı", { dsc: 3, asc: 2 }], ["ayrilik", "Ayrılık / boşanma", { dsc: 3, asc: 2 }],
  ["is", "İş değişikliği / terfi / işten ayrılma", { mc: 3, ic: 1 }], ["tasinma", "Taşınma / ev alma", { ic: 3, mc: 1 }],
  ["cocuk", "Çocuk sahibi olma", { asc: 2, ic: 2 }], ["kayip", "Önemli bir kayıp / yas", { ic: 2, asc: 2 }],
  ["kaza", "Kaza / ameliyat / ciddi sağlık olayı", { asc: 3 }], ["diger", "Başka önemli bir dönüm noktası", { asc: 1.5, mc: 1.5, dsc: 1, ic: 1 }]];
const SB_GEZ = [["Jüpiter", "Jupiter", 2], ["Satürn", "Saturn", 3], ["Uranüs", "Uranus", 3], ["Neptün", "Neptune", 2.5], ["Plüton", "Pluto", 3]];
const KOSE_AD = { asc: "Yükselen", mc: "MC", dsc: "Alçalan (7. ev)", ic: "IC (4. ev)" };
let sbOlaylar = [], sbYer = null, sbMusteri = null;
const SB_MAC = /[?&]mac=1/.test(location.search);  // Mac panelinden açıldıysa: saat kopyalanır
function saatEkrani(id) {
  sbMusteri = id && musteri(id) ? musteri(id) : null;
  const k = sbMusteri ? sbMusteri.harita.kisi : null;
  sbYer = k ? { enlem: k.enlem, boylam: k.boylam, tz: k.tz, ad: k.yer } : null;
  if (!sbOlaylar.length) sbOlaylar = [{ tarih: "", tur: "iliski" }, { tarih: "", tur: "is" }, { tarih: "", tur: "tasinma" }];
  ANA.innerHTML = `<div class="eyebrow">Saat Bulucu</div><h1>Doğum saatini daralt</h1>
    <p class="muted" style="margin:10px 0 16px;line-height:1.6">Doğum saatini bilmeyen danışanın hayatındaki önemli olayların tarihlerinden en olası saat aralıklarını bulur. Her olay tarihinde yavaş gezegenlerin ve “solar arc” ilerlemelerinin haritanın köşelerine (Yükselen, MC, 7. ev, 4. ev) ne kadar denk geldiğine bakar. <b>Kesin saat vermez</b>; adayları daraltır. En az 3–4 tarihli olay girdiğinde anlamlı hale gelir.</p>
    <div class="card"><div class="form">
      <div class="tam"><label>Danışan</label><input id="sb-ad" value="${e(k ? k.ad : "")}" placeholder="İsteğe bağlı"></div>
      <div><label>Doğum tarihi</label><input id="sb-tarih" type="date" value="${k ? trdenIso(k.tarih) : ""}"></div>
      <div><label>Saat aralığı (biliniyorsa)</label><div style="display:flex;gap:6px"><input id="sb-bas" type="time" value="00:00"><input id="sb-son" type="time" value="23:59"></div></div>
      <div class="tam" style="position:relative"><label>Doğum yeri</label><input id="sb-yer" value="${e(k ? k.yer : "")}" placeholder="Şehir ya da ilçe yaz…" autocomplete="off">
        <div class="oneri" id="sb-oneri" style="display:none"></div><div class="durum" id="sb-yerbilgi" style="margin-top:6px">${k ? `${k.enlem}, ${k.boylam} · ${e(k.tz)}` : ""}</div></div>
    </div>
    <h3 style="margin:18px 0 8px">Önemli olaylar</h3><div id="sb-olaylar"></div>
    <button class="btn k" onclick="sbOlayEkle()">＋ Olay ekle</button>
    <div style="display:flex;gap:10px;margin-top:18px;align-items:center"><button class="btn p" onclick="sbHesapla()">🔍 Adayları bul</button><span class="durum" id="sb-durum"></span></div></div>
    <div id="sb-sonuc" style="margin-top:16px"></div>`;
  sbOlayCiz();
  const yer = $("#sb-yer"), on = $("#sb-oneri"); let sec = [];
  yer.addEventListener("focus", () => yerlerYukle());
  yer.addEventListener("input", async () => { sbYer = null; $("#sb-yerbilgi").textContent = ""; await yerlerYukle(); sec = yerAra(yer.value);
    on.innerHTML = sec.map((s, j) => `<div data-j="${j}">${e(s.etiket)}</div>`).join(""); on.style.display = sec.length ? "block" : "none"; });
  on.addEventListener("mousedown", ev => { const d = ev.target.closest("[data-j]"); if (!d) return; ev.preventDefault(); const s = sec[+d.dataset.j];
    sbYer = { enlem: s.enlem, boylam: s.boylam, tz: s.tz, ad: s.ad }; yer.value = s.ad; on.style.display = "none"; $("#sb-yerbilgi").textContent = `${s.etiket} · ${s.enlem}, ${s.boylam} · ${s.tz}`; });
  yer.addEventListener("blur", () => setTimeout(() => on.style.display = "none", 150));
}
function sbOlayCiz() {
  $("#sb-olaylar").innerHTML = sbOlaylar.map((o, i) => `<div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap">
    <input type="date" value="${e(o.tarih)}" onchange="sbOlaylar[${i}].tarih=this.value" style="max-width:170px">
    <select onchange="sbOlaylar[${i}].tur=this.value" style="flex:1;min-width:180px">${OLAY_TUR.map(([v, a]) => `<option value="${v}" ${o.tur === v ? "selected" : ""}>${a}</option>`).join("")}</select>
    <button class="btn k" onclick="sbOlaylar.splice(${i},1);sbOlayCiz()">✕</button></div>`).join("");
}
function sbOlayEkle() { sbOlaylar.push({ tarih: "", tur: "diger" }); sbOlayCiz(); }
function sbHesapla() {
  const tarih = $("#sb-tarih").value, olaylar = sbOlaylar.filter(o => o.tarih);
  if (!tarih) return alert("Doğum tarihini gir.");
  if (!sbYer) return alert("Doğum yerini listeden seç.");
  if (olaylar.length < 2) return alert("En az 2 (tercihen 3–4) tarihli olay gir.");
  $("#sb-durum").textContent = "Hesaplanıyor…"; $("#sb-sonuc").innerHTML = "";
  setTimeout(() => {
    try { sbGoster(saatAdaylari(tarih, sbYer, olaylar, $("#sb-bas").value || "00:00", $("#sb-son").value || "23:59")); }
    catch (x) { console.error(x); alert("Hesaplanamadı: " + x.message); }
    $("#sb-durum").textContent = "";
  }, 30);
}
function saatAdaylari(tarihIso, yer, olaylar, bas, son) {
  const [y, a, g] = tarihIso.split("-").map(Number), dk = s => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  const ogle = Astro.harita_hesapla({ y, m: a, d: g }, [12, 0], yer.enlem, yer.boylam, yer.tz);
  const dogumMs = Date.parse(ogle.yerel_zaman), gunesNatal = ogle.noktalar.find(n => n.anahtar === "gunes").boylam;
  const natal = ogle.noktalar.filter(n => !["kdugum", "gdugum", "yukselen", "mc"].includes(n.anahtar));
  const ay12 = natal.find(n => n.anahtar === "ay");
  const ayHiz = (() => { const h2 = Astro.harita_hesapla({ y, m: a, d: g }, [13, 0], yer.enlem, yer.boylam, yer.tz).noktalar.find(n => n.anahtar === "ay").boylam; return ((h2 - ay12.boylam + 540) % 360) - 180; })();
  const ev = olaylar.map(o => {
    const ms = Date.parse(o.tarih + "T12:00:00Z"), yas = (ms - dogumMs) / 864e5 / 365.2422;
    const arc = ((Astro.boylamMs("Sun", dogumMs + yas * 864e5) - gunesNatal + 360) % 360);
    return { o, ms, arc, tr: SB_GEZ.map(([ad, kod, w]) => [ad, Astro.boylamMs(kod, ms), w]), agirlik: OLAY_TUR.find(x => x[0] === o.tur)[2] };
  });
  const asp = [0, 90, 180], ASP_W = { 0: 1, 180: 0.85, 90: 0.5 }, fark = (p, q) => { const d = Math.abs(p - q) % 360; return d > 180 ? 360 - d : d; };
  const adaylar = [];
  for (let m = dk(bas); m <= dk(son); m += 4) {
    const h = Astro.harita_hesapla({ y, m: a, d: g }, [Math.floor(m / 60), m % 60], yer.enlem, yer.boylam, yer.tz);
    const asc = h.noktalar.find(n => n.anahtar === "yukselen"), mc = h.noktalar.find(n => n.anahtar === "mc");
    if (!asc) continue;
    const kose = { asc: asc.boylam, mc: mc.boylam, dsc: (asc.boylam + 180) % 360, ic: (mc.boylam + 180) % 360 };
    const ayB = ay12.boylam + ayHiz * (m - 720) / 60;
    const pl = natal.map(n => [n.ad, n.anahtar === "ay" ? ayB : n.boylam]);
    let puan = 0; const isabet = [];
    for (const E of ev) {
      for (const [kk, w] of Object.entries(E.agirlik)) {
        const kb = kose[kk];
        for (const [ad, lon, gw] of E.tr) for (const ac of asp) { const orb = Math.abs(fark(lon, kb) - ac); if (orb <= 2) { const s = w * gw * ASP_W[ac] * (1 - orb / 2.2); puan += s; isabet.push([s, `${E.o.tarih.slice(0, 4)} ${OLAY_TUR.find(x => x[0] === E.o.tur)[1].split(" /")[0].toLowerCase()}: transit ${ad} ${ac === 0 ? "☌" : ac === 90 ? "□" : "☍"} ${KOSE_AD[kk]} (${orb.toFixed(1)}°)`]); } }
        const saK = (kb + E.arc) % 360;
        for (const [ad, lon] of pl) for (const ac of [0, 180]) {
          const o1 = Math.abs(fark(saK, lon) - ac); if (o1 <= 1) { const s = w * 2.5 * (1 - o1 / 1.2); puan += s; isabet.push([s, `${E.o.tarih.slice(0, 4)}: solar arc ${KOSE_AD[kk]} ${ac ? "☍" : "☌"} ${ad} (${o1.toFixed(1)}°)`]); }
          const o2 = Math.abs(fark((lon + E.arc) % 360, kb) - ac); if (o2 <= 1) { const s = w * 2.5 * (1 - o2 / 1.2); puan += s; isabet.push([s, `${E.o.tarih.slice(0, 4)}: solar arc ${ad} ${ac ? "☍" : "☌"} ${KOSE_AD[kk]} (${o2.toFixed(1)}°)`]); }
        }
      }
    }
    adaylar.push({ dk: m, saat: `${p2(Math.floor(m / 60))}:${p2(m % 60)}`, asc: asc.burc, mc: mc.burc, puan, isabet: isabet.sort((p, q) => q[0] - p[0]).map(x => x[1]) });
  }
  const mx = Math.max(0.001, ...adaylar.map(x => x.puan));
  const pencere = [];
  for (const c of adaylar) {
    if (c.puan < mx * 0.6) continue;
    const son_ = pencere[pencere.length - 1];
    if (son_ && c.dk - son_.bitis.dk <= 8 && son_.asc === c.asc) { son_.bitis = c; if (c.puan > son_.en.puan) son_.en = c; }
    else pencere.push({ bas: c, bitis: c, en: c, asc: c.asc });
  }
  pencere.sort((p, q) => q.en.puan - p.en.puan);
  const burcEn = {}; for (const c of adaylar) burcEn[c.asc] = Math.max(burcEn[c.asc] || 0, c.puan);
  return { pencere: pencere.slice(0, 5), mx, burcEn, olaySayi: olaylar.length };
}
function sbGoster(r) {
  const sira = Object.entries(r.burcEn).sort((a, b) => b[1] - a[1]);
  $("#sb-sonuc").innerHTML = `<div class="card"><h3 style="margin-bottom:6px">En olası saat aralıkları</h3>
    <p class="durum" style="margin-bottom:10px">${r.olaySayi} olaya göre. Puan, en iyi adaya göre yüzde. Danışanın görünüşü ve hayat hikâyesiyle Yükselen burcu karşılaştırarak seç.</p>
    ${r.pencere.length ? r.pencere.map((p, i) => `<div style="padding:10px 0;border-bottom:1px solid var(--soft)">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="font-size:18px">${p.bas.saat}${p.bitis.dk !== p.bas.dk ? "–" + p.bitis.saat : ""}</b>
        <span class="rozet">Yükselen ${e(p.asc)}</span><span class="durum">MC ${e(p.en.mc)} · %${Math.round(p.en.puan / r.mx * 100)}</span><span class="sp" style="flex:1"></span>
        <button class="btn ${i ? "k" : "p"}" onclick="sbUygula('${p.en.saat}')">${sbMusteri ? "Bu saati uygula" : SB_MAC ? "Saati kopyala" : "Bu saatle yeni okuma"}</button></div>
      <div class="durum" style="margin-top:6px;line-height:1.6">${p.en.isabet.slice(0, 4).map(e).join("<br>")}</div></div>`).join("")
      : '<div class="durum">Belirgin bir aday çıkmadı; olay tarihlerini kontrol et ya da olay ekle.</div>'}
    <h3 style="margin:16px 0 8px">Yükselen burca göre en iyi puan</h3>
    ${sira.map(([b, v]) => `<div class="row"><span>${e(b)}</span><span style="color:var(--gold)">%${Math.round(v / r.mx * 100)}</span></div><div class="bar"><i style="width:${Math.round(v / r.mx * 100)}%"></i></div>`).join("")}</div>`;
}
function sbUygula(saat) {
  if (sbMusteri) {
    const m = musteri(sbMusteri.id), k = m.harita.kisi;
    if (!confirm(`${k.ad} için doğum saati ${saat} olarak kaydedilip harita yeniden hesaplansın mı? Yazdığın yorumlar korunur.`)) return;
    const g = { ad: k.ad, tarih: k.tarih, saat, yer: k.yer, enlem: k.enlem, boylam: k.boylam, tz: k.tz, paket: k.paket, rapor_tarihi: k.rapor_tarihi };
    const r = olustur(g, m.yorumlar, false);
    kaydet({ ...m, harita: r.harita, yorumlar: r.yorumlar });
    tost("Saat uygulandı; harita yeniden hesaplandı"); git(`#m/${m.id}`);
    return;
  }
  if (SB_MAC) { navigator.clipboard.writeText(saat).then(() => tost(`${saat} kopyalandı; Mac panelinde Yeni Okuma'ya yaz`), () => prompt("Saat:", saat)); return; }
  sessionStorage.setItem("dh.onDoldur", JSON.stringify({ ad: $("#sb-ad").value, tarih: $("#sb-tarih").value, saat, yer: sbYer }));
  git("#yeni");
}
function formOnDoldur() {
  let o; try { o = JSON.parse(sessionStorage.getItem("dh.onDoldur")); } catch { o = null; }
  if (!o) return;
  sessionStorage.removeItem("dh.onDoldur");
  $("#f-ad").value = o.ad || ""; $("#f-tarih").value = o.tarih || ""; $("#f-saat").value = o.saat || "";
  if (o.yer) { $("#f-yer").value = o.yer.ad || ""; $("#f-enlem").value = o.yer.enlem; $("#f-boylam").value = o.yer.boylam; $("#f-tz").value = o.yer.tz;
    $("#f-yerbilgi").textContent = `${o.yer.ad || ""} · ${o.yer.enlem}, ${o.yer.boylam} · ${o.yer.tz}`; }
  tost("Saat bulucudan gelen bilgiler dolduruldu");
}
