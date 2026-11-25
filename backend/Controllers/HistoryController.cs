using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using VerbMaster.Models;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class HistoryController : ControllerBase
    {
        private readonly IHistoryService _historyService;

        public HistoryController(IHistoryService historyService)
        {
            _historyService = historyService;
        }

        private int? GetCurrentUserId()
        {
            var claim = User.FindFirst("id")?.Value;
            return int.TryParse(claim, out int id) ? id : null;
        }

        [HttpGet("{userId:int}")]
        [HttpGet("user/{userId}")]
        public async Task<IActionResult> GetUserHistory(int userId)
        {
            var currentId = GetCurrentUserId();
            if (currentId == null) return Unauthorized();
            if (currentId.Value != userId && !User.IsInRole("Admin")) return Forbid();

            var history = await _historyService.GetUserHistoryAsync(userId);
            return Ok(history);
        }

        [HttpPost]
        public async Task<IActionResult> SaveResult([FromBody] ExamResult result)
        {
            if (result == null) return BadRequest();
            var currentId = GetCurrentUserId();
            if (currentId == null) return Unauthorized();
            if (result.UserId > 0 && result.UserId != currentId.Value && !User.IsInRole("Admin"))
                return Forbid();

            result.UserId = User.IsInRole("Admin") && result.UserId > 0 ? result.UserId : currentId.Value;
            var saved = await _historyService.SaveExamResultAsync(result);
            return Ok(saved);
        }

        /// <summary>
        /// Computes the user's current streak from ExamHistory.
        /// Returns the number of consecutive days with at least one exam.
        /// </summary>
        [HttpGet("streak/{userId}")]
        public async Task<IActionResult> GetUserStreak(int userId)
        {
            var currentId = GetCurrentUserId();
            if (currentId == null) return Unauthorized();
            if (currentId.Value != userId && !User.IsInRole("Admin")) return Forbid();

            var streak = await _historyService.GetUserStreakAsync(userId);
            return Ok(new { UserId = userId, Streak = streak });
        }
    }
}
