# Student Quiz: frontend

Telegram Mini App: React, TypeScript, Vite. Backend: `../student_quiz`.

Faqat Docker kerak.

```bash
make up                    # http://localhost:3000/dashbot/, kod o'zgarsa o'zi yangilanadi
make site                  # domen uchun: yig'ilgan, siqilgan versiya (har o'zgarishdan keyin qayta)
make test
make lint
make build
make install p=mathlive    # kutubxona qo'shish
```

Ilova faqat Telegram ichida ochiladi: oddiy brauzerda "Telegramda oching" yozuvi chiqadi. `/api` va `/media` so'rovlari `localhost:8000` dagi backendga uzatiladi. Production imagesi (`Dockerfile`) backenddagi `make prod-up` orqali yig'iladi.

## Tuzilma

```
src/
├── App.tsx       kirish va barcha manzillar (hammasi /dashbot/ bilan boshlanadi)
├── api/          serverga so'rovlar, javob turlari
├── telegram/     Telegram bilan ishlash: havola, orqaga tugmasi, ulashish
├── i18n/         uz, ru, en matnlari
├── rich-text/    formulali matn: ko'rsatish, yozish, klaviatura
├── components/   umumiy qismlar
└── pages/        ekranlar
```

- **Matn qo'shish:** uchala `i18n/*.json` fayliga. Kalitlar farq qilsa, test yiqiladi.
- **Formula:** matn ichida `$...$` orasida LaTeX, oddiy dollar `\$`.
- **Klaviatura tugmalari:** `rich-text/keyboards.ts`.
