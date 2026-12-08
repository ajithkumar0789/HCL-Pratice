namespace WebApplication1.Auth;

public sealed class Account
{
    public int Id { get; set; }
    public required string Email { get; init; }
    public required string NormalizedEmail { get; init; }
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; init; } = "Customer";
}
