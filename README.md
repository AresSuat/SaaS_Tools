# Teklif Defteri

Küçük ajanslar ve serbest çalışanlar için Türkçe teklif, fatura ve vade hatırlatma aracı.

## Özellikler

- Müşteri kayıtları
- TRY veya USD teklifler
- Kabul edilen teklifin faturaya dönüşmesi
- Vade ve gecikmiş ödeme hatırlatması
- Özet paneli
- Ajans planı: 29 USD / ay, Stripe Checkout ile aylık abonelik

## Geliştirme

```bash
npm install
env -u DATABASE_URL npm run dev
```

Yerelde veri `.pglite/` içinde tutulur. Yayınlanan uygulamada Postgres kullanılır.
