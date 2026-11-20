-- =======================================================
-- Unidad I: Extracción de datos (DQL y DDL Avanzado)
-- Proyecto: VerbMaster
-- =======================================================

-- 1. Creación de un Índice No Agrupado para optimizar búsquedas frecuentes
-- Contexto Real: Acelera el inicio de sesión y validación de usuarios que buscan repetidamente su correo.
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_users_email' AND object_id = OBJECT_ID('Users'))
BEGIN
    CREATE NONCLUSTERED INDEX idx_users_email ON Users(Email);
END
GO

-- 2. Creación de Vista con Campos Calculados y Subconsultas
-- Contexto Real: Las estadísticas de los usuarios se presentan en su perfil. Esta vista facilita a los administradores 
-- o analistas revisar rápidamente qué usuarios son más activos y cuál fue el resultado de su último examen.
CREATE OR ALTER VIEW vw_user_performance AS
SELECT 
    u.Id,
    u.Name,
    u.Email,
    -- Campo Calculado: Subconsulta para contar el total de exámenes del usuario
    (SELECT COUNT(*) FROM ExamHistory e WHERE e.UserId = u.Id) AS TotalExams,
    -- Campo Calculado: Subconsulta para obtener el último puntaje del usuario (basado en la fecha más reciente)
    (SELECT TOP 1 Score FROM ExamHistory e WHERE e.UserId = u.Id ORDER BY Date DESC) AS LastExamScore,
    u.Streak,
    u.VerbsLearned
FROM 
    Users u;
GO

-- 3. Uso y consulta de la Vista (DQL Avanzado simulando un reporte administrativo)
-- Selecciona todos los usuarios y su rendimiento mediante múltiples uniones virtuales y filtra.
SELECT TOP 10 
    Id, 
    Name, 
    Email, 
    TotalExams, 
    LastExamScore, 
    VerbsLearned 
FROM 
    vw_user_performance 
WHERE 
    TotalExams > 0 
ORDER BY 
    VerbsLearned DESC, TotalExams DESC;
GO
