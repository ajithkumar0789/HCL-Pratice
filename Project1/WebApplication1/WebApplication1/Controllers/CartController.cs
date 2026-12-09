using System.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebApplication1.Data;
using WebApplication1.Models;

namespace WebApplication1.Controllers;

[Authorize(Roles = "Customer")]
public sealed class CartController(ECommerceDbContext database)
    : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult<CartResponse>> Get(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var items = await ItemsFor(userId)
            .AsNoTracking()
            .OrderBy(item => item.CartItemId)
            .Select(item => new CartItemResponse(
                item.ProductId,
                item.Product.ProductName,
                item.Product.Price,
                item.Quantity,
                item.Product.Price * item.Quantity))
            .ToListAsync(cancellationToken);

        return Ok(new CartResponse(items, items.Sum(item => item.LineTotal)));
    }

    [HttpPost("items")]
    public async Task<IActionResult> AddItem(
        [FromBody] AddCartItemRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        if (request.ProductId <= 0 || request.Quantity <= 0)
        {
            return BadRequest(new
            {
                message = "Product ID and quantity must be greater than zero."
            });
        }

        await using var transaction = await database.Database.BeginTransactionAsync(
            IsolationLevel.Serializable, cancellationToken);

        var product = await database.Products
            .AsNoTracking()
            .SingleOrDefaultAsync(
                product => product.ProductId == request.ProductId,
                cancellationToken);

        if (product is null)
            return NotFound(new { message = "Product was not found." });

        var cart = await database.Carts
            .Include(cart => cart.Items)
            .SingleOrDefaultAsync(cart => cart.UserId == userId, cancellationToken);

        var item = cart?.Items.SingleOrDefault(
            item => item.ProductId == request.ProductId);

        var currentQuantity = item?.Quantity ?? 0;
        if (request.Quantity > product.StockQuantity - currentQuantity)
            return Conflict(new { message = "Not enough stock for this quantity." });

        if (cart is null)
        {
            cart = new Cart { UserId = userId };
            database.Carts.Add(cart);
        }

        if (item is null)
        {
            cart.Items.Add(new CartItem
            {
                ProductId = request.ProductId,
                Quantity = request.Quantity
            });
        }
        else
        {
            item.Quantity += request.Quantity;
        }

        await database.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return NoContent();
    }

    [HttpPut("items/{productId:int}")]
    public async Task<IActionResult> UpdateQuantity(
        int productId,
        [FromBody] UpdateCartItemRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        if (request.Quantity <= 0)
            return BadRequest(new { message = "Quantity must be greater than zero." });

        await using var transaction = await database.Database.BeginTransactionAsync(
            IsolationLevel.Serializable, cancellationToken);

        var item = await ItemsFor(userId)
            .Include(item => item.Product)
            .SingleOrDefaultAsync(
                item => item.ProductId == productId,
                cancellationToken);

        if (item is null)
            return NotFound(new { message = "This product is not in your cart." });

        if (request.Quantity > item.Product.StockQuantity)
            return Conflict(new { message = "Not enough stock for this quantity." });

        item.Quantity = request.Quantity;

        await database.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return NoContent();
    }

    [HttpDelete("items/{productId:int}")]
    public async Task<IActionResult> RemoveItem(
        int productId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var deleted = await ItemsFor(userId)
            .Where(item => item.ProductId == productId)
            .ExecuteDeleteAsync(cancellationToken);

        return deleted == 0
            ? NotFound(new { message = "This product is not in your cart." })
            : NoContent();
    }

    private IQueryable<CartItem> ItemsFor(int userId) =>
        database.CartItems.Where(item => item.Cart.UserId == userId);

    private bool TryGetUserId(out int userId) =>
        int.TryParse(User.FindFirst("sub")?.Value, out userId) && userId > 0;
}

public sealed record AddCartItemRequest(int ProductId, int Quantity);

public sealed record UpdateCartItemRequest(int Quantity);

public sealed record CartResponse(
    IReadOnlyList<CartItemResponse> Items,
    decimal Total);

public sealed record CartItemResponse(
    int ProductId,
    string ProductName,
    decimal UnitPrice,
    int Quantity,
    decimal LineTotal);