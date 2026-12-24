# Oyun Sandığı

Tarayıcıda oynanan ücretsiz oyunların sitesi. Derleme adımı yok, dosyalar olduğu gibi yayınlanır.

## Yeni oyun eklemek

1. Oyunun dosyalarını `oyunlar/<oyun-adi>/` klasörüne koy (içinde `index.html` olmalı).
2. Resimlerini `kapak/` klasörüne koy (webp): bir büyük afiş (1920x1080), bir dik afiş (800x1080) ve 1-4 kare (1280x720).
3. `oyunlar.js` dosyasında listeye bir kayıt ekle. İlk dört oyun ana sayfanın üstündeki büyük alanda döner; türler, arama ve oyun sayfası kendiliğinden güncellenir.

## Bilgisayarda denemek

```bash
python3 -m http.server 8000
```

Sonra `http://localhost:8000` adresini aç.
