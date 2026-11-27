using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Server.Kestrel.Core;
using VerbMaster.Context;
using VerbMaster.Models;
using VerbMaster.Services;
using VerbMaster.Services.Interfaces;
using VerbMaster.Middleware;
using VerbMaster.HealthChecks;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.ResponseCompression;
using HealthChecks.UI.Client;
using Microsoft.Extensions.FileProviders;
using Npgsql;
using System.IO.Compression;

namespace VerbMaster
{
    public class Program
    {
        private static string ResolvePostgresConnectionString(IConfiguration configuration)
        {
            var envUrl = Environment.GetEnvironmentVariable("DATABASE_URL");
            if (!string.IsNullOrWhiteSpace(envUrl) &&
                (envUrl.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) ||
                 envUrl.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase)))
            {
                var uri = new Uri(envUrl);
                var userInfo = uri.UserInfo.Split(':', 2);
                var builder = new NpgsqlConnectionStringBuilder
                {
                    Host = uri.Host,
                    Port = uri.Port > 0 ? uri.Port : 5432,
                    Database = uri.AbsolutePath.TrimStart('/'),
                    Username = Uri.UnescapeDataString(userInfo[0]),
                    Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : "",
                    SslMode = uri.Host.EndsWith(".railway.internal", StringComparison.OrdinalIgnoreCase)
                        ? SslMode.Prefer
                        : SslMode.Require
                };
                return builder.ToString();
            }

            var configuredConn = !string.IsNullOrWhiteSpace(envUrl)
                ? envUrl
                : configuration.GetConnectionString("Conexion");
            if (!string.IsNullOrWhiteSpace(configuredConn))
            {
                return configuredConn;
            }

