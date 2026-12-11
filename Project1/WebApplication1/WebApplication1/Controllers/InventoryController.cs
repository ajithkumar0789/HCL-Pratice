using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WebApplication1.Data;

namespace WebApplication1.Controllers;

[Authorize(Roles = "Admin")]
public sealed class InventoryController(ECommerceDbContext database) : ApiControllerBase
{
    [HttpGet("dashboard")]
    public async Task<InventoryDashboard> Dashboard(CancellationToken cancellationToken)
    {
        var products = await database.Products.AsNoTracking()
            .OrderBy(product => product.ProductName).ThenBy(product => product.ProductId)
            .Select(product => new InventoryProduct(
                product.ProductId, product.ProductName, product.Category.CategoryName, product.StockQuantity))
            .ToListAsync(cancellationToken);

        var categories = await database.Categories.AsNoTracking()
            .OrderBy(category => category.CategoryName).ThenBy(category => category.CategoryId)
            .Select(category => new InventoryCategory(category.CategoryId, category.CategoryName,
                category.Products.Count, category.Products.Sum(product => (long)product.StockQuantity)))
            .ToListAsync(cancellationToken);

        var sales = await database.Orders.Where(order => order.Status == "Paid")
            .GroupBy(order => order.Status)
            .Select(group => new { Count = group.Count(), Revenue = group.Sum(order => order.TotalAmount) })
            .SingleOrDefaultAsync(cancellationToken);

        return new(products, categories, sales?.Count ?? 0, sales?.Revenue ?? 0);
    }

    [HttpPost("{id:int}/adjustments")]
    public async Task<IActionResult> Adjust(int id, AdjustmentRequest request, CancellationToken cancellationToken)
    {
        if (request.QuantityChange == 0)
            return BadRequest(new { message = "Enter a nonzero stock change." });

        await using var transaction = await database.Database.BeginTransactionAsync(cancellationToken);
        var product = database.Products.Where(product => product.ProductId == id);
        var change = request.QuantityChange;

        var updated = await product.Where(product =>
                (long)product.StockQuantity + change >= 0 &&
                (long)product.StockQuantity + change <= int.MaxValue)
            .ExecuteUpdateAsync(setters => setters.SetProperty(
                product => product.StockQuantity, product => product.StockQuantity + change), cancellationToken);

        if (updated == 0)
        {
            if (!await product.AnyAsync(cancellationToken))
                return Missing("Product", id);

            return Conflict(new { message = "The adjustment would put stock outside the allowed range." });
        }

        var stock = await product.Select(product => product.StockQuantity).SingleAsync(cancellationToken);
        await database.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT dbo.InventoryAdjustments (ProductId, QuantityChange, StockAfter) VALUES ({id}, {change}, {stock})",
            cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return Ok(new { stockQuantity = stock });
    }
}

public sealed record AdjustmentRequest(int QuantityChange);
public sealed record InventoryProduct(int ProductId, string ProductName, string CategoryName, int StockQuantity);
public sealed record InventoryCategory(int CategoryId, string CategoryName, int ProductCount, long StockUnits);
public sealed record InventoryDashboard(
    IReadOnlyList<InventoryProduct> Products, IReadOnlyList<InventoryCategory> Categories,
    int PaidOrders, decimal PaidRevenue);
