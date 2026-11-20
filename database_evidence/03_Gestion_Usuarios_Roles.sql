-- =======================================================
-- Unidad III: Gestión de bases de datos
-- Proyecto: VerbMaster
-- Tema: Creación de Usuarios, Roles y Permisos
-- =======================================================

-- 1. Creación de Inicio de Sesión (Login) y Usuario de Base de Datos
-- Contexto: La aplicación no debe conectarse como 'sa' o administrador, sino usar una cuenta con privilegios limitados.
USE [Verb-Master]
GO
-- Crear login de la aplicación
IF NOT EXISTS (SELECT * FROM sys.server_principals WHERE name = 'verbmaster_app_login')
BEGIN
    CREATE LOGIN verbmaster_app_login WITH PASSWORD = '<PASSWORD_SEGURO>';
END
GO

USE [Verb-Master]
GO
-- Crear el usuario para esa cuenta en nuestra base de datos
IF NOT EXISTS (SELECT * FROM sys.database_principals WHERE name = 'verbmaster_app_user')
BEGIN
    CREATE USER verbmaster_app_user FOR LOGIN verbmaster_app_login;
END
GO

-- 2. Creación de Rol Personalizado (Principio de Mínimo Privilegio)
-- Creamos un rol que solo tiene permisos de manejo de datos (DML) y lectura
IF NOT EXISTS (SELECT * FROM sys.database_principals WHERE name = 'verbmaster_app_role' AND type = 'R')
BEGIN
    CREATE ROLE verbmaster_app_role;
END
GO

-- 3. Asignación de Permisos de Datos
-- Permitimos SELECT, INSERT, UPDATE, DELETE en todo el esquema dbo
GRANT SELECT, INSERT, UPDATE, DELETE ON SCHEMA::dbo TO verbmaster_app_role;

-- 4. Prevención de Riesgos: Denegación de Permisos Estructurales (DDL)
-- Prevenimos que la aplicación altere o elimine tablas maliciosamente
-- (En SQL Server, denegar ALTER automáticamente quita el permiso de hacer DROP)
DENY ALTER ON SCHEMA::dbo TO verbmaster_app_role;
DENY CONTROL ON SCHEMA::dbo TO verbmaster_app_role;

-- Para tablas particularmente sensibles, aplicamos el DENY ALTER directamente por seguridad extra:
DENY ALTER ON OBJECT::dbo.Users TO verbmaster_app_role;
DENY ALTER ON OBJECT::dbo.ExamHistory TO verbmaster_app_role;
DENY ALTER ON OBJECT::dbo.VerbSentences TO verbmaster_app_role;
DENY ALTER ON OBJECT::dbo.verb TO verbmaster_app_role;

-- 5. Agregar el Usuario al Rol
ALTER ROLE verbmaster_app_role ADD MEMBER verbmaster_app_user;
GO

-- 6. Opcional (Auditoría / Trazabilidad): Verificación
-- SELECT dp.name AS PrincipalName, dp.type_desc AS PrincipalType, o.name AS ObjectName, p.permission_name, p.state_desc 
-- FROM sys.database_permissions p
-- JOIN sys.database_principals dp ON p.grantee_principal_id = dp.principal_id
-- LEFT JOIN sys.objects o ON p.major_id = o.object_id
-- WHERE dp.name = 'verbmaster_app_role';
