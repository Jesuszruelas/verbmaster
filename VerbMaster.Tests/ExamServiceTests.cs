using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Moq;
using VerbMaster.Context;
using VerbMaster.Models;
using VerbMaster.Services;
using Xunit;
using Microsoft.AspNetCore.Http;

namespace VerbMaster.Tests
{
    public class ExamServiceTests
    {
        private WebAppContext GetInMemoryDbContext()
        {
            var options = new DbContextOptionsBuilder<WebAppContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;

            // Mock IHttpContextAccessor for WebAppContext
            var mockHttpContextAccessor = new Mock<IHttpContextAccessor>();
            
            return new WebAppContext(options, mockHttpContextAccessor.Object);
        }

        [Fact]
        public async Task RegisterExam_ShouldIncreaseExamsTaken_WhenSuccessful()
        {
            // Arrange
            var context = GetInMemoryDbContext();
            var service = new ExamService(context);
            var user = new User { Id = 1, Name = "Test User", Email = "test@test.com", PasswordHash = "hash", ExamsTaken = 10 };
            context.Users.Add(user);
            await context.SaveChangesAsync();

            var examResult = new ExamResult { Score = "8/10", Type = "Formas Verbales", Status = "Aprobado" };

            // Act
            await service.RegisterExamAsync(1, examResult);

            // Assert
            var updatedUser = await context.Users.FindAsync(1);
            Assert.NotNull(updatedUser);
            Assert.Equal(11, updatedUser.ExamsTaken);
        }

        [Fact]
        public async Task RegisterExam_ShouldThrowException_WhenScoreIsInvalid()
        {
            // Arrange
            var context = GetInMemoryDbContext();
            var service = new ExamService(context);
            var user = new User { Id = 2, Name = "Test User 2", Email = "test2@test.com", PasswordHash = "hash", ExamsTaken = 0 };
            context.Users.Add(user);
            await context.SaveChangesAsync();

            var invalidResult = new ExamResult { Score = "bad_format", Type = "Traducción", Status = "Reprobado" };

            // Act & Assert
            await Assert.ThrowsAsync<ArgumentException>(() => service.RegisterExamAsync(2, invalidResult));
        }
    }
}
