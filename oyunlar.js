// Sitedeki oyunlar. Yeni oyun eklemek için: dosyalarını oyunlar/<id>/ içine koy, resimlerini kapak/ içine at, buraya bir kayıt ekle.
// En üstteki oyun ana sayfanın büyük görselinde durur. İki oyundan sonra raf, dört oyundan sonra arama ve türler kendiliğinden çıkar.
const OYUNLAR = [
  {
    id: 'son-fener',
    ad: 'Son Fener',
    kisa: 'Fırtınalı bir gece, terk edilmiş bir deniz feneri ve üç kere çalan bir kapı.',
    aciklama: 'Dedenin ölümünden dokuz gün sonra Karadeniz kıyısındaki fenere dönüyorsun. Elektrik yok, telsizden kırk üç yıl önce batmış bir geminin sesi geliyor. Işığı yak, geceyi atlat. Üç farklı sonu var.',
    kategori: ['Korku', 'Hikâyeli', '3D'],
    eklendi: '2026-12-23',
    afis: 'kapak/son-fener-afis.webp',
    afisDik: 'kapak/son-fener-dik.webp',
    kapak: ['kapak/son-fener-kapi.webp', 'kapak/son-fener-tunel.webp', 'kapak/son-fener-ev.webp', 'kapak/son-fener-kule.webp'],
    cihaz: 'Bilgisayar ve telefon',
    kontrol: [['W A S D', 'Yürü'], ['Fare', 'Etrafa bak'], ['E', 'Kullan, al'], ['Q', 'Geri çekil, kapat'], ['F', 'El feneri'], ['Shift', 'Koş']],
    uyari: 'Korku oyunu: karanlık sahneler ve ani sesler var. Küçüklere göre değil.',
    not: 'İlk açılışta yaklaşık 56 MB indirir. Kulaklıkla oynamak en iyisi.',
  },
];
const TR = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
