using Microsoft.AspNetCore.Mvc;
using System.Text.Json.Nodes;

namespace VerbMaster.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class DictionaryController : ControllerBase
    {
        private readonly HttpClient _httpClient;

        public DictionaryController()
        {
            _httpClient = new HttpClient();
        }

        [HttpGet("{word}")]
        public async Task<IActionResult> GetWordDetails(string word)
        {
            if (string.IsNullOrWhiteSpace(word))
            {
                return BadRequest(new { message = "La palabra no puede estar vacía" });
            }

            try
            {
                var response = await _httpClient.GetAsync($"https://api.dictionaryapi.dev/api/v2/entries/en/{word}");

                if (!response.IsSuccessStatusCode)
                {
                    if (response.StatusCode == System.Net.HttpStatusCode.NotFound)
                    {
                        return NotFound(new { message = $"No se encontraron resultados para la palabra '{word}'" });
                    }
                    return StatusCode((int)response.StatusCode, new { message = "Error al consultar la API externa" });
                }

                var content = await response.Content.ReadAsStringAsync();
                var jsonNode = JsonNode.Parse(content);

                var firstEntry = jsonNode?[0];
                if (firstEntry == null)
                {
                    return NotFound(new { message = "Estructura de respuesta inesperada de la API" });
                }

                string phoneticTranscription = null;
                string audioUrl = null;

                // Extraemos fonética. A veces está a nivel raíz o dentro de phonetics
                if (firstEntry["phonetic"] != null)
                {
                    phoneticTranscription = firstEntry["phonetic"]?.ToString();
                }

                var phoneticsArray = firstEntry["phonetics"]?.AsArray();
                if (phoneticsArray != null)
                {
                    foreach (var phonetic in phoneticsArray)
                    {
                        // Si no habíamos encontrado phonetic string arriba, lo intentamos sacar de acá
                        if (string.IsNullOrEmpty(phoneticTranscription) && phonetic?["text"] != null)
                        {
                            phoneticTranscription = phonetic["text"]?.ToString();
                        }

                        // Buscamos cualquier audio que no esté vacío
                        var audio = phonetic?["audio"]?.ToString();
                        if (!string.IsNullOrEmpty(audio))
                        {
                            audioUrl = audio;
                        }
                    }
                }

                return Ok(new
                {
                    word = word,
                    phonetic = phoneticTranscription,
                    audioUrl = audioUrl
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Error interno del servidor", details = ex.Message });
            }
        }
    }
}
