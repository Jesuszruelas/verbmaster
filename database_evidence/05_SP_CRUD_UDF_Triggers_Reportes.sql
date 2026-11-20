-- =======================================================
-- Unidad Final: Entregables Complementarios
-- Proyecto: VerbMaster
-- Contenido:
--   • 5 SP CRUD para tabla verb
--   • 5 SP CRUD para tabla Users
--   • 5 SP CRUD para tabla ExamHistory
--   • 3 Funciones Escalares (UDF)
--   • 2 Triggers adicionales (ya existe trg_after_exam_insert)
--   • 2 Stored Procedures de Reportes (JOINs + Subconsultas)
-- =======================================================

USE [Verb-Master];
GO

-- =====================================================
-- SECCIÓN 1: STORED PROCEDURES CRUD — Tabla "verb"
-- =====================================================

-- 1.1 Insertar verbo
CREATE OR ALTER PROCEDURE sp_verb_Insert
    @NameVerb      NVARCHAR(100),
    @Present       NVARCHAR(100),
    @Past          NVARCHAR(100),
    @Participle    NVARCHAR(100),
    @Translation   NVARCHAR(100),
    @Irregular     BIT,
    @Level         NVARCHAR(50),
    @Future        NVARCHAR(100),
    @Color         NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO verb (NameVerb, Present, Past, Participle, Translation, Irregular, [Level], Future, Color)
    VALUES (@NameVerb, @Present, @Past, @Participle, @Translation, @Irregular, @Level, @Future, @Color);

    SELECT SCOPE_IDENTITY() AS NewVerbId;
END;
GO

-- 1.2 Leer verbo por ID
CREATE OR ALTER PROCEDURE sp_verb_GetById
    @IdVerb INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT IdVerb, NameVerb, Present, Past, Participle, Translation, Irregular, [Level], Future, Color
    FROM verb
    WHERE IdVerb = @IdVerb;
END;
GO

-- 1.3 Actualizar verbo
CREATE OR ALTER PROCEDURE sp_verb_Update
    @IdVerb        INT,
    @NameVerb      NVARCHAR(100),
    @Present       NVARCHAR(100),
    @Past          NVARCHAR(100),
    @Participle    NVARCHAR(100),
    @Translation   NVARCHAR(100),
    @Irregular     BIT,
    @Level         NVARCHAR(50),
    @Future        NVARCHAR(100),
    @Color         NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE verb
    SET NameVerb     = @NameVerb,
        Present      = @Present,
        Past         = @Past,
        Participle   = @Participle,
        Translation  = @Translation,
        Irregular    = @Irregular,
        [Level]      = @Level,
        Future       = @Future,
        Color        = @Color
    WHERE IdVerb = @IdVerb;
END;
GO

-- 1.4 Eliminar verbo
CREATE OR ALTER PROCEDURE sp_verb_Delete
    @IdVerb INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM verb WHERE IdVerb = @IdVerb;
END;
GO

-- 1.5 Listar todos los verbos (con búsqueda opcional)
CREATE OR ALTER PROCEDURE sp_verb_List
    @SearchTerm NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT IdVerb, NameVerb, Present, Past, Participle, Translation, Irregular, [Level], Future, Color
    FROM verb
    WHERE @SearchTerm IS NULL
       OR NameVerb     LIKE '%' + @SearchTerm + '%'
       OR Translation  LIKE '%' + @SearchTerm + '%'
       OR Past         LIKE '%' + @SearchTerm + '%';
END;
GO


-- =====================================================
-- SECCIÓN 2: STORED PROCEDURES CRUD — Tabla "Users"
-- =====================================================

-- 2.1 Insertar usuario
CREATE OR ALTER PROCEDURE sp_user_Insert
    @Name          NVARCHAR(200),
    @Email         NVARCHAR(200),
    @PasswordHash  NVARCHAR(MAX),
    @Role          NVARCHAR(50) = 'User'
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO Users (Name, Email, PasswordHash, Role, VerbsLearned, Streak, ExamsTaken)
    VALUES (@Name, @Email, @PasswordHash, @Role, 0, 0, 0);

    SELECT SCOPE_IDENTITY() AS NewUserId;
