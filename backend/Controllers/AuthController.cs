using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using VerbMaster.DTOs;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IUserService _userService;

        public AuthController(IUserService userService)
        {
            _userService = userService;
        }

        [HttpGet("test")]
        public IActionResult Test()
        {
            return Ok("Auth Controller is working!");
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDTO loginDto)
        {
            if (loginDto == null || string.IsNullOrEmpty(loginDto.Email) || string.IsNullOrEmpty(loginDto.Password))
            {
                return BadRequest("Email and Password are required.");
            }

            var response = await _userService.LoginAsync(loginDto);
            if (response == null)
            {
                return Unauthorized("Invalid credentials.");
            }

            return Ok(response);
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] UserRegisterDTO registerDto)
        {
            if (registerDto == null || string.IsNullOrEmpty(registerDto.Name) || string.IsNullOrEmpty(registerDto.Email) || string.IsNullOrEmpty(registerDto.Password))
            {
                return BadRequest("All fields are required.");
            }

            var response = await _userService.RegisterAsync(registerDto);
            if (response == null)
            {
                return Conflict("User with this email already exists.");
            }

            return CreatedAtAction(nameof(Login), new { id = response.Id }, response);
        }

        [HttpPut("update-profile")]
        [Authorize]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDTO updateDto)
        {
            var userIdClaim = User.FindFirst("id")?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var response = await _userService.UpdateProfileAsync(userId, updateDto);
            if (response == null)
            {
                return NotFound("User not found.");
            }

            return Ok(response);
        }

        [HttpPut("update-stats")]
        [Authorize]
        public async Task<IActionResult> UpdateStats([FromBody] UpdateStatsRequest request)
        {
            var response = await _userService.UpdateStatsAsync(request.Id, request.VerbsLearned, request.ExamsTakenIncrement, request.Streak);
            if (response == null)
            {
                return NotFound("User not found.");
            }

            return Ok(response);
        }
    }

    public class UpdateStatsRequest
    {
        public int Id { get; set; }
        public int VerbsLearned { get; set; }
        public int ExamsTakenIncrement { get; set; } = 1;
        public int Streak { get; set; } = 0; // Computed streak value from frontend
    }
}
