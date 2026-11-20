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

        [HttpGet("{userId:int}")]
        [HttpGet("user/{userId}")]
        public async Task<IActionResult> GetUserHistory(int userId)
        {
            var history = await _historyService.GetUserHistoryAsync(userId);
            return Ok(history);
        }

        [HttpPost]
        public async Task<IActionResult> SaveResult([FromBody] ExamResult result)
        {
            if (result == null) return BadRequest();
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
            var streak = await _historyService.GetUserStreakAsync(userId);
            return Ok(new { UserId = userId, Streak = streak });
        }
    }
}
