using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;
using VerbMaster.DTOs;
using VerbMaster.Services;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IUserService _userService;
        private readonly INotificationClient? _notificationClient;
        private readonly IConfiguration? _config;
        private readonly IGoogleTokenVerifier? _googleVerifier;
        private static readonly EmailAddressAttribute EmailValidator = new();
        private static readonly Regex SafeRasterAvatarRegex = new(
            @"^data:image/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=\r\n]+$",
            RegexOptions.IgnoreCase | RegexOptions.Compiled
        );

        public AuthController(
            IUserService userService,
            INotificationClient? notificationClient = null,
            IConfiguration? config = null,
            IGoogleTokenVerifier? googleVerifier = null)
        {
            _userService = userService;
            _notificationClient = notificationClient;
            _config = config;
            _googleVerifier = googleVerifier;
        }

        private CookieOptions BuildAuthCookieOptions(DateTimeOffset? expires = null)
        {
            var isHttps = Request.IsHttps ||
                string.Equals(Request.Headers["X-Forwarded-Proto"].ToString(), "https", StringComparison.OrdinalIgnoreCase);
            return new CookieOptions
            {
                HttpOnly = true,
                Secure = isHttps,
                SameSite = isHttps ? SameSiteMode.None : SameSiteMode.Lax,
                Path = "/",
                Expires = expires ?? DateTimeOffset.UtcNow.AddDays(7)
            };
        }

        [HttpGet("test")]
        public IActionResult Test()
        {
            return Ok("Auth Controller is working!");
        }

        [HttpGet("google-config")]
        public IActionResult GoogleConfig()
        {
            var clientId = _googleVerifier?.ClientId;
            return Ok(new
            {
                enabled = _googleVerifier?.IsConfigured == true && !string.IsNullOrWhiteSpace(clientId),
                clientId = string.IsNullOrWhiteSpace(clientId) ? null : clientId
            });
        }

        [HttpPost("google")]
        [EnableRateLimiting("LoginLimiter")]
        public async Task<IActionResult> GoogleLogin([FromBody] GoogleLoginDTO dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.Credential))
            {
                return BadRequest(new { message = "La credencial de Google es requerida." });
            }

            var (response, statusCode, error) = await _userService.GoogleLoginAsync(dto.Credential, dto.SchoolRole);
            if (response == null)
            {
                return StatusCode(statusCode, new { message = error ?? "No se pudo autenticar con Google." });
            }

            Response.Cookies.Append("vm_jwt", response.Token, BuildAuthCookieOptions());
            return Ok(response);
        }

        [HttpPost("login")]
        [EnableRateLimiting("LoginLimiter")]
        public async Task<IActionResult> Login([FromBody] LoginDTO loginDto)
        {
            if (loginDto == null || string.IsNullOrWhiteSpace(loginDto.Email) || string.IsNullOrEmpty(loginDto.Password))
            {
                return BadRequest("Email and Password are required.");
            }

            var response = await _userService.LoginAsync(loginDto);
            if (response == null)
            {
                return Unauthorized("Invalid credentials.");
            }

            Response.Cookies.Append("vm_jwt", response.Token, BuildAuthCookieOptions());
            return Ok(response);
        }

        [HttpPost("register")]
        [EnableRateLimiting("RegisterLimiter")]
        public async Task<IActionResult> Register([FromBody] UserRegisterDTO registerDto)
        {
            if (registerDto == null || string.IsNullOrWhiteSpace(registerDto.Name) || string.IsNullOrWhiteSpace(registerDto.Email) || string.IsNullOrEmpty(registerDto.Password))
            {
                return BadRequest("All fields are required.");
            }

            if (!EmailValidator.IsValid(registerDto.Email.Trim()))
            {
                return BadRequest("El correo electrónico no tiene un formato válido.");
            }

            if (!UserService.IsStrongPassword(registerDto.Password))
            {
                return BadRequest("La contraseña debe tener al menos 8 caracteres, 1 mayúscula y 1 número.");
            }

            var response = await _userService.RegisterAsync(registerDto);
            if (response == null)
            {
                return Conflict("User with this email already exists.");
            }

            Response.Cookies.Append("vm_jwt", response.Token, BuildAuthCookieOptions());
            return CreatedAtAction(nameof(Login), new { id = response.Id }, response);
        }

        [HttpPost("logout")]
        public IActionResult Logout()
        {
            Response.Cookies.Delete("vm_jwt", BuildAuthCookieOptions(DateTimeOffset.UtcNow.AddDays(-1)));
            return Ok(new { message = "Sesión cerrada correctamente." });
        }

        [HttpPost("delete-account")]
        [HttpDelete("delete-account")]
        [Authorize]
        public async Task<IActionResult> DeleteAccount([FromBody] DeleteAccountDTO? dto)
        {
            var userIdClaim = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var (success, statusCode, error) = await _userService.DeleteOwnAccountAsync(
                userId,
                dto?.Password,
                dto?.ConfirmationText
            );

            if (!success)
            {
                return StatusCode(statusCode, new { message = error ?? "No se pudo eliminar el perfil." });
            }

            Response.Cookies.Delete("vm_jwt", BuildAuthCookieOptions(DateTimeOffset.UtcNow.AddDays(-1)));
            return Ok(new { message = "Tu perfil y todos tus datos han sido eliminados permanentemente." });
        }

        [HttpGet("me")]
        [Authorize]
        public async Task<IActionResult> Me()
        {
            var userIdClaim = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var u = await _userService.RecordDailyEntryAsync(userId);
            if (u == null) return NotFound();

            return Ok(new
            {
                u.Id,
                u.Name,
                u.Email,
                u.Role,
                u.Streak,
                u.VerbsLearned,
                u.ExamsTaken,
                u.ProfilePicture,
                u.DarkMode,
                u.SchoolRole,
                u.TeacherConfigData,
                u.LastActivity,
                u.LastLoginStreakUtc,
                u.AuthProvider,
                HasPassword = !string.IsNullOrEmpty(u.PasswordHash) && u.PasswordHash != UserService.GoogleNoPasswordSentinel
            });
        }

        [HttpPut("update-profile")]
        [Authorize]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDTO updateDto)
        {
            var userIdClaim = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            if (updateDto != null && !string.IsNullOrWhiteSpace(updateDto.ProfilePicture))
            {
                var pic = updateDto.ProfilePicture.Trim();
                if (pic.Length > 2_300_000 || !SafeRasterAvatarRegex.IsMatch(pic))
                {
                    return BadRequest(new { message = "Formato de imagen no válido. Solo se permiten imágenes JPG, PNG, WEBP o GIF (máx. 1.6 MB)." });
                }

                var currentUser = await _userService.GetUserByIdAsync(userId);
                bool avatarChanged = currentUser == null || !string.Equals(currentUser.ProfilePicture, pic, StringComparison.Ordinal);

                if (avatarChanged && _notificationClient != null)
                {
                    var (approved, reason) = await _notificationClient.ModerateAvatarAsync(pic);
                    if (!approved)
                    {
                        return BadRequest(new
                        {
                            message = string.IsNullOrWhiteSpace(reason)
                                ? "La imagen seleccionada contiene contenido obsceno o inapropiado para una foto de perfil."
                                : reason
                        });
                    }
                }
            }

            var response = await _userService.UpdateProfileAsync(userId, updateDto!);
            if (response == null)
            {
                return NotFound("User not found.");
            }

            return Ok(response);
        }

        [HttpPut("update-stats")]
        [Authorize]
        public async Task<IActionResult> UpdateStats([FromBody] UpdateStatsRequest request)
        {
            if (request == null) return BadRequest();
            var userIdClaim = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int currentUserId))
            {
                return Unauthorized();
            }

            if (request.Id > 0 && request.Id != currentUserId && !User.IsInRole("Admin"))
            {
                return Forbid();
            }

            int targetUserId = User.IsInRole("Admin") && request.Id > 0 ? request.Id : currentUserId;
            int clampedIncrement = Math.Clamp(request.ExamsTakenIncrement, 0, 1);
            var response = await _userService.UpdateStatsAsync(targetUserId, request.VerbsLearned, clampedIncrement, request.Streak);
            if (response == null)
            {
                return NotFound("User not found.");
            }

            return Ok(response);
        }

        [HttpPut("change-password")]
        [Authorize]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDTO dto)
        {
            if (dto == null || string.IsNullOrEmpty(dto.NewPassword))
            {
                return BadRequest(new { message = "Debes ingresar tu nueva contraseña." });
            }

            var userIdClaim = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var (success, error) = await _userService.ChangePasswordAsync(userId, dto.CurrentPassword, dto.NewPassword);
            if (!success)
            {
                return BadRequest(new { message = error });
            }

            var freshToken = await _userService.IssueTokenAsync(userId);
            if (!string.IsNullOrEmpty(freshToken))
            {
                Response.Cookies.Append("vm_jwt", freshToken, BuildAuthCookieOptions());
            }

            return Ok(new { message = "Contraseña actualizada correctamente.", token = freshToken });
        }

        [HttpPost("forgot-password")]
        [EnableRateLimiting("ResetLimiter")]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDTO dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.Email) || !EmailValidator.IsValid(dto.Email.Trim()))
            {
                return BadRequest(new { message = "Ingresa un correo electrónico válido." });
            }

            var resetOrigin = ResolveSafeResetOrigin();
            var (_, statusCode, message) = await _userService.RequestPasswordResetAsync(dto.Email, resetOrigin);
            return StatusCode(statusCode, new { message });
        }

        [HttpPost("reset-password")]
        [EnableRateLimiting("ResetLimiter")]
        public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordDTO dto)
        {
            if (dto == null ||
                string.IsNullOrWhiteSpace(dto.Email) ||
                string.IsNullOrWhiteSpace(dto.Token) ||
                string.IsNullOrEmpty(dto.NewPassword))
            {
                return BadRequest(new { message = "Completa tu correo, el código de recuperación y la nueva contraseña." });
            }

            var (success, error) = await _userService.ResetPasswordAsync(dto.Email, dto.Token, dto.NewPassword);
            if (!success)
            {
                return BadRequest(new { message = error });
            }

            return Ok(new { message = "Contraseña restablecida correctamente. Ya puedes iniciar sesión." });
        }

        [HttpGet("internal/token-version/{userId:int}")]
        public async Task<IActionResult> GetInternalTokenVersion(int userId)
        {
            var expectedKey = !string.IsNullOrWhiteSpace(_config?["NotificationService:InternalApiKey"])
                ? _config!["NotificationService:InternalApiKey"]!
                : (Environment.GetEnvironmentVariable("INTERNAL_API_KEY") ?? string.Empty);

            var providedKey = Request.Headers["x-internal-key"].ToString();
            if (string.IsNullOrEmpty(expectedKey) || string.IsNullOrEmpty(providedKey))
            {
                return StatusCode(403, new { message = "Llave interna inválida." });
            }

            var expectedBytes = System.Text.Encoding.UTF8.GetBytes(expectedKey);
            var providedBytes = System.Text.Encoding.UTF8.GetBytes(providedKey);
            if (expectedBytes.Length != providedBytes.Length ||
                !System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(expectedBytes, providedBytes))
            {
                return StatusCode(403, new { message = "Llave interna inválida." });
            }

            var user = await _userService.GetUserByIdAsync(userId);
            if (user == null)
            {
                return NotFound(new { message = "Usuario no encontrado." });
            }

            return Ok(new { userId = user.Id, tokenVersion = user.TokenVersion });
        }

        private string ResolveSafeResetOrigin()
        {
            var origin = Request.Headers.Origin.ToString().Trim().TrimEnd('/');
            var configuredCorsOrigins = (Environment.GetEnvironmentVariable("CORS_ORIGINS") ?? string.Empty)
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(o => o.TrimEnd('/'));

            if (string.Equals(origin, "https://verbmaster-1.vercel.app", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(origin, "https://verbmaster-web-production.up.railway.app", StringComparison.OrdinalIgnoreCase) ||
                configuredCorsOrigins.Any(allowed => string.Equals(origin, allowed, StringComparison.OrdinalIgnoreCase)) ||
                origin.StartsWith("http://127.0.0.1:", StringComparison.OrdinalIgnoreCase) ||
                origin.StartsWith("http://localhost:", StringComparison.OrdinalIgnoreCase))
            {
                return origin;
            }

            return "https://verbmaster-1.vercel.app";
        }
    }

    public class UpdateStatsRequest
    {
        public int Id { get; set; }
        public int VerbsLearned { get; set; }
        public int ExamsTakenIncrement { get; set; } = 1;
        public int Streak { get; set; } = 0; // Computed streak value from frontend
    }
}
