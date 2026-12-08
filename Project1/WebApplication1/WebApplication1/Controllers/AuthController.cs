using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using WebApplication1.Auth;
using WebApplication1.Data;

namespace WebApplication1.Controllers;

public sealed record Credentials(
    [Required, EmailAddress, StringLength(254)] string Email,
    [Required, StringLength(128)] string Password);

public sealed class AuthController(ECommerceDbContext database, IPasswordHasher<Account> passwords, JwtTokens tokens)
    : ApiControllerBase
{
    [HttpPost("register")]
    public async Task<IActionResult> Register(Credentials request, CancellationToken cancellationToken)
    {
        if (request.Password.Length < 12)
        {
            ModelState.AddModelError(nameof(request.Password), "Use at least 12 characters.");
            return ValidationProblem(ModelState);
        }

        var email = request.Email.Trim();
        var account = new Account { Email = email, NormalizedEmail = email.ToUpperInvariant() };
        account.PasswordHash = passwords.HashPassword(account, request.Password);
        database.Set<Account>().Add(account);
        try
        {
            await database.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.InnerException is SqlException { Number: 2601 or 2627 })
        {
            return Conflict(new ProblemDetails { Title = "This email is already registered.", Status = 409 });
        }
        return StatusCode(StatusCodes.Status201Created, tokens.Issue(account));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(Credentials request, CancellationToken cancellationToken)
    {
        var email = request.Email.Trim().ToUpperInvariant();
        var account = await database.Set<Account>().SingleOrDefaultAsync(user => user.NormalizedEmail == email, cancellationToken);
        if (account is null)
            return Unauthorized();

        var result = passwords.VerifyHashedPassword(account, account.PasswordHash, request.Password);
        if (result == PasswordVerificationResult.Failed)
            return Unauthorized();

        if (result == PasswordVerificationResult.SuccessRehashNeeded)
        {
            account.PasswordHash = passwords.HashPassword(account, request.Password);
            await database.SaveChangesAsync(cancellationToken);
        }
        return Ok(tokens.Issue(account));
    }

    [Authorize(Roles = "Customer")]
    [HttpGet("customer")]
    public IActionResult Customer() => Ok(new { email = User.Identity?.Name });

    [Authorize(Roles = "Admin")]
    [HttpGet("admin")]
    public IActionResult Admin() => Ok(new { email = User.Identity?.Name });
}
