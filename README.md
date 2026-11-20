# VerbMaster

verbmaster

<div align="center">
  <img src="frontend/assets/Verb.png" alt="VerbMaster Logo" width="110" height="110">
</div>

---

## Enlaces del Proyecto y Hosting en la Nube

| Recurso | URL | Notas |
| :--- | :--- | :--- |
| **Aplicación Web Hosteada (Dominio Vercel)** | https://verbmaster-1.vercel.app | Frontend responsivo en producción (catálogo, quizzes, panel docente, admin y modo demostración estático). |

---

## Estructura del Repositorio

```text
VerbMaster/
├── frontend/                   # Aplicación web responsiva (desplegada en Vercel)
├── backend/                    # API REST ASP.NET Core 8 + EF Core Npgsql (PostgreSQL)
├── notifications-service/      # Microservicio Node.js + Express + Mongoose (MongoDB Atlas)
├── VerbMaster.Tests/           # Pruebas unitarias y de dominio (xUnit)
├── database_evidence/          # Scripts SQL y documentación de base de datos
├── mockups/                    # Capturas de escritorio y vista móvil (390x844)
├── Arquitectura_SOA.md         # Diagrama y detalle de arquitectura orientada a servicios
└── .gitignore                  # Excluye .env, secretos, bin/, obj/, node_modules/ y .vs/
```

---

## Requisitos Previos

- **[.NET 8.0 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)**
- **[Node.js 18+ y npm](https://nodejs.org/)**
- **PostgreSQL** (local o instancia en la nube como Neon, Supabase o Render con SSL)
- **MongoDB Atlas** (URI de conexión para el microservicio de notificaciones)

---

## Guía de Ejecución

### 1. Ejecutar el Microservicio No-SQL (`notifications-service`)

```bash
cd notifications-service
npm install
# En Linux/macOS: cp .env.example .env
# En PowerShell:  Copy-Item .env.example .env
# Edita .env con tu cadena real de MONGODB_URI antes de iniciar:
npm start
```

El servicio quedará escuchando en `http://127.0.0.1:4000` (health check en `GET /api/health`).

### 2. Ejecutar el Backend Relacional (`backend`)

En una nueva terminal:

```bash
cd backend
dotnet restore

# Opcional (PowerShell) si conectas a PostgreSQL en la nube:
# $env:DATABASE_URL="postgresql://usuario:password@host:5432/verbmaster?sslmode=require"

dotnet run
```

La API iniciará en `http://localhost:5000` (`http://127.0.0.1:5000`) con Swagger disponible en entorno Development (`/swagger`). Al arrancar, inicializa automáticamente el esquema, funciones/triggers PL/pgSQL y datos semilla iniciales.

### 3. Ejecutar el Frontend Localmente (`frontend`)

En otra terminal (o usando la extensión Live Server de VS Code en `frontend/index.html` puerto `5500`):

```bash
npx serve frontend -l 5500
```

Abre `http://localhost:5500` en tu navegador. También puedes visitar la versión pública en producción en **[https://verbmaster-1.vercel.app](https://verbmaster-1.vercel.app)**.

---

<div align="center">
  <p>© 2026 VerbMaster</p>
</div>
