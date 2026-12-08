using WebApplication1.DTOs;

namespace WebApplication1.Services;

public interface ICategoryService
{
    Task<IReadOnlyList<CategoryDto>> ListAsync(CancellationToken cancellationToken);
    Task<CategoryDto?> FindAsync(int id, CancellationToken cancellationToken);
    Task<CategoryDto> CreateAsync(CategoryRequest request, CancellationToken cancellationToken);
    Task<CategoryDto?> UpdateAsync(int id, CategoryRequest request, CancellationToken cancellationToken);
    Task<bool> DeleteAsync(int id, CancellationToken cancellationToken);
}
