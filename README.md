<div align="center">
  <img src="frontend/assets/icon-512.png" alt="VerbMaster Logo" width="120" height="120">
  <h1>VerbMaster</h1>
  <p><strong>Plataforma web progresiva (PWA) e híbrida en la nube para aprender y dominar verbos en inglés</strong></p>

  <p>
    <a href="https://verbmaster-1.vercel.app"><img src="https://img.shields.io/badge/Demo-Vercel-007AFF?style=flat-square&logo=vercel&logoColor=white" alt="Vercel"></a>
    <img src="https://img.shields.io/badge/.NET-8.0-512BD4?style=flat-square&logo=dotnet&logoColor=white" alt=".NET 8">
    <img src="https://img.shields.io/badge/PostgreSQL-EF%20Core%209-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
    <img src="https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js">
    <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB Atlas">
    <img src="https://img.shields.io/badge/Google-Gemini%20IA-8E75B2?style=flat-square&logo=googlegemini&logoColor=white" alt="Google Gemini">
    <img src="https://img.shields.io/badge/Tests-xUnit%20%7C%20Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white" alt="Tests">
  </p>
</div>

---

## Enlaces del Proyecto y Hosting en la Nube

| Recurso | URL / Archivo | Descripción |
| :--- | :--- | :--- |
| **Aplicación Web (Vercel)** | [https://verbmaster-1.vercel.app](https://verbmaster-1.vercel.app) | PWA responsiva en producción con rewrites `/api/*`, cookies `HttpOnly` y soporte offline. |
| **API Relacional (.NET 8 / Railway)** | `https://verbmaster-api-production.up.railway.app` | API REST principal con PostgreSQL (health check en `GET /api/health`). |
| **Microservicio No-SQL e IA (Node.js / Railway)** | `https://verbmaster-notifications-production.up.railway.app` | Microservicio Express + MongoDB Atlas + Gemini IA (health check en `GET /api/health`). |
| **Arquitectura SOA** | [Arquitectura_SOA.md](Arquitectura_SOA.md) | Diagrama Mermaid y detalle de capas y colecciones híbridas. |
| **Evidencias de Base de Datos** | [database_evidence/Evidencia_BD_Avanzadas.md](database_evidence/Evidencia_BD_Avanzadas.md) | Scripts SQL, vistas, funciones, triggers y respaldo. |

---

## Características Principales

- **Catálogo de 210 Verbos**: Verbos regulares e irregulares organizados por nivel (`comun`, `intermedio`, `avanzado`), con formas en presente, pasado, participio, futuro, traducción, oraciones de ejemplo, audio normal/lento, repaso espaciado (SRS) y diccionario integrado (**Free Dictionary API** con fonética IPA, audio y caché NoSQL).
- **7 Modos de Quiz Interactivos**:
  - *Formas Verbales*
  - *Completar el texto*
  - *Arrastrar para aprender* (soporte fluido en escritorio y pantallas táctiles)
  - *Supervivencia* (3 vidas)
  - *Time Attack* (15s, 60s y 120s)
  - *Flashcards*
  - *Repasar mis errores* (enfocado en verbos fallados)
- **81 Video Clips sin Copyright (`frontend/pages/clips.html`)**: Fragmentos reales de caricaturas (31), series (35) y películas (15) con ejercicios de escucha y escritura y progreso sincronizado en MongoDB Atlas.
- **Asistente Mishi IA (Google Gemini)**: Mascota interactiva con chat por texto y voz, explicación personalizada de errores en quizzes, *verb coach*, generación de oraciones y moderación de avatares (`@google/genai`).
- **Autenticación y Perfil de Usuario**: Inicio de sesión tradicional y con **Google OAuth 2.0**, recuperación de contraseña por correo (Resend / SMTP), eliminación de cuenta con confirmación, racha diaria por acceso/login, historial de exámenes, revisión pregunta por pregunta, *Mi Cuaderno* (notas y mazos de estudio), mapa de actividad, notificaciones y módulo para docentes.
- **Panel de Administración**: Gestión CRUD de verbos, oraciones y usuarios, bitácora de auditoría (`AuditLogs`), analítica NoSQL y buzón de reportes/tickets de soporte.
- **PWA, Rendimiento y Seguridad**: Instalable (`manifest.webmanifest` + Service Worker `sw.js`), tema claro/oscuro estilo iOS Glassmorphism, minificación con `esbuild`, `Content-Security-Policy` estricta, rate limiting y revocación de sesiones (`TokenVersion`).

---

## Estructura del Repositorio

```text
verbmaster/
├── .github/workflows/ci.yml    # CI en GitHub Actions (.NET tests, assets/Node, Playwright E2E)
├── frontend/                   # PWA responsiva (HTML5, CSS3, JS Vanilla + build en src/dist/)
│   ├── assets/                 # Iconos (icon-192.png, icon-512.png, cat-mascot.svg)
│   ├── pages/                  # Vistas (quizz, clips, profile, admin, login, register, etc.)
│   ├── src/                    # Código fuente CSS/JS y artefactos minificados (src/dist/)
│   ├── index.html              # Catálogo principal de verbos
│   ├── manifest.webmanifest    # Manifiesto PWA e iconos
│   ├── sw.js                   # Service Worker (caché offline y navegación instantánea)
│   └── vercel.json             # Rewrites /api/* y cabeceras de seguridad/CSP para Vercel
├── backend/                    # API REST ASP.NET Core 8 + EF Core 9 (Npgsql / PostgreSQL)
│   ├── Controllers/            # Auth, Admin, Verbs, Sentences, UserVerbs, History, Dictionary, Notifications
│   ├── Migrations/             # Migraciones de esquema EF Core (InitialSchema)
│   ├── Models/                 # Entidades relacionales y DTOs
│   ├── Services/               # Lógica de negocio, rachas, exámenes, correo y cliente NoSQL
│   ├── Data/                   # Semillas JSON (210 verbos y oraciones)
│   ├── Dockerfile              # Contenedor listo para despliegue en Railway
│   └── Program.cs              # Configuración de API, JWT, Rate Limiting, PL/pgSQL y seed
├── notifications-service/      # Microservicio Node.js + Express + Mongoose (MongoDB Atlas + Gemini)
│   ├── src/models/             # 10 modelos (Notification, QuizAttempt, StudyNote, AiCache, etc.)
│   ├── src/routes/             # Endpoints REST (/api/notifications, /api/ai, /api/clips-progress, etc.)
│   ├── test/                   # Pruebas unitarias con node:test
│   └── .env.example            # Plantilla de variables de entorno
├── VerbMaster.Tests/           # Pruebas unitarias y de dominio en C# (xUnit + Moq + InMemory)
├── e2e/                        # Pruebas End-to-End con Playwright (Chromium)
├── scripts/build-assets.mjs    # Empaquetado y minificación CSS/JS con esbuild
├── database_evidence/          # Scripts SQL y documentación de base de datos avanzada
├── mockups/                    # Capturas de escritorio y vista móvil
├── Arquitectura_SOA.md         # Detalle de arquitectura orientada a servicios híbrida
├── package.json                # Scripts raíz (build:assets, test:e2e)
└── vercel.json                 # Configuración raíz de Vercel
```

---

## Requisitos Previos

- **[.NET 8.0 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)**
- **[Node.js 20+ y npm](https://nodejs.org/)**
- **PostgreSQL** (local o instancia en la nube con SSL)
- **MongoDB Atlas** (URI de conexión para el microservicio No-SQL)
- **Google AI Studio API Key** *(opcional, necesaria para habilitar las funciones de Mishi IA con Gemini)*

---

## Guía de Ejecución Local

### 1. Microservicio No-SQL e IA (`notifications-service`)

```bash
cd notifications-service
npm install
# Linux/macOS: cp .env.example .env
# PowerShell:  Copy-Item .env.example .env
```

Edita `notifications-service/.env` con tus credenciales (`MONGODB_URI`, `JWT_SECRET`, `INTERNAL_API_KEY` y opcionalmente `GEMINI_API_KEY`) e inicia el servicio:

```bash
npm start
```

El microservicio quedará escuchando en `http://127.0.0.1:4000` (health check en `GET /api/health`).

### 2. Backend Relacional (`backend`)

En una nueva terminal:

```bash
cd backend
dotnet restore
```

Configura las variables de entorno o `appsettings.Local.json` según necesites (por ejemplo `DATABASE_URL` para PostgreSQL en la nube, `Jwt__Key` / `JWT_SECRET`, `InternalApiKey` / `INTERNAL_API_KEY`, `GOOGLE_CLIENT_ID` para Google Sign-In, y `RESEND_API_KEY` o `SMTP_HOST` para recuperación de contraseña):

```bash
# Ejemplo opcional en PowerShell para PostgreSQL en la nube:
# $env:DATABASE_URL="postgresql://usuario:password@host:5432/verbmaster?sslmode=require"

dotnet run
```

La API iniciará en `http://localhost:5000` (`http://127.0.0.1:5000`), aplicará las migraciones EF Core, inicializará vistas/funciones/triggers PL/pgSQL y cargará los datos semilla iniciales. En entorno `Development`, Swagger estará disponible en `/swagger`.

### 3. Frontend y Assets (`frontend`)

Para regenerar los archivos minificados (`frontend/src/dist/`) tras editar CSS o JS:

```bash
npm ci
npm run build:assets
```

Para servir el frontend localmente en el puerto `5500` (o usa directamente `http://localhost:5000` si el backend sirve la carpeta `frontend/`):

```bash
npx serve frontend -l 5500
```

Abre `http://localhost:5500` en tu navegador o visita la versión en producción en **[https://verbmaster-1.vercel.app](https://verbmaster-1.vercel.app)**.

---

## Pruebas y CI/CD

El repositorio incluye integración continua en [`.github/workflows/ci.yml`](.github/workflows/ci.yml) y suites de pruebas por capa:

```bash
# 1. Pruebas unitarias .NET (xUnit)
dotnet test VerbMaster.Tests/VerbMaster.Tests.csproj --configuration Release

# 2. Construcción de assets minificados y pruebas del microservicio Node.js
npm run build:assets
npm --prefix notifications-service test

# 3. Pruebas End-to-End con Playwright (requiere instalar Chromium la primera vez)
npm --prefix e2e ci
npx --prefix e2e playwright install chromium
npm run test:e2e
```

---

<div align="center">
  <p>© 2026 VerbMaster</p>
</div>
