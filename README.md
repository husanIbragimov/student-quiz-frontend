# Student Quiz: frontend

Telegram Mini App: React, TypeScript, Vite. Backend: `../student_quiz`.

Faqat Docker kerak.

```bash
make up                    # http://localhost:3000/dashbot/
make site                  # domen uchun: yig'ilgan, siqilgan versiya
make lint
make build
make install p=mathlive    # kutubxona qo'shish
```

Hamma sahifalar `/dashbot/` bilan boshlanadi. Production imagesi (`Dockerfile`) backenddagi `make prod-up` orqali yig'iladi.

`/api` va `/media` so'rovlari `localhost:8000` dagi backendga uzatiladi.