            var pgPass = Environment.GetEnvironmentVariable("PGPASSWORD");
            return string.IsNullOrEmpty(pgPass)
                ? "Host=localhost;Port=5432;Database=verbmaster;Username=postgres"
                : $"Host=localhost;Port=5432;Database=verbmaster;Username=postgres;Password={pgPass}";
        }

        public static void Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);
            builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);

            var portEnv = Environment.GetEnvironmentVariable("PORT");
            if (!string.IsNullOrWhiteSpace(portEnv))
            {
                builder.WebHost.UseUrls($"http://0.0.0.0:{portEnv}");
            }

            var connectionString = ResolvePostgresConnectionString(builder.Configuration);

            // Controllers, Caching, Compression & JSON serialization
            builder.Services.AddMemoryCache();
            builder.Services.AddResponseCompression(options =>
            {
                options.EnableForHttps = true;
                options.Providers.Add<BrotliCompressionProvider>();
                options.Providers.Add<GzipCompressionProvider>();
                options.MimeTypes = ResponseCompressionDefaults.MimeTypes.Concat(new[]
                {
                    "application/json",
                    "application/manifest+json",
                    "image/svg+xml"
                });
            });
            builder.Services.Configure<BrotliCompressionProviderOptions>(o => o.Level = CompressionLevel.Fastest);
            builder.Services.Configure<GzipCompressionProviderOptions>(o => o.Level = CompressionLevel.Fastest);

            builder.Services.AddControllers()
                .AddJsonOptions(options =>
                {
                    options.JsonSerializerOptions.PropertyNamingPolicy = null; // Preserve PascalCase
                });
            builder.Services.AddEndpointsApiExplorer();
            builder.Services.AddSwaggerGen();
            builder.Services.AddHttpClient();
            builder.Services.AddHttpContextAccessor();

            // Health Checks (PostgreSQL + Free Dictionary API)
            builder.Services.AddHealthChecks()
                .AddCheck<DictionaryHealthCheck>("Free Dictionary API")
                .AddNpgSql(connectionString, name: "PostgreSQL Cloud DB")
                .AddDbContextCheck<WebAppContext>("Database");

            // Dependency Injection - Services
            builder.Services.AddSingleton<IEmailSender, EmailSenderService>();
            builder.Services.AddSingleton<IGoogleTokenVerifier, GoogleTokenVerifier>();
            builder.Services.AddScoped<INotificationClient, NotificationClient>();
            builder.Services.AddScoped<IUserService, UserService>();
            builder.Services.AddScoped<IVerbService, VerbService>();
            builder.Services.AddScoped<ISentenceService, SentenceService>();
            builder.Services.AddScoped<IHistoryService, HistoryService>();
            builder.Services.AddScoped<IExamService, ExamService>();

            // Request Size Limits
            builder.Services.Configure<KestrelServerOptions>(options =>
            {
                options.Limits.MaxRequestBodySize = 52428800; // 50MB
            });
            builder.Services.Configure<FormOptions>(options =>
            {
                options.ValueLengthLimit = 52428800;
                options.MultipartBodyLengthLimit = 52428800;
                options.MemoryBufferThreshold = 52428800;
            });

            // CORS (Local dev in Development + explicit Vercel & Railway origins)
            var isDevEnv = builder.Environment.IsDevelopment();
            var configuredCorsOrigins = (Environment.GetEnvironmentVariable("CORS_ORIGINS") ?? string.Empty)
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            var explicitAllowedOrigins = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            {
                "https://verbmaster-1.vercel.app",
                "https://verbmaster-web-production.up.railway.app",
                "https://verbmaster-api-production.up.railway.app",
                "https://verbmaster-notifications-production.up.railway.app"
            };
            foreach (var extraOrigin in configuredCorsOrigins)
            {
                explicitAllowedOrigins.Add(extraOrigin.TrimEnd('/'));
            }

            builder.Services.AddCors(options =>
            {
                options.AddPolicy("AllowStrict", policyBuilder =>
                {
                    policyBuilder.SetIsOriginAllowed(origin =>
                            string.IsNullOrEmpty(origin) ||
                            (isDevEnv && (
                                origin == "null" ||
                                origin.StartsWith("http://127.0.0.1:", StringComparison.OrdinalIgnoreCase) ||
                                origin.StartsWith("http://localhost:", StringComparison.OrdinalIgnoreCase)
                            )) ||
                            explicitAllowedOrigins.Contains(origin.TrimEnd('/')))
                        .AllowAnyMethod()
                        .AllowAnyHeader()
                        .AllowCredentials();
                });
            });

            // Per-IP Rate Limiting for Login, Registration & Password Reset
            builder.Services.AddRateLimiter(options =>
            {
                options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

                options.AddPolicy("LoginLimiter", httpContext =>
                {
                    var key = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
                    return RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 10,
                        Window = TimeSpan.FromMinutes(1),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    });
                });

                options.AddPolicy("RegisterLimiter", httpContext =>
                {
                    var key = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
                    return RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 5,
                        Window = TimeSpan.FromMinutes(5),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    });
                });

                options.AddPolicy("ResetLimiter", httpContext =>
                {
                    var key = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
                    return RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 5,
                        Window = TimeSpan.FromMinutes(10),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    });
                });

                options.AddPolicy("DictionaryLimiter", httpContext =>
                {
                    var key = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
                    return RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 30,
                        Window = TimeSpan.FromMinutes(1),
                        QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                        QueueLimit = 0
                    });
                });
            });

            // JWT Authentication
            var jwtKey = JwtConfigHelper.ResolveKey(builder.Configuration, throwIfMissing: !builder.Environment.IsDevelopment());
            builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
                .AddJwtBearer(options =>
                {
                    options.TokenValidationParameters = new TokenValidationParameters
                    {
                        ValidateIssuer = true,
                        ValidateAudience = true,
                        ValidateLifetime = true,
                        ValidateIssuerSigningKey = true,
                        ValidIssuer = JwtConfigHelper.ResolveIssuer(builder.Configuration),
                        ValidAudience = JwtConfigHelper.ResolveAudience(builder.Configuration),
                        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
                    };
                    options.Events = new JwtBearerEvents
                    {
                        OnMessageReceived = context =>
                        {
                            if (string.IsNullOrEmpty(context.Token) &&
                                context.Request.Cookies.TryGetValue("vm_jwt", out var cookieToken))
                            {
                                context.Token = cookieToken;
                            }
                            return Task.CompletedTask;
                        },
                        OnTokenValidated = async context =>
                        {
                            var userIdRaw = context.Principal?.FindFirst("id")?.Value;
                            if (!int.TryParse(userIdRaw, out int userId))
                            {
                                context.Fail("Token sin identificador de usuario.");
                                return;
                            }

                            var tvRaw = context.Principal?.FindFirst("tv")?.Value;
                            int tokenVersion = int.TryParse(tvRaw, out int parsedTv) ? parsedTv : 0;

                            var db = context.HttpContext.RequestServices.GetRequiredService<WebAppContext>();
                            var currentVersion = await db.Users
                                .AsNoTracking()
                                .Where(u => u.Id == userId)
                                .Select(u => (int?)u.TokenVersion)
                                .FirstOrDefaultAsync();

                            if (!currentVersion.HasValue || currentVersion.Value != tokenVersion)
                            {
                                context.Fail("Sesión revocada o expirada. Inicia sesión nuevamente.");
                            }
                        }
                    };
                });

            // PostgreSQL DbContext (Npgsql)
            builder.Services.AddDbContext<WebAppContext>(options =>
            {
                options.UseNpgsql(connectionString);
            });

            var app = builder.Build();

            // Exception Handling Middleware
            app.UseMiddleware<ExceptionMiddleware>();

            if (app.Environment.IsDevelopment())
            {
                app.UseSwagger();
                app.UseSwaggerUI();
            }

            // Security Response Headers
            app.Use(async (context, next) =>
            {
                context.Response.Headers["X-Content-Type-Options"] = "nosniff";
                context.Response.Headers["X-Frame-Options"] = "DENY";
                context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
                context.Response.Headers["Permissions-Policy"] = "camera=(), geolocation=(), microphone=(self)";
                context.Response.Headers["Content-Security-Policy"] =
                    "default-src 'self'; " +
                    "script-src 'self' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://accounts.google.com; " +
                    "script-src-attr 'none'; " +
                    "style-src 'self' https://cdnjs.cloudflare.com https://fonts.googleapis.com https://accounts.google.com; " +
                    "font-src 'self' data: https://cdnjs.cloudflare.com https://fonts.gstatic.com; " +
                    "img-src 'self' data: blob: https:; " +
                    "media-src 'self' data: blob: https:; " +
                    "frame-src 'self' https://accounts.google.com; " +
                    "connect-src 'self' https://verbmaster-api-production.up.railway.app https://verbmaster-notifications-production.up.railway.app https://api.dictionaryapi.dev https://accounts.google.com https://oauth2.googleapis.com http://127.0.0.1:* http://localhost:*; " +
                    "worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
                await next();
            });

            app.UseResponseCompression();
            app.UseRateLimiter();
            app.UseCors("AllowStrict");
            app.UseAuthentication();
            app.UseAuthorization();

            var frontendPath = Path.GetFullPath(Path.Combine(builder.Environment.ContentRootPath, "../frontend"));
            if (Directory.Exists(frontendPath))
            {
                var fileProvider = new PhysicalFileProvider(frontendPath);

                app.UseDefaultFiles(new DefaultFilesOptions
                {
                    FileProvider = fileProvider,
                    RequestPath = ""
                });

                app.UseStaticFiles(new StaticFileOptions
                {
                    FileProvider = fileProvider,
                    RequestPath = "",
                    OnPrepareResponse = ctx =>
                    {
                        var response = ctx.Context.Response;
                        var contentType = response.ContentType;
                        if (!string.IsNullOrEmpty(contentType))
                        {
                            if (contentType.StartsWith("text/", StringComparison.OrdinalIgnoreCase) ||
                                contentType.Contains("javascript", StringComparison.OrdinalIgnoreCase) ||
                                contentType.Contains("json", StringComparison.OrdinalIgnoreCase))
                            {
                                response.ContentType = contentType.Split(';')[0] + "; charset=utf-8";
                            }
                        }
                    }
                });
            }
            else
            {
                app.MapGet("/", () => Results.Ok(new
                {
                    service = "VerbMaster API (.NET 8 + PostgreSQL)",
                    status = "online",
                    health = "/api/health"
                }));
            }

            app.MapControllers();

            // Health Checks
            app.MapHealthChecks("/api/health", new HealthCheckOptions
            {
                ResponseWriter = UIResponseWriter.WriteHealthCheckUIResponse
            });

            // PostgreSQL Schema Initialization, PL/pgSQL Objects & Seed Data
            InitializePostgreSqlDatabase(app);

            app.Run();
        }

        private static void EnsureBaselineHistoryForLegacyDatabase(WebAppContext context)
        {
            const string initialMigrationId = "20261126030615_InitialSchema";
            var conn = context.Database.GetDbConnection();
            bool shouldClose = conn.State != System.Data.ConnectionState.Open;
            if (shouldClose) conn.Open();

            try
            {
                static bool TableExists(System.Data.Common.DbConnection c, string tableName)
                {
                    using var cmd = c.CreateCommand();
                    cmd.CommandText = "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = @t);";
                    var p = cmd.CreateParameter();
                    p.ParameterName = "@t";
                    p.Value = tableName;
                    cmd.Parameters.Add(p);
                    return Convert.ToBoolean(cmd.ExecuteScalar());
                }

                bool usersTableExists = TableExists(conn, "Users");
                bool historyTableExists = TableExists(conn, "__EFMigrationsHistory");

                if (usersTableExists && !historyTableExists)
                {
                    // Ensure all baseline columns exist on legacy EnsureCreated() PostgreSQL database
                    context.Database.ExecuteSqlRaw(@"
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""LastActivity"" timestamp with time zone NULL;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""PasswordResetTokenHash"" text NULL;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""PasswordResetExpiresUtc"" timestamp with time zone NULL;
                        ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""TokenVersion"" integer NOT NULL DEFAULT 0;
                        ALTER TABLE ""ExamHistory"" ADD COLUMN IF NOT EXISTS ""TotalQuestions"" integer NOT NULL DEFAULT 10;
                        CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON ""Users"" (""Email"");
                        CREATE TABLE IF NOT EXISTS ""__EFMigrationsHistory"" (
                            ""MigrationId"" character varying(150) NOT NULL,
                            ""ProductVersion"" character varying(32) NOT NULL,
                            CONSTRAINT ""PK___EFMigrationsHistory"" PRIMARY KEY (""MigrationId"")
                        );
                    ");

                    using var insertCmd = conn.CreateCommand();
                    insertCmd.CommandText = @"INSERT INTO ""__EFMigrationsHistory"" (""MigrationId"", ""ProductVersion"") VALUES (@id, @ver) ON CONFLICT (""MigrationId"") DO NOTHING;";
                    var pId = insertCmd.CreateParameter();
                    pId.ParameterName = "@id";
                    pId.Value = initialMigrationId;
                    insertCmd.Parameters.Add(pId);
                    var pVer = insertCmd.CreateParameter();
                    pVer.ParameterName = "@ver";
                    pVer.Value = "9.0.11";
                    insertCmd.Parameters.Add(pVer);
                    insertCmd.ExecuteNonQuery();
                }
            }
            finally
            {
                if (shouldClose && conn.State == System.Data.ConnectionState.Open)
                {
                    conn.Close();
                }
            }
        }

        private static void InitializePostgreSqlDatabase(WebApplication app)
        {
            if (EF.IsDesignTime) return;

            using var scope = app.Services.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<WebAppContext>();

            try
            {
                if (context.Database.IsRelational())
                {
                    EnsureBaselineHistoryForLegacyDatabase(context);
                    context.Database.Migrate();
                }
                else
                {
                    context.Database.EnsureCreated();
                }

                // Ensure unique email index and legacy compatibility columns if ever missing
                try
                {
                    context.Database.ExecuteSqlRaw(@"
                        CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON ""Users"" (""Email"");
                    ");
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[PostgreSQL Init Warning] Schema index check failed: {ex.Message}");
                }

                // View: vw_user_performance
                try
                {
                    context.Database.ExecuteSqlRaw(@"
                        CREATE OR REPLACE VIEW vw_user_performance AS
                        SELECT
                            u.""Id"",
                            u.""Name"",
                            u.""Email"",
                            (SELECT COUNT(*) FROM ""ExamHistory"" e WHERE e.""UserId"" = u.""Id"") AS ""TotalExams"",
                            (SELECT e.""Score"" FROM ""ExamHistory"" e WHERE e.""UserId"" = u.""Id"" ORDER BY e.""Date"" DESC LIMIT 1) AS ""LastExamScore"",
                            u.""Streak"",
                            u.""VerbsLearned"",
                            u.""LastActivity""
                        FROM ""Users"" u;
                    ");
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[PostgreSQL Init Warning] View vw_user_performance creation failed: {ex.Message}");
                }

                // PL/pgSQL Scalar Functions
                try
                {
                    context.Database.ExecuteSqlRaw(@"
                        CREATE OR REPLACE FUNCTION fn_clasificar_puntaje(p_score TEXT)
                        RETURNS TEXT AS $$
                        DECLARE
                            v_num DOUBLE PRECISION;
                            v_den DOUBLE PRECISION;
                            v_nota DOUBLE PRECISION;
                        BEGIN
                            IF p_score IS NULL OR POSITION('/' IN p_score) = 0 THEN
                                RETURN 'Sin datos';
                            END IF;
                            v_num := CAST(SPLIT_PART(p_score, '/', 1) AS DOUBLE PRECISION);
                            v_den := NULLIF(CAST(SPLIT_PART(p_score, '/', 2) AS DOUBLE PRECISION), 0);
                            IF v_den IS NULL THEN RETURN 'Sin datos'; END IF;
                            v_nota := (v_num / v_den) * 10.0;
                            IF v_nota >= 9 THEN RETURN 'Excelente';
                            ELSIF v_nota >= 7 THEN RETURN 'Aprobado - Bien';
                            ELSIF v_nota >= 5 THEN RETURN 'Aprobado - Suficiente';
                            ELSE RETURN 'Reprobado';
                            END IF;
                        END;
                        $$ LANGUAGE plpgsql;

                        CREATE OR REPLACE FUNCTION fn_progreso_porcentual(p_aprendidos INT, p_total INT)
                        RETURNS NUMERIC(5,2) AS $$
                        BEGIN
                            IF p_total IS NULL OR p_total = 0 THEN RETURN 0.00; END IF;
                            RETURN ROUND((p_aprendidos::NUMERIC / p_total::NUMERIC) * 100.0, 2);
                        END;
                        $$ LANGUAGE plpgsql;

                        CREATE OR REPLACE FUNCTION fn_nivel_racha(p_streak INT)
                        RETURNS TEXT AS $$
                        BEGIN
                            IF p_streak >= 30 THEN RETURN 'Leyenda';
                            ELSIF p_streak >= 15 THEN RETURN 'En llamas';
                            ELSIF p_streak >= 7 THEN RETURN 'Constante';
                            ELSIF p_streak >= 3 THEN RETURN 'Iniciando';
                            ELSE RETURN 'Sin racha';
                            END IF;
                        END;
                        $$ LANGUAGE plpgsql;
                    ");
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[PostgreSQL Init Warning] PL/pgSQL functions creation failed: {ex.Message}");
                }

                // PL/pgSQL Triggers
                try
                {
                    context.Database.ExecuteSqlRaw(@"
                        CREATE OR REPLACE FUNCTION fn_trg_audit_new_user()
                        RETURNS TRIGGER AS $$
                        BEGIN
                            INSERT INTO ""AuditLogs"" (""UserId"", ""Action"", ""TableName"", ""Timestamp"", ""Details"")
                            VALUES (
                                NEW.""Id""::TEXT,
                                'INSERT',
                                'Users',
                                NOW() AT TIME ZONE 'UTC',
                                CONCAT('Nuevo usuario registrado: ', NEW.""Name"", ' (', NEW.""Email"", ')')
                            );
                            RETURN NEW;
                        END;
                        $$ LANGUAGE plpgsql;

                        DROP TRIGGER IF EXISTS trg_audit_new_user ON ""Users"";
                        CREATE TRIGGER trg_audit_new_user
                        AFTER INSERT ON ""Users""
                        FOR EACH ROW EXECUTE FUNCTION fn_trg_audit_new_user();

                        CREATE OR REPLACE FUNCTION fn_trg_prevent_verb_delete_with_sentences()
                        RETURNS TRIGGER AS $$
                        BEGIN
                            IF EXISTS (SELECT 1 FROM ""VerbSentences"" vs WHERE vs.""VerbId"" = OLD.""IdVerb"") THEN
                                RAISE EXCEPTION 'No se puede eliminar: el verbo tiene oraciones de ejemplo vinculadas.';
                            END IF;
                            RETURN OLD;
                        END;
                        $$ LANGUAGE plpgsql;

                        DROP TRIGGER IF EXISTS trg_prevent_verb_delete_with_sentences ON verb;
                        CREATE TRIGGER trg_prevent_verb_delete_with_sentences
                        BEFORE DELETE ON verb
                        FOR EACH ROW EXECUTE FUNCTION fn_trg_prevent_verb_delete_with_sentences();
                    ");
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[PostgreSQL Init Warning] Triggers creation failed: {ex.Message}");
                }

                var seedDemoEnabled = app.Environment.IsDevelopment() ||
                    string.Equals(Environment.GetEnvironmentVariable("ENABLE_DEMO_SEED"), "true", StringComparison.OrdinalIgnoreCase);

                if (seedDemoEnabled)
                {
                    // Seed Users (only in Development or when ENABLE_DEMO_SEED=true)
                    SeedUsers(context);
                }

                // Seed all 210 Verbs from Data/verbs_seed.json (adds any missing verbs)
                SeedVerbs(context);

                // Seed Contextual Sentences from Data/sentences_seed.json (adds any missing sentences)
                SeedSentences(context);

                if (seedDemoEnabled)
                {
                    // Seed sample progress & MongoDB welcome notifications for dev test accounts if missing
                    SeedSampleProgress(context, scope.ServiceProvider);
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine("PostgreSQL Initialization Warning: " + ex.Message);
            }
        }

        private static void SeedUsers(WebAppContext context)
        {
            var seedSpecs = new (string Name, string Email, string Password, string Role, string SchoolRole)[]
            {
                ("Administrador", "admin@verbmaster.com", "admin123", "Admin", "Teacher"),
                ("Usuario Prueba", "user@verbmaster.com", "user123", "User", "Student"),
                ("Jesus", "jesus@gmail.com", "123", "Admin", "Teacher"),
                ("Jesus VerbMaster", "jesus@verbmaster.com", "123", "Admin", "Teacher")
            };

            foreach (var spec in seedSpecs)
            {
                var existing = context.Users.FirstOrDefault(u => u.Email == spec.Email);
                if (existing == null)
                {
                    context.Users.Add(new User
                    {
                        Name = spec.Name,
                        Email = spec.Email,
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword(spec.Password),
                        Role = spec.Role,
                        SchoolRole = spec.SchoolRole,
                        LastActivity = DateTime.UtcNow
                    });
                }
                else if (existing.Role != spec.Role)
                {
                    existing.Role = spec.Role;
                }
            }
            context.SaveChanges();
        }

        private static string? ResolveSeedFile(string fileName)
        {
            var candidates = new[]
            {
                Path.Combine(AppContext.BaseDirectory, "Data", fileName),
                Path.Combine(Directory.GetCurrentDirectory(), "Data", fileName)
            };
            return candidates.FirstOrDefault(File.Exists);
        }

        private class VerbSeedItem
        {
            public string NameVerb { get; set; } = "";
            public string Present { get; set; } = "";
            public string Past { get; set; } = "";
            public string Participle { get; set; } = "";
            public string Future { get; set; } = "";
            public string Translation { get; set; } = "";
            public bool Irregular { get; set; }
            public string Level { get; set; } = "comun";
            public string? Color { get; set; }
        }

        private class SentenceSeedItem
        {
            public string NameVerb { get; set; } = "";
            public string Sentence { get; set; } = "";
            public string CorrectWord { get; set; } = "";
            public string Translation { get; set; } = "";
        }

        private static void SeedVerbs(WebAppContext context)
        {
            var existingNames = context.verb
                .Select(v => v.NameVerb.ToLower())
                .ToHashSet();

            var seedPath = ResolveSeedFile("verbs_seed.json");
            if (seedPath != null)
            {
                var json = File.ReadAllText(seedPath);
                var items = System.Text.Json.JsonSerializer.Deserialize<List<VerbSeedItem>>(json);
                if (items != null && items.Count > 0)
                {
                    var toAdd = new List<Verb>();
                    foreach (var item in items)
                    {
                        var key = (item.NameVerb ?? "").Trim().ToLower();
                        if (string.IsNullOrEmpty(key) || existingNames.Contains(key)) continue;

                        existingNames.Add(key);
                        toAdd.Add(new Verb
                        {
                            NameVerb = (item.NameVerb ?? "").Trim(),
                            Present = item.Present,
                            Past = item.Past,
                            Participle = item.Participle,
                            Future = string.IsNullOrWhiteSpace(item.Future) ? $"will {item.Present}" : item.Future,
                            Translation = item.Translation,
                            Irregular = item.Irregular,
                            Level = item.Level,
                            Color = item.Color ?? (item.Level == "intermedio" ? "#48bb78" : item.Level == "avanzado" ? "#ed8936" : "#4299e1")
                        });
                    }

                    if (toAdd.Count > 0)
                    {
                        context.verb.AddRange(toAdd);
                        context.SaveChanges();
                        Console.WriteLine($"[SeedVerbs] Inserted {toAdd.Count} missing verbs. Total now: {existingNames.Count}");
                    }
                    return;
                }
            }

            if (context.verb.Any()) return;

            var fallbackVerbs = new List<Verb>
            {
                new() { NameVerb = "be", Present = "be", Past = "was/were", Participle = "been", Future = "will be", Translation = "ser, estar", Irregular = true, Level = "comun", Color = "#4299e1" },
                new() { NameVerb = "have", Present = "have", Past = "had", Participle = "had", Future = "will have", Translation = "tener, haber", Irregular = true, Level = "comun", Color = "#4299e1" },
                new() { NameVerb = "do", Present = "do", Past = "did", Participle = "done", Future = "will do", Translation = "hacer", Irregular = true, Level = "comun", Color = "#4299e1" },
                new() { NameVerb = "go", Present = "go", Past = "went", Participle = "gone", Future = "will go", Translation = "ir", Irregular = true, Level = "comun", Color = "#4299e1" }
            };
            context.verb.AddRange(fallbackVerbs);
            context.SaveChanges();
        }

        private static void SeedSentences(WebAppContext context)
        {
            var verbsByName = context.verb
                .AsNoTracking()
                .GroupBy(v => v.NameVerb.ToLower())
                .ToDictionary(g => g.Key, g => g.First().IdVerb);

            var existingSentences = context.VerbSentences
                .AsNoTracking()
                .Select(s => new { s.VerbId, Sentence = s.Sentence.ToLower() })
                .ToHashSet();

            var toAdd = new List<VerbSentence>();
            var seedPath = ResolveSeedFile("sentences_seed.json");
            if (seedPath != null)
            {
                var json = File.ReadAllText(seedPath);
                var items = System.Text.Json.JsonSerializer.Deserialize<List<SentenceSeedItem>>(json);
                if (items != null)
                {
                    foreach (var item in items)
                    {
                        var vKey = (item.NameVerb ?? "").Trim().ToLower();
                        if (!verbsByName.TryGetValue(vKey, out var verbId)) continue;

                        var sKey = new { VerbId = verbId, Sentence = item.Sentence.ToLower() };
                        if (existingSentences.Contains(sKey)) continue;

                        existingSentences.Add(sKey);
                        toAdd.Add(new VerbSentence
                        {
                            VerbId = verbId,
                            Sentence = item.Sentence,
                            CorrectWord = item.CorrectWord,
                            Translation = item.Translation
                        });
                    }
                }
            }

            if (toAdd.Count > 0)
            {
                context.VerbSentences.AddRange(toAdd);
                context.SaveChanges();
                Console.WriteLine($"[SeedSentences] Inserted {toAdd.Count} missing sentences.");
            }
        }

        private static void SeedSampleProgress(WebAppContext context, IServiceProvider sp)
        {
            var notifClient = sp.GetService<INotificationClient>();
            var testSpecs = new[]
            {
                new { Email = "jesus@gmail.com", ExamType = "Completar el texto", Score = "9/10", Streak = 2, VerbsCount = 5 },
                new { Email = "admin@verbmaster.com", ExamType = "Formas Verbales", Score = "10/10", Streak = 3, VerbsCount = 6 },
                new { Email = "user@verbmaster.com", ExamType = "Formas Verbales", Score = "8/10", Streak = 1, VerbsCount = 4 }
            };

            foreach (var spec in testSpecs)
            {
                var u = context.Users.FirstOrDefault(x => x.Email == spec.Email);
                if (u == null) continue;

                if (!context.ExamHistory.Any(e => e.UserId == u.Id))
                {
                    context.ExamHistory.AddRange(
                        new ExamResult
                        {
                            UserId = u.Id,
                            Date = DateTime.UtcNow.AddDays(-1),
                            Type = "Formas Verbales",
                            Score = "9/10",
                            TotalQuestions = 10,
                            Status = "Aprobado"
                        },
                        new ExamResult
                        {
                            UserId = u.Id,
                            Date = DateTime.UtcNow,
                            Type = spec.ExamType,
                            Score = spec.Score,
                            TotalQuestions = 10,
                            Status = "Aprobado"
                        }
                    );
                    u.ExamsTaken = Math.Max(u.ExamsTaken, 2);
                    u.Streak = Math.Max(u.Streak, spec.Streak);
                }

                if (!context.UserVerbs.Any(uv => uv.UserId == u.Id))
                {
                    var sampleVerbs = context.verb.OrderBy(v => v.IdVerb).Take(spec.VerbsCount).ToList();
                    foreach (var v in sampleVerbs)
                    {
                        context.UserVerbs.Add(new UserVerb
                        {
                            UserId = u.Id,
                            VerbId = v.IdVerb,
                            Status = "Aprendido",
                            LearnedAt = DateTime.UtcNow
                        });
                    }
                    u.VerbsLearned = Math.Max(u.VerbsLearned, sampleVerbs.Count);
                }
            }

            context.SaveChanges();

            // Reconciliar rachas expiradas en PostgreSQL con base en ExamHistory
            var allUsers = context.Users.ToList();
            var allExamDates = context.ExamHistory
                .Select(e => new { e.UserId, e.Date })
                .ToList()
                .GroupBy(e => e.UserId)
                .ToDictionary(g => g.Key, g => g.Select(x => x.Date).ToList());

            bool reconciled = false;
            foreach (var u in allUsers)
            {
                var dates = allExamDates.TryGetValue(u.Id, out var list) ? list : Enumerable.Empty<DateTime>();
                int activeStreak = VerbMaster.Services.StreakCalculator.ComputeActiveStreak(dates);
                if (u.Streak != activeStreak)
                {
                    u.Streak = activeStreak;
                    reconciled = true;
                }
            }
            if (reconciled)
            {
                context.SaveChanges();
            }

            // Seed initial MongoDB Atlas notifications for test users only if empty
            if (notifClient != null)
            {
                try
                {
                    var testUsers = context.Users
                        .Where(u => u.Email == "jesus@gmail.com" || u.Email == "admin@verbmaster.com" || u.Email == "user@verbmaster.com")
                        .ToList();

                    foreach (var u in testUsers)
                    {
                        var token = GenerateQuickCheckToken(sp.GetRequiredService<IConfiguration>(), u);
                        var (status, body) = notifClient.ForwardAsync("GET", $"/user/{u.Id}", $"Bearer {token}").GetAwaiter().GetResult();
                        if (status == 200 && body.Trim() == "[]")
                        {
                            notifClient.NotifyAsync(u.Id, "racha", "¡Racha de aprendizaje activa!", "Completa al menos un quiz hoy para mantener tu racha diaria en VerbMaster.", new { streakDays = u.Streak }).GetAwaiter().GetResult();
                            notifClient.NotifyAsync(u.Id, "sistema", "Catálogo completo sincronizado (210 verbos)", "Todos los verbos regulares e irregulares y sus oraciones de ejemplo ya están disponibles.", new { totalVerbs = context.verb.Count() }).GetAwaiter().GetResult();
                        }
                    }
                }
                catch { }
            }
        }

        private static string GenerateQuickCheckToken(IConfiguration config, User user) =>
            JwtConfigHelper.BuildUserToken(config, user, DateTime.UtcNow.AddMinutes(5));
    }
}
