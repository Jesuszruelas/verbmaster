using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace VerbMaster.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [EnableRateLimiting("DictionaryLimiter")]
    public class DictionaryController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private static readonly Regex SafeWordRegex = new(@"^[a-zA-Z\s'-]{1,60}$", RegexOptions.Compiled);

        public DictionaryController(IHttpClientFactory httpClientFactory)
        {
            _httpClientFactory = httpClientFactory;
        }

        [HttpGet("{word}")]
        public async Task<IActionResult> GetWordDetails(string word)
        {
            var cleanWord = (word ?? string.Empty).Trim();
            if (string.IsNullOrWhiteSpace(cleanWord) || !SafeWordRegex.IsMatch(cleanWord))
            {
                return BadRequest(new { message = "Ingresa una palabra válida en inglés." });
            }

            try
            {
                var client = _httpClientFactory.CreateClient();
                var response = await client.GetAsync($"https://api.dictionaryapi.dev/api/v2/entries/en/{Uri.EscapeDataString(cleanWord)}");

                if (!response.IsSuccessStatusCode)
                {
                    if (response.StatusCode == System.Net.HttpStatusCode.NotFound)
                    {
                        return NotFound(new { message = $"No se encontraron resultados para la palabra '{cleanWord}'" });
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
                    word = cleanWord,
                    phonetic = phoneticTranscription,
                    audioUrl = audioUrl
                });
            }
            catch
            {
                return StatusCode(500, new { message = "Error interno del servidor al consultar el diccionario." });
            }
        }
    }
}
