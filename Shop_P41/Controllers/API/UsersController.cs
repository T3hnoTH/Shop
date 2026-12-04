using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using Shop_P41.Models;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace Shop_P41.Controllers.API
{
    public class ModelRegister
    {
        public string UserName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    [Route("api/[controller]")]
    [ApiController]
    public class UsersController : ControllerBase
    {
        private readonly UserManager<User> _userManager;
        private readonly SignInManager<User> _signInManager;
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly IConfiguration _configuration;

        public UsersController(
            UserManager<User> userManager,
            SignInManager<User> signInManager,
            RoleManager<IdentityRole> roleManager,
            IConfiguration configuration)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _roleManager = roleManager;
            _configuration = configuration;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] ModelLogin modelLogin)
        {
            if (ModelState.IsValid)
            {
                var user = await _userManager.FindByEmailAsync(modelLogin.Email);
                if (user == null)
                {
                    return BadRequest(new { error = $"User: {modelLogin.Email} not found!" });
                }

                var result = await _signInManager.PasswordSignInAsync(
                    user.UserName,
                    modelLogin.Password,
                    isPersistent: false,
                    lockoutOnFailure: false
                );

                if (!result.Succeeded)
                {
                    return BadRequest(new { error = $"User: {modelLogin.Email} not authed!" });
                }

                var token = await GenerateJwtToken(user);
                return Ok(new
                {
                    token = token,
                    email = user.Email,
                    username = user.UserName
                });
            }

            return BadRequest(new { error = "Error model state!" });
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] ModelRegister modelRegister)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { error = "Error model state!" });
            }

            if (string.IsNullOrWhiteSpace(modelRegister.Email) || string.IsNullOrWhiteSpace(modelRegister.Password))
            {
                return BadRequest(new { error = "Email and password are required!" });
            }

            var existingByEmail = await _userManager.FindByEmailAsync(modelRegister.Email);
            if (existingByEmail != null)
            {
                return BadRequest(new { error = $"User with email {modelRegister.Email} already exists!" });
            }

            var resolvedUserName = string.IsNullOrWhiteSpace(modelRegister.UserName)
                ? modelRegister.Email.Split('@')[0]
                : modelRegister.UserName.Trim();

            var existingByName = await _userManager.FindByNameAsync(resolvedUserName);
            if (existingByName != null)
            {
                return BadRequest(new { error = $"Username {resolvedUserName} is already taken!" });
            }

            var user = new User
            {
                UserName = resolvedUserName,
                Email = modelRegister.Email.Trim()
            };

            var createResult = await _userManager.CreateAsync(user, modelRegister.Password);
            if (!createResult.Succeeded)
            {
                var errors = string.Join("; ", createResult.Errors.Select(e => e.Description));
                return BadRequest(new { error = errors });
            }

            if (await _roleManager.RoleExistsAsync("User"))
            {
                await _userManager.AddToRoleAsync(user, "User");
            }

            var token = await GenerateJwtToken(user);
            return Ok(new
            {
                token = token,
                email = user.Email,
                username = user.UserName
            });
        }

        private async Task<string> GenerateJwtToken(User user)
        {
            var user_roles = await _userManager.GetRolesAsync(user);
            var auth_claims = new List<Claim>
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id),
                new Claim(ClaimTypes.Name, user.UserName),
                new Claim(ClaimTypes.Email, user.Email)
            };

            foreach (var role in user_roles)
            {
                auth_claims.Add(new Claim(ClaimTypes.Role, role));
            }

            string my_token_password = _configuration["Jwt:Key"]!;
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(my_token_password));
            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:Audience"],
                expires: DateTime.UtcNow.AddMinutes(_configuration.GetValue<int>("Jwt:DurationInMinutes")),
                claims: auth_claims,
                signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256)
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}