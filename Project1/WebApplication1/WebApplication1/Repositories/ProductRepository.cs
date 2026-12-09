using Microsoft.EntityFrameworkCore;
using WebApplication1.Data;
using WebApplication1.DTOs;
using WebApplication1.Models;

namespace WebApplication1.Repositories;

public sealed class ProductRepository(ECommerceDbContext context)
    : IProductRepository
{
    public Task<List<Product>> ListAsync(CancellationToken cancellationToken) =>
        context.Products
            .AsNoTracking()
            .Include(product => product.Category)
            .OrderBy(product => product.ProductName)
            .ThenBy(product => product.ProductId)
            .ToListAsync(cancellationToken);

    public Task<List<Product>> SearchAsync(
        ProductSearchQuery options,
        CancellationToken cancellationToken)
    {
        IQueryable<Product> query = context.Products
            .AsNoTracking()
            .Include(product => product.Category);

        if (!string.IsNullOrWhiteSpace(options.Search))
        {
            var search = options.Search.Trim();
            query = query.Where(product => product.ProductName.Contains(search));
        }

        if (options.CategoryId is int categoryId)
        {
            query = query.Where(product => product.CategoryId == categoryId);
        }

        var ordered = options.Sort switch
        {
            "price-asc" => query.OrderBy(product => product.Price),
            "price-desc" => query.OrderByDescending(product => product.Price),
            _ => query.OrderBy(product => product.ProductName)
        };

        return ordered
            .ThenBy(product => product.ProductId)
            .Skip((options.Page - 1) * options.PageSize)
            .Take(options.PageSize)
            .ToListAsync(cancellationToken);
    }

    public Task<Product?> FindAsync(int id, CancellationToken cancellationToken) =>
        context.Products
            .Include(product => product.Category)
            .SingleOrDefaultAsync(product => product.ProductId == id, cancellationToken);

    public void Add(Product entity) => context.Products.Add(entity);

    public void Remove(Product entity) => context.Products.Remove(entity);

    public async Task SaveAsync(CancellationToken cancellationToken) =>
        await context.SaveChangesAsync(cancellationToken);
}