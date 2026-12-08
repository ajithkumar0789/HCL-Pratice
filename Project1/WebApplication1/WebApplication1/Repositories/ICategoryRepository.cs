using WebApplication1.Models;

namespace WebApplication1.Repositories;

public interface ICategoryRepository
{
    Task<List<Category>> ListAsync(CancellationToken cancellationToken);
    Task<Category?> FindAsync(int id, CancellationToken cancellationToken);
    void Add(Category entity);
    void Remove(Category entity);
    Task SaveAsync(CancellationToken cancellationToken);
    Task<bool> HasProductsAsync(int id, CancellationToken cancellationToken);
}
