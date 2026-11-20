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
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == loginDto.Email);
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

            user.LastActivity = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return MapToResponse(user, GenerateToken(user));
        }

        public async Task<UserResponseDTO?> RegisterAsync(UserRegisterDTO registerDto)
        {
            if (await _context.Users.AnyAsync(u => u.Email == registerDto.Email))
                return null;

            var user = new User
            {
                Name = registerDto.Name,
                Email = registerDto.Email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(registerDto.Password),
                Role = "User",
                SchoolRole = registerDto.SchoolRole ?? "Student",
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

            if (!string.IsNullOrEmpty(updateDto.Name)) user.Name = updateDto.Name;
            if (!string.IsNullOrEmpty(updateDto.Email)) user.Email = updateDto.Email;
            if (updateDto.ProfilePicture != null) user.ProfilePicture = updateDto.ProfilePicture;

            if (updateDto.SchoolRole != null) user.SchoolRole = updateDto.SchoolRole;
            if (updateDto.DarkMode.HasValue) user.DarkMode = updateDto.DarkMode.Value;
            if (updateDto.TeacherConfigData != null) user.TeacherConfigData = updateDto.TeacherConfigData;
            user.LastActivity = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return MapToResponse(user, GenerateToken(user));
        }

        public async Task<UserResponseDTO?> UpdateStatsAsync(int userId, int verbsLearned, int examsTakenIncrement, int streak)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null) return null;

            int previousStreak = user.Streak;
            user.ExamsTaken += examsTakenIncrement;
            if (verbsLearned > user.VerbsLearned) user.VerbsLearned = verbsLearned;
            user.Streak = streak;
            user.LastActivity = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            if (_notificationClient != null && streak > previousStreak && streak > 0)
            {
                await _notificationClient.NotifyAsync(
                    user.Id,
                    "racha",
                    $"¡Racha de {streak} día(s) activa!",
                    "Mantienes tu constancia diaria en VerbMaster. ¡Sigue practicando hoy!",
                    new { streakDays = streak }
                );
            }

            return MapToResponse(user, GenerateToken(user));
        }

        public async Task<User?> GetUserByIdAsync(int id)
        {
            return await _context.Users.FindAsync(id);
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
