using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using VerbMaster.Context;
using VerbMaster.Models;
using VerbMaster.Services;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class AdminController : ControllerBase
    {
        private readonly WebAppContext _context;
        private readonly INotificationClient _notificationClient;
        private static readonly EmailAddressAttribute EmailValidator = new();

        public AdminController(WebAppContext context, INotificationClient notificationClient)
        {
            _context = context;
            _notificationClient = notificationClient;
        }

        private string? GetCurrentAdminId() => User.FindFirst("id")?.Value;

        [HttpGet("stats")]
        public async Task<IActionResult> GetStats()
        {
            var totalUsers = await _context.Users.CountAsync();
            var adminUsers = await _context.Users.CountAsync(u => u.Role == "Admin");
            var teacherUsers = await _context.Users.CountAsync(u => u.SchoolRole == "Teacher");
            var totalVerbs = await _context.verb.CountAsync();
            var irregularVerbs = await _context.verb.CountAsync(v => v.Irregular);
            var totalSentences = await _context.VerbSentences.CountAsync();
            var totalUserVerbs = await _context.UserVerbs.CountAsync();
            var totalExams = await _context.ExamHistory.CountAsync();
            var totalAuditLogs = await _context.AuditLogs.CountAsync();

            return Ok(new
            {
                TotalUsers = totalUsers,
                AdminUsers = adminUsers,
                TeacherUsers = teacherUsers,
                TotalVerbs = totalVerbs,
                RegularVerbs = totalVerbs - irregularVerbs,
                IrregularVerbs = irregularVerbs,
                TotalSentences = totalSentences,
                TotalUserVerbs = totalUserVerbs,
                TotalExams = totalExams,
                TotalAuditLogs = totalAuditLogs
            });
        }

        [HttpGet("users")]
        public async Task<IActionResult> GetUsers([FromQuery] string? search = null, [FromQuery] string? role = null)
        {
            var query = _context.Users.AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(u => u.Name.ToLower().Contains(term) || u.Email.ToLower().Contains(term));
            }

            if (!string.IsNullOrWhiteSpace(role) && role != "all")
            {
                query = query.Where(u => u.Role == role);
            }

            var rawUsers = await query
                .OrderBy(u => u.Id)
                .ToListAsync();

            var userIds = rawUsers.Select(u => u.Id).ToList();
            var datesByUser = await _context.ExamHistory
                .Where(h => userIds.Contains(h.UserId))
                .Select(h => new { h.UserId, h.Date })
                .ToListAsync();

            var lookup = datesByUser.GroupBy(x => x.UserId).ToDictionary(g => g.Key, g => g.Select(x => x.Date).ToList());
            bool anyStreakUpdated = false;
            foreach (var u in rawUsers)
            {
                var dates = lookup.TryGetValue(u.Id, out var list) ? list : Enumerable.Empty<DateTime>();
                int activeStreak = VerbMaster.Services.StreakCalculator.ComputeActiveStreak(dates);
                if (u.Streak != activeStreak)
                {
                    u.Streak = activeStreak;
                    anyStreakUpdated = true;
                }
            }
            if (anyStreakUpdated)
            {
                await _context.SaveChangesAsync();
            }

            var users = rawUsers.Select(u => new
            {
                u.Id,
                u.Name,
                u.Email,
                u.Role,
                u.SchoolRole,
                u.VerbsLearned,
                u.Streak,
                u.ExamsTaken,
                u.DarkMode
            }).ToList();

            return Ok(users);
        }

        [HttpPost("users")]
        public async Task<IActionResult> CreateUser([FromBody] AdminCreateUserDTO dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
            {
                return BadRequest(new { message = "Nombre, correo y contraseña son requeridos." });
            }

            var normalizedEmail = dto.Email.Trim().ToLowerInvariant();
            if (!EmailValidator.IsValid(normalizedEmail))
            {
                return BadRequest(new { message = "El correo electrónico no tiene un formato válido." });
            }

            if (!UserService.IsStrongPassword(dto.Password))
            {
                return BadRequest(new { message = "La contraseña debe tener al menos 8 caracteres, 1 mayúscula y 1 número." });
            }

            if (await _context.Users.AnyAsync(u => u.Email.ToLower() == normalizedEmail))
            {
                return Conflict(new { message = "Ya existe un usuario con ese correo electrónico." });
            }

            var normalizedSchoolRole = string.Equals(dto.SchoolRole, "Teacher", StringComparison.OrdinalIgnoreCase)
                ? "Teacher"
                : "Student";

            var newUser = new User
            {
                Name = dto.Name.Trim(),
                Email = normalizedEmail,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                Role = (dto.Role == "Admin") ? "Admin" : "User",
                SchoolRole = normalizedSchoolRole,
                LastActivity = DateTime.UtcNow
            };

            await _context.Users.AddAsync(newUser);
            await _context.SaveChangesAsync();

            await _context.AuditLogs.AddAsync(new AuditLog
            {
                UserId = GetCurrentAdminId(),
                Action = "INSERT",
                TableName = "Users",
                Timestamp = DateTime.UtcNow,
                Details = $"Usuario creado por admin: #{newUser.Id} {newUser.Name} ({newUser.Email}), Rol: {newUser.Role}"
            });
            await _context.SaveChangesAsync();

            return Ok(new
            {
                newUser.Id,
                newUser.Name,
                newUser.Email,
                newUser.Role,
                newUser.SchoolRole,
                newUser.VerbsLearned,
                newUser.Streak,
                newUser.ExamsTaken,
                newUser.LastActivity
            });
        }

        [HttpPut("users/{id}")]
        public async Task<IActionResult> UpdateUser(int id, [FromBody] AdminUpdateUserDTO dto)
        {
            if (dto == null) return BadRequest(new { message = "Datos inválidos." });

            var user = await _context.Users.FindAsync(id);
            if (user == null) return NotFound(new { message = "Usuario no encontrado." });

            var oldRole = user.Role;
            var oldName = user.Name;

            if (!string.IsNullOrWhiteSpace(dto.Name)) user.Name = dto.Name.Trim();
            if (!string.IsNullOrWhiteSpace(dto.Email))
            {
                var normalizedEmail = dto.Email.Trim().ToLowerInvariant();
                if (!EmailValidator.IsValid(normalizedEmail))
                {
                    return BadRequest(new { message = "El correo electrónico no tiene un formato válido." });
                }
                var duplicate = await _context.Users.AnyAsync(u => u.Email.ToLower() == normalizedEmail && u.Id != id);
                if (duplicate) return Conflict(new { message = "Ese correo ya está en uso por otro usuario." });
                user.Email = normalizedEmail;
            }
            if (!string.IsNullOrWhiteSpace(dto.Role)) user.Role = dto.Role == "Admin" ? "Admin" : "User";
            if (dto.SchoolRole != null)
            {
                user.SchoolRole = string.IsNullOrWhiteSpace(dto.SchoolRole)
                    ? null
                    : (string.Equals(dto.SchoolRole, "Teacher", StringComparison.OrdinalIgnoreCase) ? "Teacher" : "Student");
            }
            bool passwordChanged = false;
            if (!string.IsNullOrWhiteSpace(dto.Password))
            {
                if (!UserService.IsStrongPassword(dto.Password))
                {
                    return BadRequest(new { message = "La contraseña debe tener al menos 8 caracteres, 1 mayúscula y 1 número." });
                }
                user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
                user.TokenVersion += 1;
                passwordChanged = true;
            }

            await _context.AuditLogs.AddAsync(new AuditLog
            {
                UserId = GetCurrentAdminId(),
                Action = "UPDATE",
                TableName = "Users",
                Timestamp = DateTime.UtcNow,
                Details = $"Usuario #{user.Id} actualizado: {oldName} -> {user.Name} ({user.Email}), Rol: {oldRole} -> {user.Role}"
            });

            await _context.SaveChangesAsync();

            if (passwordChanged)
            {
                await _notificationClient.RevokeUserTokensAsync(user.Id, user.TokenVersion);
            }

            return Ok(new
            {
                user.Id,
                user.Name,
                user.Email,
                user.Role,
                user.SchoolRole,
                user.VerbsLearned,
                user.Streak,
                user.ExamsTaken
            });
        }

        [HttpDelete("users/{id}")]
        public async Task<IActionResult> DeleteUser(int id)
        {
            if (int.TryParse(GetCurrentAdminId(), out int currentId) && currentId == id)
            {
                return BadRequest(new { message = "No puedes eliminar tu propia cuenta de administrador activa." });
            }

            var user = await _context.Users.FindAsync(id);
            if (user == null) return NotFound(new { message = "Usuario no encontrado." });

            var deletedInfo = $"{user.Name} ({user.Email})";
            _context.Users.Remove(user);

            await _context.AuditLogs.AddAsync(new AuditLog
            {
                UserId = GetCurrentAdminId(),
                Action = "DELETE",
                TableName = "Users",
                Timestamp = DateTime.UtcNow,
                Details = $"Usuario eliminado: #{id} {deletedInfo}"
            });

            await _context.SaveChangesAsync();

            // Cascade delete notifications in MongoDB Atlas via Node.js/Express/Mongoose service
            await _notificationClient.DeleteUserNotificationsAsync(id);

            return Ok(new { message = "Usuario eliminado correctamente." });
        }

        [HttpGet("audit-logs")]
        public async Task<IActionResult> GetAuditLogs([FromQuery] string? table = null, [FromQuery] string? action = null, [FromQuery] string? search = null)
        {
            var query = _context.AuditLogs.AsQueryable();

            if (!string.IsNullOrWhiteSpace(table) && table != "all")
            {
                var tableLower = table.ToLower();
                query = query.Where(a => a.TableName.ToLower() == tableLower);
            }

            if (!string.IsNullOrWhiteSpace(action) && action != "all")
            {
                var actLower = action.ToLower();
                query = query.Where(a => a.Action.ToLower() == actLower);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(a =>
                    (a.Details != null && a.Details.ToLower().Contains(term)) ||
                    a.TableName.ToLower().Contains(term) ||
                    a.Action.ToLower().Contains(term) ||
                    (a.UserId != null && a.UserId.ToLower().Contains(term)));
            }

            var logs = await query
                .OrderByDescending(a => a.Timestamp)
                .Take(200)
                .ToListAsync();

            var userMap = await _context.Users
                .Select(u => new { u.Id, u.Name, u.Email })
                .ToDictionaryAsync(u => u.Id.ToString(), u => $"{u.Name} ({u.Email})");

            var result = logs.Select(a => new
            {
                a.Id,
                a.UserId,
                UserName = (a.UserId != null && userMap.TryGetValue(a.UserId, out var uName))
                    ? uName
                    : (a.UserId != null ? (int.TryParse(a.UserId, out _) ? $"Usuario #{a.UserId}" : a.UserId) : "Sistema"),
                a.Action,
                a.TableName,
                a.Timestamp,
                a.Details
            });

            return Ok(result);
        }
    }

    public class AdminCreateUserDTO
    {
        public string Name { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string Password { get; set; } = null!;
        public string Role { get; set; } = "User";
        public string? SchoolRole { get; set; }
    }

    public class AdminUpdateUserDTO
    {
        public string? Name { get; set; }
        public string? Email { get; set; }
        public string? Role { get; set; }
        public string? SchoolRole { get; set; }
        public string? Password { get; set; }
    }
}
