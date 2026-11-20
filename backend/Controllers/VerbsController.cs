using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VerbMaster.Models;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class VerbsController : ControllerBase
    {
        private readonly IVerbService _verbService;

        public VerbsController(IVerbService verbService)
        {
            _verbService = verbService;
        }

        [HttpGet]
        public async Task<IActionResult> GetVerbs()
        {
            var verbs = await _verbService.GetAllVerbsAsync();
            return Ok(verbs);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetVerb(int id)
        {
            var verb = await _verbService.GetVerbByIdAsync(id);
            if (verb == null) return NotFound();
            return Ok(verb);
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> CreateVerb([FromBody] Verb verb)
        {
            if (verb == null || string.IsNullOrWhiteSpace(verb.NameVerb))
                return BadRequest(new { message = "El nombre del verbo es requerido." });

            var created = await _verbService.CreateVerbAsync(verb);
            return CreatedAtAction(nameof(GetVerb), new { id = created.IdVerb }, created);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateVerb(int id, [FromBody] Verb verb)
        {
            if (verb == null || string.IsNullOrWhiteSpace(verb.NameVerb))
                return BadRequest(new { message = "Datos de verbo inválidos." });

            var updated = await _verbService.UpdateVerbAsync(id, verb);
            if (updated == null) return NotFound(new { message = "Verbo no encontrado." });
            return Ok(updated);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteVerb(int id)
        {
            try
            {
                var deleted = await _verbService.DeleteVerbAsync(id);
                if (!deleted) return NotFound(new { message = "Verbo no encontrado." });
                return Ok(new { message = "Verbo eliminado correctamente." });
            }
            catch (DbUpdateException ex)
            {
                var innerMsg = ex.InnerException?.Message ?? ex.Message;
                return Conflict(new { message = innerMsg.Contains("oraciones") ? "No se puede eliminar: el verbo tiene oraciones de ejemplo vinculadas." : innerMsg });
            }
        }
    }
}
