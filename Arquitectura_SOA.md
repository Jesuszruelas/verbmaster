# Arquitectura SOA e Híbrida en la Nube — VerbMaster

El proyecto **VerbMaster** implementa una arquitectura orientada a servicios (SOA) distribuida en la nube con doble persistencia: **PostgreSQL** (base relacional) y **MongoDB Atlas** (base no relacional accedida mediante **Node.js + Express + Mongoose**), además de integración con **Google Gemini IA** (`@google/genai`) y **Free Dictionary API**.

```mermaid
graph TD
    classDef client fill:#f9f9f9,stroke:#333,stroke-width:2px;
    classDef service fill:#e1f5fe,stroke:#0288d1,stroke-width:2px;
    classDef logic fill:#e8f5e9,stroke:#388e3c,stroke-width:2px;
    classDef data fill:#fff3e0,stroke:#f57c00,stroke-width:2px;

    subgraph Capa de Acceso ["1. Capa de Acceso (PWA en Vercel)"]
        UI["PWA Responsiva (HTML5/CSS3/JS + Service Worker)"]:::client
        HTTP_Client["Cliente HTTP (Fetch API + JWT / Cookie HttpOnly)"]:::client
        UI --> HTTP_Client
    end

    subgraph Capa de Servicios ["2. Capa de Servicios (APIs REST)"]
        Ctrl1["ASP.NET Core 8: Auth / Verbs / Sentences / UserVerbs / History / Admin"]:::service
        Ctrl2["ASP.NET Core 8: DictionaryController"]:::service
        Ctrl3["Node.js + Express: NoSQL & IA API"]:::service
    end

    subgraph Capa de Procesos ["3. Capa de Procesamiento y Seguridad"]
        Logic1["EF Core 9 (Npgsql) + Migraciones + Auditoría + PL/pgSQL"]:::logic
        Logic2["JWT Bearer + TokenVersion + BCrypt + Rate Limiting + x-internal-key"]:::logic
        Logic3["Mongoose ODM + Gemini IA (@google/genai) + Caché/TTL"]:::logic
    end

    subgraph Capa de Recursos ["4. Capa de Datos y Servicios Externos"]
        PG[(PostgreSQL Cloud DB)]:::data
        Mongo[(MongoDB Atlas Cluster)]:::data
        ExternalAPI(("Free Dictionary API & Google Gemini")):::data
    end

    HTTP_Client -->|"REST + JWT"| Ctrl1
    HTTP_Client -->|"REST"| Ctrl2
    HTTP_Client -->|"REST + JWT"| Ctrl3
    Ctrl1 -->|"Webhook interno / TokenVersion"| Ctrl3

    Ctrl1 --> Logic1 --> PG
    Ctrl2 --> ExternalAPI
    Ctrl3 --> Logic3 --> Mongo
    Logic3 --> ExternalAPI
```

## 1. Capa de Acceso (Frontend PWA Responsivo)
- **Tecnologías:** HTML5, CSS3 (diseño iOS Glassmorphism, Dark Mode y Media Queries responsivas), JavaScript Vanilla empaquetado/minificado con `esbuild`, Service Worker (`sw.js`) y `manifest.webmanifest`.
- **Hosting Público:** `https://verbmaster-1.vercel.app` (con rewrites `/api/*` y cabeceras CSP estrictas).

## 2. Capa de Servicios y Procesamiento
- **Backend Relacional (ASP.NET Core 8 / C#):** Gestiona autenticación JWT con `TokenVersion` y recuperación de contraseña por correo (Resend / SMTP), Catálogo de verbos (`verb`), oraciones (`VerbSentences`), progreso (`UserVerbs`), evaluaciones (`ExamHistory`), bitácora (`AuditLogs`) y proxy a Free Dictionary API.
- **Microservicio No-SQL e IA (Node.js + Express + Mongoose):** Gestiona 10 modelos en MongoDB Atlas: `notifications`, `quiz_attempts`, `study_notes`, `dictionary_cache`, `learning_events`, `support_tickets`, `clips_progress`, `ai_cache`, `ai_conversations` y `token_revocations`, además de los endpoints de **Mishi IA** con Google Gemini.
