using System.Threading.Tasks;

namespace VerbMaster.Services.Interfaces
{
    public interface INotificationClient
    {
        Task NotifyAsync(int usuarioId, string tipo, string titulo, string mensaje, object? datos = null);
        Task DeleteUserNotificationsAsync(int usuarioId);
        Task<(int StatusCode, string Body)> ForwardAsync(string method, string relativePath, string? authorizationHeader, string? jsonBody = null);
        Task<(bool Approved, string Reason)> ModerateAvatarAsync(string imageDataUrl) => Task.FromResult((true, string.Empty));
        Task RevokeUserTokensAsync(int usuarioId, int minTokenVersion) => Task.CompletedTask;
    }
}
