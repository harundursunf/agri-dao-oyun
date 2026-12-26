// Ortam ışığını (PMREM) takılmadan yeniler: gök bir karede çekilir, süzme işi sonraki ~12 kareye bölünür ve sonuç AYNI dokunun
// içine yazılır. Doku değişmediği için malzemeler programlarını yeniden sorgulamaz; süzme işi aynı, yalnız zamana yayılır.
// Kullanım (aynı üreteçle bir kez tam fromScene yapılmış olmalı): const d = ortamDilimKur(T, pmrem);
//   d.basla(sahne, hedef, yakin, uzak) → gök hemen çekilir; sonra karede bir d.adim() (true: iş sürüyor); d.iptal()
// three.js r187 PMREMGenerator'ın iç işlevlerine dayanır: sürüm yükseltilince denetle. Biri yoksa null döner, çağıran tam üretir.
export function ortamDilimKur(T, pmrem) {
  if (!['fromScene', '_applyPMREM', '_renderCube', '_allocateTarget'].every((a) => typeof pmrem[a] === 'function')) return null;
  let sira = null;
  // bir basamağın [bas, son) yüzlerini süzer; pürüzlülük ve sapma hesabı kütüphanenin kendisinden gelir
  function suz(hedef, basamak, bas, son) {
    pmrem._renderCube = (h, lod, malzeme) => {
      if (lod !== basamak) return;
      const r = pmrem._renderer, kutu = pmrem._boxMesh, kameralar = pmrem._cubeCamera.children, n = h.width >> lod;
      const eski = r.getRenderTarget(), yuz = r.getActiveCubeFace(), mip = r.getActiveMipmapLevel(), xr = r.xr.enabled;
      kutu.material = malzeme; h.viewport.set(0, 0, n, n); r.xr.enabled = false;
      for (let y = bas; y < son; y++) { r.setRenderTarget(h, y, lod); r.render(kutu, kameralar[y]); }
      h.viewport.set(0, 0, h.width, h.width); r.xr.enabled = xr; r.setRenderTarget(eski, yuz, mip);
    };
    try { pmrem._applyPMREM(hedef); } finally { delete pmrem._renderCube; }
  }
  return {
    basla(sahne, hedef, yakin = 0.1, uzak = 100) {
      pmrem._allocateTarget = () => hedef; pmrem._applyPMREM = () => {}; // yalnız göğü çek, süzme sonra
      try { pmrem.fromScene(sahne, 0, yakin, uzak); } finally { delete pmrem._allocateTarget; delete pmrem._applyPMREM; }
      sira = [];
      const sonBasamak = hedef.texture.mipmaps.length - 1;
      // iş yükü (örnek sayısı): 1. basamak bütünün üçte ikisi, yüz yüz; öbürleri yarım yarım; en keskin ve en küçükler tek seferde
      for (let b = sonBasamak; b >= 0; b--) {
        const adet = b === 1 ? 1 : b === 0 || b > sonBasamak - 2 ? 6 : 3;
        for (let y = 0; y < 6; y += adet) sira.push(() => suz(hedef, b, y, y + adet));
      }
    },
    adim() { if (!sira) return false; sira.shift()(); if (!sira.length) sira = null; return !!sira; },
    iptal() { sira = null; },
  };
}
