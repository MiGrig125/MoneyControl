# Источники
Дата обращения: 05.11.2026.

1. Л2 (Сайт).docx – предоставленное преподавателем задание, «Этап 1. Предпроектный анализ».
2. CoinKeeper: https://coinkeeper.me/
3. CoinKeeper, тарифы: https://mo.coinkeeper.me/pricing
4. Wallet, описание: https://support.budgetbakers.com/hc/en-us/articles/12212428113810-What-is-the-Wallet-app
5. Wallet, бюджеты и различия платформ: https://support.budgetbakers.com/hc/en-us/articles/7076953735314-Setup-Budgets
6. Money Manager Realbyte, функции и скриншоты: https://realbyteapps.com/features
7. MDN, LocalStorage и ограничения file://: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
8. MDN, HTML dialog: https://developer.mozilla.org/ru/docs/Web/HTML/Reference/Elements/dialog

Внешние библиотеки, готовые шаблоны, фотографии и шрифты в сайте не используются. SVG-диаграммы и интерфейс разработаны для проекта.

9. ExchangeRate-API, документация открытого сервиса ежедневных курсов: https://www.exchangerate-api.com/docs/free ; источник https://open.er-api.com/v6/latest/USD . В интерфейсе добавлена обязательная ссылка Rates By Exchange Rate API.

## Технические источники релиза — 23.11.2026

- Microsoft, структура SpreadsheetML/OOXML: https://learn.microsoft.com/en-us/office/open-xml/spreadsheet/structure-of-a-spreadsheetml-document . Генератор XLSX не использует сторонние библиотеки.
- MDN, декодирование фото: https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap .
- MDN, canvas: https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/drawImage .
- Playwright: https://playwright.dev/ . Только для разработки и тестирования.
- axe-core: https://github.com/dequelabs/axe-core . Только для проверки доступности, посетителям не загружается.

## Локальная авторизация — 24.11.2026

- [MDN, Web Crypto deriveBits / PBKDF2](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveBits): вывод хеша и требование безопасного контекста.
- [OWASP, хранение паролей](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html): PBKDF2-HMAC-SHA-256 с 600 000 итераций и индивидуальной солью.
