# Анализатор случайности

Простое веб-приложение для анализа качества случайных данных.

## 🚀 Быстрый запуск

### 1. Установка MongoDB

**macOS (с Homebrew):**

```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb/brew/mongodb-community
```

**Ubuntu/Debian:**

```bash
sudo apt-get install mongodb
sudo systemctl start mongodb
```

**Windows:**
Скачайте с [официального сайта](https://www.mongodb.com/try/download/community)

### 2. Установка зависимостей

```bash
# Установка зависимостей для бэкенда
cd backend
npm install

# Установка зависимостей для фронтенда
cd ../frontend
npm install
```

### 3. Настройка окружения

Создайте файл `.env` в папке `backend/`:

```bash
# backend/.env
MONGODB_URI=mongodb://localhost:27017/entropy-analyzer
PORT=8000
NODE_ENV=development
```

### 4. Запуск приложения

Откройте **два терминала**:

**Терминал 1 - Бэкенд:**

```bash
cd backend
npm start
```

**Терминал 2 - Фронтенд:**

```bash
cd frontend
npm run dev
```

### 5. Открыть в браузере

Перейдите по адресу: **http://localhost:5173**

## 🗄️ База данных

Приложение использует **MongoDB** для хранения результатов анализа:

- **Порт**: 27017 (по умолчанию)
- **База данных**: `entropy-analyzer`
- **Коллекции**: `analyses`, `audit_logs`

### Проверка подключения к MongoDB

```bash
# Проверить статус MongoDB
mongosh --eval "db.runCommand('ping')"

# Подключиться к базе данных
mongosh mongodb://localhost:27017/entropy-analyzer
```

## 📋 Что умеет

- **Анализ частот** - проверка равномерности распределения 0 и 1
- **Анализ серий** - проверка последовательностей одинаковых битов
- **Анализ энтропии** - измерение информационной энтропии
- **Анализ паттернов** - поиск повторяющихся последовательностей
- **Анализ переходов** - проверка частоты смены битов

## 📁 Структура проекта

```
├── backend/          # Node.js API сервер
│   ├── src/
│   │   ├── routes/   # API маршруты
│   │   └── modules/  # Модули анализа
│   └── package.json
├── frontend/         # React приложение
│   ├── src/
│   │   ├── pages/    # Страницы
│   │   └── components/ # Компоненты
│   └── package.json
└── README.md
```

## 🔧 API

- `POST /api/analyze` - Анализ данных
- `GET /api/status` - Статус сервера
- `GET /health` - Проверка здоровья

## 📊 Порты

- **Фронтенд**: http://localhost:5173
- **Бэкенд**: http://localhost:8000
- **API**: http://localhost:8000/api/analyze
