using VerbMaster.DTOs;
using VerbMaster.Models;

namespace VerbMaster.Services.Interfaces
{
    public interface IUserService
    {
        Task<UserResponseDTO?> LoginAsync(LoginDTO loginDto);
        Task<(UserResponseDTO? Response, int StatusCode, string? Error)> GoogleLoginAsync(string credential, string? schoolRole = null);
        Task<UserResponseDTO?> RegisterAsync(UserRegisterDTO registerDto);
        Task<UserResponseDTO?> UpdateProfileAsync(int userId, UpdateProfileDTO updateDto);
        Task<UserResponseDTO?> UpdateStatsAsync(int userId, int verbsLearned, int examsTakenIncrement, int streak);
        Task<(bool Success, string? Error)> ChangePasswordAsync(int userId, string currentPassword, string newPassword);
        Task<(bool Success, int StatusCode, string Message)> RequestPasswordResetAsync(string email, string resetOrigin);
        Task<(bool Success, string? Error)> ResetPasswordAsync(string email, string token, string newPassword);
        Task<(bool Success, int StatusCode, string? Error)> DeleteOwnAccountAsync(int userId, string? password, string? confirmationText = null);
        Task<string?> IssueTokenAsync(int userId);
        Task<User?> GetUserByIdAsync(int id);
        Task<User?> RecordDailyEntryAsync(int userId);
    }
}
