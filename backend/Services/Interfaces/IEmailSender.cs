namespace VerbMaster.Services.Interfaces
{
    public interface IEmailSender
    {
        bool IsConfigured { get; }
        Task<(bool Sent, string? Error)> SendAsync(string toEmail, string subject, string htmlBody, string textBody);
    }
}
