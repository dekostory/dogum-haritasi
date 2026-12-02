/* Derin yorum motoru — arac/derin.py'nin birebir karşılığı: açı yorumları + final yorum. Metinler veri/yorum.json → DERIN. */
(function (G) {
  const V = () => G.Yorum.V, D = () => V().DERIN;
  const BURC = k => V().BURC[k], GEZ_AD = k => V().GEZ_AD[k];
  const EVK = no => D().EV_KISA[String(no)], NEREDE = no => D().EV_NEREDE[String(no)];
  const _cap = t => (t.slice(0, 1) === "i" ? "İ" + t.slice(1) : t.slice(0, 1).toUpperCase() + t.slice(1));
  const _ve = l => (l.length === 1 ? l[0] : l.slice(0, -1).join(", ") + " ve " + l[l.length - 1]);
  const _n = (h, k) => h.noktalar.find(n => n.anahtar === k) || null;
  const element = b => D().ELEMENT_SIRA[D().BURCLAR.indexOf(b) % 4];
  const karsi = b => D().BURCLAR[(D().BURCLAR.indexOf(b) + 6) % 12];

  function onur(k, burc) {
    const ev = D().EVINDE[k] || [], yu = D().YUCELIM[k];
    if (ev.includes(burc)) return "evinde";
    if (yu === burc) return "yucelim";
    if (ev.some(b => karsi(b) === burc)) return "zarar";
    if (yu && karsi(yu) === burc) return "dusus";
    return null;
  }
  function sirala(a) {
    const ka = D().AD_ANAHTAR[a.a], kb = D().AD_ANAHTAR[a.b];
    if (ka == null || kb == null) return [null, null];
    return D().SIRA.indexOf(ka) <= D().SIRA.indexOf(kb) ? [ka, kb] : [kb, ka];
  }
  const evSayi = (h, k) => { if (k === "yukselen" || k === "mc") return null; const n = _n(h, k); return n ? (n.ev || null) : null; };

  function aciGunluk(ka, kb, a) {
    const p = D().PAR[`${ka}|${kb}`], tur = a.tur, aci = a.aci, A = D().GZ[ka], B = D().GZ[kb];
    if (tur === "uyumlu") {
      let t = p ? p.uyum : `Gündelik hayatta bu şöyle işler: ${A.istek} istediğinde ${B.destek} hemen yardıma gelir.`;
      if (aci === "Altıgen") t += " Yeter ki fırsatı görünce adım at; bu açı kendiliğinden değil, sen harekete geçince çalışır.";
      return t;
    }
    if (tur === "zor") {
      if (p) return p.gerilim;
      const t = aci === "Karşıt"
        ? `Gündelik hayatta bazen ${A.istek} ile ${B.istek} arasında gidip gelirsin; bu dengeyi çoğu zaman yakınındaki insanlar sana fark ettirir.`
        : `Gündelik hayatta bu, ${A.istek} isterken ${B.engel} yüzünden frenlenmek gibi hissettirebilir.`;
      return t + ` Önerim: ${B.oneri}.`;
    }
    const sert = D().SERT;
    if (p) return (sert.includes(ka) || sert.includes(kb)) ? p.uyum + " Öte yandan " + p.gerilim.slice(0, 1).replace(/İ/g, "i").replace(/I/g, "ı").toLocaleLowerCase("tr") + p.gerilim.slice(1) : p.uyum;
    const t = `Gündelik hayatta ${A.istek} istediğinde ${B.kisa} da hemen devreye girer`;
    return t + (sert.includes(kb) ? `; bu hem ${B.destek} hem de zaman zaman ${B.engel} demek.` : ".");
  }

  function aciYorumu(h, a) {
    const [ka, kb] = sirala(a);
    if (!ka) return "";
    const A = D().GZ[ka], B = D().GZ[kb];
    const s1 = D().ACI_GIRIS[a.aci].replace("{A}", A.ad).replace("{B}", B.ad).replace("{Ai}", A.ilke).replace("{Bi}", B.ilke) + " " + aciGunluk(ka, kb, a);
    const ea = evSayi(h, ka), eb = evSayi(h, kb);
    const evler = [[A.ad, ea], [B.ad, eb]].filter(x => x[1]);
    let s2 = "";
    if (evler.length === 2 && ea !== eb) s2 = `${A.ad} ${ea}. evde, ${B.ad} ${eb}. evde; bu yüzden bu açıyı en çok ${EVK(ea)} ile ${EVK(eb)} arasındaki bağda hissedersin.`;
    else if (evler.length === 2) s2 = `İkisi de ${ea}. evde; bu açı en çok ${EVK(ea)} konusunda kendini gösterir.`;
    else if (evler.length === 1) s2 = `${evler[0][0]} ${evler[0][1]}. evde olduğu için bu açı en çok ${EVK(evler[0][1])} konusunda kendini gösterir.`;
    if (a.orb != null && a.orb <= 1.0) s2 += (s2 ? " " : "") + "Açı çok sıkı, bu yüzden haritanın en belirgin imzalarından biri.";
    if (D().YAVAS.includes(ka) && D().YAVAS.includes(kb)) s2 += (s2 ? " " : "") + "Bu açı aynı yıllarda doğan pek çok insanda var; senin için asıl anlamı, gezegenlerin oturduğu evlerde ortaya çıkar.";
    return s1 + (s2 ? "\n\n" + s2 : "");
  }
  const aciYorumlari = h => Object.fromEntries((h.acilar || []).map(a => [`${a.a} ${a.aci} ${a.b}`, aciYorumu(h, a)]));

  const sec = (k, secenekler) => { for (const [a, m] of secenekler) if (!k.has(a)) { k.add(a); return m; } return ""; };
  const evk = (k, no, ilk, sonra) => { if (k.has("evk:" + no)) return sonra; k.add("evk:" + no); return ilk; };
  const kisisel = a => { const [ka, kb] = sirala(a); return ka != null && !(D().YAVAS.includes(ka) && D().YAVAS.includes(kb)); };
  const gucCumlesi = (ka, kb) => {
    const p = D().PAR[`${ka}|${kb}`], G2 = D().GZ;
    if (p) return p.uyum;
    if (ka === "yukselen") return `${_cap(G2[kb].destek)} insanların seni ilk gördüğü anda bile hissediliyor.`;
    if (ka === "mc") return `${_cap(G2[kb].destek)} kariyerinde sana kapı açıyor.`;
    return `${_cap(G2[ka].destek)} ile ${G2[kb].destek} birbirini besliyor.`;
  };

  const trKucuk = t => (t || "").replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase();
  function konuBul(notlar, enCok = 2) {
    const metin = trKucuk(notlar), H = D().HARFLER, kelimeler = []; let k = "";
    for (const c of metin) { if (H.includes(c)) k += c; else { if (k) kelimeler.push(k); k = ""; } }
    if (k) kelimeler.push(k);
    const duz = " " + kelimeler.join(" ") + " ", puan = [];
    D().KONULAR.forEach(([anahtar, , kel], i) => {
      let p = 0;
      for (const w of kel) p += w.includes(" ") ? duz.split(" " + w).length - 1 : kelimeler.filter(x => x.startsWith(w)).length;
      if (p) puan.push([-p, i, anahtar]);
    });
    puan.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return puan.slice(0, enCok).map(x => x[2]);
  }
  const ayYil = iso => `${D().AYLAR[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
  const ayFarki = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + +b.slice(5, 7) - +a.slice(5, 7);
  function ilerletilmisMetin(h, prog, k = new Set()) {
    const a = prog.ay, PA = D().PROG_AY;
    let t = `İç dünyanda: ilerletilmiş Ayın şu an ${a.burc} burcunda; bu, ${PA[a.burc]}.`;
    if (a.ev) t += " " + evk(k, a.ev, `Bu duygusal iklimi en çok ${EVK(a.ev)} konusunda hissediyorsun.`, `Bu duygusal iklimi en çok ${a.ev}. evin konularında hissediyorsun.`);
    if ((prog.ay_gecisleri || []).length) { const g = prog.ay_gecisleri[0]; t += ` ${ayYil(g.tarih)} civarında ${g.burc} burcuna geçiyor; o zaman ${PA[g.burc]} başlıyor.`; }
    const gs = prog.gunes, simdi = prog.tarih;
    if (gs.onceki_gecis && ayFarki(gs.onceki_gecis, simdi) <= 36) {
      const yon = sec(k, [["isik:" + gs.burc, BURC(gs.burc).isik], ["ihtiyac:" + gs.burc, BURC(gs.burc).ihtiyac]]);
      t += ` İlerletilmiş Güneşin ${gs.onceki_gecis.slice(0, 4)} yılında ${gs.burc} burcuna geçti` + (yon ? `; hayatındaki öncelikler artık ${yon} yönüne kayıyor.` : "; hayatında yeni bir sayfa açıldı.");
    } else if (gs.sonraki_gecis && ayFarki(simdi, gs.sonraki_gecis) <= 36) {
      const sb = gs.sonraki_burc, yon = sec(k, [["isik:" + sb, BURC(sb).isik], ["ihtiyac:" + sb, BURC(sb).ihtiyac]]);
      t += ` ${ayYil(gs.sonraki_gecis)} civarında ilerletilmiş Güneşin ${sb} burcuna geçecek` + (yon ? `; bu, hayatında ${yon} yönünde yeni bir dönemin başlangıcı.` : "; bu, hayatında yeni bir sayfanın başlangıcı.");
    }
    if (h.saat_bilinmiyor) t += " (Doğum saatin bilinmediği için bu tarihler birkaç ay kayabilir.)";
    return t;
  }

  // ---- Lilith (ortalama Kara Ay) ve haritanın imzaları — derin.py ile aynı ----
  const jdDogum = h => Date.parse(h.yerel_zaman) / 86400000 + 2440587.5;
  function lilith(h) {
    const T = (jdDogum(h) - 2451545.0) / 36525.0;
    const p = 83.3532465 + 4069.0137287 * T - 0.0103200 * T * T - T ** 3 / 80053 + T ** 4 / 18999000;
    const lon = Math.round((((p + 180.0) % 360.0) + 360) % 360 * 1e4) / 1e4, bi = Math.floor(lon / 30) % 12;
    let ev = null;
    if (h.evler) { const c = h.evler.map(e => e.boylam); ev = 12;
      for (let i = 0; i < 12; i++) { const a = c[i], b = c[(i + 1) % 12]; if ((((lon - a) % 360) + 360) % 360 < (((b - a) % 360) + 360) % 360) { ev = i + 1; break; } } }
    return { boylam: lon, burc: D().BURCLAR[bi], ev };
  }
  const GEZ10 = ["gunes", "ay", "merkur", "venus", "mars", "jupiter", "saturn", "uranus", "neptun", "pluton"];
  function baskinGezegen(h) {
    const asc = _n(h, "yukselen"), yon = asc ? BURC(asc.burc).yonetici : null, puan = [];
    GEZ10.forEach((k, i) => {
      const n = _n(h, k), ad = GEZ_AD(k); let p = 0;
      if ([1, 4, 7, 10].includes(n.ev)) p += 3;
      if (["evinde", "yucelim"].includes(onur(k, n.burc))) p += 2;
      if (k === yon) p += 3;
      for (const a of (h.acilar || [])) if (a.a === ad || a.b === ad) { p += 1; const d = a.a === ad ? a.b : a.a;
        if (a.aci === "Kavuşum" && ["Güneş", "Ay", "Yükselen", "Tepe Noktası (MC)"].includes(d)) p += 2; }
      puan.push([-p, i, k]);
    });
    puan.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return [puan[0][2], -puan[0][0]];
  }
  function karsilikli(h) {
    const out = [], GY = D().GELENEKSEL_YON;
    GEZ10.forEach((a, i) => GEZ10.slice(i + 1).forEach(b => {
      const na = _n(h, a), nb = _n(h, b);
      const ya = [BURC(na.burc).yonetici, GY[na.burc]], yb = [BURC(nb.burc).yonetici, GY[nb.burc]];
      if (ya.includes(b) && yb.includes(a)) out.push([a, b]);
    }));
    return out;
  }
  function imzalar(h) {
    const GZ = D().GZ, paras = [], asc = _n(h, "yukselen"), yon = asc ? BURC(asc.burc).yonetici : null, [b] = baskinGezegen(h);
    paras.push(b === yon
      ? `Haritanın yöneticisi ${GEZ_AD(b)} aynı zamanda en baskın gezegenin; yani ${GZ[b].ilke} hayatının neredeyse her alanına damgasını vuruyor. ${D().BASKIN[b]}`
      : `Haritanın en baskın gezegeni ${GEZ_AD(b)}: ${GZ[b].ilke} hayatının neredeyse her alanına damgasını vuruyor. ${D().BASKIN[b]}`);
    for (const [a, c] of karsilikli(h).slice(0, 2))
      paras.push(`${GEZ_AD(a)} ile ${GEZ_AD(c)} karşılıklı ağırlamada, yani biri diğerinin burcunda duruyor. Bu, ${GZ[a].kisa} ile ${GZ[c].kisa} arasında gizli bir iş birliği demek: biri zorlandığında diğeri hemen yardıma koşar.`);
    const L = lilith(h);
    let t = `Bir de Kara Ay Lilith var: haritanda bastırılmış gücünü ve kimseye boyun eğmeyen tarafını anlatır. Seninki ${BURC(L.burc).loc}`;
    if (L.ev) t += ` ve ${L.ev}. evde`;
    t += `; yani içinde ${D().LILITH[L.burc]} isteyen vahşi ve özgür bir yan var. Bu tarafını bastırdığında huzursuzlanır, sahiplendiğinde güçlenirsin.`;
    paras.push(t);
    return paras;
  }

  function finalYorum(h, notlar = "", prog = null) {
    const GZ = D().GZ, gun = _n(h, "gunes"), ay = _n(h, "ay"), asc = _n(h, "yukselen");
    const kullanilan = new Set(), bolum = [], konular = konuBul(notlar);

    const bg = BURC(gun.burc), ba = BURC(ay.burc);
    let t = `Sen özünde ${bg.sifat} birisin; ${bg.isik} seni en çok parlatan şey.`;
    if (element(gun.burc) === element(ay.burc)) t += ` Duygu dünyan da aynı dili konuşuyor: Ayın ${ay.burc} burcunda, yani güvende hissetmek için ${ba.ihtiyac} istiyorsun.`;
    else t += ` Duygu dünyan ise başka bir ritimde çalışıyor: Ayın ${ay.burc} burcunda, yani güvende hissetmek için ${ba.ihtiyac} istiyorsun.`
      + " Kafanla kalbin her zaman aynı hızda gitmeyebilir; ikisini de dinlediğinde en doğru kararları verirsin.";
    if (h.ay_aralik && h.ay_aralik.burc_degisiyor) t += " (Doğum saatin bilinmediği için Ay burcun kesin değil.)";
    for (const x of ["gunes", "ay", "sifat:" + gun.burc, "isik:" + gun.burc, "ihtiyac:" + ay.burc]) kullanilan.add(x);
    if (asc) {
      const bs = BURC(asc.burc);
      t += " " + (sec(kullanilan, [["sifat:" + asc.burc, `İnsanlar seni ilk tanıdığında ise ${bs.sifat} biriyle karşılaştıklarını düşünür.`]])
        || "İnsanlar da seni ilk tanıdığında tam olarak böyle görür; içinle dışın aynı.");
      const r = bs.yonetici, rn = _n(h, r);
      if (rn && rn.ev) { t += ` Haritanın yöneticisi ${GEZ_AD(r)} ${rn.ev}. evde; bu da hayatının ana sahnesinin ${EVK(rn.ev)} olduğunu gösteriyor.`; kullanilan.add("evk:" + rn.ev); kullanilan.add("ev:" + r); }
      kullanilan.add("yukselen");
    }
    bolum.push(["Kısaca sen", [t]]);

    const el = h.elementler, ES = D().ELEMENT_SIRA, EG = D().ELEMENT_GUNLUK;
    const mx = Math.max(...Object.values(el));
    const baskin = ES.filter(e => el[e] === mx), eksik = ES.filter(e => (el[e] || 0) <= 1);
    if (baskin.length === 1) t = `Haritanda en çok ${baskin[0]} var: ${EG[baskin[0]]} senin yakıtın.`;
    else if (baskin.length === 2) t = `Haritanda ${baskin[0]} ve ${baskin[1]} öne çıkıyor. Bir yanda ${EG[baskin[0]]}, öbür yanda ${EG[baskin[1]]} var; ikisi birlikte senin yakıtın.`;
    else t = `Haritanda ${_ve(baskin)} dengeli biçimde öne çıkıyor; ` + baskin.map(e => EG[e]).join("; ") + " sende bir arada.";
    for (const e of eksik) t += ` Buna karşılık ${e} az; bu yüzden ${D().ELEMENT_EKSIK_GUNLUK[e]}.`;
    let paras = [t];
    const gez = h.noktalar.filter(n => n.anahtar in V().GEZ_AD);
    const burcSay = new Map();
    for (const n of gez) { if (!burcSay.has(n.burc)) burcSay.set(n.burc, []); burcSay.get(n.burc).push(n.ad); }
    const enIyi = (m, anahtar) => { let best = null; for (const x of m) { if (!best || anahtar(x) > anahtar(best)) best = x; } return best; };
    const B_ = D().BURCLAR;
    const stB = enIyi([...burcSay.entries()], x => x[1].length * 100 - B_.indexOf(x[0]));
    t = "";
    if (stB[1].length >= 3) { t = `${_ve(stB[1])} ${stB[0]} burcunda toplanmış; bu yüzden hayatın pek çok alanında ${D().BURC_PRATIK[stB[0]]}.`; kullanilan.add("pratik:" + stB[0]); }
    if (h.evler) {
      const evSay = new Map();
      for (const n of gez) if (n.ev) { if (!evSay.has(n.ev)) evSay.set(n.ev, []); evSay.get(n.ev).push(n.ad); }
      const stE = evSay.size ? enIyi([...evSay.entries()], x => x[1].length * 100 - x[0]) : null;
      if (stE && stE[1].length >= 3) {
        t += (t ? " " : "") + evk(kullanilan, stE[0], `Gezegenlerinden ${stE[1].length} tanesi (${_ve(stE[1])}) ${stE[0]}. evde: ${EVK(stE[0])} hayatında olağanüstü büyük yer tutuyor.`,
          `Gezegenlerinden ${stE[1].length} tanesi (${_ve(stE[1])}) de ${stE[0]}. evde; bu alan hayatında gerçekten olağanüstü büyük yer tutuyor.`);
        kullanilan.add("evyogun:" + stE[0]);
      }
      const ust = gez.filter(n => n.ev && n.ev >= 7).length;
      t += (t ? " " : "") + (ust >= 6 ? "Gezegenlerinin çoğu haritanın üst yarısında; enerjinin büyük kısmı dışarıya, insanlara ve hedeflerine akıyor."
        : ust <= 4 ? "Gezegenlerinin çoğu haritanın alt yarısında; iç dünyan, ailen ve kendi temellerin hayatında çok merkezi."
        : "Gezegenlerin haritaya dengeli dağılmış; hem iç dünyana hem dış hedeflerine enerji ayırabiliyorsun.");
    }
    if (t) paras.push(t);
    bolum.push(["Haritanın ana teması", paras]);

    const acilar = (h.acilar || []).filter(kisisel).map((a, i) => [a, i]).sort((x, y) => (-(x[0].puan || 0)) - (-(y[0].puan || 0)) || x[1] - y[1]).map(x => x[0]);
    const uyum = [], acilar_ = new Set();
    for (const a of acilar) {
      if (a.tur !== "uyumlu" || uyum.length >= 2) continue;
      const ka = sirala(a)[0];
      if (ka === "yukselen" || ka === "mc") { if (acilar_.has(ka)) continue; acilar_.add(ka); }
      uyum.push(a);
    }
    paras = [];
    if (uyum.length) {
      const parcalar = uyum.map(a => { const [ka, kb] = sirala(a); kullanilan.add(`aci:${ka}|${kb}`);
        return `${GZ[ka].ad} ile ${GZ[kb].ad} arasındaki ${a.aci.toLocaleLowerCase("tr")} sayesinde: ${gucCumlesi(ka, kb)}`; });
      paras.push("En büyük kozların şunlar. " + parcalar.map(_cap).join(" "));
    }
    const guclu = [];
    for (const k of ["gunes", "ay", "merkur", "venus", "mars", "jupiter", "saturn"]) {
      const n = _n(h, k), o = n ? onur(k, n.burc) : null;
      if (o === "evinde" || o === "yucelim") guclu.push(`${GEZ_AD(k)} ${BURC(n.burc).loc} çok rahat; ${GZ[k].kisa} konusunda doğal bir güç taşıyorsun.`);
    }
    if (guclu.length) paras.push("Ayrıca " + guclu.slice(0, 2).join(" "));
    if (!paras.length) paras.push(`En büyük kozun ${bg.isik}; bunu bilinçli kullandığında kapılar kolay açılır.`);
    bolum.push(["En güçlü yanların", paras]);

    const zor = acilar.filter(a => a.tur === "zor");
    paras = [];
    if (zor.length) {
      const a = zor[0], [ka, kb] = sirala(a);
      kullanilan.add(`aci:${ka}|${kb}`); kullanilan.add("oneri:" + kb);
      paras.push(`Haritandaki en belirgin gerilim ${GZ[ka].ad} ile ${GZ[kb].ad} arasında (${a.aci.toLocaleLowerCase("tr")}). ` + aciGunluk(ka, kb, a));
      if (zor.length > 1) {
        const b = zor[1], [kc, kd] = sirala(b);
        kullanilan.add(`aci:${kc}|${kd}`);
        paras.push(`Bir de ${GZ[kc].ad} ile ${GZ[kd].ad} arasında bir ${b.aci.toLocaleLowerCase("tr")} var: `
          + `${GZ[kc].kisa} ile ${GZ[kd].kisa} her zaman aynı fikirde değil. Bunu bir kusur değil, seni olgunlaştıran bir egzersiz olarak gör.`);
      }
    } else paras.push("Haritanda sert gerilimler az. Bu rahatlık güzel ama bazen seni konfor alanında tutabilir; "
      + "kendine bilerek küçük meydan okumalar seçmek seni çok büyütür.");
    bolum.push(["Seni en çok büyüten konu", paras]);
    bolum.push(["Seni özel yapan detaylar", imzalar(h)]);

    paras = [];
    const ven = _n(h, "venus");
    const vb = ven.burc;
    t = "Aşk ve ilişkiler: " + sec(kullanilan, [["ihtiyac:" + vb, `Aşkta ${BURC(vb).ihtiyac} ararsın.`], ["yaklasim:" + vb, `Aşkta ${BURC(vb).yaklasim} bir tavrın var.`]]);
    if (ven.ev) t += " " + evk(kullanilan, ven.ev, `Venüs ${ven.ev}. evde olduğu için ${EVK(ven.ev)} sana sevgi ve keyif getiren alan.`,
      `Venüs de ${ven.ev}. evde; o alan sana aynı zamanda sevgi ve keyif getiriyor.`);
    if (h.evler) {
      const e7 = h.evler[6];
      const cek = sec(kullanilan, [["sifat:" + e7.burc, `Seni ${BURC(e7.burc).sifat} insanlar çeker`], ["isik:" + e7.burc, `Seni ${BURC(e7.burc).isik} taşıyan insanlar çeker`]]);
      const r7 = _n(h, BURC(e7.burc).yonetici);
      if (r7 && r7.ev) { t += (cek ? ` ${cek}; ilişkiler` : " İlişkiler") + ` çoğu zaman hayatına ${NEREDE(r7.ev)} girer.`; kullanilan.add("nerede:" + r7.ev); }
      else if (cek) t += ` ${cek}.`;
      const g7 = e7.gezegenler.filter(g => !g.ad.includes("Düğüm") && g.ad !== "Venüs").map(g => g.ad);
      if (g7.length) t += ` 7. evindeki ${_ve(g7)} ilişkileri hayatının merkezine koyuyor.`;
    }
    let pAsk = t;

    const mc = _n(h, "mc"), BP = D().BURC_PRATIK;
    if (mc && h.evler) {
      const mb = mc.burc;
      t = ("İş ve para: " + sec(kullanilan, [["pratik:" + mb, `İş hayatında ${BP[mb]}.`], ["isik:" + mb, `Kariyer tarafında ${BURC(mb).isik} senin en büyük kozun.`],
        ["sifat:" + mb, `İş hayatında ${BURC(mb).sifat} bir duruşla tanınmak istersin.`]])).trimEnd();
      const r10 = _n(h, BURC(mc.burc).yonetici);
      if (r10 && r10.ev === 10) t += " Kariyerin kendi yolunu çizer; fırsatlar doğrudan iş çevrenden ve emeğinden gelir.";
      else if (r10 && r10.ev) {
        t += " " + (sec(kullanilan, [["nerede:" + r10.ev, `Kariyer fırsatların genelde ${NEREDE(r10.ev)} gelir.`]]) || "Kariyer fırsatların da çoğu zaman aynı yoldan gelir.");
        if (t.includes("Kariyer fırsatların da")) kullanilan.add("ayniyol");
      }
      const e2 = h.evler[1], r2 = _n(h, BURC(e2.burc).yonetici);
      const para = sec(kullanilan, [["pratik:" + e2.burc, `Paraya gelince ${BP[e2.burc]}.`]]);
      if (para) t += " " + para;
      if (r2 && r2.ev && r2.ev !== 2) t += " " + (sec(kullanilan, [["nerede:" + r2.ev, `Para çoğu zaman ${NEREDE(r2.ev)} gelir.`]]) || (kullanilan.has("ayniyol") ? "Para için de durum aynı." : "Para da çoğu zaman aynı yoldan gelir."));
    } else {
      const mr = _n(h, "mars");
      t = "İş ve para: Doğum saatin bilinmediği için kariyer ve para evlerine bakamıyoruz.";
      t += " " + (sec(kullanilan, [["yaklasim:" + mr.burc, `Yine de işte enerjini ${BURC(mr.burc).yaklasim} bir tarzla kullanırsın.`]])
        || "Yine de emeğinin karşılığını en çok kendi tarzına uygun işlerde alırsın.");
    }
    const sat = _n(h, "saturn");
    if (!sat.ev) { const s_ = sec(kullanilan, [["isik:" + sat.burc, `Satürn ${BURC(sat.burc).loc}: uzun vadede ${BURC(sat.burc).isik} konusunda ustalaşırsın.`]]); if (s_) t += " " + s_; }
    if (sat.ev) { t += " " + evk(kullanilan, sat.ev, `Satürn ${sat.ev}. evde: ${EVK(sat.ev)} konusunda işler geç ama sağlam oturur; sabır burada en büyük kozun.`,
      `Satürn de ${sat.ev}. evde; o alanda işler geç ama sağlam oturur, sabır burada en büyük kozun.`); kullanilan.add("oneri:saturn"); }
    let pIs = t;

    t = "Ev ve iç denge:";
    if (ay.ev) t += " " + evk(kullanilan, ay.ev, `Duygusal dengen en çok ${EVK(ay.ev)} konusuna bağlı; bu alan yolunda gidince içine huzur gelir, gitmeyince ruh hâlin hemen etkilenir.`,
      `Duygusal dengen de ${ay.ev}. evin konularına bağlı; o alan yolunda gidince içine huzur gelir, gitmeyince ruh hâlin hemen etkilenir.`);
    if (h.evler) t += ` Sana iyi gelen ortam ${D().EV_ORTAMI[element(h.evler[3].burc)]}.`;
    let pEv = t !== "Ev ve iç denge:" ? t : "";
    const EVE = () => V().EVY.EV_ELEMENT, evEl = no => EVE()[String(no)][element(h.evler[no - 1].burc)];
    if (konular.length && h.evler) {
      if (konular.includes("ask")) pAsk += " " + evEl(7);
      if (konular.includes("is")) pIs += " " + evEl(10);
      if (konular.includes("para")) pIs += " " + evEl(2);
      if (konular.includes("aile")) pEv = (pEv || "Ev ve iç denge:") + " " + evEl(4);
    }
    let sira = [["ask", pAsk], ["is", pIs], ["ev", pEv]];
    for (const k_ of konular) {
      if (D().KONU_EK[k_] && h.evler) {
        const [no, baslik] = D().KONU_EK[k_];
        let tt = `${baslik}: ` + evEl(no);
        const r_ = _n(h, BURC(h.evler[no - 1].burc).yonetici);
        if (r_ && r_.ev && r_.ev !== no) tt += " " + sec(kullanilan, [["nerede:" + r_.ev, `Bu alandaki fırsatlar çoğu zaman ${NEREDE(r_.ev)} gelir.`]]);
        sira.push([k_, tt.trimEnd()]);
      }
    }
    const once = [];
    for (const k_ of konular) { const hd = D().KONU_PARAGRAF[k_]; if (!once.includes(hd)) once.push(hd); }
    sira = [...once.flatMap(o => sira.filter(x => x[0] === o)), ...sira.filter(x => !once.includes(x[0]))];
    paras = sira.map(x => x[1]).filter(Boolean);
    if (konular.length) {
      const adlar = Object.fromEntries(D().KONULAR.map(([a, b]) => [a, b]));
      paras.unshift(`Görüşmemizde en çok ${_ve(konular.map(k_ => adlar[k_]))} üzerine konuştuk; o yüzden önce oradan başlayalım.`);
    }
    bolum.push(["Gündelik hayatında", paras]);

    const kd = _n(h, "kdugum"), gd = _n(h, "gdugum");
    t = sec(kullanilan, [["isik:" + gd.burc, `Sana tanıdık ve kolay gelen taraf ${BURC(gd.burc).isik}.`], ["pratik:" + gd.burc, `Sana tanıdık gelen yol şu: ${D().BURC_PRATIK[gd.burc]}.`]]);
    t += (t ? " " : "") + (sec(kullanilan, [["isik:" + kd.burc, `Ama hayat seni ${BURC(kd.burc).isik} yönünde büyümeye davet ediyor.`],
      ["ihtiyac:" + kd.burc, `Ama hayat seni ${BURC(kd.burc).ihtiyac} yönünde büyümeye davet ediyor.`]]) || "Ama hayat seni bildiğin yolun biraz dışına çıkmaya davet ediyor.");
    if (kd.ev) t += " " + evk(kullanilan, kd.ev, `Özellikle ${EVK(kd.ev)} konusunda cesaret ettikçe hayatın daha kolay akmaya başlar.`,
      `Özellikle ${kd.ev}. evin konularında cesaret ettikçe hayatın daha kolay akmaya başlar.`);
    bolum.push(["Hayatın sana çağrısı", [t]]);

    const donem = prog ? [ilerletilmisMetin(h, prog, kullanilan)] : [];
    const tr = [], gorulen = new Set();
    for (const x of (h.transitler || [])) if (x.transit && !gorulen.has(`${x.transit}|${x.tur}`) && tr.length < 3) { gorulen.add(`${x.transit}|${x.tur}`); tr.push(x); }
    if (tr.length) {
      const parcalar = [], hedefler = new Set();
      for (const x of tr) {
        const sab = V().TRANSIT_TON[`${x.transit}|${x.tur}`] || "";
        const s = hedefler.has(x.hedef) ? sab.replace("{t} alanında", "yine aynı alanda") : sab.replace("{t}", V().HEDEF_TEMA[x.hedef] || "ilgili");
        hedefler.add(x.hedef);
        if (s) parcalar.push(`✦ ${x.donem} · ${s}`);
      }
      if (parcalar.length) donem.push("Önümüzdeki aylarda öne çıkan dönemler şöyle:", ...parcalar);
    }
    if (donem.length) bolum.push(["Önümüzdeki dönem", donem]);

    let oneriler = [...konular.slice(0, 1).map(k_ => D().KONU_ONERI[k_]), ...eksik.map(e => D().ELEMENT_ONERI[e])];
    if (kd.ev) oneriler.push("hayatın sana çağrısına kulak verip her ay konfor alanından küçük bir adım dışarı çıkmak");
    for (const k of ["saturn", "neptun", "pluton", "mars"]) {
      if (!kullanilan.has("oneri:" + k)) { const n = _n(h, k); if (n && n.ev) { oneriler.push(GZ[k].oneri); break; } }
    }
    oneriler = [...new Set(oneriler)].slice(0, 3);
    const siraAd = ["birincisi", "ikincisi", "üçüncüsü"];
    t = oneriler.length ? "Sana " + { 1: "bir", 2: "iki", 3: "üç" }[oneriler.length] + " küçük önerim var: "
      + oneriler.map((o, i) => `${siraAd[i]}, ${o}`).join("; ") + "." : "";
    t += (t ? " " : "") + "Unutma, harita bir kader değil, bir yol haritası; yolu yürüyen de, yönü seçen de sensin.";
    bolum.push(["Toparlarsak", [t]]);

    return bolum.map(([b, p]) => "## " + b + "\n\n" + p.join("\n\n")).join("\n\n");
  }

  function finalSayfalar(metin, butce = 1900) {
    const bolumler = []; let cur = null;
    for (let p of (metin || "").split("\n\n")) {
      p = p.trim();
      if (!p) continue;
      if (p.startsWith("## ")) { cur = { baslik: p.slice(3).trim(), paragraflar: [] }; bolumler.push(cur); }
      else { if (!cur) { cur = { baslik: "", paragraflar: [] }; bolumler.push(cur); } cur.paragraflar.push(p); }
    }
    const sayfalar = []; let sayfa = [], dolu = 0;
    for (const b of bolumler) {
      (b.paragraflar.length ? b.paragraflar : [""]).forEach((p, i) => {
        const ek = p.length + (i === 0 && b.baslik ? 120 : 0);
        if (sayfa.length && dolu + ek > butce) { sayfalar.push(sayfa); sayfa = []; dolu = 0; }
        if (!sayfa.length || sayfa[sayfa.length - 1]._id !== b) sayfa.push({ _id: b, baslik: i === 0 ? b.baslik : b.baslik + " (devam)", paragraflar: [] });
        sayfa[sayfa.length - 1].paragraflar.push(p);
        dolu += ek;
      });
    }
    if (sayfa.length) sayfalar.push(sayfa);
    return sayfalar.map(s => s.map(x => ({ baslik: x.baslik, paragraflar: x.paragraflar })));
  }

  G.Derin = { lilith, baskinGezegen, karsilikli, imzalar, konuBul, ilerletilmisMetin, ayYil, aciYorumu, aciYorumlari, finalYorum, finalSayfalar, onur, element, sirala };
})(typeof window !== "undefined" ? window : globalThis);
