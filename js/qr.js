/* Küçük QR kod üreticisi (bayt modu, M hata düzeltme seviyesi, sürüm 1–15; ~400 karaktere kadar link).
   Rapordaki "yaşayan sayfa" kodu için. Dış kütüphane kullanmaz; Mac'teki segno çıktısıyla birebir test edildi. */
(function (G) {
  "use strict";
  const ECC_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24];
  const BLOK_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10];
  const hamModul = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
  const veriKod = v => Math.floor(hamModul(v) / 8) - ECC_M[v] * BLOK_M[v];
  function carp(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 0xff; }
  function bolen(d) {
    const r = new Array(d).fill(0); r[d - 1] = 1; let kok = 1;
    for (let i = 0; i < d; i++) { for (let j = 0; j < d; j++) { r[j] = carp(r[j], kok); if (j + 1 < d) r[j] ^= r[j + 1]; } kok = carp(kok, 2); }
    return r;
  }
  function kalan(veri, b) {
    const r = b.map(() => 0);
    for (const x of veri) { const f = x ^ r.shift(); r.push(0); b.forEach((c, i) => r[i] ^= carp(c, f)); }
    return r;
  }
  function hizalama(v, boy) {
    if (v === 1) return [];
    const n = Math.floor(v / 7) + 2, adim = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, r = [6];
    for (let p = boy - 7; r.length < n; p -= adim) r.splice(1, 0, p);
    return r;
  }
  const MASKE = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
    (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => (((x + y) % 2) + (x * y) % 3) % 2 === 0];

  function uret(metin, zorunluMaske = -1) {
    const bayt = [...new TextEncoder().encode(metin)];
    let v = 1;
    for (; v <= 15; v++) if (4 + (v < 10 ? 8 : 16) + bayt.length * 8 <= veriKod(v) * 8) break;
    if (v > 15) throw new Error("QR için metin çok uzun");
    const kap = veriKod(v) * 8, bit = [], ekle = (val, n) => { for (let i = n - 1; i >= 0; i--) bit.push((val >>> i) & 1); };
    ekle(4, 4); ekle(bayt.length, v < 10 ? 8 : 16); bayt.forEach(b => ekle(b, 8));
    ekle(0, Math.min(4, kap - bit.length)); ekle(0, (8 - bit.length % 8) % 8);
    for (let p = 0xec; bit.length < kap; p ^= 0xec ^ 0x11) ekle(p, 8);
    const veri = []; for (let i = 0; i < bit.length; i += 8) veri.push(parseInt(bit.slice(i, i + 8).join(""), 2));
    // hata düzeltme ve araya serpiştirme
    const nb = BLOK_M[v], ecc = ECC_M[v], ham = Math.floor(hamModul(v) / 8), kisaSay = nb - ham % nb, kisaUz = Math.floor(ham / nb), bl = [], b = bolen(ecc);
    for (let i = 0, k = 0; i < nb; i++) {
      const d = veri.slice(k, k + kisaUz - ecc + (i < kisaSay ? 0 : 1)); k += d.length;
      const e = kalan(d, b); if (i < kisaSay) d.push(0); bl.push(d.concat(e));
    }
    const son = [];
    for (let i = 0; i < bl[0].length; i++) bl.forEach((x, j) => { if (i !== kisaUz - ecc || j >= kisaSay) son.push(x[i]); });
    // matris
    const boy = v * 4 + 17, M = Array.from({ length: boy }, () => new Array(boy).fill(false)), F = Array.from({ length: boy }, () => new Array(boy).fill(false));
    const koy = (x, y, d) => { M[y][x] = d; F[y][x] = true; };
    for (let i = 0; i < boy; i++) { koy(6, i, i % 2 === 0); koy(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [boy - 4, 3], [3, boy - 4]])
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < boy && y >= 0 && y < boy) koy(x, y, d !== 2 && d !== 4);
      }
    const al = hizalama(v, boy), n = al.length;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) koy(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    const bicim = mask => {
      const d = (0 << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const bits = ((d << 10) | r) ^ 0x5412, g = i => ((bits >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) koy(8, i, g(i));
      koy(8, 7, g(6)); koy(8, 8, g(7)); koy(7, 8, g(8));
      for (let i = 9; i < 15; i++) koy(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) koy(boy - 1 - i, 8, g(i));
      for (let i = 8; i < 15; i++) koy(8, boy - 15 + i, g(i));
      koy(8, boy - 8, true);
    };
    bicim(0);
    if (v >= 7) {
      let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const bits = (v << 12) | r;
      for (let i = 0; i < 18; i++) { const d = ((bits >>> i) & 1) === 1, a = boy - 11 + (i % 3), c = Math.floor(i / 3); koy(a, c, d); koy(c, a, d); }
    }
    let i = 0;
    for (let sag = boy - 1; sag >= 1; sag -= 2) {
      if (sag === 6) sag = 5;
      for (let dik = 0; dik < boy; dik++) for (let j = 0; j < 2; j++) {
        const x = sag - j, yukari = ((sag + 1) & 2) === 0, y = yukari ? boy - 1 - dik : dik;
        if (!F[y][x] && i < son.length * 8) { M[y][x] = ((son[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
      }
    }
    const uygula = m => { for (let y = 0; y < boy; y++) for (let x = 0; x < boy; x++) if (!F[y][x] && MASKE[m](x, y)) M[y][x] = !M[y][x]; };
    let enIyi = zorunluMaske;
    if (enIyi < 0) {
      let enAz = Infinity;
      for (let m = 0; m < 8; m++) { uygula(m); bicim(m); const c = ceza(M, boy); if (c < enAz) { enAz = c; enIyi = m; } uygula(m); }
    }
    uygula(enIyi); bicim(enIyi);
    return { surum: v, boy, maske: enIyi, matris: M };
  }
  function ceza(M, boy) {
    let c = 0;
    for (let t = 0; t < 2; t++) for (let a = 0; a < boy; a++) {
      let say = 0, once = null, dizi = "";
      for (let b = 0; b < boy; b++) {
        const d = t ? M[b][a] : M[a][b]; dizi += d ? "1" : "0";
        if (d === once) { say++; if (say === 5) c += 3; else if (say > 5) c++; } else { once = d; say = 1; }
      }
      c += 40 * ((dizi.match(/(?=10111010000|00001011101)/g) || []).length);
    }
    for (let y = 0; y < boy - 1; y++) for (let x = 0; x < boy - 1; x++) { const d = M[y][x]; if (d === M[y][x + 1] && d === M[y + 1][x] && d === M[y + 1][x + 1]) c += 3; }
    let koyu = 0; M.forEach(r => r.forEach(d => koyu += d ? 1 : 0));
    return c + Math.floor(Math.abs(koyu * 20 - boy * boy * 10) / (boy * boy)) * 10;
  }
  function svg(metin, { boyut = 160, renk = "#1a1630", zemin = "#ffffff", kenar = 4 } = {}) {
    const q = uret(metin), n = q.boy + kenar * 2; let yol = "";
    q.matris.forEach((r, y) => r.forEach((d, x) => { if (d) yol += `M${x + kenar} ${y + kenar}h1v1h-1z`; }));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${boyut}" height="${boyut}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="${zemin}"/><path d="${yol}" fill="${renk}"/></svg>`;
  }
  G.QR = { uret, svg };
})(typeof window !== "undefined" ? window : globalThis);
