using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VerbMaster.Models;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SentencesController : ControllerBase
    {
        private readonly ISentenceService _sentenceService;

        public SentencesController(ISentenceService sentenceService)
        {
            _sentenceService = sentenceService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAllSentences()
        {
            var sentences = await _sentenceService.GetAllSentencesAsync();
            return Ok(sentences);
        }

        [HttpGet("verb/{verbId}")]
        public async Task<IActionResult> GetSentences(int verbId)
        {
            var sentences = await _sentenceService.GetSentencesByVerbIdAsync(verbId);
            return Ok(sentences);
        }

        [HttpGet("random/{count}")]
        public async Task<IActionResult> GetRandomSentences(int count)
        {
            var sentences = await _sentenceService.GetRandomSentencesAsync(count);
            return Ok(sentences);
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> CreateSentence([FromBody] VerbSentence sentence)
        {
            if (sentence == null || sentence.VerbId <= 0 || string.IsNullOrWhiteSpace(sentence.Sentence) || string.IsNullOrWhiteSpace(sentence.CorrectWord))
                return BadRequest(new { message = "El verbo, la oración y la palabra correcta son requeridos." });

            var created = await _sentenceService.CreateSentenceAsync(sentence);
            return Ok(created);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateSentence(int id, [FromBody] VerbSentence sentence)
        {
            if (sentence == null || sentence.VerbId <= 0 || string.IsNullOrWhiteSpace(sentence.Sentence) || string.IsNullOrWhiteSpace(sentence.CorrectWord))
                return BadRequest(new { message = "Datos de oración inválidos." });

            var updated = await _sentenceService.UpdateSentenceAsync(id, sentence);
            if (updated == null) return NotFound(new { message = "Oración no encontrada." });
            return Ok(updated);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteSentence(int id)
        {
            var deleted = await _sentenceService.DeleteSentenceAsync(id);
            if (!deleted) return NotFound(new { message = "Oración no encontrada." });
            return Ok(new { message = "Oración eliminada correctamente." });
        }
    }
}
