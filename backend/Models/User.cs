using System.ComponentModel.DataAnnotations;

namespace VerbMaster.Models {
    public class User {
        [Key]
        public int Id { get; set; }

        [Required]
        public string Name { get; set; } = null!; // Nombre del usuario

        [Required]
        public string Email { get; set; } = null!; // Correo electronico

        [Required]
        public string PasswordHash { get; set; } = null!; // BCrypt hashed password

        public string Role { get; set; } = "User"; // "Admin" or "User"

        // Statistics
        public int VerbsLearned { get; set; } = 0;
        public int Streak { get; set; } = 0;
        public int ExamsTaken { get; set; } = 0;
        // Profile Management
        public string? ProfilePicture { get; set; } // Base64 image data
        
        // Extended Configuration
        public string? SchoolRole { get; set; } // "Teacher" or "Student"
        public bool DarkMode { get; set; } = false;
        public string? TeacherConfigData { get; set; } // JSON of Teacher Module settings
        public DateTime? LastActivity { get; set; }
        public DateTime? LastLoginStreakUtc { get; set; }
        public string? PasswordResetTokenHash { get; set; }
        public DateTime? PasswordResetExpiresUtc { get; set; }
        public int TokenVersion { get; set; } = 0;

        // OAuth / Federation
        public string AuthProvider { get; set; } = "Local"; // "Local", "Google", "Local+Google"
        public string? GoogleSubjectId { get; set; }
        public bool EmailVerified { get; set; } = false;
    }
}
