-- =======================================================
-- Unidad III: Gestión de bases de datos (Refuerzo Opcional)
-- Proyecto: VerbMaster
-- Tema: Simulación de Fragmentación / Particionamiento de Datos
-- =======================================================

-- CONTEXTO:
-- A medida que VerbMaster crezca, la tabla 'ExamHistory' acumulará miles 
-- de registros diariamente. Para mantener consultas rápidas y facilitar 
-- el mantenimiento (archivar datos viejos), aplicamos "Fragmentación Horizontal"
-- particionando la tabla por rangos de fecha (mensual o anual).

USE [Verb-Master]
GO

-- 1. Crear Filegroups (Grupos de Archivos) lógicos para almacenar los fragmentos físicamente separados
-- En un entorno de producción, estos apuntarían a discos distintos para mejorar el I/O.
-- NOTA: Requiere permisos de sysadmin, aquí es una simulación de la estructura.
IF NOT EXISTS (SELECT 1 FROM sys.filegroups WHERE name = 'FG_Exams_2023')
    ALTER DATABASE [Verb-Master] ADD FILEGROUP FG_Exams_2023;

IF NOT EXISTS (SELECT 1 FROM sys.filegroups WHERE name = 'FG_Exams_2024')
    ALTER DATABASE [Verb-Master] ADD FILEGROUP FG_Exams_2024;

IF NOT EXISTS (SELECT 1 FROM sys.filegroups WHERE name = 'FG_Exams_Future')
    ALTER DATABASE [Verb-Master] ADD FILEGROUP FG_Exams_Future;
GO

-- Omitimos la adición de archivos físicos (ADD FILE) porque depende de las rutas absolutas del servidor,
-- pero conceptualmente el DBA asociaría '.ndf' a cada FG aquí.

-- 2. Crear una Función de Partición
-- Esta función define los límites lógicos de los fragmentos basados en la columna de fecha (Date).
-- Todo antes de 2024 va a una partición, lo de 2024 a otra, y lo posterior a otra.
IF NOT EXISTS (SELECT 1 FROM sys.partition_functions WHERE name = 'pf_ExamHistory_ByYear')
BEGIN
    CREATE PARTITION FUNCTION pf_ExamHistory_ByYear (DATETIME2)
    AS RANGE RIGHT FOR VALUES 
    (
        '2024-01-01T00:00:00.000', -- Partition 1: < 2024 (Histórico)
        '2025-01-01T00:00:00.000'  -- Partition 2: >= 2024 y < 2025 (Actual)
                                   -- Partition 3: >= 2025 (Futuro)
    );
END
GO

-- 3. Crear un Esquema de Partición
-- Este esquema mapea los fragmentos lógicos definidos en la función a los Filegroups físicos correspondientes.
IF NOT EXISTS (SELECT 1 FROM sys.partition_schemes WHERE name = 'ps_ExamHistory_ByYear')
BEGIN
    CREATE PARTITION SCHEME ps_ExamHistory_ByYear
    AS PARTITION pf_ExamHistory_ByYear
    TO (FG_Exams_2023, FG_Exams_2024, FG_Exams_Future); 
    -- Si los FG no se pudieron crear físicamente por permisos en la LocalDB, 
    -- usamos [PRIMARY] como fallback simulando que están dispersos lógicamente:
    -- TO ([PRIMARY], [PRIMARY], [PRIMARY]);
END
GO

-- 4. Justificación y Resultado Esperado
-- Para re-crear la tabla 'ExamHistory' sobre un fragmento (Particionada), se crearía así:
/*
CREATE TABLE ExamHistory_Partitioned
(
    Id int IDENTITY(1,1),
    UserId int NOT NULL,
    Date datetime2 NOT NULL,
    Type nvarchar(max) NOT NULL,
    Score nvarchar(max) NOT NULL,
    Status nvarchar(max) NOT NULL,
    CONSTRAINT PK_ExamHistory_Partitioned PRIMARY KEY CLUSTERED (Id, Date) -- La clave de partición (Date) debe ser parte del PK
) ON ps_ExamHistory_ByYear(Date); 
*/

-- Ventajas demostradas de la Fragmentación:
-- 1. Consultas sobre exámenes del año actual ('2024') solo escanearán el disco/filegroup de la partición 2 (Partition Elimination), acelerando drásticamente el reporte administrativo.
-- 2. Facilita los respaldos parciales (Filegroup Backup), se puede respaldar solo los datos actuales sin tocar años pasados.
