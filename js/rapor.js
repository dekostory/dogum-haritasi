/* Rapor HTML'leri — Mac panelindeki aynı Jinja şablonları (sablon/*.html.j2) Nunjucks ile işlenir. */
(function (G) {
  const nj = G.nunjucks;
  let env = null;
  function ortam() {
    if (env) return env;
    if (nj.installJinjaCompat) nj.installJinjaCompat();
    env = new nj.Environment(null, { autoescape: true });
    const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&#34;").replace(/'/g, "&#39;");
    env.addFilter("metin", (v, ipucu) => {
      if (!v || !String(v).trim()) return new nj.runtime.SafeString(`<p class="hint">[${esc(ipucu || "")}]</p>`);
      return new nj.runtime.SafeString(String(v).split("\n\n").map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join(""));
    });
    env.addFilter("final_sayfalar", v => G.Derin.finalSayfalar(v || ""));
    env.addFilter("format", (fmt, ...a) => fmt.replace(/%0?(\d*)d/, (m, w) => String(a[0]).padStart(+w || 0, "0")));
    return env;
  }
  function isle(sablon, ctx) {
    // Jinja'da {% set X %}…{% endset %} blokları güvenli sayılır; Nunjucks kaçırır → |safe ekle
    for (const [, ad] of sablon.matchAll(/\{%\s*set\s+(\w+)\s*%\}/g)) sablon = sablon.split(`{{ ${ad} }}`).join(`{{ ${ad}|safe }}`);
    return ortam().renderString(sablon, ctx);
  }
  const S = x => new nj.runtime.SafeString(x);
  const SIRA = ["gunes", "ay", "merkur", "venus", "mars", "jupiter", "saturn", "uranus", "neptun", "pluton", "kdugum", "yukselen", "mc"];
  const Nmap = h => Object.fromEntries(h.noktalar.map(n => [n.anahtar, n]));

  // Uzman sekmesinden rapora eklenen bölümler: önceden sayfalara bölünür (şablonda döngü içi sayaç tutulamadığı için). arac/rapor.py ek_sayfalari ile aynı.
  const ekSayfalari = y => (y.ekler || []).flatMap(ek => G.Derin.finalSayfalar(String(ek.metin || "").replace(/^## [^\n]*\n+/, "")).map((sf, i) => ({ baslik: ek.baslik, devam: i > 0, sf })));
  const carkT = (svg, marka) => (typeof G.carkTema === "function" ? G.carkTema(svg, (marka || {}).rapor_tema) : svg);
  function html(sablon, h, y, marka, ops = {}) {
    const N = Nmap(h);
    if (!String(y.final || "").trim()) y = { ...y, final: G.Yorum.finalTaslak(h, y, ops.notlar) };  // final yazılmamışsa otomatik (kaydedilmez)
    const detay = {}; h.acilar.forEach(a => detay[`${a.a} ${a.aci} ${a.b}`] = a);
    const acilar = (y.acilar || []).slice(0, 5).filter(a => detay[a.aci]).map(a => ({ ...detay[a.aci], yorum: a.yorum || "" }));
    return isle(sablon, {
      h, y, kisi: h.kisi, N, tablo: SIRA.filter(s => N[s]).map(s => N[s]), acilar, marka, ipucu: G.Yorum.V.IPUCU,
      kisa: !!ops.kisa, ev_sayfalari: ops.kisa ? [] : G.Evler.raporEvSayfalari(G.Evler.raporEvleri(h)),
      ek_sayfalari: ops.kisa ? [] : ekSayfalari(y), qr: ops.qr ? S(ops.qr) : "",
      toplam: Math.max(Object.values(h.elementler).reduce((a, b) => a + b, 0), 1),
      cark: S(carkT(G.Cark.svg(h, 620), marka)), cark_kucuk: S(carkT(G.Cark.svg(h, 420), marka)),
    });
  }
  function sinastriHtml(sablon, ha, hb, s, y, marka) {
    const A = ha.kisi.ad.split(" ")[0], B = hb.kisi.ad.split(" ")[0], detay = {};
    s.acilar.forEach(a => detay[`${A}: ${a.a_ad} ${a.aci} ${B}: ${a.b_ad}`] = a);
    const acilar = (y.acilar || []).filter(a => detay[a.aci]).map(a => ({ d: detay[a.aci], yorum: a.yorum || "" })).slice(0, 6);
    return isle(sablon, { ka: ha.kisi, kb: hb.kisi, NA: Nmap(ha), NB: Nmap(hb), s, y, acilar, marka,
      IA: G.Sinastri.iyelik(A), IB: G.Sinastri.iyelik(B), cark_a: S(G.Cark.svg(ha, 380)), cark_b: S(G.Cark.svg(hb, 380)) });
  }
  function solarHtml(sablon, sr, y, marka) {
    const N = Nmap(sr);
    return isle(sablon, { k: sr.kisi, N, y, marka, tablo: SIRA.filter(s => N[s]).map(s => N[s]),
      cark: S(G.Cark.svg(sr, 620)), cark_kucuk: S(G.Cark.svg(sr, 420)) });
  }
  G.Rapor = { ekSayfalari, html, sinastriHtml, solarHtml };
})(typeof window !== "undefined" ? window : globalThis);
