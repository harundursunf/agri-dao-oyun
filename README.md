# Ağrı — sürüş oyunu (agri-dao-oyun)

Ağrı'nın ilçelerinde, gerçek yol ve yükselti verisiyle, her şeyi kodla çizilen bir sürüş oyunu. Önce Doğubayazıt
(İshak Paşa Sarayı çevresi), sonra diğer ilçeler. Önce web, sonra Android ve iOS.

## Şu an: hızlı örnek (`ornek/`)

```
npm run ornek          # http://localhost:8080/   (bağımlılık yok)
npm run ornek:dene     # Node'da duman testi
```

- `?stil=<kod>` üslup (canlıda 1–6 tuşları): lowpoly, pastel, cizgi, minyatur, gercek, aksam. Arayüz: `ornek/stiller/README.md`
- `?foto&stil=<kod>&gorus=saray|yol|sokak` arayüzsüz sabit kare
- Üslup görüntüleri GitHub'da çekilir: `node araclar/uzak.mjs "npm run goruntu:kur && npm run goruntu"` → `ciktilar/uzak/<koşu>/stiller/index.html`

## Veri ve lisanslar

- Yollar, dereler, saray: © OpenStreetMap katkıda bulunanları (ODbL 1.0)
- Bina tabanları: Microsoft Global ML Building Footprints (ODbL 1.0)
- Yükselti: Copernicus GLO-30 © DLR e.V. 2010–2014, © Airbus Defence and Space GmbH 2014–2018, AB ve ESA tarafından Copernicus kapsamında sağlanmıştır
- three.js (MIT): `ornek/lib/`
