# Arquitectura SOA e Híbrida en la Nube — VerbMaster

El proyecto **VerbMaster** implementa una arquitectura orientada a servicios (SOA) distribuida en la nube con doble persistencia: **PostgreSQL** (base relacional) y **MongoDB Atlas** (base no relacional accedida mediante **Node.js + Express + Mongoose**).

```mermaid
graph TD
    classDef client fill:#f9f9f9,stroke:#333,stroke-width:2px;
    classDef service fill:#e1f5fe,stroke:#0288d1,stroke-width:2px;
    classDef logic fill:#e8f5e9,stroke:#388e3c,stroke-width:2px;
    classDef data fill:#fff3e0,stroke:#f57c00,stroke-width:2px;

    subgraph Capa de Acceso ["1. Capa de Acceso (Frontend Responsivo en Vercel)"]
        UI["Interfaz Web Responsiva (HTML5/CSS3/JS)"]:::client
        HTTP_Client["Cliente HTTP (Fetch API + JWT)"]:::client
        UI --> HTTP_Client
    end

    subgraph Capa de Servicios ["2. Capa de Servicios (APIs REST)"]
        Ctrl1["ASP.NET Core 8: Auth / Verbs / Sentences / UserVerbs / History / Admin"]:::service
        Ctrl2["ASP.NET Core 8: DictionaryController"]:::service
        Ctrl3["Node.js + Express: NoSQL API (MongoDB)"]:::service
    end

    subgraph Capa de Procesos ["3. Capa de Procesamiento y Seguridad"]
        Logic1["EF Core (Npgsql) + Auditoría"]:::logic
        Logic2["JWT Bearer + BCrypt + x-internal-key"]:::logic
        Logic3["Mongoose ODM + TTL (notifications, dict_cache, events) + Quiz/Notes/Tickets"]:::logic
    end

    subgraph Capa de Recursos ["4. Capa de Datos en la Nube"]
        PG[(PostgreSQL Cloud DB)]:::data
        Mongo[(MongoDB Atlas Cluster)]:::data
        ExternalAPI(("Free Dictionary API")):::data
    end

    HTTP_Client -->|"REST + JWT"| Ctrl1
    HTTP_Client -->|"REST"| Ctrl2
    HTTP_Client -->|"REST + JWT"| Ctrl3
    Ctrl1 -->|"Webhook interno"| Ctrl3

    Ctrl1 --> Logic1 --> PG
    Ctrl2 --> ExternalAPI
    Ctrl3 --> Logic3 --> Mongo
```

## 1. Capa de Acceso (Frontend Responsivo)
- **Tecnologías:** HTML5, CSS3 (diseño iOS Glassmorphism, Dark Mode y Media Queries responsivas para escritorio, tablet y móvil) y JavaScript Vanilla.
- **Hosting Público (Diseños):** `https://verbmaster-1.vercel.app`

## 2. Capa de Servicios y Procesamiento
- **Backend Relacional (ASP.NET Core 8 / C#):** Gestiona autenticación JWT + BCrypt, Catálogo 1 (`verb`), Catálogo 2 (`VerbSentences`), progreso N:M (`UserVerbs`), evaluaciones (`ExamHistory`) y bitácora (`AuditLogs`), además del proxy a Free Dictionary API.
- **Microservicio No-SQL (Node.js + Express + Mongoose):** Gestiona 6 colecciones en MongoDB Atlas: `notifications` (TTL 90d), `quiz_attempts` (detalle pregunta por pregunta), `study_notes` (cuaderno y mazos personales), `dictionary_cache` (caché con TTL 30d y ranking), `learning_events` (telemetría y heatmap con TTL 180d) y `support_tickets` (contacto y reportes con respuestas).
