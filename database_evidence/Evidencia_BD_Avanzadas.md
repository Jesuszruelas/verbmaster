# Reporte de Evidencias: Bases de Datos Avanzadas

Este repositorio contiene la evidencia técnica para acreditar los requerimientos de la asignatura **Bases de Datos Avanzadas** aplicada al proyecto real **VerbMaster**.

El backend se conecta a **SQL Server**, integrando los objetos avanzados directamente en su código de inicialización (`Program.cs`) a través de Entity Framework (`ExecuteSqlRaw`), y adicionalmente se incluyen los scripts SQL en formato `T-SQL` en la carpeta `database_evidence/`.

---

## 📊 Estado de Cumplimiento Final

| Requerimiento | Estado | Evidencia |
|---|---|---|
| Análisis y Modelo de Datos | ✅ Completo | Diagrama E-R / Clases + resumen |
| Scripts de Creación | ✅ Completo | Migraciones EF Core |
| 5 SP por tabla (CRUD) | ✅ Completo | `05_SP_CRUD_UDF_Triggers_Reportes.sql` + `Program.cs` |
| 3 Funciones (UDF) | ✅ Completo | `05_SP_CRUD_UDF_Triggers_Reportes.sql` + `Program.cs` |
| 3 Triggers | ✅ Completo | `02_TSQL_Procedimientos.sql` + `05_SP_CRUD_UDF_Triggers_Reportes.sql` |
| 1 Índice | ✅ Completo | `01_DQL_Avanzado.sql` (idx_users_email) + Particionamiento |
| 1 Vista | ✅ Completo | `01_DQL_Avanzado.sql` (vw_user_performance) |
| 2 SP de Reportes | ✅ Completo | `05_SP_CRUD_UDF_Triggers_Reportes.sql` + `Program.cs` |

---

## Unidad I: Extracción de Datos (DQL Avanzado)
* **Evidencia entregada:** Script `01_DQL_Avanzado.sql` e integración en .NET.
* **Justificación:** En `VerbMaster`, calcular métricas del usuario en tiempo real con Entity Framework podía ser ineficiente al traer grandes volúmenes de todo el historial de exámenes de todos los usuarios.
  * **Vistas (`vw_user_performance`):** Se creó una vista que junta (`JOIN` virtual) datos de `Users` con `ExamHistory`. Usa **campos calculados** e incluye **subconsultas** (`COUNT(*)` y `TOP 1 Score ... ORDER BY Date DESC`) para obtener un resumen del desempeño general que los administradores usarían en su panel.
  * **Índices (`idx_users_email`):** Se agregó un índice No Agrupado en la columna de correos para acelerar significativamente la fase de autenticación donde buscar por `Email` es una operación de muy alta frecuencia.

## Unidad II: Programación Procedimental con SQL (T-SQL)
* **Evidencia entregada:** Script `02_TSQL_Procedimientos.sql` e integración en .NET.
* **Justificación:** Trasladar lógica pesada de la API a la Base de Datos para garantizar atomicidad e integridad.
  * **Stored Procedure (`sp_update_user_stats`):** Desarrollamos un procedimiento que usa **manejo de transacciones** (`BEGIN TRAN`, `COMMIT`, `ROLLBACK` en un bloque `TRY/CATCH`). Este procedimiento se encarga de re-contar el total de exámenes de un usuario y sumarle un punto a su racha de manera atómica, garantizando **consistencia**.
  * **Trigger (`trg_after_exam_insert`):** Para asegurar que la lógica de negocio nunca se salte si hay distintos endpoints de APIs que creen exámenes, vinculamos el procedimiento a la inserción en la tabla `ExamHistory`. Al existir un post-insert (`AFTER INSERT`), reucuperamos el `UserId` desde la tabla temporal `inserted` y mandamos a invocar al stored procedure. Todo de manera invisible y atada desde el diseño de la base de datos de datos.
  * **Integridad Frontend-Backend (`HistoryController.cs`):** Para proteger la persistencia del historial de exámenes frente a cierres o corrupciones de sesión (por ej. Base64 Auth tokens perdiéndose en el Storage), reforzamos el `saveQuizResult()` asegurando que la API valide el Identity del usuario e inserte fielmente la actividad. De fallar la API, el Frontend realiza un fallback salvando la transacción en el caché local hasta que se restaure la conectividad (`localStorage.setItem('quizHistory...')`), garantizando que no se pierdan las interacciones.

## Unidad III: Gestión de Bases de Datos
* **Evidencia entregada:** Script `03_Gestion_Usuarios_Roles.sql` y esta documentación.
* **Gestión de Permisos (Principio de mínimo privilegio):** 
  En vez de usar la conexión como System Administrator (`sa`), se creó:
  * El login `verbmaster_app_login`.
  * El rol `verbmaster_app_role` al que se le asigaron **únicamente permisos DML** (`SELECT, INSERT, UPDATE, DELETE`).
  * Denegación estricta de instrucciones DDL (`DENY ALTER, DROP`) para dificultar borrados accidentales de tablas clave como `Users` y `ExamHistory`.
* **Prevención de Riesgos (Inyección SQL):**
  A nivel de código / infraestructura, usamos _Entity Framework Core_. EF Core intercepta las llamadas de su proveedor y mapea todas las expresiones LINQ automáticamente transformándolas en consultas completamente **parametrizadas** (`sp_executesql`), anulando la viabilidad y los vectores tradicionales de una Inyección SQL, puesto que nunca se concatenan cadenas provenientes del usuario directamente al motor de base de datos.
