// Telefondaki "canlı" oyunu (uygulama ya da ?canli) yeni sürüme yeniler. Kullanım: node araclar/yenile.mjs
const r = await fetch('http://localhost:8080/api/yenile', { method: 'POST' }).then((y) => y.json()).catch((h) => ({ hata: h.message }));
console.log(r.ok ? `yenileme gönderildi (${r.istemci} bağlı cihaz)` : `gönderilemedi: ${r.hata}`);