END;
GO

-- 2.2 Leer usuario por ID
CREATE OR ALTER PROCEDURE sp_user_GetById
    @Id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT Id, Name, Email, Role, VerbsLearned, Streak, ExamsTaken, ProfilePicture
    FROM Users
    WHERE Id = @Id;
END;
GO

-- 2.3 Actualizar usuario
CREATE OR ALTER PROCEDURE sp_user_Update
    @Id     INT,
    @Name   NVARCHAR(200),
    @Email  NVARCHAR(200),
    @Role   NVARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Users
    SET Name  = @Name,
        Email = @Email,
        Role  = @Role
    WHERE Id = @Id;
END;
GO

-- 2.4 Eliminar usuario
CREATE OR ALTER PROCEDURE sp_user_Delete
    @Id INT
AS
BEGIN
    SET NOCOUNT ON;
    -- Eliminar historial de exámenes relacionado primero (integridad referencial)
    DELETE FROM ExamHistory WHERE UserId = @Id;
    DELETE FROM Users WHERE Id = @Id;
END;
GO

-- 2.5 Listar todos los usuarios (con búsqueda opcional)
CREATE OR ALTER PROCEDURE sp_user_List
    @SearchTerm NVARCHAR(200) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT Id, Name, Email, Role, VerbsLearned, Streak, ExamsTaken
    FROM Users
    WHERE @SearchTerm IS NULL
       OR Name  LIKE '%' + @SearchTerm + '%'
       OR Email LIKE '%' + @SearchTerm + '%';
END;
GO


-- =====================================================
-- SECCIÓN 3: STORED PROCEDURES CRUD — Tabla "ExamHistory"
-- =====================================================

-- 3.1 Insertar examen
CREATE OR ALTER PROCEDURE sp_exam_Insert
    @UserId  INT,
    @Date    DATETIME2,
    @Type    NVARCHAR(100),
    @Score   NVARCHAR(50),
    @Status  NVARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO ExamHistory (UserId, Date, Type, Score, Status)
    VALUES (@UserId, @Date, @Type, @Score, @Status);

    SELECT SCOPE_IDENTITY() AS NewExamId;
END;
GO

-- 3.2 Leer examen por ID
CREATE OR ALTER PROCEDURE sp_exam_GetById
    @Id INT
AS
BEGIN
    SET NOCOUNT ON;
    SELECT e.Id, e.UserId, u.Name AS UserName, e.Date, e.Type, e.Score, e.Status
    FROM ExamHistory e
    INNER JOIN Users u ON e.UserId = u.Id
    WHERE e.Id = @Id;
END;
GO

-- 3.3 Actualizar examen
CREATE OR ALTER PROCEDURE sp_exam_Update
    @Id      INT,
    @Score   NVARCHAR(50),
    @Status  NVARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE ExamHistory
    SET Score  = @Score,
        Status = @Status
    WHERE Id = @Id;
END;
GO

-- 3.4 Eliminar examen
CREATE OR ALTER PROCEDURE sp_exam_Delete
    @Id INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM ExamHistory WHERE Id = @Id;
END;
GO

-- 3.5 Listar exámenes (por usuario o todos)
CREATE OR ALTER PROCEDURE sp_exam_List
    @UserId INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT e.Id, e.UserId, u.Name AS UserName, e.Date, e.Type, e.Score, e.Status
    FROM ExamHistory e
    INNER JOIN Users u ON e.UserId = u.Id
    WHERE @UserId IS NULL OR e.UserId = @UserId
    ORDER BY e.Date DESC;
END;
GO


-- =====================================================
-- SECCIÓN 4: FUNCIONES ESCALARES (UDF) — 3 requeridas
-- =====================================================

