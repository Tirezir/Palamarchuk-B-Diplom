# Palama Backend

FastAPI + PostgreSQL бекенд системи обліку результатів стрільби ЗСУ.

## Стек

| Компонент | Технологія |
|---|---|
| Веб-фреймворк | FastAPI (async) |
| База даних | PostgreSQL 16 |
| ORM | SQLAlchemy 2 (async) |
| Міграції | Alembic |
| Аутентифікація | JWT (HS256) |
| Звіти | openpyxl (Excel .xlsx) |

## Вимоги

- Docker 24+ та Docker Compose v2 — для запуску через compose
- Python 3.12+ та PostgreSQL 16 — для локальної розробки без Docker

## Запуск через Docker

```bash
cp .env.example .env
docker compose up -d --build
```

API доступне на `http://localhost:8000`  
Swagger UI: `http://localhost:8000/docs`

Перший вхід: `admin` / `admin123`

## Локальна розробка

```bash
python -m venv .venv
.venv/bin/pip install -r requirements.txt

docker compose up -d db

cp .env.example .env
.venv/bin/alembic upgrade head
.venv/bin/uvicorn app.main:app --reload --port 8000
```

## Тести

Потрібна окрема тестова БД:

```bash
docker compose up -d db
docker compose exec db psql -U shooting_user -d shooting -c "CREATE DATABASE shooting_test;"

.venv/bin/pytest -v
.venv/bin/pytest --cov=app --cov-report=term-missing
```

## Змінні середовища

| Змінна | За замовчуванням | Опис |
|---|---|---|
| `DATABASE_URL` | — | asyncpg URL до PostgreSQL |
| `SECRET_KEY` | — | Секрет JWT (мін. 32 символи) |
| `ALGORITHM` | `HS256` | Алгоритм JWT |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `480` | Час дії токена (8 год) |
| `POSTGRES_DB` | — | Назва БД (для compose) |
| `POSTGRES_USER` | — | Користувач БД (для compose) |
| `POSTGRES_PASSWORD` | — | Пароль БД (для compose) |

## Структура проекту

```
app/
├── core/
│   ├── config.py       # Налаштування (Pydantic Settings)
│   ├── database.py     # AsyncEngine та сесія
│   ├── security.py     # JWT, хешування паролів, залежності
│   └── seed.py         # Початкові дані (admin-користувач)
├── models/
│   ├── enums.py        # Перелічення (ролі, типи зброї, оцінки)
│   ├── user.py         # Користувач системи
│   ├── soldier.py      # Військовослужбовець
│   ├── exercise.py     # Вправа зі стрільби
│   └── session.py      # Сесія та результати стрільби
├── routers/
│   ├── auth.py         # POST /login, GET /me
│   ├── users.py        # CRUD користувачів (admin)
│   ├── soldiers.py     # CRUD солдатів + статистика
│   ├── exercises.py    # CRUD вправ
│   ├── sessions.py     # CRUD сесій та результатів
│   └── reports.py      # Експорт Excel
├── schemas/            # Pydantic-схеми (запит/відповідь)
├── services/
│   ├── stats.py        # Розрахунок оцінки та статистики солдата
│   └── excel_export.py # Генерація .xlsx-звітів
└── main.py             # Точка входу FastAPI
alembic/
└── versions/           # Файли міграцій
```

## Модель даних

### Основні сутності

**User** — користувач системи (адміністратор або інструктор).  
Роль `admin` може керувати вправами та видаляти закриті сесії; `instructor` — створювати сесії та вносити результати.

**Soldier** — військовослужбовець із полями: прізвище, ім'я, по батькові, особистий номер (`military_id`), підрозділ (`unit`), тип зброї.

**Exercise** — вправа зі стрільби. Містить код (наприклад `VPS-1`), назву, тип (`VPS` / `VNS` / `VKS`), тип зброї, кількість пострілів, максимальний бал і порогові значення оцінок.

**ShootingSession** — сесія стрільби, яку проводить інструктор. Прив'язана до вправи, має дату, місце і статус (`open` / `closed`). Після закриття редагування результатів заблоковано.

**ShootingResult** — результат одного солдата в одній сесії: кількість пострілів, влучань, бал, час (сек.), серійні дані (JSONB) та автоматично розрахована оцінка.

### Оцінка

Оцінка розраховується автоматично при збереженні результату через `calculate_grade(score, exercise)`:

| Оцінка | Умова |
|---|---|
| `excellent` (відмінно) | `score >= exercise.grade_excellent` |
| `good` (добре) | `score >= exercise.grade_good` |
| `satisfactory` (задовільно) | `score >= exercise.grade_satisfactory` |
| `unsatisfactory` (незадовільно) | нижче порогу задовільно |

### Типи зброї та вправ

| Перелічення | Значення |
|---|---|
| `WeaponTypeEnum` | `pistol`, `rifle`, `sniper` |
| `ExerciseTypeEnum` | `VPS`, `VNS`, `VKS` |

## API

Всі маршрути вимагають Bearer JWT-токен (крім `/api/auth/login`).

### Аутентифікація
| Метод | Шлях | Опис |
|---|---|---|
| `POST` | `/api/auth/login` | Отримати JWT-токен |
| `GET` | `/api/auth/me` | Поточний користувач |

### Солдати
| Метод | Шлях | Опис |
|---|---|---|
| `GET` | `/api/soldiers` | Список із пошуком, фільтром по підрозділу/зброї, пагінацією |
| `POST` | `/api/soldiers` | Створити солдата |
| `GET` | `/api/soldiers/{id}` | Отримати солдата |
| `PUT` | `/api/soldiers/{id}` | Оновити дані |
| `PATCH` | `/api/soldiers/{id}/deactivate` | Деактивувати |
| `GET` | `/api/soldiers/{id}/stats` | Статистика: середній бал, кращий результат, розподіл оцінок, тренд за 10 сесіями |

### Вправи
| Метод | Шлях | Опис |
|---|---|---|
| `GET` | `/api/exercises` | Список із фільтрами |
| `POST` | `/api/exercises` | Створити вправу (admin) |
| `GET` | `/api/exercises/{id}` | Отримати вправу |
| `PUT` | `/api/exercises/{id}` | Оновити вправу (admin) |

### Сесії
| Метод | Шлях | Опис |
|---|---|---|
| `GET` | `/api/sessions` | Список із фільтрами дат і вправи, пагінація |
| `POST` | `/api/sessions` | Створити сесію |
| `GET` | `/api/sessions/{id}` | Сесія з усіма результатами |
| `PATCH` | `/api/sessions/{id}/close` | Закрити сесію |
| `DELETE` | `/api/sessions/{id}` | Видалити відкриту сесію (admin) |

### Результати в сесії
| Метод | Шлях | Опис |
|---|---|---|
| `POST` | `/api/sessions/{id}/results` | Додати результат солдата |
| `PUT` | `/api/sessions/{id}/results/{rid}` | Оновити результат |
| `DELETE` | `/api/sessions/{id}/results/{rid}` | Видалити результат |

### Звіти (Excel .xlsx)
| Метод | Шлях | Опис |
|---|---|---|
| `GET` | `/api/reports/session/{id}/excel` | Зведена таблиця по сесії |
| `GET` | `/api/reports/soldier/{id}/excel` | Повна історія солдата |
| `GET` | `/api/reports/unit/excel?unit=&date_from=&date_to=` | Зведений звіт по підрозділу за період |
