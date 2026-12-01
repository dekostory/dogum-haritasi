/* Ev yorumları (gündelik dil) — arac/ev_yorum.py'nin birebir karşılığı. Metinler veri/yorum.json → EVY ve DERIN. */
(function (G) {
  const V = () => G.Yorum.V, E = () => V().EVY, D = () => V().DERIN;
  const _nokta = (h, k) => h.noktalar.find(n => n.anahtar === k) || null;
  const kucukHarf = t => t.replace(/İ/g, "i").replace(/I/g, "ı").toLocaleLowerCase("tr");

  function aciCumle(ad, a) {
    const diger = a.a === ad ? a.b : a.a, g = D().GZ[D().AD_ANAHTAR[diger]];
    if (!g) return "";
    if (a.tur === "uyumlu") return `${g.ad} ile ${kucukHarf(a.aci)} sayesinde ${g.destek} senin yanında`;
    if (a.tur === "zor") return `${g.ad} ile ${kucukHarf(a.aci)} yüzünden zaman zaman ${g.engel} işleri yavaşlatabilir`;
    return `${g.ad} ile kavuşum yüzünden ${g.kisa} bu alanın işlerine doğrudan karışıyor`;
  }

  function yonetici(h, ev, k, es) {
    const n = _nokta(h, k);
    if (!n) return "";
    const ad = V().GEZ_AD[k], no = ev.no, z = n.ev, o = G.Derin.onur(k, n.burc), loc = V().BURC[n.burc].loc;
    if (es) return `Geleneksel eş yöneticisi ${ad} de ${loc}` + (o ? ` (${E().ONUR_AD[o]})` : "") + (z ? ` ve ${z}. evde; ` : "; ")
      + (z && z !== no ? `bu yüzden ${D().EV_NEREDE[String(z)]} gelen fırsatlara da açık ol.` : "bu alanın gücünü artırıyor.");
    let t = `Bu evin yöneticisi ${ad}; o da ${loc}` + (z ? ` ve ${z}. evde.` : ".");
    if (z === no) t += ` Yani bu ev kendi kendini yönetiyor: ${D().EV_NE[String(no)]} başka bir alana bağlı değil, doğrudan senin elinde.`;
    else if (z) {
      t += ` Gündelik hayatta bunun anlamı şu: ${D().EV_NE[String(no)]} çoğu zaman ${D().EV_NEREDE[String(z)]} karşına çıkar.`;
      if ([1, 4, 7, 10].includes(z)) t += ` ${ad} güçlü bir köşede olduğu için bu alan hayatında görünür ve etkili.`;
      else if ([6, 8, 12].includes(z)) t += " Bu yüzden buradaki gelişmeler çoğu zaman sessiz sedasız, perde arkasında olgunlaşır.";
    }
    if (o) t += " " + E().ONUR[o].replace("{ad}", ad);
    if (n.retro) t += ` ${ad} geri hareketli: bu konularda işler bazen gecikir ya da tekrar ele alınır; ikinci denemeler genelde daha iyi sonuç verir.`;
    const acilar = (h.acilar || []).filter(a => a.a === ad || a.b === ad).map((a, i) => [a, i]).sort((x, y) => x[0].orb - y[0].orb || x[1] - y[1]).slice(0, 2).map(x => x[0]);
    const parcalar = acilar.map(a => aciCumle(ad, a)).filter(Boolean);
    if (parcalar.length) t += " Açılarına bakınca: " + parcalar.join("; ") + ".";
    return t;
  }

  function evYorumu(h, ev) {
    const no = ev.no, burc = ev.burc, b = V().BURC[burc];
    const p = [`${no}. ev senin ${E().EV_GUNLUK[String(no)]}. Bu ev ${b.loc} başlıyor; yani bu konularda ${D().BURC_PRATIK[burc]}. `
      + E().EV_ELEMENT[String(no)][G.Derin.element(burc)]];
    const ters = {};
    for (const [k, v] of Object.entries(V().GEZ_AD)) ters[v] = k;
    for (const [k, v] of Object.entries(E().EV_GOREV)) ters[v] = k;
    const gez = [];
    for (const g of ev.gezegenler) {
      const k = ters[g.ad];
      if (!(k in E().GEZ_EVDE)) continue;
      const n = _nokta(h, k), ek = [];
      if (n && n.burc !== burc) ek.push(V().BURC[n.burc].loc);
      if (n && n.retro && k !== "kdugum" && k !== "gdugum") ek.push("geri hareketli");
      const alan = gez.length ? "bu alan" : D().EV_KISA[String(no)];
      gez.push(g.ad + (ek.length ? ` (${ek.join(", ")})` : "") + " burada: " + E().GEZ_EVDE[k].replace("{alan}", alan));
    }
    p.push(gez.length ? gez.join(" ") : "Bu evde gezegen yok. Boş ev önemsiz demek değil; bu alanın hikâyesini yöneticisi anlatıyor.");
    p.push(yonetici(h, ev, b.yonetici, false));
    if (E().ES_YONETICI[burc]) p.push(yonetici(h, ev, E().ES_YONETICI[burc], true));
    return p.filter(Boolean).join("\n\n");
  }

  const evYorumlari = h => Object.fromEntries((h.evler || []).map(ev => [String(ev.no), evYorumu(h, ev)]));
  G.Evler = { evYorumu, evYorumlari };
})(typeof window !== "undefined" ? window : globalThis);
