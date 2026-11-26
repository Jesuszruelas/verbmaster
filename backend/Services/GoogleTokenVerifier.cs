using Google.Apis.Auth;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Services
{
    public class GoogleTokenVerifier : IGoogleTokenVerifier
    {
        private readonly string[] _clientIds;

        public GoogleTokenVerifier(IConfiguration config)
        {
            var raw = config["Google:ClientId"];
            if (string.IsNullOrWhiteSpace(raw))
            {
                raw = Environment.GetEnvironmentVariable("GOOGLE_CLIENT_ID")
                      ?? Environment.GetEnvironmentVariable("Google__ClientId");
            }

            _clientIds = (raw ?? string.Empty)
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Where(id => !string.IsNullOrWhiteSpace(id))
                .Distinct(StringComparer.Ordinal)
                .ToArray();
        }

        public bool IsConfigured => _clientIds.Length > 0;

        public string? ClientId => _clientIds.FirstOrDefault();

        public async Task<GoogleUserPayload?> VerifyAsync(string idToken)
        {
            if (!IsConfigured || string.IsNullOrWhiteSpace(idToken))
            {
                return null;
            }

            try
            {
                var settings = new GoogleJsonWebSignature.ValidationSettings
                {
                    Audience = _clientIds
                };

                var payload = await GoogleJsonWebSignature.ValidateAsync(idToken.Trim(), settings);
                if (payload == null ||
                    string.IsNullOrWhiteSpace(payload.Subject) ||
                    string.IsNullOrWhiteSpace(payload.Email))
                {
                    return null;
                }

                return new GoogleUserPayload(
                    payload.Subject.Trim(),
                    payload.Email.Trim(),
                    payload.EmailVerified,
                    payload.Name?.Trim() ?? string.Empty,
                    payload.Picture?.Trim()
                );
            }
            catch (InvalidJwtException)
            {
                return null;
            }
            catch
            {
                return null;
            }
        }
    }
}
