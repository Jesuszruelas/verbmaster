using VerbMaster.Context;
using VerbMaster.Models;
using VerbMaster.Services.Interfaces;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace VerbMaster.Services
{
    public class ExamService : IExamService
    {
        private readonly WebAppContext _context;
        private readonly INotificationClient? _notificationClient;

        public ExamService(WebAppContext context, INotificationClient? notificationClient = null)
        {
            _context = context;
            _notificationClient = notificationClient;
        }

        public async Task<ExamResult> RegisterExamAsync(int userId, ExamResult result)
        {
            if (string.IsNullOrWhiteSpace(result.Score) || !result.Score.Contains("/"))
            {
                throw new ArgumentException("Invalid score format. Expected format 'X/Y'.");
            }

            var user = await _context.Users.FindAsync(userId);
            if (user == null)
            {
                throw new KeyNotFoundException("User not found.");
            }

            user.ExamsTaken++;
            user.LastActivity = DateTime.UtcNow;

            var parts = result.Score.Split('/');
            if (parts.Length == 2 && int.TryParse(parts[1], out int total) && total > 0)
            {
                result.TotalQuestions = total;
            }

            result.UserId = userId;
            result.Date = DateTime.UtcNow;

            _context.Users.Update(user);
            await _context.ExamHistory.AddAsync(result);
            await _context.SaveChangesAsync();

            if (_notificationClient != null)
            {
                await _notificationClient.NotifyAsync(
                    userId,
                    "examen",
                    $"Examen completado: {result.Type}",
                    $"Obtuviste {result.Score} ({result.Status}).",
                    new { examId = result.Id, score = result.Score, status = result.Status }
                );
            }

            return result;
        }
    }
}
