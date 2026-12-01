using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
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
                Streak = 5,
                LastLoginStreakUtc = DateTime.UtcNow.AddDays(-3)
            });
            await context.SaveChangesAsync();

            var service = new HistoryService(context);
            var activeStreak = await service.GetUserStreakAsync(20);

            Assert.Equal(0, activeStreak);
            var user = await context.Users.FindAsync(20);
            Assert.Equal(0, user!.Streak);
        }

        [Fact]
        public void StreakCalculator_LoginStreak_ShouldIncrementDailyAndNotDoubleCountSameDay()
        {
            var day1 = new DateTime(2026, 12, 1, 10, 0, 0, DateTimeKind.Utc);
            var first = StreakCalculator.ComputeLoginStreakOnEntry(0, null, day1);
            Assert.Equal(1, first.Streak);
            Assert.True(first.DidAdvanceDay);
            Assert.False(first.DidReset);

            var sameDayLater = day1.AddHours(6);
            var second = StreakCalculator.ComputeLoginStreakOnEntry(first.Streak, day1, sameDayLater);
            Assert.Equal(1, second.Streak);
            Assert.False(second.DidAdvanceDay);

            var day2 = day1.AddDays(1);
            var third = StreakCalculator.ComputeLoginStreakOnEntry(second.Streak, day1, day2);
            Assert.Equal(2, third.Streak);
            Assert.True(third.DidAdvanceDay);
            Assert.False(third.DidReset);
        }

        [Fact]
        public void StreakCalculator_LoginStreak_ShouldResetToOne_WhenMissedDayAndLogsInAgain()
        {
            var lastLogin = new DateTime(2026, 11, 28, 12, 0, 0, DateTimeKind.Utc);
            var today = new DateTime(2026, 12, 1, 12, 0, 0, DateTimeKind.Utc);

            Assert.Equal(0, StreakCalculator.ComputeActiveLoginStreak(4, lastLogin, today));

            var transition = StreakCalculator.ComputeLoginStreakOnEntry(4, lastLogin, today);
            Assert.Equal(1, transition.Streak);
            Assert.True(transition.DidAdvanceDay);
            Assert.True(transition.DidReset);
            Assert.Equal(4, transition.PreviousStreak);
        }

        [Fact]
        public void UserService_IsStrongPassword_ShouldEnforceLengthUppercaseAndDigit()
        {
            Assert.False(UserService.IsStrongPassword("abc123"));
            Assert.False(UserService.IsStrongPassword("lowercase123"));
            Assert.False(UserService.IsStrongPassword("NoNumbersHere"));
            Assert.True(UserService.IsStrongPassword("VerbMaster2026"));
        }

        [Fact]
        public async Task HistoryController_ShouldRejectCrossUserAccess_ForNonAdmin()
        {
            var mockHistory = new Mock<VerbMaster.Services.Interfaces.IHistoryService>();
            var controller = new VerbMaster.Controllers.HistoryController(mockHistory.Object);

            var userPrincipal = new System.Security.Claims.ClaimsPrincipal(
                new System.Security.Claims.ClaimsIdentity(new[]
                {
                    new System.Security.Claims.Claim("id", "5"),
                    new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.Role, "User")
                }, "TestAuth"));

            controller.ControllerContext = new Microsoft.AspNetCore.Mvc.ControllerContext
            {
                HttpContext = new DefaultHttpContext { User = userPrincipal }
            };

            var resHistory = await controller.GetUserHistory(99);
            Assert.IsType<Microsoft.AspNetCore.Mvc.ForbidResult>(resHistory);

            var resStreak = await controller.GetUserStreak(99);
            Assert.IsType<Microsoft.AspNetCore.Mvc.ForbidResult>(resStreak);

            var resSave = await controller.SaveResult(new ExamResult { UserId = 99, Score = "10/10" });
            Assert.IsType<Microsoft.AspNetCore.Mvc.ForbidResult>(resSave);
        }

        [Fact]
        public async Task AuthController_UpdateStats_ShouldRejectCrossUserId_ForNonAdmin()
        {
            var mockUsers = new Mock<VerbMaster.Services.Interfaces.IUserService>();
            var controller = new VerbMaster.Controllers.AuthController(mockUsers.Object);

            var userPrincipal = new System.Security.Claims.ClaimsPrincipal(
                new System.Security.Claims.ClaimsIdentity(new[]
                {
                    new System.Security.Claims.Claim("id", "5"),
                    new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.Role, "User")
                }, "TestAuth"));

            controller.ControllerContext = new Microsoft.AspNetCore.Mvc.ControllerContext
            {
                HttpContext = new DefaultHttpContext { User = userPrincipal }
            };

            var res = await controller.UpdateStats(new VerbMaster.Controllers.UpdateStatsRequest
            {
                Id = 99,
                VerbsLearned = 10,
                ExamsTakenIncrement = 1,
                Streak = 5
            });
            Assert.IsType<Microsoft.AspNetCore.Mvc.ForbidResult>(res);
        }

        [Fact]
        public async Task UserService_PasswordReset_ShouldReturn503_WhenEmailSenderNotConfigured()
        {
            using var context = CreateContext();
            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "TestSuperSecretKeyForVerbMasterUnitTests123456"
            }).Build();

            var unconfiguredSender = new Mock<VerbMaster.Services.Interfaces.IEmailSender>();
            unconfiguredSender.SetupGet(s => s.IsConfigured).Returns(false);

            var service = new UserService(context, config, null, unconfiguredSender.Object);
            var result = await service.RequestPasswordResetAsync("student@test.com", "https://verbmaster-1.vercel.app");

            Assert.False(result.Success);
            Assert.Equal(503, result.StatusCode);
        }

        [Fact]
        public async Task UserService_PasswordReset_ShouldIssueHashedSingleUseToken_AndResetPassword()
        {
            using var context = CreateContext();
            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "TestSuperSecretKeyForVerbMasterUnitTests123456"
            }).Build();

            var user = new User
            {
                Id = 31,
                Name = "Alumno Test",
                Email = "reset@test.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("OldPass123"),
                Role = "User"
            };
            context.Users.Add(user);
            await context.SaveChangesAsync();

            string? capturedBody = null;
            var mockSender = new Mock<VerbMaster.Services.Interfaces.IEmailSender>();
            mockSender.SetupGet(s => s.IsConfigured).Returns(true);
            mockSender
                .Setup(s => s.SendAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()))
                .Callback<string, string, string, string>((_, _, _, text) => capturedBody = text)
                .ReturnsAsync((true, (string?)null));

            var service = new UserService(context, config, null, mockSender.Object);
            var reqRes = await service.RequestPasswordResetAsync("reset@test.com", "https://verbmaster-1.vercel.app");
            Assert.True(reqRes.Success);
            Assert.Equal(200, reqRes.StatusCode);
            Assert.NotNull(capturedBody);

            var match = System.Text.RegularExpressions.Regex.Match(capturedBody!, @"resetToken=([a-f0-9]+)");
            Assert.True(match.Success);
            var rawToken = match.Groups[1].Value;

            Assert.NotNull(user.PasswordResetTokenHash);
            Assert.NotEqual(rawToken, user.PasswordResetTokenHash);
            Assert.NotNull(user.PasswordResetExpiresUtc);

            var badToken = await service.ResetPasswordAsync("reset@test.com", "000000000000", "NewPass123");
            Assert.False(badToken.Success);

            var weakPwd = await service.ResetPasswordAsync("reset@test.com", rawToken, "weak");
            Assert.False(weakPwd.Success);

            var okReset = await service.ResetPasswordAsync("reset@test.com", rawToken, "NewPass123");
            Assert.True(okReset.Success);
            Assert.Null(user.PasswordResetTokenHash);

            var reuseAttempt = await service.ResetPasswordAsync("reset@test.com", rawToken, "AnotherPass123");
            Assert.False(reuseAttempt.Success);

            var loginOld = await service.LoginAsync(new VerbMaster.DTOs.LoginDTO { Email = "reset@test.com", Password = "OldPass123" });
            Assert.Null(loginOld);

            var loginNew = await service.LoginAsync(new VerbMaster.DTOs.LoginDTO { Email = "reset@test.com", Password = "NewPass123" });
            Assert.NotNull(loginNew);
            Assert.Equal(1, user.TokenVersion);
        }

        [Fact]
        public async Task UserService_UpdateStats_ShouldClampAndDeriveAuthoritativeStreak()
        {
            using var context = CreateContext();
            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "TestSuperSecretKeyForVerbMasterUnitTests123456"
            }).Build();

            context.Users.Add(new User
            {
                Id = 41,
                Name = "Alumno",
                Email = "stats@test.com",
                PasswordHash = "hash",
                Role = "User"
            });
            context.verb.AddRange(
                new Verb { IdVerb = 1, NameVerb = "be", Present = "be", Past = "was", Participle = "been", Translation = "ser", Level = "comun" },
                new Verb { IdVerb = 2, NameVerb = "go", Present = "go", Past = "went", Participle = "gone", Translation = "ir", Level = "comun" }
            );
            await context.SaveChangesAsync();

            var service = new UserService(context, config);

            // Without an active login streak, client-supplied streak=99 must be ignored and examsTakenIncrement clamped
            var res = await service.UpdateStatsAsync(41, verbsLearned: 500, examsTakenIncrement: 50, streak: 99);
            Assert.NotNull(res);
            Assert.Equal(0, res!.Streak);
            Assert.Equal(1, res.ExamsTaken);
            Assert.Equal(2, res.VerbsLearned);
        }

        [Fact]
        public async Task UserService_LoginAndDailyEntry_ShouldTrackLoginStreakWithoutExams()
        {
            using var context = CreateContext();
            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "TestSuperSecretKeyForVerbMasterUnitTests123456"
            }).Build();

            var mockNotif = new Mock<VerbMaster.Services.Interfaces.INotificationClient>();
            var user = new User
            {
                Id = 55,
                Name = "Streak Login",
                Email = "loginstreak@test.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Pass1234"),
                Role = "User",
                Streak = 0,
                LastLoginStreakUtc = null
            };
            context.Users.Add(user);
            await context.SaveChangesAsync();

            var service = new UserService(context, config, mockNotif.Object);

            // First login starts streak at 1 even with 0 exams
            var firstLogin = await service.LoginAsync(new VerbMaster.DTOs.LoginDTO
            {
                Email = "loginstreak@test.com",
                Password = "Pass1234"
            });
            Assert.NotNull(firstLogin);
            Assert.Equal(1, firstLogin!.Streak);
            Assert.NotNull(firstLogin.LastLoginStreakUtc);

            // Same-day /me entry does not double-count
            var sameDayEntry = await service.RecordDailyEntryAsync(55);
            Assert.NotNull(sameDayEntry);
            Assert.Equal(1, sameDayEntry!.Streak);

            // Simulate yesterday's login, then entering the app today increments streak to 2
            user.LastLoginStreakUtc = DateTime.UtcNow.AddDays(-1);
            await context.SaveChangesAsync();

            var nextDayEntry = await service.RecordDailyEntryAsync(55);
            Assert.NotNull(nextDayEntry);
            Assert.Equal(2, nextDayEntry!.Streak);

            // Completing an exam should keep the login streak (2) intact, not alter it
            var afterExam = await service.UpdateStatsAsync(55, verbsLearned: 0, examsTakenIncrement: 1, streak: 99);
            Assert.NotNull(afterExam);
            Assert.Equal(2, afterExam!.Streak);
        }

        [Fact]
        public async Task UserService_ChangePassword_ShouldIncrementTokenVersion()
        {
            using var context = CreateContext();
            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "TestSuperSecretKeyForVerbMasterUnitTests123456"
            }).Build();

            var user = new User
            {
                Id = 42,
                Name = "Usuario",
                Email = "pwd@test.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("OldPass123"),
                Role = "User",
                TokenVersion = 0
            };
            context.Users.Add(user);
            await context.SaveChangesAsync();

            var service = new UserService(context, config);
            var (ok, err) = await service.ChangePasswordAsync(42, "OldPass123", "NewPass123");

            Assert.True(ok, err);
            Assert.Equal(1, user.TokenVersion);

            var freshToken = await service.IssueTokenAsync(42);
            Assert.False(string.IsNullOrWhiteSpace(freshToken));
        }

        [Fact]
        public async Task AdminController_CreateUser_ShouldNormalizeEmailEnforceStrengthAndLogAudit()
        {
            using var context = CreateContext();
            var mockNotif = new Mock<VerbMaster.Services.Interfaces.INotificationClient>();
            var controller = new VerbMaster.Controllers.AdminController(context, mockNotif.Object);

            var adminPrincipal = new System.Security.Claims.ClaimsPrincipal(
                new System.Security.Claims.ClaimsIdentity(new[]
                {
                    new System.Security.Claims.Claim("id", "1"),
                    new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.Role, "Admin")
                }, "TestAuth"));
            controller.ControllerContext = new Microsoft.AspNetCore.Mvc.ControllerContext
            {
                HttpContext = new DefaultHttpContext { User = adminPrincipal }
            };

            // Weak password must fail
            var weakRes = await controller.CreateUser(new VerbMaster.Controllers.AdminCreateUserDTO
            {
                Name = "Nuevo",
                Email = "Nuevo@Test.COM",
                Password = "123",
                Role = "User"
            });
            Assert.IsType<Microsoft.AspNetCore.Mvc.BadRequestObjectResult>(weakRes);

            // Valid creation normalizes email and writes AuditLog
            var okRes = await controller.CreateUser(new VerbMaster.Controllers.AdminCreateUserDTO
            {
                Name = "Nuevo Usuario",
                Email = "  Nuevo@Test.COM ",
                Password = "StrongPass123",
                Role = "User",
                SchoolRole = "Teacher"
            });
            Assert.IsType<Microsoft.AspNetCore.Mvc.OkObjectResult>(okRes);
            Assert.True(await context.Users.AnyAsync(u => u.Email == "nuevo@test.com"));
            Assert.True(await context.AuditLogs.AnyAsync(a => a.TableName == "Users" && a.Action == "INSERT"));

            // Duplicate with different casing must return 409 Conflict
            var dupRes = await controller.CreateUser(new VerbMaster.Controllers.AdminCreateUserDTO
            {
                Name = "Dup",
                Email = "NUEVO@TEST.COM",
                Password = "StrongPass123"
            });
            Assert.IsType<Microsoft.AspNetCore.Mvc.ConflictObjectResult>(dupRes);
        }

        [Fact]
        public async Task NotificationsController_ShouldForwardCookieJwt_WhenAuthHeaderMissing()
        {
            var mockNotif = new Mock<VerbMaster.Services.Interfaces.INotificationClient>();
            mockNotif
                .Setup(n => n.ForwardAsync("GET", "/user/5", "Bearer cookie-jwt-value", null))
                .ReturnsAsync((200, "[]"));

            var controller = new VerbMaster.Controllers.NotificationsController(mockNotif.Object);
            var httpContext = new DefaultHttpContext
            {
                User = new System.Security.Claims.ClaimsPrincipal(
                    new System.Security.Claims.ClaimsIdentity(new[]
                    {
                        new System.Security.Claims.Claim("id", "5"),
                        new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.Role, "User")
                    }, "TestAuth"))
            };
            httpContext.Request.Headers.Cookie = "vm_jwt=cookie-jwt-value";
            controller.ControllerContext = new Microsoft.AspNetCore.Mvc.ControllerContext { HttpContext = httpContext };

            var res = await controller.GetUserNotifications(5);
            var content = Assert.IsType<Microsoft.AspNetCore.Mvc.ContentResult>(res);
            Assert.Equal(200, content.StatusCode);
            mockNotif.Verify(n => n.ForwardAsync("GET", "/user/5", "Bearer cookie-jwt-value", null), Times.Once);
        }

        [Fact]
        public async Task AuthController_InternalTokenVersion_ShouldValidateInternalKey()
        {
            var mockUsers = new Mock<VerbMaster.Services.Interfaces.IUserService>();
            mockUsers.Setup(s => s.GetUserByIdAsync(12)).ReturnsAsync(new User
            {
                Id = 12,
                Name = "Test",
                Email = "tv@test.com",
                PasswordHash = "hash",
                TokenVersion = 3
            });

            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["NotificationService:InternalApiKey"] = "unit-test-internal-key"
            }).Build();

            var controller = new VerbMaster.Controllers.AuthController(mockUsers.Object, null, config);

            var badCtx = new DefaultHttpContext();
            badCtx.Request.Headers["x-internal-key"] = "wrong-key";
            controller.ControllerContext = new Microsoft.AspNetCore.Mvc.ControllerContext { HttpContext = badCtx };
            var forbidden = await controller.GetInternalTokenVersion(12);
            var forbiddenObj = Assert.IsType<Microsoft.AspNetCore.Mvc.ObjectResult>(forbidden);
            Assert.Equal(403, forbiddenObj.StatusCode);

            var okCtx = new DefaultHttpContext();
            okCtx.Request.Headers["x-internal-key"] = "unit-test-internal-key";
            controller.ControllerContext = new Microsoft.AspNetCore.Mvc.ControllerContext { HttpContext = okCtx };
            var okRes = await controller.GetInternalTokenVersion(12);
            Assert.IsType<Microsoft.AspNetCore.Mvc.OkObjectResult>(okRes);
        }

        [Fact]
        public async Task UserService_GoogleLogin_ShouldCreateUserLinkLocalAccountAndPreventSubjectMismatch()
        {
            using var context = CreateContext();
            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "TestSuperSecretKeyForVerbMasterUnitTests123456"
            }).Build();

            // 1. Existing local user with same verified email gets safely linked
            context.Users.Add(new User
            {
                Id = 50,
                Name = "Local User",
                Email = "linked@verbmaster.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("LocalPass123"),
                Role = "User",
                SchoolRole = "Student"
            });
            await context.SaveChangesAsync();

            var mockVerifier = new Mock<VerbMaster.Services.Interfaces.IGoogleTokenVerifier>();
            mockVerifier.SetupGet(v => v.IsConfigured).Returns(true);
            mockVerifier.SetupGet(v => v.ClientId).Returns("test-client-id.apps.googleusercontent.com");

            // New user registration via Google (Teacher role)
            mockVerifier.Setup(v => v.VerifyAsync("tok-new"))
                .ReturnsAsync(new VerbMaster.Services.Interfaces.GoogleUserPayload(
                    "google-sub-1",
                    "newgoogle@VerbMaster.com",
                    true,
                    "Profe Google",
                    "https://lh3.googleusercontent.com/avatar.png"));

            // Linking existing local user
            mockVerifier.Setup(v => v.VerifyAsync("tok-link"))
                .ReturnsAsync(new VerbMaster.Services.Interfaces.GoogleUserPayload(
                    "google-sub-50",
                    "linked@verbmaster.com",
                    true,
                    "Local User",
                    "https://lh3.googleusercontent.com/u50.png"));

            // Conflicting Google subject for already-linked email
            mockVerifier.Setup(v => v.VerifyAsync("tok-conflict"))
                .ReturnsAsync(new VerbMaster.Services.Interfaces.GoogleUserPayload(
                    "google-sub-hijack",
                    "linked@verbmaster.com",
                    true,
                    "Attacker",
                    null));

            var service = new UserService(context, config, null, null, mockVerifier.Object);

            var (newRes, newStatus, newErr) = await service.GoogleLoginAsync("tok-new", "Teacher");
            Assert.Equal(200, newStatus);
            Assert.Null(newErr);
            Assert.NotNull(newRes);
            Assert.Equal("newgoogle@verbmaster.com", newRes!.Email);
            Assert.Equal("Teacher", newRes.SchoolRole);
            Assert.Equal("Google", newRes.AuthProvider);
            Assert.False(newRes.HasPassword);
            Assert.False(string.IsNullOrWhiteSpace(newRes.Token));

            // Password login must fail for Google-only account without local password
            var pwdAttempt = await service.LoginAsync(new VerbMaster.DTOs.LoginDTO
            {
                Email = "newgoogle@verbmaster.com",
                Password = UserService.GoogleNoPasswordSentinel
            });
            Assert.Null(pwdAttempt);

            // Google-only user can set an initial local password in Profile
            var (setOk, setErr) = await service.ChangePasswordAsync(newRes.Id, string.Empty, "BackupPass123");
            Assert.True(setOk, setErr);
            var afterSet = await context.Users.FindAsync(newRes.Id);
            Assert.Equal("Local+Google", afterSet!.AuthProvider);

            // Link existing local user
            var (linkRes, linkStatus, _) = await service.GoogleLoginAsync("tok-link");
            Assert.Equal(200, linkStatus);
            Assert.Equal(50, linkRes!.Id);
            Assert.Equal("Local+Google", linkRes.AuthProvider);
            Assert.True(linkRes.HasPassword);
            Assert.True(await context.AuditLogs.AnyAsync(a => a.TableName == "Users" && a.Action == "UPDATE"));

            // Mismatched subject must be rejected with 401
            var (badRes, badStatus, _) = await service.GoogleLoginAsync("tok-conflict");
            Assert.Null(badRes);
            Assert.Equal(401, badStatus);
        }

        [Fact]
        public async Task AuthController_GoogleConfigAndLogin_ShouldReturnConfigAndSetCookie()
        {
            var mockUsers = new Mock<VerbMaster.Services.Interfaces.IUserService>();
            mockUsers.Setup(s => s.GoogleLoginAsync("valid-cred", null))
                .ReturnsAsync((new VerbMaster.DTOs.UserResponseDTO
                {
                    Id = 77,
                    Name = "Google Student",
                    Email = "gstudent@test.com",
                    Role = "User",
                    Token = "jwt-google-77",
                    AuthProvider = "Google",
                    HasPassword = false
                }, 200, (string?)null));

            var mockVerifier = new Mock<VerbMaster.Services.Interfaces.IGoogleTokenVerifier>();
            mockVerifier.SetupGet(v => v.IsConfigured).Returns(true);
            mockVerifier.SetupGet(v => v.ClientId).Returns("demo-cid.apps.googleusercontent.com");

            var controller = new VerbMaster.Controllers.AuthController(mockUsers.Object, null, null, mockVerifier.Object);
            controller.ControllerContext = new Microsoft.AspNetCore.Mvc.ControllerContext
            {
                HttpContext = new DefaultHttpContext()
            };

            var cfgRes = Assert.IsType<Microsoft.AspNetCore.Mvc.OkObjectResult>(controller.GoogleConfig());
            Assert.NotNull(cfgRes.Value);

            var loginRes = await controller.GoogleLogin(new VerbMaster.DTOs.GoogleLoginDTO { Credential = "valid-cred" });
            Assert.IsType<Microsoft.AspNetCore.Mvc.OkObjectResult>(loginRes);
            var setCookie = controller.Response.Headers.SetCookie.ToString();
            Assert.Contains("vm_jwt=jwt-google-77", setCookie);
        }

        [Fact]
        public async Task UserService_DeleteOwnAccount_ShouldVerifyPasswordProtectLastAdminAndDeleteUser()
        {
            using var context = CreateContext();
            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "TestSuperSecretKeyForVerbMasterUnitTests123456"
            }).Build();

            var adminUser = new User
            {
                Id = 90,
                Name = "Solo Admin",
                Email = "soloadmin@verbmaster.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("AdminPass123"),
                Role = "Admin"
            };
            var studentUser = new User
            {
                Id = 91,
                Name = "Alumno Borrar",
                Email = "borrar@verbmaster.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("StudentPass123"),
                Role = "User"
            };
            var googleUser = new User
            {
                Id = 92,
                Name = "Google Borrar",
                Email = "gborrar@verbmaster.com",
                PasswordHash = UserService.GoogleNoPasswordSentinel,
                AuthProvider = "Google",
                GoogleSubjectId = "sub-del-92",
                Role = "User"
            };
            context.Users.AddRange(adminUser, studentUser, googleUser);
            await context.SaveChangesAsync();

            var mockNotif = new Mock<VerbMaster.Services.Interfaces.INotificationClient>();
            var service = new UserService(context, config, mockNotif.Object);

            // Last admin cannot self-delete
            var (adminOk, adminCode, _) = await service.DeleteOwnAccountAsync(90, "AdminPass123");
            Assert.False(adminOk);
            Assert.Equal(400, adminCode);

            // Wrong password rejected with 401
            var (wrongOk, wrongCode, _) = await service.DeleteOwnAccountAsync(91, "WrongPass123");
            Assert.False(wrongOk);
            Assert.Equal(401, wrongCode);
            Assert.NotNull(await context.Users.FindAsync(91));

            // Valid password deletes user, logs AuditLog, revokes & cleans MongoDB
            var (delOk, delCode, _) = await service.DeleteOwnAccountAsync(91, "StudentPass123");
            Assert.True(delOk);
            Assert.Equal(200, delCode);
            Assert.Null(await context.Users.FindAsync(91));
            Assert.True(await context.AuditLogs.AnyAsync(a => a.Action == "DELETE" && a.TableName == "Users"));
            mockNotif.Verify(n => n.DeleteUserNotificationsAsync(91), Times.Once);

            // Google-only user requires ELIMINAR confirmation text
            var (gBadOk, gBadCode, _) = await service.DeleteOwnAccountAsync(92, null, "NOPE");
            Assert.False(gBadOk);
            Assert.Equal(400, gBadCode);

            var (gOk, gCode, _) = await service.DeleteOwnAccountAsync(92, null, "ELIMINAR");
            Assert.True(gOk);
            Assert.Equal(200, gCode);
            Assert.Null(await context.Users.FindAsync(92));
        }
    }
}
