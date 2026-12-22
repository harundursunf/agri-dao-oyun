// Yalnız deneme dalı: gerçek harita çizimi bu dalda yok, ekran boş zemin gösterir.
export const TEMALAR = new Proxy({}, { get: () => new Proxy({}, { get: () => '#dfe8c8' }) });
export const yolRenk = () => '#ffffff', yolGen = () => 1, kentCiz = () => {}, mahalleCiz = () => {}, mahalleBul = () => null;
