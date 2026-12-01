namespace VerbMaster.DTOs
{
    public class UserRegisterDTO
    {
        public string Name { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string Password { get; set; } = null!;
        public string? SchoolRole { get; set; }
    }

    public class LoginDTO
    {
        public string Email { get; set; } = null!;
        public string Password { get; set; } = null!;
    }

    public class UserResponseDTO
    {
        public int Id { get; set; }
        public string Name { get; set; } = null!;
        public string Email { get; set; } = null!;
        public string Role { get; set; } = "User";
        public string Token { get; set; } = null!;
        public int VerbsLearned { get; set; }
        public int Streak { get; set; }
        public int ExamsTaken { get; set; }
        public string? ProfilePicture { get; set; }
        
        // Extended
        public string? SchoolRole { get; set; }
        public bool DarkMode { get; set; }
        public string? TeacherConfigData { get; set; }
        public DateTime? LastActivity { get; set; }
        public DateTime? LastLoginStreakUtc { get; set; }
        public string AuthProvider { get; set; } = "Local";
        public bool HasPassword { get; set; } = true;
    }

    public class GoogleLoginDTO
    {
        public string Credential { get; set; } = null!;
        public string? SchoolRole { get; set; }
    }

    public class UpdateProfileDTO
    {
        public string? Name { get; set; }
        public string? Email { get; set; }
        public string? ProfilePicture { get; set; }
        
        // Extended
        public string? SchoolRole { get; set; }
        public bool? DarkMode { get; set; }
        public string? TeacherConfigData { get; set; }
    }

    public class ChangePasswordDTO
    {
        public string CurrentPassword { get; set; } = null!;
        public string NewPassword { get; set; } = null!;
    }

    public class ForgotPasswordDTO
    {
        public string Email { get; set; } = null!;
    }

    public class ResetPasswordDTO
    {
        public string Email { get; set; } = null!;
        public string Token { get; set; } = null!;
        public string NewPassword { get; set; } = null!;
    }

    public class DeleteAccountDTO
    {
        public string? Password { get; set; }
        public string? ConfirmationText { get; set; }
    }
}
