using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using VerbMaster.Context;
using VerbMaster.Models;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Services
{
    public class VerbService : IVerbService
    {
        private const string AllVerbsCacheKey = "vm_all_verbs_v1";
        private readonly WebAppContext _context;
        private readonly IMemoryCache? _cache;

        public VerbService(WebAppContext context, IMemoryCache? cache = null)
        {
            _context = context;
            _cache = cache;
        }

        public async Task<IEnumerable<Verb>> GetAllVerbsAsync()
        {
            if (_cache != null && _cache.TryGetValue(AllVerbsCacheKey, out List<Verb>? cached) && cached != null)
            {
                return cached;
            }
            var list = await _context.verb.AsNoTracking().OrderBy(v => v.IdVerb).ToListAsync();
            _cache?.Set(AllVerbsCacheKey, list, TimeSpan.FromMinutes(30));
            return list;
        }

        public async Task<Verb?> GetVerbByIdAsync(int id)
        {
            return await _context.verb.AsNoTracking().FirstOrDefaultAsync(v => v.IdVerb == id);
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
            _cache?.Remove(AllVerbsCacheKey);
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
            _cache?.Remove(AllVerbsCacheKey);
            return existing;
        }

        public async Task<bool> DeleteVerbAsync(int id)
        {
            var existing = await _context.verb.FindAsync(id);
            if (existing == null) return false;

            _context.verb.Remove(existing);
            await _context.SaveChangesAsync();
            _cache?.Remove(AllVerbsCacheKey);
            return true;
        }
    }

    public class SentenceService : ISentenceService
    {
        private const string AllSentencesCacheKey = "vm_all_sentences_v1";
        private readonly WebAppContext _context;
        private readonly IMemoryCache? _cache;

        public SentenceService(WebAppContext context, IMemoryCache? cache = null)
        {
            _context = context;
            _cache = cache;
        }

        public async Task<IEnumerable<object>> GetAllSentencesAsync()
        {
            if (_cache != null && _cache.TryGetValue(AllSentencesCacheKey, out List<object>? cached) && cached != null)
            {
                return cached;
            }
            var list = await _context.VerbSentences
                .AsNoTracking()
                .Include(s => s.Verb)
                .OrderByDescending(s => s.Id)
                .Select(s => (object)new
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
            _cache?.Set(AllSentencesCacheKey, list, TimeSpan.FromMinutes(30));
            return list;
        }

        public async Task<IEnumerable<VerbSentence>> GetSentencesByVerbIdAsync(int verbId)
        {
            return await _context.VerbSentences.AsNoTracking().Where(s => s.VerbId == verbId).ToListAsync();
        }

        public async Task<IEnumerable<VerbSentence>> GetRandomSentencesAsync(int count)
        {
            var all = await _context.VerbSentences.AsNoTracking().ToListAsync();
            return all.OrderBy(_ => Random.Shared.Next()).Take(count);
        }

        public async Task<VerbSentence> CreateSentenceAsync(VerbSentence sentence)
        {
            await _context.VerbSentences.AddAsync(sentence);
            await _context.SaveChangesAsync();
            _cache?.Remove(AllSentencesCacheKey);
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
            _cache?.Remove(AllSentencesCacheKey);
            return existing;
        }

        public async Task<bool> DeleteSentenceAsync(int id)
        {
            var existing = await _context.VerbSentences.FindAsync(id);
            if (existing == null) return false;

            _context.VerbSentences.Remove(existing);
            await _context.SaveChangesAsync();
            _cache?.Remove(AllSentencesCacheKey);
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
                .Select(h => h.Date)
                .ToListAsync();

            var streak = StreakCalculator.ComputeActiveStreak(examDates);

            var user = await _context.Users.FindAsync(userId);
            if (user != null && user.Streak != streak)
            {
                user.Streak = streak;
                await _context.SaveChangesAsync();
            }

            return streak;
        }
    }
}
