# Palama Frontend

React 18 + Vite + Tailwind CSS фронтенд системи обліку результатів стрільби ЗСУ.

## Стек

| Компонент | Технологія |
|---|---|
| UI-фреймворк | React 18 |
| Збирач | Vite |
| Стилі | Tailwind CSS |
| HTTP-клієнт | Axios |
| Графіки | Recharts |
| Мова | TypeScript |

## Вимоги

- Node.js 20+
- Docker 24+ — для збірки production-образу

## Локальна розробка

```bash
cp .env.example .env

npm install
npm run dev
```

Відкрий `http://localhost:5173`

## Production-збірка

```bash
npm run build
```

## Docker

```bash
docker build \
  --build-arg VITE_API_URL=/api \
  -t palama-frontend:local .

docker run -p 3000:80 palama-frontend:local
```

nginx всередині образу проксіює `/api/*` → `http://backend:8000`.

## Змінні середовища

| Змінна | За замовчуванням | Опис |
|---|---|---|
| `VITE_API_URL` | `/api` | Базовий URL бекенду (build-time) |

## Структура проекту

```
src/
├── api/
│   ├── client.ts       # Axios-інстанція з базовим URL та JWT-заголовком
│   ├── index.ts        # Функції виклику API (authApi, soldiersApi, sessionsApi…)
│   └── types.ts        # TypeScript-типи для всіх сутностей
├── context/
│   └── AuthContext.tsx # Глобальний стан аутентифікації (токен, поточний юзер)
├── pages/
│   ├── LoginPage.tsx         # Форма входу
│   ├── SoldiersPage.tsx      # Список солдатів із пошуком і фільтрами
│   ├── SoldierProfilePage.tsx# Профіль солдата: статистика, графік тренду
│   ├── SessionsPage.tsx      # Список сесій із фільтрами
│   ├── SessionPage.tsx       # Сторінка сесії з таблицею результатів
│   ├── ExercisesPage.tsx     # Управління вправами
│   └── ReportsPage.tsx       # Генерація Excel-звітів
├── components/
│   ├── Layout.tsx       # Навігаційний лейаут (sidebar/header)
│   ├── GradeTag.tsx     # Кольоровий тег оцінки (відмінно / добре / …)
│   ├── Modal.tsx        # Модальне вікно
│   ├── ResultsTable.tsx # Таблиця результатів стрільби в сесії
│   ├── SessionForm.tsx  # Форма створення нової сесії
│   └── StatChart.tsx    # Графік Recharts (тренд балів солдата)
├── App.tsx              # Маршрутизація React Router
└── index.tsx            # Точка входу
```

## Сторінки

### LoginPage
Форма входу з полями `username` / `password`. Після успішного входу токен зберігається в `localStorage` та глобальному `AuthContext`. Захищені маршрути перенаправляють сюди при відсутності токена.

### SoldiersPage
Список військовослужбовців із:
- текстовим пошуком (прізвище, ім'я)
- фільтром по підрозділу та типу зброї
- пагінацією
- кнопкою для деактивації та переходу в профіль

### SoldierProfilePage
Детальний профіль солдата:
- загальна статистика (кількість сесій, середній бал, кращий результат)
- кругова або стовпчаста діаграма розподілу оцінок
- лінійний графік тренду балів за останні 10 сесій
- повна таблиця всіх результатів з можливістю завантажити Excel

### SessionsPage
Список сесій стрільби з фільтрами по даті та вправі. Відображає статус сесії (`відкрита` / `закрита`). Дає доступ до сторінки кожної сесії.

### SessionPage
Детальна сторінка сесії:
- інформація про вправу, дату, місце проведення
- таблиця результатів усіх учасників (`ResultsTable`) з оцінками
- кнопки додавання/редагування/видалення результатів (лише для відкритої сесії)
- кнопка закриття сесії та завантаження Excel

### ExercisesPage
Таблиця вправ із їхніми параметрами (код, тип, зброя, кількість пострілів, порогові оцінки). Адміністратор може додавати та редагувати вправи через модальне вікно.

### ReportsPage
Форма вибору параметрів для Excel-звіту:
- **По сесії** — зведена таблиця результатів одної сесії
- **По солдату** — повна бойова історія конкретного стрільця
- **По підрозділу** — зведений звіт за вибраний підрозділ і діапазон дат

## Компоненти

### GradeTag
Кольоровий бейдж оцінки:

| Оцінка | Колір |
|---|---|
| `excellent` (відмінно) | зелений |
| `good` (добре) | синій |
| `satisfactory` (задовільно) | жовтий |
| `unsatisfactory` (незадовільно) | червоний |

### StatChart
Обгортка над Recharts `LineChart`. Відображає тренд балів солдата за датою та кодом вправи.

## API-клієнт

`src/api/client.ts` — Axios з базовим URL `VITE_API_URL` і Bearer-токеном із `localStorage`.  
`src/api/index.ts` — типізовані виклики всіх ендпоінтів бекенду:

```ts
authApi       // login, me
soldiersApi   // list, get, create, update, deactivate, stats
exercisesApi  // list, get, create, update
sessionsApi   // list, get, create, close, delete, addResult, updateResult, deleteResult
reportsApi    // sessionExcel, soldierExcel, unitExcel
downloadBlob  // утіліта для тригера завантаження файлу браузером
```
