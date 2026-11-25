using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Moq;
using VerbMaster.Context;
using VerbMaster.Models;
using VerbMaster.Services;
using Xunit;

namespace VerbMaster.Tests
{
    public class PostgreSqlDomainTests
    {
        private static WebAppContext CreateContext()
        {
            var options = new DbContextOptionsBuilder<WebAppContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
            return new WebAppContext(options, new Mock<IHttpContextAccessor>().Object);
        }

        [Fact]
        public async Task SentenceService_ShouldSupportFullCatalogCrud()
        {
            using var context = CreateContext();
            var verb = new Verb
            {
                IdVerb = 1,
                NameVerb = "go",
                Present = "go",
                Past = "went",
                Participle = "gone",
                Future = "will go",
                Translation = "ir",
                Irregular = true,
                Level = "comun"
            };
            context.verb.Add(verb);
            await context.SaveChangesAsync();

            var service = new SentenceService(context);

            var created = await service.CreateSentenceAsync(new VerbSentence
            {
                VerbId = 1,
                Sentence = "We [GAP] to class.",
                CorrectWord = "go",
                Translation = "Vamos a clase."
            });
            Assert.True(created.Id > 0);

            var all = (await service.GetAllSentencesAsync()).ToList();
            Assert.Single(all);

            created.CorrectWord = "went";
            created.Sentence = "We [GAP] to class yesterday.";
            var updated = await service.UpdateSentenceAsync(created.Id, created);
            Assert.NotNull(updated);
            Assert.Equal("went", updated!.CorrectWord);

            var deleted = await service.DeleteSentenceAsync(created.Id);
            Assert.True(deleted);
            Assert.Empty(await service.GetSentencesByVerbIdAsync(1));
        }

        [Fact]
        public async Task HistoryService_SaveExamResult_ShouldNormalizeUtcAndTotalQuestions()
        {
            using var context = CreateContext();
            context.Users.Add(new User
            {
                Id = 7,
                Name = "Alumno",
                Email = "alumno@verbmaster.com",
                PasswordHash = "hash",
                Role = "User"
            });
            await context.SaveChangesAsync();

            var service = new HistoryService(context);
            var saved = await service.SaveExamResultAsync(new ExamResult
            {
                UserId = 7,
                Date = new DateTime(2026, 11, 19, 12, 0, 0, DateTimeKind.Unspecified),
                Type = "Formas Verbales",
                Score = "9/10",
                Status = "Aprobado"
            });

            Assert.Equal(DateTimeKind.Utc, saved.Date.Kind);
            Assert.Equal(10, saved.TotalQuestions);
            var user = await context.Users.FindAsync(7);
            Assert.NotNull(user!.LastActivity);
        }

        [Fact]
        public async Task UserVerb_CompositeKeyShouldTrackLearnedProgress()
        {
            using var context = CreateContext();
            context.Users.Add(new User { Id = 1, Name = "U1", Email = "u1@test.com", PasswordHash = "h" });
            context.verb.Add(new Verb { IdVerb = 10, NameVerb = "speak", Present = "speak", Past = "spoke", Participle = "spoken", Translation = "hablar", Irregular = true, Level = "intermedio" });
            await context.SaveChangesAsync();

            context.UserVerbs.Add(new UserVerb
            {
                UserId = 1,
                VerbId = 10,
                Status = "Aprendido",
                LearnedAt = DateTime.UtcNow
            });
            await context.SaveChangesAsync();

            var found = await context.UserVerbs.FindAsync(1, 10);
            Assert.NotNull(found);
            Assert.Equal("Aprendido", found!.Status);
        }

        [Fact]
        public void StreakCalculator_ShouldResetToZero_WhenUserMissesYesterdayAndToday()
        {
            var today = new DateTime(2026, 11, 24, 15, 0, 0, DateTimeKind.Utc);
            var dates = new[]
            {
                today.AddDays(-3),
                today.AddDays(-2)
            };

            var streak = StreakCalculator.ComputeActiveStreak(dates, today);
            Assert.Equal(0, streak);
        }

        [Fact]
        public void StreakCalculator_ShouldCountConsecutiveDays_WhenMaintainedDaily()
        {
            var today = new DateTime(2026, 11, 24, 15, 0, 0, DateTimeKind.Utc);
            var dates = new[]
            {
                today,
                today.AddDays(-1),
                today.AddDays(-2),
                today.AddDays(-4)
            };

            var streak = StreakCalculator.ComputeActiveStreak(dates, today);
            Assert.Equal(3, streak);
        }

        [Fact]
        public async Task HistoryService_GetUserStreakAsync_ShouldResetExpiredUserStreakInDb()
        {
            using var context = CreateContext();
            context.Users.Add(new User
            {
                Id = 20,
                Name = "Racha Expirada",
                Email = "expirada@verbmaster.com",
                PasswordHash = "hash",
                Role = "User",
                Streak = 5
            });
            context.ExamHistory.Add(new ExamResult
            {
                UserId = 20,
                Date = DateTime.UtcNow.AddDays(-3),
                Type = "Formas Verbales",
                Score = "8/10",
                Status = "Aprobado"
            });
            await context.SaveChangesAsync();

            var service = new HistoryService(context);
            var activeStreak = await service.GetUserStreakAsync(20);

            Assert.Equal(0, activeStreak);
            var user = await context.Users.FindAsync(20);
            Assert.Equal(0, user!.Streak);
        }
    }
}
