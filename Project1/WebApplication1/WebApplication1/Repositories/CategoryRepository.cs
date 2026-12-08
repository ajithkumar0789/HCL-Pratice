using Microsoft.EntityFrameworkCore;
using WebApplication1.Data;
using WebApplication1.Models;

namespace WebApplication1.Repositories;

public sealed class CategoryRepository(ECommerceDbContext context) : ICategoryRepository
{
    public Task<List<Category>> ListAsync(CancellationToken cancellationToken) =>
        context.Categories.AsNoTracking()
            .OrderBy(entity => entity.CategoryName).ThenBy(entity => entity.CategoryId).ToListAsync(cancellationToken);

    public Task<Category?> FindAsync(int id, CancellationToken cancellationToken) =>
        context.Categories
            .SingleOrDefaultAsync(entity => entity.CategoryId == id, cancellationToken);

    public void Add(Category entity) => context.Categories.Add(entity);

    public void Remove(Category entity) => context.Categories.Remove(entity);

    public async Task SaveAsync(CancellationToken cancellationToken) =>
        await context.SaveChangesAsync(cancellationToken);

    public Task<bool> HasProductsAsync(int id, CancellationToken cancellationToken) =>
        context.Products.AnyAsync(product => product.CategoryId == id, cancellationToken);
}
