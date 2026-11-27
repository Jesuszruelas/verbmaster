using Microsoft.EntityFrameworkCore;
using VerbMaster.Models;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Http;

namespace VerbMaster.Context {
    public class WebAppContext : DbContext {
        private readonly IHttpContextAccessor _httpContextAccessor;

        public WebAppContext(DbContextOptions<WebAppContext> options, IHttpContextAccessor httpContextAccessor) : base(options) {
            _httpContextAccessor = httpContextAccessor;
        }

        public DbSet<Verb> verb { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<UserVerb> UserVerbs { get; set; }
        public DbSet<ExamResult> ExamHistory { get; set; }
        public DbSet<VerbSentence> VerbSentences { get; set; }
        public DbSet<AuditLog> AuditLogs { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>()
                .HasIndex(u => u.Email)
                .IsUnique();

            modelBuilder.Entity<User>()
                .HasIndex(u => u.GoogleSubjectId)
                .IsUnique()
                .HasFilter("\"GoogleSubjectId\" IS NOT NULL");

            modelBuilder.Entity<UserVerb>()
                .HasKey(uv => new { uv.UserId, uv.VerbId });

            modelBuilder.Entity<UserVerb>()
                .HasOne(uv => uv.User)
                .WithMany()
                .HasForeignKey(uv => uv.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<UserVerb>()
                .HasOne(uv => uv.Verb)
                .WithMany()
                .HasForeignKey(uv => uv.VerbId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<VerbSentence>()
                .HasOne(vs => vs.Verb)
                .WithMany()
                .HasForeignKey(vs => vs.VerbId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<ExamResult>()
                .HasOne(er => er.User)
                .WithMany()
                .HasForeignKey(er => er.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        }

        public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            var auditEntries = OnBeforeSaveChanges();
            var result = await base.SaveChangesAsync(cancellationToken);
            await OnAfterSaveChanges(auditEntries, cancellationToken);
            return result;
        }

        private List<AuditLog> OnBeforeSaveChanges()
        {
            ChangeTracker.DetectChanges();
            var auditEntries = new List<AuditLog>();
            var userId = _httpContextAccessor.HttpContext?.User?.FindFirst("id")?.Value
                         ?? _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            foreach (var entry in ChangeTracker.Entries())
            {
                if (entry.Entity is AuditLog || entry.State == EntityState.Detached || entry.State == EntityState.Unchanged)
                    continue;

                if (!(entry.Entity is Verb) && !(entry.Entity is VerbSentence))
                    continue;

                var auditEntry = new AuditLog
                {
                    UserId = userId,
                    TableName = entry.Metadata.GetTableName() ?? "Unknown",
                    Timestamp = DateTime.UtcNow,
                    Action = entry.State.ToString(),
                    Details = JsonSerializer.Serialize(new
                    {
                        OldValues = entry.State == EntityState.Added ? null : entry.OriginalValues.ToObject(),
                        NewValues = entry.State == EntityState.Deleted ? null : entry.CurrentValues.ToObject()
                    })
                };
                auditEntries.Add(auditEntry);
            }

            return auditEntries;
        }

        private async Task OnAfterSaveChanges(List<AuditLog> auditEntries, CancellationToken cancellationToken)
        {
            if (auditEntries == null || auditEntries.Count == 0) return;

            AuditLogs.AddRange(auditEntries);
            await base.SaveChangesAsync(cancellationToken);
        }
    }
}
