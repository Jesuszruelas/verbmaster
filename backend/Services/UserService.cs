using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using VerbMaster.Context;
using VerbMaster.DTOs;
using VerbMaster.Models;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Services
{
    internal static class JwtConfigHelper
    {
        private static readonly Lazy<string> EphemeralFallbackKey = new(() =>
            Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)));

        public static string ResolveKey(IConfiguration config, bool throwIfMissing = false)
        {
            var configured = config["Jwt:Key"];
            if (!string.IsNullOrWhiteSpace(configured)) return configured;

            var envKey = Environment.GetEnvironmentVariable("Jwt__Key")
                         ?? Environment.GetEnvironmentVariable("JWT_SECRET");
            if (!string.IsNullOrWhiteSpace(envKey)) return envKey;

            if (throwIfMissing)
            {
                throw new InvalidOperationException("JWT secret key (Jwt:Key / JWT_SECRET) must be configured in non-development environments.");
            }

            return EphemeralFallbackKey.Value;
        }

        public static string ResolveIssuer(IConfiguration config) =>
            !string.IsNullOrWhiteSpace(config["Jwt:Issuer"]) ? config["Jwt:Issuer"]! : "VerbMasterAPI";

        public static string ResolveAudience(IConfiguration config) =>
            !string.IsNullOrWhiteSpace(config["Jwt:Audience"]) ? config["Jwt:Audience"]! : "VerbMasterUsers";

        public static string BuildUserToken(IConfiguration config, User user, DateTime expiresUtc)
        {
            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(ResolveKey(config)));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Name),
                new Claim(JwtRegisteredClaimNames.Email, user.Email),
                new Claim("id", user.Id.ToString()),
                new Claim("tv", user.TokenVersion.ToString()),
                new Claim(ClaimTypes.Role, user.Role),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var token = new JwtSecurityToken(
                ResolveIssuer(config),
                ResolveAudience(config),
                claims,
                expires: expiresUtc,
                signingCredentials: credentials);

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }

    public class UserService : IUserService
    {
        public const string GoogleNoPasswordSentinel = "!GOOGLE_OAUTH_NO_PASSWORD!";

        private readonly WebAppContext _context;
        private readonly IConfiguration _config;
        private readonly INotificationClient? _notificationClient;
        private readonly IEmailSender? _emailSender;
        private readonly IGoogleTokenVerifier? _googleVerifier;

        public UserService(
            WebAppContext context,
            IConfiguration config,
            INotificationClient? notificationClient = null,
            IEmailSender? emailSender = null,
            IGoogleTokenVerifier? googleVerifier = null)
        {
            _context = context;
            _config = config;
            _notificationClient = notificationClient;
            _emailSender = emailSender;
            _googleVerifier = googleVerifier;
        }

        private async Task RefreshLoginStreakAndActivityAsync(User user)
        {
            await ApplyLoginStreakAsync(user);
        }

        private async Task ApplyLoginStreakAsync(User user)
        {
            var transition = StreakCalculator.ComputeLoginStreakOnEntry(user.Streak, user.LastLoginStreakUtc);
            user.Streak = transition.Streak;
            user.LastLoginStreakUtc = DateTime.UtcNow;
            user.LastActivity = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            if (_notificationClient != null && transition.DidAdvanceDay)
            {
                if (transition.DidReset)
                {
                    await _notificationClient.NotifyAsync(
                        user.Id,
                        "racha",
                        "Tu racha diaria se reinició",
                        $"Pasaste un día sin ingresar y tu racha anterior de {transition.PreviousStreak} día(s) terminó. ¡Hoy iniciaste una nueva racha de 1 día!",
                        new { previousStreak = transition.PreviousStreak, streakDays = 1 }
                    );
                }
                else
                {
                    await _notificationClient.NotifyAsync(
                        user.Id,
                        "racha",
                        $"¡Racha de {transition.Streak} día(s) activa!",
                        "Mantienes tu constancia diaria al ingresar a VerbMaster. ¡Sigue así!",
                        new { streakDays = transition.Streak }
                    );
                }
            }
        }

        private static bool IsSafeHttpsUrl(string? url)
        {
            if (string.IsNullOrWhiteSpace(url)) return false;
            return Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri) &&
                   string.Equals(uri.Scheme, Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase);
        }

        public async Task<UserResponseDTO?> LoginAsync(LoginDTO loginDto)
        {
            var normalizedEmail = (loginDto.Email ?? string.Empty).Trim().ToLowerInvariant();
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);
            if (user == null ||
                string.IsNullOrEmpty(user.PasswordHash) ||
                user.PasswordHash == GoogleNoPasswordSentinel)
            {
                return null;
            }

            bool isValid = false;
            try
            {
                isValid = BCrypt.Net.BCrypt.Verify(loginDto.Password, user.PasswordHash);
            }
            catch
            {
                return null;
            }

            if (!isValid) return null;

            await RefreshLoginStreakAndActivityAsync(user);
            return MapToResponse(user, GenerateToken(user));
        }

        public async Task<(UserResponseDTO? Response, int StatusCode, string? Error)> GoogleLoginAsync(string credential, string? schoolRole = null)
        {
            if (_googleVerifier == null || !_googleVerifier.IsConfigured)
            {
                return (null, 503, "El inicio de sesión con Google no está configurado en el servidor.");
            }

            if (string.IsNullOrWhiteSpace(credential))
            {
                return (null, 400, "No se recibió la credencial de Google.");
            }

            var googleUser = await _googleVerifier.VerifyAsync(credential);
            if (googleUser == null)
            {
                return (null, 401, "No se pudo verificar la credencial de Google o expiró.");
            }

            if (!googleUser.EmailVerified)
            {
                return (null, 401, "Tu cuenta de Google debe tener el correo electrónico verificado.");
            }

            var normalizedEmail = googleUser.Email.Trim().ToLowerInvariant();
            var user = await _context.Users.FirstOrDefaultAsync(u =>
                u.GoogleSubjectId == googleUser.Subject ||
                u.Email.ToLower() == normalizedEmail);

            if (user != null)
            {
                if (!string.IsNullOrEmpty(user.GoogleSubjectId) &&
                    !string.Equals(user.GoogleSubjectId, googleUser.Subject, StringComparison.Ordinal))
                {
                    return (null, 401, "Este correo ya está vinculado a otra cuenta de Google.");
                }

                if (string.IsNullOrEmpty(user.GoogleSubjectId))
                {
                    user.GoogleSubjectId = googleUser.Subject;
                    user.EmailVerified = true;
                    user.AuthProvider = user.PasswordHash == GoogleNoPasswordSentinel
                        ? "Google"
                        : "Local+Google";

                    await _context.AuditLogs.AddAsync(new AuditLog
                    {
                        UserId = user.Id.ToString(),
                        Action = "UPDATE",
                        TableName = "Users",
                        Timestamp = DateTime.UtcNow,
                        Details = $"Cuenta vinculada con Google OAuth: {user.Email}"
                    });
                }

                if (string.IsNullOrWhiteSpace(user.ProfilePicture) && IsSafeHttpsUrl(googleUser.Picture))
                {
                    user.ProfilePicture = googleUser.Picture!.Trim();
                }

                await RefreshLoginStreakAndActivityAsync(user);
                return (MapToResponse(user, GenerateToken(user)), 200, null);
            }

            var allowedSchoolRole = string.Equals(schoolRole, "Teacher", StringComparison.OrdinalIgnoreCase)
                ? "Teacher"
                : "Student";

            var rawName = !string.IsNullOrWhiteSpace(googleUser.Name)
                ? googleUser.Name.Trim()
                : normalizedEmail.Split('@')[0];
            var safeName = rawName.Length > 120 ? rawName[..120] : rawName;

            var newUser = new User
            {
                Name = safeName,
                Email = normalizedEmail,
                PasswordHash = GoogleNoPasswordSentinel,
                Role = "User",
                SchoolRole = allowedSchoolRole,
                AuthProvider = "Google",
                GoogleSubjectId = googleUser.Subject,
                EmailVerified = true,
                ProfilePicture = IsSafeHttpsUrl(googleUser.Picture) ? googleUser.Picture!.Trim() : null,
                Streak = 1,
                LastLoginStreakUtc = DateTime.UtcNow,
                LastActivity = DateTime.UtcNow
            };

            await _context.Users.AddAsync(newUser);
            await _context.SaveChangesAsync();

            if (_notificationClient != null)
            {
                await _notificationClient.NotifyAsync(
                    newUser.Id,
                    "sistema",
                    "Bienvenido a VerbMaster",
                    "Tu cuenta con Google y tus notificaciones en MongoDB Atlas están sincronizadas.",
                    new { schoolRole = newUser.SchoolRole, authProvider = "Google" }
                );
            }

            return (MapToResponse(newUser, GenerateToken(newUser)), 200, null);
        }

        public static bool IsStrongPassword(string? password)
        {
            if (string.IsNullOrWhiteSpace(password) || password.Length < 8 || password.Length > 128)
                return false;
            bool hasUpper = false;
            bool hasDigit = false;
            foreach (char c in password)
            {
                if (char.IsUpper(c)) hasUpper = true;
                if (char.IsDigit(c)) hasDigit = true;
            }
            return hasUpper && hasDigit;
        }

        public async Task<UserResponseDTO?> RegisterAsync(UserRegisterDTO registerDto)
        {
            var normalizedEmail = (registerDto.Email ?? string.Empty).Trim().ToLowerInvariant();
            if (await _context.Users.AnyAsync(u => u.Email.ToLower() == normalizedEmail))
                return null;

            var allowedSchoolRole = string.Equals(registerDto.SchoolRole, "Teacher", StringComparison.OrdinalIgnoreCase)
                ? "Teacher"
                : "Student";

            var user = new User
            {
                Name = (registerDto.Name ?? string.Empty).Trim(),
                Email = normalizedEmail,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(registerDto.Password),
                Role = "User",
                SchoolRole = allowedSchoolRole,
                Streak = 1,
                LastLoginStreakUtc = DateTime.UtcNow,
                LastActivity = DateTime.UtcNow
            };

            await _context.Users.AddAsync(user);
            await _context.SaveChangesAsync();

            if (_notificationClient != null)
            {
                await _notificationClient.NotifyAsync(
                    user.Id,
                    "sistema",
                    "Bienvenido a VerbMaster",
                    "Tu cuenta en PostgreSQL y tus notificaciones en MongoDB Atlas están sincronizadas.",
                    new { schoolRole = user.SchoolRole }
                );
            }

            return MapToResponse(user, GenerateToken(user));
        }

        public async Task<UserResponseDTO?> UpdateProfileAsync(int userId, UpdateProfileDTO updateDto)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null) return null;

            if (!string.IsNullOrWhiteSpace(updateDto.Name)) user.Name = updateDto.Name.Trim();
            if (!string.IsNullOrWhiteSpace(updateDto.Email))
            {
                var nextEmail = updateDto.Email.Trim().ToLowerInvariant();
                if (!string.Equals(nextEmail, user.Email, StringComparison.OrdinalIgnoreCase))
                {
                    bool emailTaken = await _context.Users.AnyAsync(u => u.Id != userId && u.Email.ToLower() == nextEmail);
                    if (!emailTaken) user.Email = nextEmail;
                }
            }
            if (updateDto.ProfilePicture != null) user.ProfilePicture = updateDto.ProfilePicture;

            if (updateDto.SchoolRole != null)
            {
                user.SchoolRole = string.Equals(updateDto.SchoolRole, "Teacher", StringComparison.OrdinalIgnoreCase)
                    ? "Teacher"
                    : "Student";
            }
            if (updateDto.DarkMode.HasValue) user.DarkMode = updateDto.DarkMode.Value;
            if (updateDto.TeacherConfigData != null) user.TeacherConfigData = updateDto.TeacherConfigData;
            user.LastActivity = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return MapToResponse(user, GenerateToken(user));
        }

        public async Task<(bool Success, string? Error)> ChangePasswordAsync(int userId, string currentPassword, string newPassword)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null) return (false, "Usuario no encontrado.");

            bool hasLocalPassword = !string.IsNullOrEmpty(user.PasswordHash) && user.PasswordHash != GoogleNoPasswordSentinel;
            if (hasLocalPassword)
            {
                if (string.IsNullOrEmpty(currentPassword))
                    return (false, "Debes ingresar tu contraseña actual.");

                bool validCurrent;
                try
                {
                    validCurrent = BCrypt.Net.BCrypt.Verify(currentPassword, user.PasswordHash);
                }
                catch
                {
                    validCurrent = false;
                }

                if (!validCurrent) return (false, "La contraseña actual es incorrecta.");
            }

            if (!IsStrongPassword(newPassword))
                return (false, "La nueva contraseña debe tener al menos 8 caracteres, 1 mayúscula y 1 número.");

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(newPassword);
            if (!string.IsNullOrEmpty(user.GoogleSubjectId))
            {
                user.AuthProvider = "Local+Google";
            }
            else if (string.IsNullOrWhiteSpace(user.AuthProvider))
            {
                user.AuthProvider = "Local";
            }
            user.TokenVersion += 1;
            user.LastActivity = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            if (_notificationClient != null)
            {
                await _notificationClient.RevokeUserTokensAsync(user.Id, user.TokenVersion);
            }
            return (true, null);
        }

        public async Task<(bool Success, int StatusCode, string Message)> RequestPasswordResetAsync(string email, string resetOrigin)
        {
            if (_emailSender == null || !_emailSender.IsConfigured)
            {
                return (false, 503, "El servicio automático de correo aún no está configurado en el servidor.");
            }

            const string genericSuccess = "Si existe una cuenta asociada a ese correo, recibirás instrucciones para restablecer tu contraseña.";
            var normalizedEmail = (email ?? string.Empty).Trim().ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(normalizedEmail))
            {
                return (true, 200, genericSuccess);
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);
            if (user == null)
            {
                return (true, 200, genericSuccess);
            }

            var rawToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
            var tokenHash = ComputeTokenHash(rawToken);
            user.PasswordResetTokenHash = tokenHash;
            user.PasswordResetExpiresUtc = DateTime.UtcNow.AddMinutes(15);
            await _context.SaveChangesAsync();

            var safeOrigin = string.IsNullOrWhiteSpace(resetOrigin)
                ? "https://verbmaster-1.vercel.app"
                : resetOrigin.TrimEnd('/');
            var resetUrl = $"{safeOrigin}/pages/login.html?resetEmail={Uri.EscapeDataString(user.Email)}&resetToken={Uri.EscapeDataString(rawToken)}";
            var encodedName = System.Net.WebUtility.HtmlEncode(user.Name);

            var subject = "VerbMaster — Restablece tu contraseña";
            var textBody =
                $"Hola {user.Name},\n\n" +
                $"Recibimos una solicitud para restablecer tu contraseña en VerbMaster.\n" +
                $"Abre este enlace (válido durante 15 minutos):\n{resetUrl}\n\n" +
                $"O usa este código de recuperación en la pantalla de inicio de sesión:\n{rawToken}\n\n" +
                $"Si no solicitaste este cambio, puedes ignorar este correo.";

            var htmlBody =
                $"<div style=\"font-family:Arial,sans-serif;max-width:540px;margin:0 auto;color:#0f172a;\">" +
                $"<h2>Restablece tu contraseña de VerbMaster</h2>" +
                $"<p>Hola <strong>{encodedName}</strong>,</p>" +
                $"<p>Recibimos una solicitud para cambiar tu contraseña. Este enlace expira en <strong>15 minutos</strong>:</p>" +
                $"<p><a href=\"{resetUrl}\" style=\"display:inline-block;padding:12px 20px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;\">Restablecer contraseña</a></p>" +
                $"<p>También puedes copiar y pegar este código en la pantalla de recuperación:</p>" +
                $"<p><code style=\"background:#f1f5f9;padding:6px 10px;border-radius:6px;font-size:14px;\">{rawToken}</code></p>" +
                $"<p style=\"color:#64748b;font-size:12px;\">Si no solicitaste este cambio, ignora este mensaje.</p>" +
                $"</div>";

            var (sent, error) = await _emailSender.SendAsync(user.Email, subject, htmlBody, textBody);
            if (!sent)
            {
                user.PasswordResetTokenHash = null;
                user.PasswordResetExpiresUtc = null;
                await _context.SaveChangesAsync();
                return (false, 502, error ?? "No se pudo enviar el correo de recuperación.");
            }

            return (true, 200, genericSuccess);
        }

        public async Task<(bool Success, string? Error)> ResetPasswordAsync(string email, string token, string newPassword)
        {
            var normalizedEmail = (email ?? string.Empty).Trim().ToLowerInvariant();
            var trimmedToken = (token ?? string.Empty).Trim().ToLowerInvariant();

            if (string.IsNullOrWhiteSpace(normalizedEmail) || string.IsNullOrWhiteSpace(trimmedToken))
            {
                return (false, "Debes proporcionar el correo y el código de recuperación.");
            }

            if (!IsStrongPassword(newPassword))
            {
                return (false, "La nueva contraseña debe tener al menos 8 caracteres, 1 mayúscula y 1 número.");
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);
            if (user == null ||
                string.IsNullOrEmpty(user.PasswordResetTokenHash) ||
                !user.PasswordResetExpiresUtc.HasValue ||
                user.PasswordResetExpiresUtc.Value < DateTime.UtcNow)
            {
                return (false, "El enlace o código de recuperación es inválido o expiró.");
            }

            var candidateHash = ComputeTokenHash(trimmedToken);
            var storedBytes = Encoding.UTF8.GetBytes(user.PasswordResetTokenHash);
            var candidateBytes = Encoding.UTF8.GetBytes(candidateHash);
            if (storedBytes.Length != candidateBytes.Length ||
                !CryptographicOperations.FixedTimeEquals(storedBytes, candidateBytes))
            {
                return (false, "El enlace o código de recuperación es inválido o expiró.");
            }

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(newPassword);
            user.PasswordResetTokenHash = null;
            user.PasswordResetExpiresUtc = null;
            if (!string.IsNullOrEmpty(user.GoogleSubjectId))
            {
                user.AuthProvider = "Local+Google";
            }
            user.TokenVersion += 1;
            user.LastActivity = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            if (_notificationClient != null)
            {
                await _notificationClient.RevokeUserTokensAsync(user.Id, user.TokenVersion);
            }
            return (true, null);
        }

        private static string ComputeTokenHash(string rawToken)
        {
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken));
            return Convert.ToHexString(bytes).ToLowerInvariant();
        }

        public async Task<string?> IssueTokenAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            return user == null ? null : GenerateToken(user);
        }

        public async Task<(bool Success, int StatusCode, string? Error)> DeleteOwnAccountAsync(int userId, string? password, string? confirmationText = null)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
            {
                return (false, 404, "Usuario no encontrado.");
            }

            if (string.Equals(user.Role, "Admin", StringComparison.OrdinalIgnoreCase))
            {
                int adminCount = await _context.Users.CountAsync(u => u.Role == "Admin");
                if (adminCount <= 1)
                {
                    return (false, 400, "No puedes eliminar la última cuenta de administrador activa.");
                }
            }

            bool hasLocalPassword = !string.IsNullOrEmpty(user.PasswordHash) && user.PasswordHash != GoogleNoPasswordSentinel;
            if (hasLocalPassword)
            {
                if (string.IsNullOrEmpty(password))
                {
                    return (false, 400, "Debes ingresar tu contraseña actual para confirmar.");
                }

                bool validPassword;
                try
                {
                    validPassword = BCrypt.Net.BCrypt.Verify(password, user.PasswordHash);
                }
                catch
                {
                    validPassword = false;
                }

                if (!validPassword)
                {
                    return (false, 401, "La contraseña ingresada es incorrecta.");
                }
            }
            else if (!string.Equals((confirmationText ?? string.Empty).Trim(), "ELIMINAR", StringComparison.OrdinalIgnoreCase))
            {
                return (false, 400, "Escribe ELIMINAR para confirmar la eliminación de tu cuenta.");
            }

            int nextTokenVersion = user.TokenVersion + 1;
            var deletedInfo = $"#{user.Id} {user.Name} ({user.Email})";

            await _context.AuditLogs.AddAsync(new AuditLog
            {
                UserId = user.Id.ToString(),
                Action = "DELETE",
                TableName = "Users",
                Timestamp = DateTime.UtcNow,
                Details = $"Usuario eliminó su propio perfil: {deletedInfo}"
            });

            _context.Users.Remove(user);
            await _context.SaveChangesAsync();

            if (_notificationClient != null)
            {
                await _notificationClient.RevokeUserTokensAsync(userId, nextTokenVersion);
                await _notificationClient.DeleteUserNotificationsAsync(userId);
            }

            return (true, 200, null);
        }

        public async Task<UserResponseDTO?> UpdateStatsAsync(int userId, int verbsLearned, int examsTakenIncrement, int streak)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null) return null;

            int safeIncrement = Math.Clamp(examsTakenIncrement, 0, 1);

            var examCount = await _context.ExamHistory.CountAsync(h => h.UserId == userId);
            user.ExamsTaken = Math.Max(examCount, user.ExamsTaken + safeIncrement);

            int learnedInDb = await _context.UserVerbs
                .CountAsync(uv => uv.UserId == userId && uv.Status == "Aprendido");
            int totalCatalogVerbs = await _context.verb.CountAsync();
            int maxVerbsAllowed = Math.Max(learnedInDb, totalCatalogVerbs);
            int safeVerbs = Math.Clamp(Math.Max(learnedInDb, verbsLearned), 0, maxVerbsAllowed);
            if (safeVerbs > user.VerbsLearned) user.VerbsLearned = safeVerbs;

            // Preserve authoritative login-based streak (only expire if stale; never trust client-supplied streak or ExamHistory)
            user.Streak = StreakCalculator.ComputeActiveLoginStreak(user.Streak, user.LastLoginStreakUtc);
            user.LastActivity = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return MapToResponse(user, GenerateToken(user));
        }

        public async Task<User?> RecordDailyEntryAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null) return null;

            await ApplyLoginStreakAsync(user);
            return user;
        }

        public async Task<User?> GetUserByIdAsync(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null) return null;

            int activeStreak = StreakCalculator.ComputeActiveLoginStreak(user.Streak, user.LastLoginStreakUtc);
            if (user.Streak != activeStreak)
            {
                user.Streak = activeStreak;
                await _context.SaveChangesAsync();
            }

            return user;
        }

        private string GenerateToken(User user) =>
            JwtConfigHelper.BuildUserToken(_config, user, DateTime.UtcNow.AddDays(7));

        private UserResponseDTO MapToResponse(User user, string token)
        {
            bool hasPassword = !string.IsNullOrEmpty(user.PasswordHash) && user.PasswordHash != GoogleNoPasswordSentinel;
            return new UserResponseDTO
            {
                Id = user.Id,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role,
                Token = token,
                VerbsLearned = user.VerbsLearned,
                Streak = user.Streak,
                ExamsTaken = user.ExamsTaken,
                ProfilePicture = user.ProfilePicture,
                SchoolRole = user.SchoolRole,
                DarkMode = user.DarkMode,
                TeacherConfigData = user.TeacherConfigData,
                LastActivity = user.LastActivity,
                LastLoginStreakUtc = user.LastLoginStreakUtc,
                AuthProvider = string.IsNullOrWhiteSpace(user.AuthProvider) ? "Local" : user.AuthProvider,
                HasPassword = hasPassword
            };
        }
    }
}
