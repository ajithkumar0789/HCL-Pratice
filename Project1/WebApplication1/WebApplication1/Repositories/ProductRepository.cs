using Microsoft.EntityFrameworkCore;
using WebApplication1.Data;
using WebApplication1.Models;

namespace WebApplication1.Repositories;

public sealed class ProductRepository(ECommerceDbContext context) : IProductRepository
{
    public Task<List<Product>> ListAsync(CancellationToken cancellationToken) =>
        context.Products.AsNoTracking().Include(product => product.Category)
            .OrderBy(entity => entity.ProductName).ThenBy(entity => entity.ProductId).ToListAsync(cancellationToken);

    public Task<Product?> FindAsync(int id, CancellationToken cancellationToken) =>
        context.Products.Include(product => product.Category)
            .SingleOrDefaultAsync(entity => entity.ProductId == id, cancellationToken);

    public void Add(Product entity) => context.Products.Add(entity);

    public void Remove(Product entity) => context.Products.Remove(entity);

    public async Task SaveAsync(CancellationToken cancellationToken) =>
        await context.SaveChangesAsync(cancellationToken);
}