-- F1: Clasificar el puntaje de un examen en categoría textual
-- Uso: SELECT dbo.fn_ClasificarPuntaje('8/10') → 'Aprobado - Bien'
CREATE OR ALTER FUNCTION fn_ClasificarPuntaje(@Score NVARCHAR(50))
RETURNS NVARCHAR(30)
AS
BEGIN
    DECLARE @Nota FLOAT;
    DECLARE @Pos INT = CHARINDEX('/', @Score);

    IF @Pos = 0 RETURN 'Sin datos';

    SET @Nota = CAST(LEFT(@Score, @Pos - 1) AS FLOAT) / CAST(SUBSTRING(@Score, @Pos + 1, LEN(@Score)) AS FLOAT) * 10;

    RETURN CASE
        WHEN @Nota >= 9  THEN 'Excelente'
        WHEN @Nota >= 7  THEN 'Aprobado - Bien'
        WHEN @Nota >= 5  THEN 'Aprobado - Suficiente'
        ELSE 'Reprobado'
    END;
END;
GO

-- F2: Calcular progreso porcentual de verbos aprendidos
-- Uso: SELECT dbo.fn_ProgresoPorcentual(50, 145) → 34.48
CREATE OR ALTER FUNCTION fn_ProgresoPorcentual(@Aprendidos INT, @Total INT)
RETURNS DECIMAL(5,2)
AS
BEGIN
    IF @Total = 0 RETURN 0.00;
    RETURN CAST(@Aprendidos AS DECIMAL(10,2)) / CAST(@Total AS DECIMAL(10,2)) * 100;
END;
GO

-- F3: Obtener nivel de racha del estudiante
-- Uso: SELECT dbo.fn_NivelRacha(15) → '🔥 En llamas'
CREATE OR ALTER FUNCTION fn_NivelRacha(@Streak INT)
RETURNS NVARCHAR(30)
AS
BEGIN
    RETURN CASE
        WHEN @Streak >= 30 THEN 'Leyenda'
        WHEN @Streak >= 15 THEN 'En llamas'
        WHEN @Streak >= 7  THEN 'Constante'
        WHEN @Streak >= 3  THEN 'Iniciando'
        ELSE 'Sin racha'
    END;
END;
GO


-- =====================================================
-- SECCIÓN 5: TRIGGERS ADICIONALES (2 faltantes)
-- Ya existe: trg_after_exam_insert (02_TSQL_Procedimientos.sql)
-- =====================================================

-- T2: Auditoría automática al insertar nuevos usuarios
--     Registra en AuditLogs cada vez que se crea una cuenta nueva.
CREATE OR ALTER TRIGGER trg_AuditNewUser
ON Users
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    INSERT INTO AuditLogs (UserId, Action, TableName, Timestamp, Details)
    SELECT 
        CAST(i.Id AS NVARCHAR(20)),
        'INSERT',
        'Users',
        GETUTCDATE(),
        CONCAT('Nuevo usuario registrado: ', i.Name, ' (', i.Email, ')')
    FROM inserted i;
END;
GO

-- T3: Prevenir eliminación de verbos que tienen oraciones de ejemplo relacionadas
--     Protege la integridad referencial a nivel de base de datos.
CREATE OR ALTER TRIGGER trg_PreventVerbDeleteWithSentences
ON verb
INSTEAD OF DELETE
AS
BEGIN
    SET NOCOUNT ON;

    -- Verificar si algún verbo a eliminar tiene oraciones vinculadas
    IF EXISTS (
        SELECT 1 
        FROM VerbSentences vs 
        INNER JOIN deleted d ON vs.VerbId = d.IdVerb
    )
    BEGIN
        RAISERROR('No se puede eliminar: uno o más verbos tienen oraciones de ejemplo vinculadas. Elimine las oraciones primero.', 16, 1);
        RETURN;
    END

    -- Si no tiene dependencias, permitir la eliminación
    DELETE v
    FROM verb v
    INNER JOIN deleted d ON v.IdVerb = d.IdVerb;
END;
GO


-- =====================================================
-- SECCIÓN 6: STORED PROCEDURES DE REPORTES (2 requeridos)
-- Con JOINs y Subconsultas
-- =====================================================

