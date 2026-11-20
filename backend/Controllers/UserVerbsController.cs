using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VerbMaster.Context;
using VerbMaster.Models;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class UserVerbsController : ControllerBase
    {
        private readonly WebAppContext _context;
        private readonly INotificationClient? _notificationClient;

        public UserVerbsController(WebAppContext context, INotificationClient? notificationClient = null)
        {
            _context = context;
            _notificationClient = notificationClient;
        }

        private int? GetCurrentUserId()
        {
            var claim = User.FindFirst("id")?.Value;
            return int.TryParse(claim, out int id) ? id : null;
        }

        [HttpGet("user/{userId}")]
        public async Task<IActionResult> GetUserVerbs(int userId)
        {
            var currentId = GetCurrentUserId();
            if (currentId == null || (currentId != userId && !User.IsInRole("Admin")))
                return Forbid();

            var list = await _context.UserVerbs
                .Where(uv => uv.UserId == userId)
                .Include(uv => uv.Verb)
                .Select(uv => new
                {
                    uv.UserId,
                    uv.VerbId,
                    VerbName = uv.Verb != null ? uv.Verb.NameVerb : "",
                    uv.Status,
                    uv.LearnedAt
                })
                .ToListAsync();

            return Ok(list);
        }

        [HttpPost]
        public async Task<IActionResult> UpsertUserVerb([FromBody] UpsertUserVerbDTO dto)
        {
            var currentId = GetCurrentUserId();
            if (currentId == null) return Unauthorized();

            int targetUserId = dto.UserId > 0 && User.IsInRole("Admin") ? dto.UserId : currentId.Value;

            var verb = await _context.verb.FindAsync(dto.VerbId);
            if (verb == null) return NotFound(new { message = "Verbo no encontrado." });

            var status = dto.Status is "Pendiente" or "EnProgreso" or "Aprendido"
                ? dto.Status
                : "Aprendido";

            var existing = await _context.UserVerbs.FindAsync(targetUserId, dto.VerbId);
            bool newlyLearned = false;

            if (existing == null)
            {
                existing = new UserVerb
                {
                    UserId = targetUserId,
                    VerbId = dto.VerbId,
                    Status = status,
                    LearnedAt = status == "Aprendido" ? DateTime.UtcNow : null
                };
                await _context.UserVerbs.AddAsync(existing);
                newlyLearned = status == "Aprendido";
            }
            else
            {
                newlyLearned = existing.Status != "Aprendido" && status == "Aprendido";
                existing.Status = status;
                existing.LearnedAt = status == "Aprendido" ? (existing.LearnedAt ?? DateTime.UtcNow) : null;
            }

            await _context.SaveChangesAsync();

            var learnedCount = await _context.UserVerbs.CountAsync(uv => uv.UserId == targetUserId && uv.Status == "Aprendido");
            var user = await _context.Users.FindAsync(targetUserId);
            if (user != null)
            {
                if (learnedCount > user.VerbsLearned) user.VerbsLearned = learnedCount;
                user.LastActivity = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }

            if (newlyLearned && _notificationClient != null)
            {
                await _notificationClient.NotifyAsync(
                    targetUserId,
                    "recordatorio",
                    $"¡Verbo dominado: {verb.NameVerb}!",
                    $"Has marcado '{verb.NameVerb}' ({verb.Translation}) como aprendido en PostgreSQL.",
                    new { verbId = verb.IdVerb, verbName = verb.NameVerb, learnedTotal = learnedCount }
                );
            }

            return Ok(new
            {
                existing.UserId,
                existing.VerbId,
                existing.Status,
                existing.LearnedAt,
                TotalLearned = learnedCount
            });
        }
    }

    public class UpsertUserVerbDTO
    {
        public int UserId { get; set; }
        public int VerbId { get; set; }
        public string Status { get; set; } = "Aprendido";
    }
}
