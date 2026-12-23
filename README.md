# Oyun Sandığı

Tarayıcıda oynanan ücretsiz oyunların sitesi. Derleme adımı yok, dosyalar olduğu gibi yayınlanır.

## Yeni oyun eklemek

1. Oyunun dosyalarını `oyunlar/<oyun-adi>/` klasörüne koy (içinde `index.html` olmalı).
2. Kapak resmini `kapak/` klasörüne koy (16:9, webp).
3. `oyunlar.js` dosyasında listenin en üstüne bir kayıt ekle.

## Bilgisayarda denemek

```bash
python3 -m http.server 8000
```

Sonra `http://localhost:8000` adresini aç.
