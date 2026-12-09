using WebApplication1.DTOs;
using WebApplication1.Models;

namespace WebApplication1.Repositories;

public interface IProductRepository
{
    Task<List<Product>> ListAsync(CancellationToken cancellationToken);

    Task<List<Product>> SearchAsync(
        ProductSearchQuery options,
        CancellationToken cancellationToken);

    Task<Product?> FindAsync(int id, CancellationToken cancellationToken);

    void Add(Product entity);

    void Remove(Product entity);

    Task SaveAsync(CancellationToken cancellationToken);
}