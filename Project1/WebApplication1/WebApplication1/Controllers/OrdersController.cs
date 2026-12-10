using System.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebApplication1.Data;
using WebApplication1.Models;

namespace WebApplication1.Controllers;

[Authorize(Roles = "Customer")]
public sealed class OrdersController(ECommerceDbContext database)
    : ApiControllerBase
{
    [HttpPost("checkout")]
    public async Task<ActionResult<OrderResponse>> Checkout(
        [FromBody] CheckoutRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        await using var transaction = await database.Database
            .BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);

        var cartItems = await database.CartItems
            .Include(item => item.Product)
            .Where(item => item.Cart.UserId == userId)
            .OrderBy(item => item.ProductId)
            .ToListAsync(cancellationToken);

        if (cartItems.Count == 0)
            return BadRequest(new { message = "Your cart is empty." });

        foreach (var item in cartItems)
        {
            if (item.Quantity > item.Product.StockQuantity)
            {
                return Conflict(new
                {
                    message = $"Not enough stock for {item.Product.ProductName}."
                });
            }
        }

        var total = cartItems.Sum(item => item.Product.Price * item.Quantity);

        if (total > 9999999999999999.99m)
            return BadRequest(new { message = "The order total is too large." });

        if (request.SimulatePaymentFailure)
        {
            return UnprocessableEntity(new
            {
                message = "The simulated payment failed. Your cart is still available."
            });
        }

        var now = DateTime.UtcNow;
        var order = new Order
        {
            UserId = userId,
            OrderDateUtc = now,
            Status = "Paid",
            TotalAmount = total,
            Payment = new Payment
            {
                Amount = total,
                PaymentDateUtc = now
            }
        };

        foreach (var item in cartItems)
        {
            order.Items.Add(new OrderItem
            {
                ProductId = item.ProductId,
                Quantity = item.Quantity,
                UnitPrice = item.Product.Price
            });

            item.Product.StockQuantity -= item.Quantity;
        }

        database.Orders.Add(order);
        database.CartItems.RemoveRange(cartItems);

        await database.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetById),
            new { id = order.OrderId },
            ToResponse(order));
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<OrderResponse>>> GetHistory(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var orders = await database.Orders
            .AsNoTracking()
            .Where(order => order.UserId == userId)
            .OrderByDescending(order => order.OrderDateUtc)
            .ThenByDescending(order => order.OrderId)
            .Include(order => order.Items)
            .ToListAsync(cancellationToken);

        return Ok(orders.Select(ToResponse).ToArray());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderResponse>> GetById(
        int id,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var order = await database.Orders
            .AsNoTracking()
            .Include(order => order.Items)
            .SingleOrDefaultAsync(
                order => order.OrderId == id && order.UserId == userId,
                cancellationToken);

        if (order is null)
            return Missing("Order", id);

        return Ok(ToResponse(order));
    }

    private bool TryGetUserId(out int userId) =>
        int.TryParse(User.FindFirst("sub")?.Value, out userId) && userId > 0;

    private static OrderResponse ToResponse(Order order) =>
        new(
            order.OrderId,
            DateTime.SpecifyKind(order.OrderDateUtc, DateTimeKind.Utc),
            order.Status,
            order.TotalAmount,
            order.Items
                .OrderBy(item => item.ProductId)
                .Select(item => new OrderItemResponse(
                    item.ProductId,
                    item.Quantity,
                    item.UnitPrice,
                    item.UnitPrice * item.Quantity))
                .ToArray());
}

public sealed record CheckoutRequest(bool SimulatePaymentFailure);

public sealed record OrderResponse(
    int OrderId,
    DateTime OrderDateUtc,
    string Status,
    decimal TotalAmount,
    IReadOnlyList<OrderItemResponse> Items);

public sealed record OrderItemResponse(
    int ProductId,
    int Quantity,
    decimal UnitPrice,
    decimal LineTotal);