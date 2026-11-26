using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Controllers
{
    /// <summary>
    /// Optional API gateway proxy to the Node.js + Express + Mongoose (MongoDB Atlas) notifications service.
    /// Notifications are no longer stored in PostgreSQL.
    /// </summary>
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class NotificationsController : ControllerBase
    {
        private readonly INotificationClient _notificationClient;

        public NotificationsController(INotificationClient notificationClient)
        {
            _notificationClient = notificationClient;
        }

        private int? GetCurrentUserId()
        {
            var claim = User.FindFirst("id")?.Value;
            return int.TryParse(claim, out int id) ? id : null;
        }

        private string ResolveForwardAuthHeader()
        {
            var authHeader = Request.Headers.Authorization.ToString();
            if (!string.IsNullOrWhiteSpace(authHeader))
            {
                return authHeader;
            }
            if (Request.Cookies.TryGetValue("vm_jwt", out var cookieToken) && !string.IsNullOrWhiteSpace(cookieToken))
            {
                return $"Bearer {cookieToken}";
            }
            return string.Empty;
        }

        [HttpGet("user/{userId}")]
        public async Task<IActionResult> GetUserNotifications(int userId)
        {
            var currentId = GetCurrentUserId();
            if (currentId == null) return Unauthorized();
            if (currentId.Value != userId && !User.IsInRole("Admin")) return Forbid();

            var auth = ResolveForwardAuthHeader();
            var (status, body) = await _notificationClient.ForwardAsync("GET", $"/user/{userId}", auth);
            return new ContentResult { StatusCode = status, Content = body, ContentType = "application/json" };
        }

        [HttpPut("{id}/read")]
        public async Task<IActionResult> MarkAsRead(string id)
        {
            var auth = ResolveForwardAuthHeader();
            var (status, body) = await _notificationClient.ForwardAsync("PUT", $"/{id}/read", auth);
            return new ContentResult { StatusCode = status, Content = body, ContentType = "application/json" };
        }

        [HttpPut("user/{userId}/read-all")]
        public async Task<IActionResult> MarkAllAsRead(int userId)
        {
            var currentId = GetCurrentUserId();
            if (currentId == null) return Unauthorized();
            if (currentId.Value != userId && !User.IsInRole("Admin")) return Forbid();

            var auth = ResolveForwardAuthHeader();
            var (status, body) = await _notificationClient.ForwardAsync("PUT", $"/user/{userId}/read-all", auth);
            return new ContentResult { StatusCode = status, Content = body, ContentType = "application/json" };
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteNotification(string id)
        {
            var auth = ResolveForwardAuthHeader();
            var (status, body) = await _notificationClient.ForwardAsync("DELETE", $"/{id}", auth);
            return new ContentResult { StatusCode = status, Content = body, ContentType = "application/json" };
        }
    }
}
