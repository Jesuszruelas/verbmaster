-- =======================================================
-- Unidad II: Programación procedimental (T-SQL)
-- Proyecto: VerbMaster
-- =======================================================

-- 1. Creación de Stored Procedure con Manejo de Transacciones
-- Contexto Real: Este SP recalcula de manera correcta el número de exámenes tomados y la racha del usuario de forma atómica y segura.
-- El algoritmo de racha cuenta días consecutivos con al menos un examen, terminando en hoy o ayer.
CREATE OR ALTER PROCEDURE sp_update_user_stats
    @UserId INT
AS
BEGIN
    SET NOCOUNT ON;
    
    -- Manejo estructurado de errores y transacciones (Nivel de aislamiento por defecto: Read Committed)
    BEGIN TRY
        BEGIN TRANSACTION;
        
        DECLARE @ExamsCount INT;
        DECLARE @Streak INT = 0;
        DECLARE @DayOffset INT = 0;
        DECLARE @CheckDate DATE;
        DECLARE @MostRecentDay DATE;
        
        -- Obtención de conteo de exámenes usando una variable
        SELECT @ExamsCount = COUNT(*) FROM ExamHistory WHERE UserId = @UserId;
        
        -- Obtener el día más reciente con un examen
        SELECT @MostRecentDay = MAX(CAST([Date] AS DATE)) FROM ExamHistory WHERE UserId = @UserId;
        
        -- La racha solo es válida si el último examen fue hoy o ayer
        IF @MostRecentDay IS NOT NULL AND @MostRecentDay >= DATEADD(DAY, -1, CAST(GETDATE() AS DATE))
        BEGIN
            -- Contar días consecutivos hacia atrás desde el día más reciente
            SET @DayOffset = 0;
            WHILE EXISTS (
                SELECT 1 FROM ExamHistory 
                WHERE UserId = @UserId 
                AND CAST([Date] AS DATE) = DATEADD(DAY, -@DayOffset, @MostRecentDay)
            )
            BEGIN
                SET @Streak = @Streak + 1;
                SET @DayOffset = @DayOffset + 1;
            END
        END
        
        -- Actualización del usuario con conteo exacto de exámenes y racha calculada
        UPDATE Users
        SET ExamsTaken = @ExamsCount,
            Streak = @Streak
        WHERE Id = @UserId;
        
        -- Compromiso de la transacción si todas las operaciones fueron exitosas
        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        -- Si existe una transacción activa en estado de error (XACT_STATE), hacemos Rollback
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        
        -- Re-arroja la excepción para el nivel superior
        THROW;
    END CATCH
END
GO

-- 2. Creación de Trigger asociado a ExamHistory
-- Contexto Real: Cuando un estudiante finaliza un examen y la API inserta el registro en 'ExamHistory', 
-- este disparador en la capa de datos actualiza el progreso y racha automáticamente llamando al SP.
CREATE OR ALTER TRIGGER trg_after_exam_insert
ON ExamHistory
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    
    -- Variables para el registro insertado
    DECLARE @InsertedUserId INT;
    
    -- Recupera el ID del usuario del registro insertado (para este caso real, se insertan uno a uno por usuario)
    SELECT TOP 1 @InsertedUserId = UserId FROM inserted;
    
    -- Si el identificador es válido, llama al Stored Procedure procedural creado anteriormente
    IF @InsertedUserId IS NOT NULL
    BEGIN
        EXEC sp_update_user_stats @UserId = @InsertedUserId;
    END
END
GO
