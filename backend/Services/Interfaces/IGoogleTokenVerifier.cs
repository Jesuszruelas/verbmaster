namespace VerbMaster.Services.Interfaces
{
    public record GoogleUserPayload(
        string Subject,
        string Email,
        bool EmailVerified,
        string Name,
        string? Picture
    );

    public interface IGoogleTokenVerifier
    {
        bool IsConfigured { get; }
        string? ClientId { get; }
        Task<GoogleUserPayload?> VerifyAsync(string idToken);
    }
}
