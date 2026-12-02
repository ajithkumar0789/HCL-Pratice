using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StyleStore.Api.Controllers;
using StyleStore.Api.Data;
using StyleStore.Api.DTOs;
using StyleStore.Api.Models;

namespace StyleStore.Tests;

public class OrdersControllerTests
{
    [Fact]
    public async Task Place_ReturnsBadRequest_WhenCartIsEmpty()
    {
        await using var db = CreateDatabase();
        var controller = CreateController(db, "user-1");

        var result = await controller.Place(new CreateOrderDto([]));

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        Assert.Contains("cart is empty", badRequest.Value!.ToString(), StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Place_ReturnsBadRequest_WhenItemIsInvalid()
    {
        await using var db = CreateDatabase();
        var controller = CreateController(db, "user-1");

        var result = await controller.Place(new CreateOrderDto(
        [
            new CreateOrderItemDto(1, "", 0)
        ]));

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        Assert.Contains("valid size and quantity", badRequest.Value!.ToString(), StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Place_ReturnsBadRequest_WhenProductDoesNotExist()
    {
        await using var db = CreateDatabase();
        var controller = CreateController(db, "user-1");

        var result = await controller.Place(new CreateOrderDto(
        [
            new CreateOrderItemDto(99, "M", 1)
        ]));

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        Assert.Contains("products no longer exist", badRequest.Value!.ToString(), StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task Place_CreatesOrder_WithCorrectTotal()
    {
        await using var db = CreateDatabase();
        db.Products.Add(new Product
        {
            Id = 1,
            Name = "Classic T-Shirt",
            Price = 19.99m,
            Category = "T-Shirts"
        });
        await db.SaveChangesAsync();
        var controller = CreateController(db, "user-1");

        var result = await controller.Place(new CreateOrderDto(
        [
            new CreateOrderItemDto(1, "L", 2)
        ]));

        var created = Assert.IsType<CreatedAtActionResult>(result);
        var order = Assert.IsType<Order>(created.Value);
        Assert.Equal("user-1", order.UserId);
        Assert.Equal(39.98m, order.TotalAmount);
        Assert.Single(order.Items);
        Assert.Equal("Classic T-Shirt", order.Items[0].ProductName);
        Assert.Equal(2, order.Items[0].Quantity);
        Assert.Equal(19.99m, order.Items[0].UnitPrice);
        Assert.Single(db.Orders.Include(o => o.Items));
    }

    [Fact]
    public async Task GetMine_ReturnsOnlyCurrentUsersOrders()
    {
        await using var db = CreateDatabase();
        db.Orders.AddRange(
            new Order { UserId = "user-1", TotalAmount = 20m },
            new Order { UserId = "user-2", TotalAmount = 30m });
        await db.SaveChangesAsync();
        var controller = CreateController(db, "user-1");

        var result = await controller.GetMine();

        var okResult = Assert.IsType<OkObjectResult>(result);
        var orders = Assert.IsAssignableFrom<List<Order>>(okResult.Value);
        var order = Assert.Single(orders);
        Assert.Equal("user-1", order.UserId);
        Assert.Equal(20m, order.TotalAmount);
    }

    private static ApplicationDbContext CreateDatabase()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new ApplicationDbContext(options);
    }

    private static OrdersController CreateController(ApplicationDbContext db, string userId)
    {
        var controller = new OrdersController(db)
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(
                    [
                        new Claim(ClaimTypes.NameIdentifier, userId)
                    ], "TestAuthentication"))
                }
            }
        };

        return controller;
    }
}
