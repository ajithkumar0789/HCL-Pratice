using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using StyleStore.Api.Controllers;
using StyleStore.Api.Data;
using StyleStore.Api.DTOs;
using StyleStore.Api.Models;

namespace StyleStore.Tests;

public class AuthControllerTests
{
    [Fact]
    public async Task Register_ReturnsTokenAndCreatesUser_WhenDetailsAreValid()
    {
        await using var db = CreateDatabase();
        var controller = CreateController(db);

        var result = await controller.Register(new RegisterDto("Test User", "test@example.com", "Password1!"));

        var okResult = Assert.IsType<OkObjectResult>(result);
        var response = Assert.IsType<AuthResponseDto>(okResult.Value);
        Assert.NotEmpty(response.Token);
        Assert.Equal("Test User", response.FullName);
        Assert.Equal("test@example.com", response.Email);
        Assert.NotNull(await db.Users.SingleOrDefaultAsync(user => user.Email == "test@example.com"));

        var token = new JwtSecurityTokenHandler().ReadJwtToken(response.Token);
        Assert.Equal("Test User", token.Claims.Single(claim => claim.Type == System.Security.Claims.ClaimTypes.Name).Value);
    }

    [Fact]
    public async Task Register_ReturnsBadRequest_WhenEmailAlreadyExists()
    {
        await using var db = CreateDatabase();
        var controller = CreateController(db);
        var request = new RegisterDto("Test User", "test@example.com", "Password1!");

        await controller.Register(request);
        var result = await controller.Register(request);

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        var errors = Assert.IsAssignableFrom<IEnumerable<string>>(badRequest.Value);
        Assert.Contains(errors, error => error.Contains("already taken", StringComparison.OrdinalIgnoreCase));
        Assert.Single(db.Users);
    }

    [Fact]
    public async Task Login_ReturnsToken_WhenCredentialsAreValid()
    {
        await using var db = CreateDatabase();
        var controller = CreateController(db);
        await controller.Register(new RegisterDto("Test User", "test@example.com", "Password1!"));

        var result = await controller.Login(new LoginDto("test@example.com", "Password1!"));

        var okResult = Assert.IsType<OkObjectResult>(result);
        var response = Assert.IsType<AuthResponseDto>(okResult.Value);
        Assert.NotEmpty(response.Token);
        Assert.Equal("Test User", response.FullName);
        Assert.Equal("test@example.com", response.Email);
    }

    [Theory]
    [InlineData("missing@example.com", "Password1!")]
    [InlineData("test@example.com", "WrongPassword1!")]
    public async Task Login_ReturnsUnauthorized_WhenCredentialsAreInvalid(string email, string password)
    {
        await using var db = CreateDatabase();
        var controller = CreateController(db);
        await controller.Register(new RegisterDto("Test User", "test@example.com", "Password1!"));

        var result = await controller.Login(new LoginDto(email, password));

        var unauthorized = Assert.IsType<UnauthorizedObjectResult>(result);
        Assert.Contains("Invalid email or password", unauthorized.Value!.ToString());
    }

    private static ApplicationDbContext CreateDatabase()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new ApplicationDbContext(options);
    }

    private static AuthController CreateController(ApplicationDbContext db)
    {
        var userManager = new UserManager<ApplicationUser>(
            new UserStore<ApplicationUser>(db),
            Options.Create(new IdentityOptions()),
            new PasswordHasher<ApplicationUser>(),
            [new UserValidator<ApplicationUser>()],
            [new PasswordValidator<ApplicationUser>()],
            new UpperInvariantLookupNormalizer(),
            new IdentityErrorDescriber(),
            null!,
            LoggerFactory.Create(builder => builder.AddDebug()).CreateLogger<UserManager<ApplicationUser>>());

        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "test-key-that-is-long-enough-for-hmac-sha256",
                ["Jwt:Issuer"] = "StyleStore.Api",
                ["Jwt:Audience"] = "StyleStore.Angular",
                ["Jwt:ExpiresMinutes"] = "60"
            })
            .Build();

        return new AuthController(userManager, configuration);
    }
}