-- R1: Ranking de mejores estudiantes
--     Usa subconsulta correlacionada para calcular el promedio de notas
--     y JOIN implícito con la vista de rendimiento.
CREATE OR ALTER PROCEDURE sp_Report_RankingEstudiantes
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        u.Id,
        u.Name AS Estudiante,
        u.Email,
        u.ExamsTaken AS ExamenesRealizados,
        u.VerbsLearned AS VerbosAprendidos,
        u.Streak AS Racha,
        dbo.fn_NivelRacha(u.Streak) AS NivelRacha,
        -- Subconsulta: Promedio de calificación numérica
        (
            SELECT AVG(
                CAST(LEFT(e.Score, CHARINDEX('/', e.Score) - 1) AS FLOAT) /
                CAST(SUBSTRING(e.Score, CHARINDEX('/', e.Score) + 1, LEN(e.Score)) AS FLOAT) * 10
            )
            FROM ExamHistory e
            WHERE e.UserId = u.Id
              AND CHARINDEX('/', e.Score) > 0
        ) AS PromedioNota,
        -- Subconsulta: Último examen
        (
            SELECT TOP 1 e2.Score 
            FROM ExamHistory e2 
            WHERE e2.UserId = u.Id 
            ORDER BY e2.Date DESC
        ) AS UltimoExamen,
        -- Subconsulta: Total de exámenes aprobados
        (
            SELECT COUNT(*) 
            FROM ExamHistory e3 
            WHERE e3.UserId = u.Id 
              AND e3.Status = 'Aprobado'
        ) AS ExamenesAprobados,
        dbo.fn_ProgresoPorcentual(u.VerbsLearned, (SELECT COUNT(*) FROM verb)) AS PorcentajeProgreso
    FROM Users u
    WHERE u.ExamsTaken > 0
    ORDER BY PromedioNota DESC, ExamenesRealizados DESC;
END;
GO

-- R2: Reporte de actividad por tipo de examen
--     Usa JOINs, GROUP BY, HAVING y funciones de agregación.
CREATE OR ALTER PROCEDURE sp_Report_ActividadPorTipoExamen
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        e.Type AS TipoExamen,
        COUNT(*) AS TotalRealizados,
        SUM(CASE WHEN e.Status = 'Aprobado' THEN 1 ELSE 0 END) AS Aprobados,
        SUM(CASE WHEN e.Status = 'Reprobado' THEN 1 ELSE 0 END) AS Reprobados,
        CAST(
            SUM(CASE WHEN e.Status = 'Aprobado' THEN 1.0 ELSE 0 END) / COUNT(*) * 100
            AS DECIMAL(5,2)
        ) AS PorcentajeAprobacion,
        -- Subconsulta: Mejor puntaje en este tipo de examen
        (
            SELECT TOP 1 sub.Score
            FROM ExamHistory sub
            WHERE sub.Type = e.Type
            ORDER BY CAST(LEFT(sub.Score, CHARINDEX('/', sub.Score) - 1) AS FLOAT) DESC
        ) AS MejorPuntaje,
        -- JOIN: Nombre del estudiante con más exámenes de este tipo
        (
            SELECT TOP 1 u.Name
            FROM ExamHistory sub2
            INNER JOIN Users u ON sub2.UserId = u.Id
            WHERE sub2.Type = e.Type
            GROUP BY u.Name
            ORDER BY COUNT(*) DESC
        ) AS EstudianteMasActivo
    FROM ExamHistory e
    INNER JOIN Users u ON e.UserId = u.Id
    GROUP BY e.Type
    HAVING COUNT(*) >= 1
    ORDER BY TotalRealizados DESC;
END;
GO

-- =====================================================
-- VERIFICACIÓN: Listar todos los objetos creados
-- =====================================================
-- SELECT name, type_desc FROM sys.objects 
-- WHERE type IN ('P','FN','TR','V') AND is_ms_shipped = 0
-- ORDER BY type_desc, name;
