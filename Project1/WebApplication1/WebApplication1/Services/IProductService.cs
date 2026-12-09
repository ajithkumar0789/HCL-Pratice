using WebApplication1.DTOs;

namespace WebApplication1.Services;

public interface IProductService
{
    Task<IReadOnlyList<ProductDto>> ListAsync(
        CancellationToken cancellationToken);

    Task<IReadOnlyList<ProductDto>> SearchAsync(
        ProductSearchQuery query,
        CancellationToken cancellationToken);

    Task<ProductDto?> FindAsync(
        int id,
        CancellationToken cancellationToken);

    Task<ProductDto> CreateAsync(
        ProductRequest request,
        CancellationToken cancellationToken);

    Task<ProductDto?> UpdateAsync(
        int id,
        ProductRequest request,
        CancellationToken cancellationToken);

    Task<bool> DeleteAsync(
        int id,
        CancellationToken cancellationToken);
}