* **Plan de Respaldo:**
  (Ambiente SQL Server)
  Para mantener en orden la persistencia ante desastres, la rutina debe constar de:
  1. **Respaldo Completo (Full Backup):** Ejecutar 1 vez a la semana a medianoche.
     * `BACKUP DATABASE [Verb-Master] TO DISK = 'C:\Backups\Verb-Master_Full.bak' WITH FORMAT;`
  2. **Respaldo Diferencial:** Ejecutar diariamente las transacciones modificadas desde el último full.
     * `BACKUP DATABASE [Verb-Master] TO DISK = 'C:\Backups\Verb-Master_Diff.bak' WITH DIFFERENTIAL;`
  3. **Respaldo de Registro de Transacciones (Log):** Ejecutables cada 4 horas para un Punto en el Tiempo (`Point in Time Restore`).
     * `BACKUP LOG [Verb-Master] TO DISK = 'C:\Backups\Verb-Master_Log.trn';`

## Unidad III: Refuerzo Opcional (Fragmentación de Base de Datos)
* **Evidencia entregada:** Script `04_Fragmentacion_Simulada.sql` y esta documentación.
* **Justificación:** Para cubrir a cabalidad los rubros teóricos de escalabilidad de sistemas corporativos, se planteó un caso hipotético de crecimiento masivo para la tabla de exámenes.
  * Se diseñó e implementó (en simulación académica) una **Función de Partición** (`pf_ExamHistory_ByYear`) y un **Esquema de Partición** (`ps_ExamHistory_ByYear`) enfocados en lograr **Fragmentación Horizontal**.
  * **Resultados en rendimiento:** Al particionar la tabla por año transcurrido (`Date`), las consultas gerenciales (ej. "¿Cuántos usuarios ganaron exámenes _este año_?") se dirigen de forma automatizada únicamente al grupo de archivos físicos (filegroup) configurado para 2024. Al eludir los años históricos (`Partition Elimination`), logramos consultas IO muchísimo más rápidas porque el motor no escanea secuencialmente todo el volumen gigante de datos obsoletos.

---

## Entrega Final: CRUD, UDFs, Triggers y Reportes
* **Evidencia entregada:** Script `05_SP_CRUD_UDF_Triggers_Reportes.sql` + integración en `Program.cs`.

### 5 Stored Procedures CRUD por tabla

Se crearon **5 SPs CRUD** (Insert, GetById, Update, Delete, List) para las **3 tablas principales**:

| Tabla | Insert | Read By ID | Update | Delete | List |
|---|---|---|---|---|---|
| `verb` | `sp_verb_Insert` | `sp_verb_GetById` | `sp_verb_Update` | `sp_verb_Delete` | `sp_verb_List` |
| `Users` | `sp_user_Insert` | `sp_user_GetById` | `sp_user_Update` | `sp_user_Delete` | `sp_user_List` |
| `ExamHistory` | `sp_exam_Insert` | `sp_exam_GetById` | `sp_exam_Update` | `sp_exam_Delete` | `sp_exam_List` |

**Características destacadas:**
- Todos incluyen `SET NOCOUNT ON` para optimización.
- Los SPs de Insert retornan el ID generado (`SCOPE_IDENTITY()`).
- Los SPs de List incluyen parámetros opcionales de búsqueda con `LIKE`.
- Los SPs de ExamHistory usan `INNER JOIN` con Users para incluir nombre del estudiante.
- `sp_user_Delete` maneja integridad referencial eliminando historial de exámenes asociado.

### 3 Funciones Escalares (UDF)

| Función | Parámetros | Retorno | Ejemplo |
|---|---|---|---|
| `fn_ClasificarPuntaje` | `@Score NVARCHAR(50)` | Clasificación textual | `dbo.fn_ClasificarPuntaje('8/10')` → `'Aprobado - Bien'` |
| `fn_ProgresoPorcentual` | `@Aprendidos INT, @Total INT` | Porcentaje decimal | `dbo.fn_ProgresoPorcentual(50, 145)` → `34.48` |
| `fn_NivelRacha` | `@Streak INT` | Nivel de racha | `dbo.fn_NivelRacha(15)` → `'En llamas'` |

### 3 Triggers

| Trigger | Tabla | Tipo | Propósito |
|---|---|---|---|
| `trg_after_exam_insert` | `ExamHistory` | `AFTER INSERT` | Actualiza automáticamente stats del usuario al terminar un examen |
| `trg_AuditNewUser` | `Users` | `AFTER INSERT` | Registra en `AuditLogs` cada nuevo usuario creado |
| `trg_PreventVerbDeleteWithSentences` | `verb` | `INSTEAD OF DELETE` | Previene eliminar verbos con oraciones de ejemplo vinculadas |

### 2 Stored Procedures de Reportes

| SP de Reporte | Técnicas SQL Usadas | Descripción |
|---|---|---|
| `sp_Report_RankingEstudiantes` | Subconsultas correlacionadas, UDFs, ORDER BY compuesto | Ranking de mejores estudiantes con promedio de notas, exámenes aprobados y porcentaje de progreso |
| `sp_Report_ActividadPorTipoExamen` | INNER JOIN, GROUP BY, HAVING, subconsultas, CASE/SUM | Análisis de actividad por tipo de quiz con porcentaje de aprobación y estudiante más activo |

### Integración con el Backend (.NET)

Todos los objetos se crean automáticamente al iniciar la aplicación mediante `ExecuteSqlRaw()` en `Program.cs`, usando `CREATE OR ALTER` para ser **idempotentes** (se pueden ejecutar múltiples veces sin errores). Adicionalmente, los triggers están registrados en `WebAppContext.cs` para compatibilidad con EF Core.