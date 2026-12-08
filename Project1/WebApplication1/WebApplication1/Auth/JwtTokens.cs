using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.IdentityModel.Tokens;

namespace WebApplication1.Auth;

public sealed record Session(string Token, string Email, string Role);

public sealed class JwtTokens(SymmetricSecurityKey key)
{
    public const string Issuer = "ECommerceApi";
    public const string Audience = "ECommercePortal";

    public TokenValidationParameters Validation => new()
    {
        ValidIssuer = Issuer,
        ValidAudience = Audience,
        IssuerSigningKey = key,
        ValidateIssuerSigningKey = true,
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
        ValidateLifetime = true,
        ClockSkew = TimeSpan.FromSeconds(30),
        NameClaimType = "email",
        RoleClaimType = "role"
    };

    public Session Issue(Account account)
    {
        var token = new JwtSecurityToken(Issuer, Audience,
            [new("sub", account.Id.ToString()), new("email", account.Email), new("role", account.Role)],
            expires: DateTime.UtcNow.AddMinutes(30),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return new(new JwtSecurityTokenHandler().WriteToken(token), account.Email, account.Role);
    }
}
