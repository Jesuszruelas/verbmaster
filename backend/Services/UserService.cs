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

        public static string ResolveKey(IConfiguration config)
        {
            var configured = config["Jwt:Key"];
            if (!string.IsNullOrWhiteSpace(configured)) return configured;

            var envKey = Environment.GetEnvironmentVariable("Jwt__Key")
                         ?? Environment.GetEnvironmentVariable("JWT_SECRET");
            if (!string.IsNullOrWhiteSpace(envKey)) return envKey;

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
        private readonly WebAppContext _context;
        private readonly IConfiguration _config;
        private readonly INotificationClient? _notificationClient;

        public UserService(WebAppContext context, IConfiguration config, INotificationClient? notificationClient = null)
        {
            _context = context;
            _config = config;
            _notificationClient = notificationClient;
        }

        public async Task<UserResponseDTO?> LoginAsync(LoginDTO loginDto)
        {
            var normalizedEmail = (loginDto.Email ?? string.Empty).Trim().ToLowerInvariant();
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);
            if (user == null) return null;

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

            var examDates = await _context.ExamHistory
                .Where(h => h.UserId == user.Id)
                .Select(h => h.Date)
                .ToListAsync();

            int previousStreak = user.Streak;
            int activeStreak = StreakCalculator.ComputeActiveStreak(examDates);

            user.Streak = activeStreak;
            user.LastActivity = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            if (_notificationClient != null && previousStreak > 0 && activeStreak == 0)
            {
                await _notificationClient.NotifyAsync(
                    user.Id,
                    "racha",
                    "Tu racha diaria se reinició",
                    $"Pasaste un día sin practicar y tu racha de {previousStreak} día(s) volvió a 0. ¡Completa un quiz hoy para iniciar una nueva!",
                    new { previousStreak, streakDays = 0 }
                );
            }

            return MapToResponse(user, GenerateToken(user));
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

            bool validCurrent;
            try
            {
                validCurrent = BCrypt.Net.BCrypt.Verify(currentPassword ?? string.Empty, user.PasswordHash);
            }
            catch
            {
                validCurrent = false;
            }

            if (!validCurrent) return (false, "La contraseña actual es incorrecta.");
            if (!IsStrongPassword(newPassword))
                return (false, "La nueva contraseña debe tener al menos 8 caracteres, 1 mayúscula y 1 número.");

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(newPassword);
            user.LastActivity = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return (true, null);
        }

        public async Task<UserResponseDTO?> UpdateStatsAsync(int userId, int verbsLearned, int examsTakenIncrement, int streak)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null) return null;

            int previousStreak = user.Streak;
            user.ExamsTaken += examsTakenIncrement;
            if (verbsLearned > user.VerbsLearned) user.VerbsLearned = verbsLearned;

            var examDates = await _context.ExamHistory
                .Where(h => h.UserId == userId)
                .Select(h => h.Date)
                .ToListAsync();

            int computedStreak = examDates.Count > 0
                ? StreakCalculator.ComputeActiveStreak(examDates)
                : (examsTakenIncrement > 0 ? Math.Max(0, streak) : 0);

            user.Streak = computedStreak;
            user.LastActivity = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            if (_notificationClient != null && computedStreak > previousStreak && computedStreak > 0)
            {
                await _notificationClient.NotifyAsync(
                    user.Id,
                    "racha",
                    $"¡Racha de {computedStreak} día(s) activa!",
                    "Mantienes tu constancia diaria en VerbMaster. ¡Sigue practicando hoy!",
                    new { streakDays = computedStreak }
                );
            }

            return MapToResponse(user, GenerateToken(user));
        }

        public async Task<User?> GetUserByIdAsync(int id)
        {
            var user = await _context.Users.FindAsync(id);
            if (user == null) return null;

            var examDates = await _context.ExamHistory
                .Where(h => h.UserId == id)
                .Select(h => h.Date)
                .ToListAsync();

            int activeStreak = StreakCalculator.ComputeActiveStreak(examDates);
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
                LastActivity = user.LastActivity
            };
        }
    }
}
