/* Yeni paketler ve uzman ekranları — telefonda ve Mac'teki Uzman sayfasında (arac/web/uzman.html) aynı dosya.
   Danışanın "Uzman" sekmesi: yılın evi, hayat çizelgesi, tutulmalar, Chiron/Ceres/Juno, taşınma, belirsiz saat, çocuk haritası,
   abonelik bülteni, takvim. Ayrı ekranlar: tarih seçimi (#secim), ekip haritası (#ekip). Ayrıca: rapora eklenen bölümler,
   basit PDF, kısa link (gist), carousel, gelir hedefi, bildirimler, rapor tasarımı. Hesaplar js/uzman.js'te. */
"use strict";
const UZO = window.UZ_ORTAM || { mac: false, kok: "" };
let _uzM = {};
const uzDuz = t => String(t || "").replace(/^## /gm, "");
const uzMarka = () => (typeof marka === "function" ? marka() : {});

/* ---------- ortak eylemler ---------- */
function uzEylem(id, baslik, metin, ops = {}) {
  _uzM[id] = { baslik, metin, pdf: ops.pdf };
  const b = (f, t) => `<button class="btn k" onclick="${f}('${id}')">${t}</button>`;
  return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${b("uzKopya", "Kopyala")}${ops.gonder === false ? "" : b("uzGonder", "💬 Danışana gönder")}
    ${ops.rapor === false ? "" : b("uzRaporaEkle", "📄 Rapora ekle")}${ops.pdf ? b("uzPdf", "⬇️ PDF") : ""}</div>`;
}
const uzKopya = id => kopyala(uzDuz(_uzM[id].metin));
function uzGonder(id) {
  const m = musteri(window._uzAktif), x = _uzM[id];
  waGonder(m.id, `${m.harita.kisi.ad.split(" ")[0]}, ${x.baslik.toLocaleLowerCase("tr")} ✨\n\n${uzDuz(x.metin)}\n\n${uzMarka().ad || ""}`.trim());
}
function uzRaporaEkle(id) {
  const m = musteri(window._uzAktif), x = _uzM[id];
  m.yorumlar.ekler = (m.yorumlar.ekler || []).filter(k => k.id !== id).concat({ id, baslik: x.baslik, metin: x.metin });
  kaydet(m); tost("Rapora eklendi (finalden önce, “Ek okumalar” olarak)"); uzEklerCiz(musteri(m.id));
}
function uzEkSil(id) { const m = musteri(window._uzAktif); m.yorumlar.ekler = (m.yorumlar.ekler || []).filter(k => k.id !== id); kaydet(m); uzEklerCiz(musteri(m.id)); }
function uzEklerCiz(m) {
  const k = document.getElementById("uz-ekler"); if (!k) return;
  const L = m.yorumlar.ekler || [];
  k.innerHTML = L.length ? `<div class="bilgi" style="margin-bottom:12px"><b>Rapora eklenen bölümler</b> (PDF'te final yorumdan önce “Ek okumalar” olarak çıkar):
    ${L.map(x => `<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><span style="flex:1">📄 ${e(x.baslik)}</span><button class="btn k" onclick="uzEkSil('${e(x.id)}')">Kaldır</button></div>`).join("")}</div>` : "";
}
async function uzPdf(id) {
  const m = musteri(window._uzAktif), x = _uzM[id], o = x.pdf || {};
  tost("PDF hazırlanıyor…");
  try {
    const html = basitPdfHtml({ eyebrow: o.eyebrow || x.baslik, baslik: o.baslik || m.harita.kisi.ad, alt: o.alt || "", h: m.harita, metin: x.metin, kisi: m.harita.kisi });
    const f = await PDF.pdfUret(html, `${slugUz(m.harita.kisi.ad)}-${slugUz(o.dosya || x.baslik)}.pdf`);
    await PDF.paylasVeyaIndir(f);
  } catch (err) { console.error(err); alert("PDF oluşturulamadı: " + err.message); }
}
const slugUz = s => String(s || "").toLocaleLowerCase("tr").replace(/[çğıöşü]/g, c => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" }[c])).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* ---------- rapor tasarımı (temalar) — rapor.html.j2 ile aynı renkler ---------- */
const TEMA_AD = { gece: "Gece (koyu, varsayılan)", krem: "Krem (açık, sıcak)", sade: "Sade (beyaz, minimal)" };
const TEMA_RENK = { krem: [["#f3eee3", "#2b2433"], ["#b9b4c9", "#6d6476"], ["#d8b46a", "#a0772a"]], sade: [["#f3eee3", "#1d1d24"], ["#b9b4c9", "#5f5f6b"], ["#d8b46a", "#8a6a2f"]] };
function carkTema(svg, tema) { (TEMA_RENK[tema] || []).forEach(([a, b]) => svg = svg.split(a).join(b)); return svg; }
const TEMA_CSS = `
  body.tema-krem{--bg:#f6f0e4;--ink:#2b2433;--muted:#6d6476;--gold:#a0772a;--line:rgba(160,119,42,.38);--soft:rgba(160,119,42,.13)}
  body.tema-krem .slide{background:radial-gradient(900px 700px at 85% 0%, #ecdcbc 0%, transparent 60%), var(--bg)}
  body.tema-sade{--bg:#ffffff;--ink:#1d1d24;--muted:#5f5f6b;--gold:#8a6a2f;--line:rgba(29,29,36,.18);--soft:rgba(29,29,36,.07)}
  body.tema-sade .slide{background:var(--bg)}
  body.tema-krem .txt p,body.tema-sade .txt p{color:var(--ink)}
  body.tema-krem .stars,body.tema-sade .stars{display:none}
  body.tema-krem .card,body.tema-sade .card,body.tema-krem .house,body.tema-sade .house{background:rgba(0,0,0,.025)}
  body.tema-sade h1,body.tema-sade h2{font-weight:600}`;

/* ---------- basit PDF (çocuk raporu, bülten, uzman bölümleri) ---------- */
function basitPdfHtml({ eyebrow, baslik, alt, h, metin, kisi }) {
  const mk = uzMarka(), tema = mk.rapor_tema || "gece", sayfalar = Derin.finalSayfalar(metin);
  const iletisim = [["Instagram", mk.instagram], ["WhatsApp", mk.whatsapp], ["E-posta", mk.eposta]].filter(x => x[1]);
  const ayak = (n) => `<div class="brand">${e(mk.ad || "")}</div>${n ? `<div class="num">${String(n).padStart(2, "0")}</div>` : ""}`;
  const cark = h ? carkTema(Cark.svg(h, 620), tema) : "";
  let s = `<section class="slide">${cark ? `<div style="position:absolute;left:140px;top:740px;width:620px;height:533px;overflow:hidden;opacity:${tema === "gece" ? .5 : .8}">${cark}</div>` : ""}
    <div style="position:relative;margin-top:-300px"><div class="eyebrow">${e(eyebrow)}</div><h1>${e(baslik)}${alt ? `<br><em style="font-size:1em">${e(alt)}</em>` : ""}</h1>
    ${kisi ? `<div style="margin-top:34px;display:grid;grid-template-columns:auto 1fr;gap:8px 28px;font-size:18px"><span style="color:var(--gold)">Doğum Tarihi</span><span>${e(kisi.tarih)}</span>
      <span style="color:var(--gold)">Doğum Saati</span><span>${e(kisi.saat)}</span><span style="color:var(--gold)">Doğum Yeri</span><span>${e(kisi.yer)}</span>
      <span style="color:var(--gold)">Tarih</span><span>${e(new Date().toLocaleDateString("tr-TR"))}</span></div>` : ""}</div>${ayak(0)}</section>`;
  sayfalar.forEach((sf, i) => {
    s += `<section class="slide top"><div class="eyebrow">${e(eyebrow)}</div>${i === 0 ? `<h2>${e(baslik)}</h2>` : ""}<div class="stack">${sf.map(b => `<div>${b.baslik ? `<h3 style="margin-bottom:8px">${e(b.baslik)}</h3>` : ""}
      <div class="txt">${b.paragraflar.map(p => `<p>${e(p)}</p>`).join("")}</div></div>`).join("")}</div>${ayak(i + 2)}</section>`;
  });
  s += `<section class="slide" style="align-items:center;text-align:center"><div class="eyebrow">Kapanış</div><h1 style="font-size:62px">Yıldızlar yönü gösterir,<br><em style="font-size:1em">yolu sen yürürsün.</em></h1>
    <div style="margin-top:40px;display:flex;gap:44px;justify-content:center;flex-wrap:wrap">${iletisim.map(([a, b]) => `<p><span style="color:var(--gold)">${a}</span><br>${e(b)}</p>`).join("")}</div>
    <p style="position:absolute;bottom:90px;left:72px;right:72px;font-size:14px;opacity:.7">Bu okuma kişisel gelişim ve öz-farkındalık amaçlıdır; tıbbi, psikolojik, hukuki veya finansal danışmanlık yerine geçmez.</p>${ayak(sayfalar.length + 2)}</section>`;
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${e(baslik)}</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>@page{size:900px 1273px;margin:0}:root{--bg:#0f1226;--ink:#f3eee3;--muted:#b9b4c9;--gold:#d8b46a;--line:rgba(216,180,106,.35);--soft:rgba(216,180,106,.14)}
*{box-sizing:border-box;margin:0;padding:0}html,body{background:var(--bg);-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Inter,Helvetica,Arial,sans-serif;color:var(--ink)}
.slide{width:900px;height:1273px;position:relative;overflow:hidden;page-break-after:always;background:radial-gradient(900px 700px at 85% 0%, #22285a 0%, transparent 60%), var(--bg);padding:96px 72px 110px;display:flex;flex-direction:column;justify-content:center}
.slide:last-child{page-break-after:auto}.slide.top{justify-content:flex-start}.num{position:absolute;bottom:44px;right:72px;font-size:13px;color:var(--muted);letter-spacing:.12em}
.brand{position:absolute;bottom:44px;left:72px;font-size:13px;color:var(--muted);letter-spacing:.12em;text-transform:uppercase}.eyebrow{font-size:16px;letter-spacing:.24em;text-transform:uppercase;color:var(--gold);margin-bottom:14px}
h1{font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;font-size:76px;line-height:1.04}h2{font-family:"Cormorant Garamond",Georgia,serif;font-weight:500;font-size:56px;line-height:1.08;margin-bottom:30px}
h3{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;font-size:30px;color:var(--gold)}p{font-size:19px;line-height:1.6;color:var(--muted)}.txt p+p{margin-top:10px}.txt p{color:#dcd7e6;font-size:var(--fs,19px)}
em{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;color:var(--gold);font-size:1.1em}.stack>*+*{margin-top:18px}${TEMA_CSS}</style></head>
<body class="tema-${e(tema)}">${s}<script>document.querySelectorAll('.slide').forEach(function(s){var jc=s.style.justifyContent;s.style.justifyContent='flex-start';var fs=19;while(s.scrollHeight>s.clientHeight+1&&fs>13){fs-=.5;s.style.setProperty('--fs',fs+'px');}s.style.justifyContent=jc;});</script></body></html>`;
}

/* =================== DANIŞAN → UZMAN SEKMESİ =================== */
const UZ_BOLUM = [
  ["yil", "📅 Yılın evi", "Her yaş bir eve denk gelir (profeksiyon): bu yılın ana konusu ve “yılın yöneticisi” gezegen."],
  ["cizelge", "🕰 Hayat çizelgesi", "Satürn, Jüpiter, Uranüs döngüleri ve büyük transitler: geçmişte doğrulama, gelecekte hazırlık."],
  ["tutulma", "🌑 Tutulmalar senin haritanda", "Önümüzdeki tutulmaların hangi eve ve hangi doğum noktasına dokunduğu."],
  ["asteroid", "⚷ Chiron, Ceres ve Juno", "Yara ve şifa, kendini besleme biçimi, bağlılıkta aranan şey."],
  ["tasinma", "🧭 Taşınma haritası", "Başka bir şehirde haritanın vurguları; 3 şehre kadar karşılaştırma."],
  ["belirsiz", "⏳ Belirsiz doğum saati", "Bir saat aralığında değişmeyenler kesin, değişenler olasılık olarak."],
  ["cocuk", "🧒 Çocuk haritası", "Anne-babaya hitap eden ayrı dil ve ayrı PDF."],
  ["bulten", "📬 Aylık abonelik bülteni", "Abone danışana her ay kişisel bülten (PDF + mesaj)."],
  ["takvim", "📆 Görüşmeyi takvime ekle", "Senin takvimine .ics, danışana Google Takvim linki."],
];
function sUzman(m) {
  window._uzAktif = m.id; _uzM = {};
  const sunum = UZO.mac ? `/sunum/${encodeURIComponent(m.id)}` : `sunum.html?id=${encodeURIComponent(m.id)}`;
  $("#ic").innerHTML = `<div id="uz-ekler"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
      ${UZO.mac ? `<a class="btn k" href="${sunum}" target="_blank" rel="noopener">📺 Sunum modu</a>` : `<button class="btn k" onclick="window.open('${sunum}')">📺 Sunum modu</button>`}
      <a class="btn k" href="${UZO.mac ? "/uzman/#secim" : "#secim"}" ${UZO.mac ? 'target="_blank"' : ""}>🗓 Bu danışan için tarih seç</a></div>`
    + UZ_BOLUM.map(([k, b, a]) => `<details class="card" style="margin-bottom:10px" data-uz="${k}"><summary style="cursor:pointer;list-style:none"><b>${b}</b>
      <div class="durum" style="margin-top:4px">${a}</div></summary><div class="uz-ic ev-yorum" style="margin-top:12px;border-top:0"></div></details>`).join("");
  window._secimDanisan = m.id;
  uzEklerCiz(m);
  document.querySelectorAll("details[data-uz]").forEach(d => d.addEventListener("toggle", () => {
    if (d.open && !d.dataset.ok) { d.dataset.ok = 1; const k = d.querySelector(".uz-ic"); k.innerHTML = '<div class="durum">Hesaplanıyor…</div>';
      setTimeout(() => Promise.resolve(UZ_CIZ[d.dataset.uz](musteri(m.id), k)).catch(x => { console.error(x); k.innerHTML = `<div class="uyari">Hesaplanamadı: ${e(x.message)}</div>`; }), 20); }
  }));
  if (m.harita.saat_bilinmiyor) document.querySelector('details[data-uz="belirsiz"]').open = true;
}
const UZ_CIZ = {
  yil(m, k) {
    const y0 = Uzman.yas(m.harita);
    const ciz = y => {
      const p = Uzman.profeksiyon(m.harita, y);
      k.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${[y0 - 1, y0, y0 + 1, y0 + 2].filter(x => x >= 0).map(x => `<button class="btn ${x === y ? "p" : "k"}" data-y="${x}">${x} yaş${x === y0 ? " (şu an)" : ""}</button>`).join("")}</div>
        ${metinHtml(p.metin)}${uzEylem("yil" + y, `Yılın evi (${y} yaş)`, `## Yılın evi: ${y} yaş\n\n` + p.metin)}`;
      k.querySelectorAll("[data-y]").forEach(b => b.onclick = () => ciz(+b.dataset.y));
    };
    ciz(y0);
  },
  async cizelge(m, k) {
    try { await Uzman.astYukle(UZO.kok); } catch {}
    const L = Uzman.hayatCizelgesi(m.harita), simdi = Date.now();
    const satir = x => `<tr style="${x.gecmis ? "opacity:.8" : ""}"><td class="k" style="white-space:nowrap;vertical-align:top;padding:8px 10px 8px 0">${e(Uzman.ayYil(x.ms))}<div class="durum">${x.yas} yaş</div></td>
      <td style="padding:8px 0"><b>${e(x.baslik)}</b><div style="margin-top:3px">${e(x.metin)}</div>${x.gecmis ? `<div class="durum" style="margin-top:4px;font-style:italic">Görüşmede sor: ${e(x.soru)}</div>` : ""}</td></tr>`;
    const ciz = f => {
      const S = L.filter(x => f === "hepsi" || (f === "gecmis" ? x.gecmis : !x.gecmis && x.ms - simdi < 30 * 365.25 * 864e5));
      k.innerHTML = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${[["gelecek", "Önümüzdeki 30 yıl"], ["gecmis", "Geçmiş (doğrulama)"], ["hepsi", "Tümü"]].map(([a, b]) => `<button class="btn ${a === f ? "p" : "k"}" data-f="${a}">${b}</button>`).join("")}</div>
        <div style="max-height:520px;overflow:auto"><table style="width:100%;border-collapse:collapse">${S.map(satir).join("") || '<tr><td class="durum">Olay yok.</td></tr>'}</table></div>
        <p class="durum" style="margin-top:8px">Geçmişteki dönemleri görüşmede sorarak haritayı (ve doğum saatini) doğrulayabilirsin. Danışana giden metinde geçmişin yalnızca büyük döngüleri ve önümüzdeki 25 yıl yer alır.</p>
        ${uzEylem("cizelge", "Hayatının zaman çizelgesi", Uzman.cizelgeMetni(L, m.harita), { pdf: { eyebrow: "Hayat Çizelgesi", alt: "zaman çizelgen", dosya: "hayat-cizelgesi" } })}`;
      k.querySelectorAll("[data-f]").forEach(b => b.onclick = () => ciz(b.dataset.f));
    };
    ciz("gelecek");
  },
  tutulma(m, k) {
    const L = Uzman.tutulmalar(m.harita, 8);
    const metin = "## Tutulmalar senin haritanda\n\nTutulmalar yılda iki kez gelen, etkisi birkaç ay süren dönüm noktalarıdır. Hangisinin haritanda nereye düştüğü, o dönemde hayatının hangi alanının hareketleneceğini gösterir.\n\n" + L.map(t => t.metin).join("\n\n");
    k.innerHTML = L.map(t => `<div class="card" style="margin-bottom:8px;${t.onemli ? "border-color:var(--gold)" : ""}"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <b>${t.tur === "gunes" ? "☉" : "☽"} ${e(Uzman.gunAy(t.ms))}</b><span class="rozet">${e(t.tipAd)} ${e(t.ad.toLocaleLowerCase("tr"))}</span><span class="durum">${e(t.burc)} · ${t.ev}. ev</span>${t.onemli ? '<span class="rozet">★ kişisel</span>' : ""}</div>
        <p style="margin-top:6px">${e(t.metin.split(": ").slice(1).join(": "))}</p></div>`).join("") + uzEylem("tutulma", "Tutulmalar senin haritanda", metin);
  },
  async asteroid(m, k) {
    await Uzman.astYukle(UZO.kok);
    const r = Uzman.asteroidler(m.harita);
    k.innerHTML = `<table class="durum" style="margin-bottom:10px">${r.noktalar.map(n => `<tr><td style="padding:2px 12px 2px 0">${n.sembol} ${e(n.ad)}</td><td>${e(n.burc)} ${e(n.derece)}${n.ev ? ` · ${n.ev}. ev` : ""}${n.retro ? " ℞" : ""}</td></tr>`).join("")}</table>
      ${metinHtml(r.metin)}<p class="durum">Konumlar Swiss Ephemeris tablosundan (hata &lt; 0,01°).</p>${uzEylem("asteroid", "Chiron, Ceres ve Juno", r.metin)}`;
  },
  async tasinma(m, k) {
    if (m.harita.saat_bilinmiyor) { k.innerHTML = '<div class="uyari">Taşınma haritası için doğum saati gerekli.</div>'; return; }
    if (typeof yerlerYukle === "function") await yerlerYukle();
    const sec = window._tsSec = window._tsSec && window._tsSec.id === m.id ? window._tsSec : { id: m.id, L: [] };
    const ciz = () => {
      const R = sec.L.map(y => ({ y, r: Uzman.tasinma(m.harita, y) }));
      k.innerHTML = `<div style="position:relative;max-width:420px"><input id="ts-ara" placeholder="Şehir ara (en fazla 3)…" autocomplete="off"><div id="ts-liste" class="card" style="display:none;position:absolute;z-index:5;left:0;right:0;padding:6px"></div></div>
        ${R.length > 1 ? `<table style="width:100%;margin-top:12px;border-collapse:collapse"><tr class="durum"><td>Şehir</td><td>Yükselen</td><td>MC</td><td>Köşedeki gezegenler</td><td>İzlenim</td></tr>
          ${R.map(({ y, r }) => `<tr style="border-top:1px solid var(--soft)"><td class="k">${e(y.ad)}</td><td>${e(r.yukselen)}</td><td>${e(r.mc)}</td><td>${e(r.kose.join(", ") || "—")}</td><td>${e(r.etiket)}</td></tr>`).join("")}</table>` : ""}
        ${R.map(({ y, r }, i) => `<div class="card" style="margin-top:12px"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1">🧭 ${e(y.ad)}</b><button class="btn k" data-sil="${i}">✕</button></div>
          ${metinHtml(r.metin)}${uzEylem("tasinma" + i, `${y.ad} taşınma haritası`, `## ${y.ad} için taşınma haritan\n\n` + r.metin)}</div>`).join("")}`;
      const inp = k.querySelector("#ts-ara"), lst = k.querySelector("#ts-liste");
      inp.oninput = () => { const L = yerAra(inp.value, 8); lst.style.display = L.length ? "block" : "none";
        lst.innerHTML = L.map((y, i) => `<div class="kisi" style="padding:6px;cursor:pointer" data-i="${i}">${e(y.etiket)}</div>`).join("");
        lst.querySelectorAll("[data-i]").forEach(d => d.onclick = () => { const y = L[+d.dataset.i]; sec.L = sec.L.concat({ ad: y.ad, enlem: y.enlem, boylam: y.boylam, tz: y.tz }).slice(-3); ciz(); }); };
      k.querySelectorAll("[data-sil]").forEach(b => b.onclick = () => { sec.L.splice(+b.dataset.sil, 1); ciz(); });
    };
    ciz();
  },
  belirsiz(m, k) {
    const s = m.harita.kisi.saat, bilinmiyor = m.harita.saat_bilinmiyor || !/^\d{1,2}:\d{2}$/.test(s);
    const [hh, mm] = bilinmiyor ? [0, 0] : s.split(":").map(Number), p2_ = n => String(Math.max(0, Math.min(23, n))).padStart(2, "0");
    const bas = bilinmiyor ? "00:00" : `${p2_(hh - 2)}:${String(mm).padStart(2, "0")}`, son = bilinmiyor ? "23:59" : `${p2_(hh + 2)}:${String(mm).padStart(2, "0")}`;
    k.innerHTML = `<div style="display:flex;gap:8px;align-items:end;flex-wrap:wrap"><div><label>En erken</label><input id="bs-bas" type="time" value="${bas}"></div>
      <div><label>En geç</label><input id="bs-son" type="time" value="${son}"></div><button class="btn p" id="bs-git">Hesapla</button>
      <a class="btn k" href="${UZO.mac ? "/canli/index.html?mac=1#saat" : "#saat/" + encodeURIComponent(m.id)}" ${UZO.mac ? 'target="_blank"' : ""}>🕰 Saat bulucu</a></div><div id="bs-sonuc" style="margin-top:12px"></div>`;
    const git = () => { const r = Uzman.belirsizSaat(m.harita, k.querySelector("#bs-bas").value, k.querySelector("#bs-son").value);
      k.querySelector("#bs-sonuc").innerHTML = metinHtml(r.metin) + uzEylem("belirsiz", "Belirsiz doğum saati raporu", r.metin, { gonder: false }); };
    k.querySelector("#bs-git").onclick = git; git();
  },
  cocuk(m, k) {
    const t = Uzman.cocukMetni(m.harita), ad = m.harita.kisi.ad.split(" ")[0];
    k.innerHTML = `<p class="durum" style="margin-bottom:8px">Çocuk haritası anne-babaya hitap eder ve ayrı bir PDF olarak hazırlanır; tam rapora eklenmez.</p>${metinHtml(t)}
      ${uzEylem("cocuk", `${ad} için çocuk haritası`, t, { rapor: false, pdf: { eyebrow: "Çocuğunuzun Doğum Haritası", baslik: m.harita.kisi.ad, alt: "onu daha iyi anlamak için", dosya: "cocuk-haritasi" } })}`;
  },
  bulten(m, k) {
    const ay = new Date().toISOString().slice(0, 7), t = m.takip || {}, od = t.abone_odemeler || {};
    k.innerHTML = `<div class="form"><div><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="bl-abone" style="width:auto" ${t.abone ? "checked" : ""}> Aylık bülten abonesi</label></div>
      <div><label>Aylık ücret</label><input id="bl-ucret" inputmode="decimal" value="${e(t.abone_ucret || "")}"></div></div>
      <div class="durum" style="margin-top:8px">Bu ay (${ay}): bülten ${t.bulten_son === ay ? "✓ gönderildi" : "henüz gönderilmedi"} · ödeme ${od[ay] ? "✓ alındı" : "bekliyor"}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn" id="bl-kaydet">Kaydet</button><button class="btn p" id="bl-hazirla">Bu ayın bültenini hazırla</button>
        <button class="btn k" id="bl-gonderildi">✓ Gönderildi</button><button class="btn k" id="bl-odeme">💳 Bu ayın ödemesi alındı</button></div><div id="bl-sonuc" style="margin-top:12px"></div>`;
    const takipYaz = f => { const mm = musteri(m.id); mm.takip = { ...(mm.takip || {}) }; f(mm.takip); kaydet(mm); UZ_CIZ.bulten(musteri(m.id), k); };
    k.querySelector("#bl-kaydet").onclick = () => { takipYaz(x => { x.abone = k.querySelector("#bl-abone").checked; x.abone_ucret = k.querySelector("#bl-ucret").value.trim(); if (x.abone && !x.abone_bas) x.abone_bas = ay; }); tost("Kaydedildi"); };
    k.querySelector("#bl-gonderildi").onclick = () => takipYaz(x => x.bulten_son = ay);
    k.querySelector("#bl-odeme").onclick = () => takipYaz(x => { x.abone_odemeler = { ...(x.abone_odemeler || {}), [ay]: x.abone_ucret || k.querySelector("#bl-ucret").value.trim() || "0" }; });
    k.querySelector("#bl-hazirla").onclick = () => {
      const b = Uzman.bultenMetni(m);
      k.querySelector("#bl-sonuc").innerHTML = metinHtml(b.metin) + uzEylem("bulten", `${b.baslik} bültenin`, b.metin, { rapor: false, pdf: { eyebrow: "Aylık Bülten", baslik: b.baslik, alt: m.harita.kisi.ad.split(" ")[0] + " için", dosya: "bulten-" + ay } })
        + `<p class="durum" style="margin-top:6px">Önce PDF'i indir/paylaş, sonra “Danışana gönder” ile kısa mesajı ilet ve “✓ Gönderildi” ile işaretle.</p>`;
    };
  },
  takvim(m, k) { k.innerHTML = takvimButonlari(m) || '<div class="durum">Önce Takip sekmesinde görüşme tarihini gir.</div>'; },
};

function raporQr(m) { const l = (m.takip || {}).canli_link; try { return l && l.length < 400 ? QR.svg(l, { boyut: 132 }) : ""; } catch { return ""; } }

/* ---------- görüşme takvimi (.ics + Google Takvim linki) ---------- */
function takvimButonlari(m) {
  const g = (m.takip || {}).gorusme; if (!g) return "";
  return `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn k" onclick="takvimIcs('${e(m.id)}')">📆 Takvimime ekle</button>
    <button class="btn k" onclick="takvimDanisana('${e(m.id)}')">💬 Danışana takvim linki</button></div>`;
}
const gorusmeMs = m => new Date((m.takip || {}).gorusme).getTime();
function takvimIcs(id) {
  const m = musteri(id), ad = m.harita.kisi.ad, t = Uzman.gorusmeIcs(ad, gorusmeMs(m), 60, `${PAKET_AD[m.harita.kisi.paket] || ""} · ${(m.takip || {}).telefon || ""}`);
  PDF.paylasVeyaIndir(new File([t], `gorusme-${slugUz(ad)}.ics`, { type: "text/calendar" }));
}
function takvimDanisana(id) {
  const m = musteri(id), ms = gorusmeMs(m), mk = uzMarka(), ilk = m.harita.kisi.ad.split(" ")[0];
  const link = Uzman.googleTakvimLinki(`Doğum haritası görüşmesi${mk.ad ? " · " + mk.ad : ""}`, ms, 60, "Görüşmeden önce merak ettiğin konuları not almayı unutma ✨");
  waGonder(id, `Merhaba ${ilk}, görüşmemiz ${new Date(ms).toLocaleString("tr-TR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} ✨\nTakvimine eklemek için: ${link}`);
}

/* =================== TARİH SEÇİMİ =================== */
function secimEkrani() {
  const yer = window._secYer || jOku("dh.konum", { enlem: 41.01, boylam: 28.97, tz: "Europe/Istanbul", ad: "İstanbul" });
  const dan = Object.values(tumu()).sort((a, b) => a.harita.kisi.ad.localeCompare(b.harita.kisi.ad, "tr"));
  const bugun = new Date().toISOString().slice(0, 10);
  ANA.innerHTML = `<div class="eyebrow">Tarih Seçimi</div><h1>En uygun gün ve saat</h1>
    <p class="muted" style="margin:10px 0 16px;line-height:1.6">Düğün, açılış, sözleşme ya da taşınma için tarih aralığındaki her saati puanlar: Ay boşta mı, retrolar, Ay'ın burcu ve bir sonraki teması, köşedeki gezegenler, tutulmalar. Danışan seçersen onun haritasıyla uyum da hesaba katılır.</p>
    <div class="card"><div class="form">
      <div><label>Amaç</label><select id="sc-amac">${Object.entries(Uzman.AMAC).map(([k, v]) => `<option value="${k}">${e(v.ad)}</option>`).join("")}</select></div>
      <div><label>Danışan (isteğe bağlı)</label><select id="sc-dan"><option value="">—</option>${dan.map(m => `<option value="${e(m.id)}" ${m.id === window._secimDanisan ? "selected" : ""}>${e(m.harita.kisi.ad)}</option>`).join("")}</select></div>
      <div><label>Başlangıç</label><input id="sc-bas" type="date" value="${bugun}"></div>
      <div><label>Kaç gün</label><select id="sc-gun">${[14, 30, 60, 90].map(g => `<option ${g === 30 ? "selected" : ""}>${g}</option>`).join("")}</select></div>
      <div><label>Saat aralığı</label><div style="display:flex;gap:6px"><input id="sc-s0" type="number" min="0" max="23" value="9" style="width:80px"><input id="sc-s1" type="number" min="0" max="23" value="19" style="width:80px"></div></div>
      <div style="position:relative"><label>Yer</label><input id="sc-yer" value="${e(yer.ad)}" autocomplete="off"><div id="sc-yl" class="card" style="display:none;position:absolute;z-index:5;left:0;right:0;padding:6px"></div></div>
    </div><button class="btn p" style="margin-top:14px" id="sc-git">🔍 En uygun zamanları bul</button></div><div id="sc-sonuc" style="margin-top:16px"></div>`;
  const inp = $("#sc-yer"), lst = $("#sc-yl");
  inp.oninput = async () => { if (typeof yerlerYukle === "function") await yerlerYukle(); const L = yerAra(inp.value, 8); lst.style.display = L.length ? "block" : "none";
    lst.innerHTML = L.map((y, i) => `<div class="kisi" style="padding:6px;cursor:pointer" data-i="${i}">${e(y.etiket)}</div>`).join("");
    lst.querySelectorAll("[data-i]").forEach(d => d.onclick = () => { const y = L[+d.dataset.i]; window._secYer = { ad: y.ad, enlem: y.enlem, boylam: y.boylam, tz: y.tz }; inp.value = y.ad; lst.style.display = "none"; }); };
  $("#sc-git").onclick = () => {
    $("#sc-sonuc").innerHTML = '<div class="durum">Hesaplanıyor… (90 günde birkaç saniye sürebilir)</div>';
    setTimeout(() => {
      const y = window._secYer || yer, mid = $("#sc-dan").value, dm = mid ? musteri(mid) : null;
      const s = Uzman.tarihSecimi({ amac: $("#sc-amac").value, bas: $("#sc-bas").value, gun: +$("#sc-gun").value, saatBas: +$("#sc-s0").value, saatSon: +$("#sc-s1").value, yer: y, h: dm ? dm.harita : null });
      const metin = Uzman.secimMetni(s, y.ad); window._secMetin = metin;
      $("#sc-sonuc").innerHTML = `<div class="card"><h3 style="margin-bottom:10px">${e(s.amac)} · en iyi ${s.enIyiler.length} zaman</h3>
        ${s.enIyiler.map((x, i) => `<div style="padding:10px 0;border-bottom:1px solid var(--soft)"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>${i + 1}. ${e(x.tarih)} · ${e(x.saat)}</b>
          <span style="color:var(--gold)">${"★".repeat(x.yildiz)}${"☆".repeat(5 - x.yildiz)}</span><span class="durum">Ay ${e(x.ayBurc)} · Yükselen ${e(x.yukselen)}</span></div>
          <div class="durum" style="margin-top:4px;line-height:1.6">${x.arti.map(a => "＋ " + e(a)).join("<br>")}${x.eksi.length ? "<br>" + x.eksi.map(a => "− " + e(a)).join("<br>") : ""}</div></div>`).join("")}
        ${s.uyari.length ? `<div class="uyari" style="margin-top:12px">${s.uyari.map(e).join("<br>")}</div>` : ""}
        <details style="margin-top:12px"><summary class="durum" style="cursor:pointer">Tüm günler (her günün en iyi saati)</summary><div class="durum" style="line-height:1.7;margin-top:6px">${s.gunler.map(x => `${e(x.tarih)} ${e(x.saat.slice(0, 5))} ${"★".repeat(x.yildiz)}`).join("<br>")}</div></details>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn k" onclick="kopyala(_secMetin)">Kopyala</button>
          ${mid ? `<button class="btn k" onclick="waGonder('${e(mid)}', _secMetin)">💬 Danışana gönder</button>` : ""}</div>
        <p class="durum" style="margin-top:8px">Seçim astrolojisi bir eğilim aracıdır; resmi işlemler, mekân ve katılımcılar her zaman önce gelir.</p></div>`;
    }, 30);
  };
}

/* =================== EKİP / ŞİRKET HARİTASI =================== */
function ekipEkrani() {
  const dan = Object.values(tumu()).sort((a, b) => a.harita.kisi.ad.localeCompare(b.harita.kisi.ad, "tr"));
  const sec = new Set(window._ekipSec || []);
  ANA.innerHTML = `<div class="eyebrow">Ekip Haritası</div><h1>Ekip ve şirket uyumu</h1>
    <p class="muted" style="margin:10px 0 16px;line-height:1.6">Ekipteki kişileri seç (en az 2): elementlerin dağılımı, kimin ne getirdiği, eksik enerji ve ikili uyumlar. Şirketin kuruluş tarihini kişi olarak ekleyip ekibe dahil edebilirsin. Ajans ve küçük işletme müşterileri için.</p>
    <div class="card"><input id="ek-ara" placeholder="İsim ara…" style="max-width:300px;margin-bottom:8px"><div id="ek-liste" style="max-height:300px;overflow:auto"></div>
      <button class="btn p" style="margin-top:12px" id="ek-git">👥 Analiz et</button></div><div id="ek-sonuc" style="margin-top:16px"></div>`;
  const liste = () => { const q = ($("#ek-ara").value || "").toLocaleLowerCase("tr");
    $("#ek-liste").innerHTML = dan.filter(m => m.harita.kisi.ad.toLocaleLowerCase("tr").includes(q)).map(m => `<label style="display:flex;gap:8px;align-items:center;padding:4px 0"><input type="checkbox" style="width:auto" data-id="${e(m.id)}" ${sec.has(m.id) ? "checked" : ""}> ${e(m.harita.kisi.ad)} <span class="durum">${e(m.harita.kisi.tarih)}</span></label>`).join("") || '<div class="durum">Danışan yok.</div>';
    $("#ek-liste").querySelectorAll("[data-id]").forEach(c => c.onchange = () => { c.checked ? sec.add(c.dataset.id) : sec.delete(c.dataset.id); window._ekipSec = [...sec]; }); };
  $("#ek-ara").oninput = liste; liste();
  $("#ek-git").onclick = () => {
    const L = [...sec].map(id => musteri(id)).filter(Boolean);
    if (L.length < 2) return alert("En az 2 kişi seç.");
    const r = Uzman.ekip(L.map(m => ({ ad: m.harita.kisi.ad, h: m.harita }))), t = Object.values(r.toplam).reduce((a, b) => a + b, 0) || 1;
    window._ekipMetin = r.metin; _uzM.ekip = { baslik: "Ekip haritası", metin: r.metin, pdf: { eyebrow: "Ekip Haritası", baslik: "Ekip Haritası", alt: L.map(m => m.harita.kisi.ad.split(" ")[0]).join(", ") } };
    $("#ek-sonuc").innerHTML = `<div class="grid g2"><div class="card"><h3 style="margin-bottom:10px">Enerji dağılımı</h3>${Object.entries(r.toplam).map(([a, x]) => `<div class="row" style="display:flex;justify-content:space-between"><span>${e(a)}</span><span style="color:var(--gold)">${x}</span></div><div class="bar" style="height:8px;border-radius:5px;background:var(--soft);margin:4px 0 10px"><i style="display:block;height:100%;border-radius:5px;background:var(--gold);width:${Math.round(x / t * 100)}%"></i></div>`).join("")}
        ${r.ikili.length ? `<h3 style="margin:12px 0 8px">İkili uyum</h3><table style="width:100%">${r.ikili.map(x => `<tr><td>${e(x.a)} – ${e(x.b)}</td><td style="color:${x.puan >= 4.5 ? "var(--blue)" : x.puan >= 3 ? "var(--gold)" : "var(--red)"}">${e(x.etiket)}</td></tr>`).join("")}</table>` : ""}</div>
      <div class="card ev-yorum" style="border-top:0;margin-top:0">${metinHtml(r.metin)}<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn k" onclick="kopyala(uzDuz(_ekipMetin))">Kopyala</button><button class="btn k" onclick="ekipPdf()">⬇️ PDF</button></div></div></div>`;
  };
}
async function ekipPdf() {
  const x = _uzM.ekip; tost("PDF hazırlanıyor…");
  try { const f = await PDF.pdfUret(basitPdfHtml({ eyebrow: x.pdf.eyebrow, baslik: x.pdf.baslik, alt: x.pdf.alt, metin: x.metin }), "ekip-haritasi.pdf"); await PDF.paylasVeyaIndir(f); }
  catch (err) { alert("PDF oluşturulamadı: " + err.message); }
}

/* =================== KISA LİNK (şifreli rapor gizli gist'te; anahtar yalnızca linkte) =================== */
async function kisaLinkOlustur(veri, sifre) {
  const a = Senkron.ayar(); if (!a.token) throw new Error("Kısa link için eşitleme (GitHub anahtarı) kurulu olmalı.");
  const kilit = await Kripto.linkKilitle(veri, sifre || null), p = kilit.split(".");
  const icerik = p[0] === "k" ? `k.${p[2]}.${p[3]}` : kilit;
  const r = await fetch("https://api.github.com/gists", { method: "POST", headers: { Authorization: "Bearer " + a.token, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
    body: JSON.stringify({ description: "dh-rapor", public: false, files: { "r.txt": { content: icerik } } }) });
  if (!r.ok) throw new Error("GitHub kısa linki oluşturamadı (" + r.status + ")");
  const g = await r.json();
  return sitekok() + "oku.html#g." + g.id + (p[0] === "k" ? "." + p[1] : "");
}

/* =================== CAROUSEL (içerik takvimi → 5 görsel, 1080×1350) =================== */
async function carouselUret(i) {
  const o = window._ik[i], mk = uzMarka(), W = 1080, H = 1350;
  try { await document.fonts.load('500 80px "Cormorant Garamond"'); await document.fonts.load('400 30px Inter'); } catch {}
  const cumleler = String(o.metin || "").replace(/\n+/g, " ").split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 3);
  const parca = [[], [], []]; cumleler.forEach((c, j) => parca[Math.min(2, Math.floor(j * 3 / Math.max(cumleler.length, 1)))].push(c));
  const slaytlar = [{ kapak: true }, ...parca.filter(p => p.length).map((p, j) => ({ no: j + 1, metin: p.join(" ") })), { son: true }];
  const dosyalar = [];
  for (let s = 0; s < slaytlar.length; s++) {
    const sl = slaytlar[s], c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
    const g = x.createRadialGradient(W * .8, 0, 50, W * .8, 0, 1000); g.addColorStop(0, "#2a3170"); g.addColorStop(1, "#0f1226"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let k = 0; k < 90; k++) { x.fillStyle = k % 7 ? "rgba(255,255,255,.5)" : "rgba(216,180,106,.8)"; x.beginPath(); x.arc((k * 397) % W, (k * 613) % H, (k % 3) * .6 + .5, 0, 7); x.fill(); }
    x.textAlign = "center"; x.fillStyle = "#d8b46a"; x.font = "500 26px Inter"; x.fillText(Uzman.gunAy(o.ms).toLocaleUpperCase("tr"), W / 2, 150);
    const sar = (t, f, gen, y0, satir) => { x.font = f; const kel = t.split(" "), L = []; let s_ = ""; for (const k of kel) { const d = s_ ? s_ + " " + k : k; if (x.measureText(d).width > gen && s_) { L.push(s_); s_ = k; } else s_ = d; } if (s_) L.push(s_); L.forEach((l, j) => x.fillText(l, W / 2, y0 + j * satir)); return L.length; };
    x.fillStyle = "#f3eee3";
    if (sl.kapak) { x.font = "500 200px 'Apple Symbols','Segoe UI Symbol',serif"; x.fillStyle = "#d8b46a"; x.fillText("✦", W / 2, 560); x.fillStyle = "#f3eee3"; sar(o.baslik, "500 96px 'Cormorant Garamond', Georgia, serif", 880, 760, 104); x.fillStyle = "#a9a4bb"; x.font = "400 30px Inter"; x.fillText("Kaydır →", W / 2, H - 120); }
    else if (sl.son) { sar("Kendi haritanda bu dönem nereye düşüyor?", "500 84px 'Cormorant Garamond', Georgia, serif", 880, 520, 92); x.fillStyle = "#d8b46a"; sar(mk.ad || "", "500 34px Inter", 880, 860, 44);
      x.fillStyle = "#a9a4bb"; sar([mk.instagram, mk.whatsapp].filter(Boolean).join(" · ") || "Kişisel okuma için mesaj at", "400 30px Inter", 880, 920, 40); }
    else { x.fillStyle = "#d8b46a"; x.font = "500 30px Inter"; x.fillText(`${sl.no}/${slaytlar.length - 2}`, W / 2, 260); x.fillStyle = "#f3eee3"; sar(sl.metin, "400 46px Inter", 880, 380, 66); }
    if (mk.ad && !sl.son) { x.fillStyle = "#a9a4bb"; x.font = "500 22px Inter"; x.fillText(mk.ad.toLocaleUpperCase("tr"), W / 2, H - 60); }
    const b = await new Promise(r => c.toBlob(r, "image/png")); dosyalar.push(new File([b], `${slugUz(o.baslik)}-${s + 1}.png`, { type: "image/png" }));
  }
  if (navigator.canShare && navigator.canShare({ files: dosyalar })) { try { await navigator.share({ files: dosyalar, title: o.baslik }); return; } catch (err) { if (err.name === "AbortError") return; } }
  for (const f of dosyalar) await PDF.paylasVeyaIndir(f);
}
function icerikEk() {  // içerik takvimindeki her olaya "Carousel" düğmesi
  document.querySelectorAll("#ana .card").forEach((c, i) => { if (!window._ik || !window._ik[i] || c.querySelector(".crs")) return;
    const b = c.querySelector("button"); if (b) b.insertAdjacentHTML("afterend", `<button class="btn k crs" onclick="carouselUret(${i})">🖼 Carousel</button>`); });
}

/* =================== GELİR HEDEFİ + ABONELER (Bugün ekranı) =================== */
function gelirOzet() {
  const ay = new Date().toISOString().slice(0, 7), mk = uzMarka(), hedef = ucretSayi(mk.gelir_hedefi);
  let tahsil = 0, bekleyen = 0, abone = 0, aboneTahsil = 0; const basvuru = [];
  const ort = (() => { const L = Object.values(tumu()).map(m => ucretSayi((m.takip || {}).ucret)).filter(Boolean); return L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0; })();
  for (const m of Object.values(tumu())) {
    const t = m.takip || {}, u = ucretSayi(t.ucret), od = trTarih(t.odeme_tarihi);
    if (t.odeme === "alindi" && od && `${od.getFullYear()}-${String(od.getMonth() + 1).padStart(2, "0")}` === ay) tahsil += u;
    if (t.odeme === "bekliyor" && !t.arsiv && t.durum !== "basvuru" && t.durum !== "tamamlandi") bekleyen += u;
    if (t.durum === "basvuru" && !t.arsiv) basvuru.push(m);
    if (t.abone) { abone += ucretSayi(t.abone_ucret); if ((t.abone_odemeler || {})[ay]) aboneTahsil += ucretSayi(t.abone_odemeler[ay]); }
  }
  const toplam = tahsil + aboneTahsil, d = new Date(), gun = d.getDate(), ayGun = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return { hedef, tahsil, aboneTahsil, toplam, bekleyen, abone, basvuru: basvuru.length, potansiyel: Math.round(basvuru.length * ort), tahmin: Math.round(toplam / gun * ayGun), kalan: Math.max(0, hedef - toplam) };
}
function bugunEk3() {
  const grid = ANA.querySelector(".grid.g2"); if (!grid) return;
  const o = gelirOzet(), tl = n => Math.round(n).toLocaleString("tr-TR") + " ₺", ay = new Date().toISOString().slice(0, 7);
  const yuzde = o.hedef ? Math.min(100, Math.round(o.toplam / o.hedef * 100)) : 0;
  const aboneler = Object.values(tumu()).filter(m => (m.takip || {}).abone && !(m.takip || {}).arsiv && m.takip.bulten_son !== ay);
  grid.insertAdjacentHTML("afterbegin", `<div class="card"><h3 style="margin-bottom:10px">🎯 Bu ayın gelir hedefi</h3>
    ${o.hedef ? `<div style="display:flex;justify-content:space-between"><b>${tl(o.toplam)}</b><span class="durum">hedef ${tl(o.hedef)} · %${yuzde}</span></div>
      <div style="height:10px;border-radius:6px;background:var(--soft);margin:8px 0;overflow:hidden"><i style="display:block;height:100%;width:${yuzde}%;background:var(--gold)"></i></div>
      <div class="durum" style="line-height:1.7">Hedefe kalan: <b>${tl(o.kalan)}</b> · Bu hızla ay sonu: ${tl(o.tahmin)}<br>Bekleyen ödemeler: ${tl(o.bekleyen)} · Başvurulardan potansiyel: ${tl(o.potansiyel)} (${o.basvuru} kişi)${o.abone ? `<br>Abonelik: ${tl(o.abone)}/ay (bu ay tahsil ${tl(o.aboneTahsil)})` : ""}</div>`
      : `<div class="durum">Aylık hedef girilmemiş.</div>`}
    <div style="display:flex;gap:6px;margin-top:8px"><input id="gh-hedef" inputmode="decimal" placeholder="Aylık hedef (₺)" value="${o.hedef || ""}" style="max-width:180px"><button class="btn k" onclick="gelirHedefKaydet()">Kaydet</button></div></div>
    ${aboneler.length ? `<div class="card"><h3 style="margin-bottom:10px">📬 Bu ay bülten gönderilecekler</h3>${aboneler.map(m => `<div class="kisi" style="padding:8px 0;border-bottom:1px solid var(--soft)" onclick="git('#m/${e(m.id)}/uzman')">${e(m.harita.kisi.ad)}<span class="durum" style="margin-left:auto">Hazırla →</span></div>`).join("")}</div>` : ""}`);
  ANA.querySelector(".bilgi .sp") && ANA.querySelector(".bilgi .sp").insertAdjacentHTML("afterend", `<a class="btn k" href="#secim">🗓 Tarih seçimi</a><a class="btn k" href="#ekip">👥 Ekip</a>`);
}
function gelirHedefKaydet() { const m = { ...jOku(MARKA, {}) }; m.gelir_hedefi = $("#gh-hedef").value.trim(); m.guncelleme = new Date().toISOString(); jYaz(MARKA, m); senkronZamanla(); bugunEkrani(); }

/* =================== AYARLAR: tasarım + bildirimler =================== */
function uzmanAyarHtml() {
  const mk = uzMarka(), b = jOku("dh.bildirim", {});
  return `<div class="card"><h3 style="margin-bottom:8px">🎨 Rapor tasarımı</h3><p class="durum" style="margin-bottom:10px;line-height:1.6">PDF raporların, çocuk raporunun ve bültenin renk teması. Kapak çarkında danışanın adı ve doğum bilgisi halka yazı olarak yer alır.</p>
      <select id="ay-tema" style="max-width:280px">${Object.entries(TEMA_AD).map(([k, a]) => `<option value="${k}" ${(mk.rapor_tema || "gece") === k ? "selected" : ""}>${a}</option>`).join("")}</select>
      <button class="btn p" style="margin-left:8px" onclick="temaKaydet()">Kaydet</button></div>
    <div class="card"><h3 style="margin-bottom:8px">🔔 Bildirimler</h3><p class="durum" style="margin-bottom:10px;line-height:1.6">Uygulama açıkken (ya da ana ekrandan açıldığında): yaklaşan görüşme (24 saat ve 1 saat kala), 5 günü geçen rapor, bu ayın bülteni ve danışanların bugün başlayan önemli dönemleri.
      Uygulama kapalıyken de bildirim almak için Mac panelindeki ntfy bildirimlerini aç (Mac Ayarlar → Bildirimler).</p>
      <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="bd-acik" style="width:auto" ${b.acik ? "checked" : ""} onchange="bildirimAyar(this.checked)"> Bildirimleri aç</label>
      <div class="durum" style="margin-top:6px">${"Notification" in window ? "İzin: " + ({ granted: "verildi", denied: "reddedildi (tarayıcı ayarlarından aç)", default: "henüz sorulmadı" }[Notification.permission]) : "Bu tarayıcı bildirim desteklemiyor (iPhone'da önce Paylaş → Ana Ekrana Ekle)."}</div></div>`;
}
function temaKaydet() { const m = { ...jOku(MARKA, {}) }; m.rapor_tema = $("#ay-tema").value; m.guncelleme = new Date().toISOString(); jYaz(MARKA, m); senkronZamanla(); tost("Rapor teması kaydedildi"); }
async function bildirimAyar(acik) {
  if (acik && "Notification" in window && Notification.permission !== "granted") { const p = await Notification.requestPermission(); if (p !== "granted") { acik = false; tost("Bildirim izni verilmedi"); } }
  jYaz("dh.bildirim", { ...jOku("dh.bildirim", {}), acik }); if (acik) bildirimKontrol(true); ayarlarEkrani();
}
async function bildir(baslik, govde, etiket) {
  try { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (r) return r.showNotification(baslik, { body: govde, tag: etiket, icon: "ikon-180.png" }); } catch {}
  try { new Notification(baslik, { body: govde, tag: etiket }); } catch {}
}
function bildirimKontrol(zorla) {
  const ayar = jOku("dh.bildirim", {}); if (!ayar.acik || !("Notification" in window) || Notification.permission !== "granted") return;
  const gonderilen = jOku("dh.bildirim_gonderilen", {}), bugun = new Date().toISOString().slice(0, 10), simdi = Date.now(), ay = bugun.slice(0, 7), yeni = [];
  const gonder = (anahtar, b, g) => { if (gonderilen[anahtar]) return; gonderilen[anahtar] = bugun; yeni.push([b, g, anahtar]); };
  for (const m of Object.values(tumu())) {
    const t = m.takip || {}, ad = m.harita.kisi.ad.split(" ")[0]; if (t.arsiv) continue;
    if (t.gorusme) { const g = new Date(t.gorusme).getTime(), fark = g - simdi;
      if (fark > 0 && fark <= 3600e3) gonder(`g1:${m.id}:${t.gorusme}`, "Görüşme 1 saat içinde", `${ad} · ${new Date(g).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}`);
      else if (fark > 0 && fark <= 864e5) gonder(`g24:${m.id}:${t.gorusme}`, "Yarın görüşme var", `${ad} · ${new Date(g).toLocaleString("tr-TR", { weekday: "long", hour: "2-digit", minute: "2-digit" })}`); }
    if (t.durum === "gorusme_yapildi") { const s = (t.gecmis || []).filter(x => x.durum === "gorusme_yapildi").pop(), d = s && trTarih(s.zaman);
      if (d && simdi - d > 5 * 864e5) gonder(`r:${m.id}:${bugun}`, "Rapor bekliyor", `${ad}: görüşmenin üzerinden ${Math.floor((simdi - d) / 864e5)} gün geçti`); }
    if (t.abone && t.bulten_son !== ay) gonder(`b:${m.id}:${ay}`, "Bülten zamanı", `${ad} için bu ayın bülteni gönderilmedi`);
    for (const tr of Astro.transitler(m.harita.noktalar, bugun, 0)) if (tr.bas === bugun && ["Güneş", "Ay", "Yükselen", "Tepe Noktası (MC)"].includes(tr.hedef))
      gonder(`t:${m.id}:${tr.transit}:${tr.hedef}:${bugun}`, "Önemli dönem başlıyor", `${ad}: ${tr.transit} ${tr.aci_sembol} ${tr.hedef}`);
  }
  Object.keys(gonderilen).forEach(k => { if (gonderilen[k] < new Date(simdi - 60 * 864e5).toISOString().slice(0, 10)) delete gonderilen[k]; });
  jYaz("dh.bildirim_gonderilen", gonderilen);
  yeni.slice(0, 5).forEach(([b, g, a]) => bildir(b, g, a));
  if (zorla && !yeni.length) tost("Şu an bildirilecek bir şey yok");
}
if (!UZO.mac && typeof window !== "undefined") {
  setTimeout(() => { try { bildirimKontrol(); } catch (x) { console.error(x); } }, 4000);
  setInterval(() => { try { bildirimKontrol(); } catch {} }, 15 * 60 * 1000);
}
