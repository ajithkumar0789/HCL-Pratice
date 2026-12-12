using System.Net;
using System.Net.Http.Headers;
using Microsoft.Extensions.Logging;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.IdentityModel.Tokens;
using Moq;
using WebApplication1.Auth;
using WebApplication1.Services;

namespace WebApplication1.Tests;

public sealed class ApiTests
{
    [Fact]
    public async Task InvalidPageReturnsValidationError()
    {
        using var app = new TestApi();
        using var client = app.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") });
        var response = await client.GetAsync("/api/Products/search?pageSize=0");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("pageSize", await response.Content.ReadAsStringAsync(), StringComparison.OrdinalIgnoreCase);
    }

    [Theory]
    [InlineData(null, HttpStatusCode.Unauthorized)]
    [InlineData("Customer", HttpStatusCode.Forbidden)]
    public async Task InventoryRequiresAnAdmin(string? role, HttpStatusCode status)
    {
        using var app = new TestApi();
        using var client = app.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") });
        if (role is not null)
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", app.Token(role));

        var response = await client.GetAsync("/api/Inventory/dashboard");

        Assert.Equal(status, response.StatusCode);
    }

    [Theory]
    [InlineData("http://localhost:4200", true)]
    [InlineData("https://unapproved.example", false)]
    public async Task CorsAllowsOnlyConfiguredOrigins(string origin, bool allowed)
    {
        using var app = new TestApi();
        using var client = app.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") });
        using var request = new HttpRequestMessage(HttpMethod.Options, "/api/Products");
        request.Headers.Add("Origin", origin);
        request.Headers.Add("Access-Control-Request-Method", "GET");

        var response = await client.SendAsync(request);

        Assert.Equal(allowed, response.Headers.Contains("Access-Control-Allow-Origin"));
    }

    [Fact]
    public async Task UnexpectedFailureReturnsProblemDetailsWithoutExceptionText()
    {
        using var app = new TestApi();
        using var failingApp = app.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        {
            var products = new Mock<IProductService>();
            products.Setup(service => service.ListAsync(It.IsAny<CancellationToken>()))
                .ThrowsAsync(new InvalidOperationException("Internal database details"));
            services.RemoveAll<IProductService>();
            services.AddSingleton(products.Object);
        }));
        using var client = failingApp.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") });
        client.DefaultRequestHeaders.Accept.ParseAdd("application/problem+json");

        var response = await client.GetAsync("/api/Products");

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.DoesNotContain("Internal database details", await response.Content.ReadAsStringAsync());
    }

    private sealed class TestApi : WebApplicationFactory<Program>
    {
        private readonly byte[] key = RandomNumberGenerator.GetBytes(32);

        protected override void ConfigureWebHost(IWebHostBuilder builder) =>
            builder.UseEnvironment("Production")
                .ConfigureLogging(logging => logging.ClearProviders())
                .UseSetting("Jwt:SigningKey", Convert.ToBase64String(key));

        public string Token(string role) =>
            new JwtTokens(new SymmetricSecurityKey(key)).Issue(new Account
            {
                Id = 1, Email = "test@example.test", NormalizedEmail = "TEST@EXAMPLE.TEST", Role = role
            }).Token;
    }
}
