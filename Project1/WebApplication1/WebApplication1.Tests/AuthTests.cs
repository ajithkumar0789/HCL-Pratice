using System.IdentityModel.Tokens.Jwt;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using WebApplication1.Auth;

namespace WebApplication1.Tests;

public sealed class AuthTests
{
    [Theory]
    [InlineData("Customer", false)]
    [InlineData("Admin", true)]
    public void SignedTokenCarriesTheAssignedRole(string role, bool isAdmin)
    {
        var tokens = new JwtTokens(new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(32)));
        var account = MakeAccount(role);
        var handler = new JwtSecurityTokenHandler { MapInboundClaims = false };

        var principal = handler.ValidateToken(tokens.Issue(account).Token, tokens.Validation, out _);

        Assert.Equal(account.Email, principal.Identity?.Name);
        Assert.Equal(isAdmin, principal.IsInRole("Admin"));
        Assert.Equal(!isAdmin, principal.IsInRole("Customer"));
    }

    [Fact]
    public void RejectsTokensSignedWithAnotherKey()
    {
        var issuer = new JwtTokens(new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(32)));
        var verifier = new JwtTokens(new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(32)));
        var token = issuer.Issue(MakeAccount("Customer")).Token;

        Assert.ThrowsAny<SecurityTokenException>(() =>
            new JwtSecurityTokenHandler().ValidateToken(token, verifier.Validation, out _));
    }

    [Fact]
    public void HashesAreSaltedAndRejectIncorrectPasswords()
    {
        var account = MakeAccount("Customer");
        var hasher = new PasswordHasher<Account>();
        const string password = "A test password only";
        var hash = hasher.HashPassword(account, password);

        Assert.NotEqual(hash, hasher.HashPassword(account, password));
        Assert.Equal(PasswordVerificationResult.Success, hasher.VerifyHashedPassword(account, hash, password));
        Assert.Equal(PasswordVerificationResult.Failed, hasher.VerifyHashedPassword(account, hash, "wrong"));
    }

    private static Account MakeAccount(string role) =>
        new() { Id = 1, Email = "test@example.test", NormalizedEmail = "TEST@EXAMPLE.TEST", Role = role };
}
