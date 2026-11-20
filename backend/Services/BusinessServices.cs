using Microsoft.EntityFrameworkCore;
using VerbMaster.Context;
using VerbMaster.Models;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Services
{
    public class VerbService : IVerbService
    {
        private readonly WebAppContext _context;

        public VerbService(WebAppContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Verb>> GetAllVerbsAsync()
        {
            return await _context.verb.OrderBy(v => v.IdVerb).ToListAsync();
        }

        public async Task<Verb?> GetVerbByIdAsync(int id)
        {
            return await _context.verb.FindAsync(id);
        }

        public async Task<Verb> CreateVerbAsync(Verb verb)
        {
            if (string.IsNullOrWhiteSpace(verb.Future))
            {
                verb.Future = $"will {verb.Present}";
            }
            if (string.IsNullOrWhiteSpace(verb.Color))
            {
                verb.Color = verb.Level?.ToLower() switch
                {
                    "intermedio" => "#48bb78",
                    "avanzado" => "#ed8936",
                    _ => "#4299e1"
                };
            }

            await _context.verb.AddAsync(verb);
            await _context.SaveChangesAsync();
            return verb;
        }

        public async Task<Verb?> UpdateVerbAsync(int id, Verb verb)
        {
            var existing = await _context.verb.FindAsync(id);
            if (existing == null) return null;

            existing.NameVerb = verb.NameVerb;
            existing.Present = verb.Present;
            existing.Past = verb.Past;
            existing.Participle = verb.Participle;
            existing.Translation = verb.Translation;
            existing.Irregular = verb.Irregular;
            existing.Level = verb.Level;
            existing.Future = string.IsNullOrWhiteSpace(verb.Future) ? $"will {verb.Present}" : verb.Future;
            existing.Color = string.IsNullOrWhiteSpace(verb.Color)
                ? (verb.Level?.ToLower() switch
                {
                    "intermedio" => "#48bb78",
                    "avanzado" => "#ed8936",
                    _ => "#4299e1"
                })
                : verb.Color;

            await _context.SaveChangesAsync();
            return existing;
        }

        public async Task<bool> DeleteVerbAsync(int id)
        {
            var existing = await _context.verb.FindAsync(id);
            if (existing == null) return false;

            _context.verb.Remove(existing);
            await _context.SaveChangesAsync();
            return true;
        }
    }

    public class SentenceService : ISentenceService
    {
        private readonly WebAppContext _context;

        public SentenceService(WebAppContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<object>> GetAllSentencesAsync()
        {
            return await _context.VerbSentences
                .Include(s => s.Verb)
                .OrderByDescending(s => s.Id)
                .Select(s => new
                {
                    s.Id,
                    s.VerbId,
                    VerbName = s.Verb != null ? s.Verb.NameVerb : $"Verbo #{s.VerbId}",
                    VerbLevel = s.Verb != null ? s.Verb.Level : "comun",
                    s.Sentence,
                    s.CorrectWord,
                    s.Translation
                })
                .ToListAsync();
        }

        public async Task<IEnumerable<VerbSentence>> GetSentencesByVerbIdAsync(int verbId)
        {
            return await _context.VerbSentences.Where(s => s.VerbId == verbId).ToListAsync();
        }

        public async Task<IEnumerable<VerbSentence>> GetRandomSentencesAsync(int count)
        {
            var all = await _context.VerbSentences.ToListAsync();
            return all.OrderBy(_ => Random.Shared.Next()).Take(count);
        }

        public async Task<VerbSentence> CreateSentenceAsync(VerbSentence sentence)
        {
            await _context.VerbSentences.AddAsync(sentence);
            await _context.SaveChangesAsync();
            return sentence;
        }

        public async Task<VerbSentence?> UpdateSentenceAsync(int id, VerbSentence sentence)
        {
            var existing = await _context.VerbSentences.FindAsync(id);
            if (existing == null) return null;

            existing.VerbId = sentence.VerbId;
            existing.Sentence = sentence.Sentence;
            existing.CorrectWord = sentence.CorrectWord;
            existing.Translation = sentence.Translation;

            await _context.SaveChangesAsync();
            return existing;
        }

        public async Task<bool> DeleteSentenceAsync(int id)
        {
            var existing = await _context.VerbSentences.FindAsync(id);
            if (existing == null) return false;

            _context.VerbSentences.Remove(existing);
            await _context.SaveChangesAsync();
            return true;
        }
    }

    public class HistoryService : IHistoryService
    {
        private readonly WebAppContext _context;
        private readonly INotificationClient? _notificationClient;

        public HistoryService(WebAppContext context, INotificationClient? notificationClient = null)
        {
            _context = context;
            _notificationClient = notificationClient;
        }

        public async Task<IEnumerable<ExamResult>> GetUserHistoryAsync(int userId)
        {
            return await _context.ExamHistory
                .Where(h => h.UserId == userId)
                .OrderByDescending(h => h.Date)
                .ToListAsync();
        }

        public async Task<ExamResult> SaveExamResultAsync(ExamResult result)
        {
            result.Date = result.Date == default
                ? DateTime.UtcNow
                : (result.Date.Kind == DateTimeKind.Unspecified
                    ? DateTime.SpecifyKind(result.Date, DateTimeKind.Utc)
                    : result.Date.ToUniversalTime());

            if (!string.IsNullOrWhiteSpace(result.Score) && result.Score.Contains('/'))
            {
                var parts = result.Score.Split('/');
                if (parts.Length == 2 && int.TryParse(parts[1], out int total) && total > 0)
                {
                    result.TotalQuestions = total;
                }
            }

            await _context.ExamHistory.AddAsync(result);

            var user = await _context.Users.FindAsync(result.UserId);
            if (user != null)
            {
                user.LastActivity = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();

            if (_notificationClient != null)
            {
                await _notificationClient.NotifyAsync(
                    result.UserId,
                    "examen",
                    $"Examen completado: {result.Type}",
                    $"Obtuviste {result.Score} ({result.Status}). ¡Sigue practicando!",
                    new { examId = result.Id, score = result.Score, status = result.Status, examType = result.Type }
                );
            }

            return result;
        }

        public async Task<int> GetUserStreakAsync(int userId)
        {
            var examDates = await _context.ExamHistory
                .Where(h => h.UserId == userId)
                .Select(h => h.Date.Date)
                .Distinct()
                .OrderByDescending(d => d)
                .ToListAsync();

            if (examDates.Count == 0) return 0;

            var today = DateTime.UtcNow.Date;
            var yesterday = today.AddDays(-1);
            var mostRecentDay = examDates[0];

            if (mostRecentDay != today && mostRecentDay != yesterday)
                return 0;

            int streak = 0;
            var startDate = mostRecentDay;

            for (int i = 0; i < examDates.Count; i++)
            {
                var expected = startDate.AddDays(-i);
                if (examDates[i] == expected)
                {
                    streak++;
                }
                else
                {
                    break;
                }
            }

            return streak;
        }
    }
}
