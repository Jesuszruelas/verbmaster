-- =======================================================
-- Unidad III: Gestión de bases de datos
-- Proyecto: VerbMaster
-- Tema: Gestión de Usuarios, Privilegios (RBAC) y Plan de Respaldo 3-2-1
-- =======================================================

USE [Verb-Master]
GO

-- =======================================================
-- 3. Gestión de Usuarios y Privilegios (RBAC)
-- =======================================================

-- 3.1 Creación de Roles de Base de Datos
-- Se definen roles específicos para separar responsabilidades.
CREATE ROLE db_executor_student;
CREATE ROLE db_owner_admin;
GO

-- 3.2 Asignación de permisos al Estudiante (Principio de mínimo privilegio)
-- El estudiante solo puede leer el catálogo de verbos y gestionar su historial de examen.
GRANT SELECT ON dbo.verb TO db_executor_student;
GRANT INSERT, SELECT ON dbo.ExamHistory TO db_executor_student;
GO

-- 3.3 Asignación de Permisos de Administrador (Hereda control total)
-- Simulando la adición de un usuario administrador existente al rol de dueños.
-- Nota: En un entorno de producción, AdminUser_Rene sería un LOGIN mapeado a un USER.
IF NOT EXISTS (SELECT * FROM sys.database_principals WHERE name = 'AdminUser_Rene')
BEGIN
    CREATE USER [AdminUser_Rene] WITHOUT LOGIN;
END
GO
ALTER ROLE db_owner_admin ADD MEMBER [AdminUser_Rene];
GO

-- 3.4 Denegación explícita para estudiantes de alterar las estructuras y datos clave
DENY ALTER ON SCHEMA::dbo TO db_executor_student;
DENY UPDATE, DELETE ON dbo.verb TO db_executor_student;
GO

-- =======================================================
-- 3.1 Plan de Respaldo y Restauración (Estrategia 3-2-1)
-- =======================================================

-- La estrategia propuesta es:
-- Full Backup: Semanal (Domingos 00:00)
-- Diferencial: Diario (Lunes a Sábado 23:00)
-- Log Backup: Cada hora (Para Point-In-Time recovery)

-- Script de Evidencia (Ejecución de Backup Completo)
-- Simulamos la ejecución programada de un backup Full que protege toda la estructura.
BACKUP DATABASE [Verb-Master] 
TO DISK = 'C:\Backups\VerbMaster_Full.bak' 
WITH 
    FORMAT, 
    MEDIANAME = 'VerbMaster_Backups', 
    NAME = 'Full Backup of VerbMaster',
    STATS = 10;
GO

-- Script de Evidencia (Ejecución de Backup Diferencial - Opcional)
/*
BACKUP DATABASE [Verb-Master] 
TO DISK = 'C:\Backups\VerbMaster_Diff.bak' 
WITH DIFFERENTIAL,
    MEDIANAME = 'VerbMaster_Backups', 
    NAME = 'Differential Backup of VerbMaster';
GO
*/

-- Script de Evidencia (Ejecución de Backup de Logs - Opcional)
/*
BACKUP LOG [Verb-Master] 
TO DISK = 'C:\Backups\VerbMaster_Log.trn' 
WITH 
    MEDIANAME = 'VerbMaster_Backups', 
    NAME = 'Transaction Log Backup of VerbMaster';
GO
*/
