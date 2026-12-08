using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using WebApplication1.DTOs;
using WebApplication1.Exceptions;
using WebApplication1.Models;
using WebApplication1.Repositories;

namespace WebApplication1.Services;

public sealed class ProductService(IProductRepository repository, ICategoryRepository categories) : IProductService
{
    public async Task<IReadOnlyList<ProductDto>> ListAsync(CancellationToken cancellationToken) =>
        (await repository.ListAsync(cancellationToken)).Select(ToDto).ToArray();

    public async Task<ProductDto?> FindAsync(int id, CancellationToken cancellationToken)
    {
        var entity = await repository.FindAsync(id, cancellationToken);
        return entity is null ? null : ToDto(entity);
    }

    public async Task<ProductDto> CreateAsync(ProductRequest request, CancellationToken cancellationToken)
    {
        var entity = new Product();
        await ApplyAsync(entity, request, cancellationToken);
        repository.Add(entity);
        await SaveAsync(cancellationToken);
        return ToDto(entity);
    }

    public async Task<ProductDto?> UpdateAsync(int id, ProductRequest request, CancellationToken cancellationToken)
    {
        var entity = await repository.FindAsync(id, cancellationToken);
        if (entity is null)
            return null;

        await ApplyAsync(entity, request, cancellationToken);
        try
        {
            await SaveAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return null;
        }
        return ToDto(entity);
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken)
    {
        var entity = await repository.FindAsync(id, cancellationToken);
        if (entity is null)
            return false;

        repository.Remove(entity);
        try
        {
            await repository.SaveAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return false;
        }
        return true;
    }

    private async Task ApplyAsync(Product entity, ProductRequest request, CancellationToken cancellationToken)
    {
        var category = await categories.FindAsync(request.CategoryId, cancellationToken)
            ?? throw new InvalidCategoryException();
        entity.ProductName = request.ProductName.Trim();
        entity.Price = request.Price;
        entity.StockQuantity = request.StockQuantity;
        entity.CategoryId = category.CategoryId;
        entity.Category = category;
    }

    private async Task SaveAsync(CancellationToken cancellationToken)
    {
        try
        {
            await repository.SaveAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.InnerException is SqlException { Number: 547 })
        {
            throw new InvalidCategoryException();
        }
    }

    private static ProductDto ToDto(Product entity) =>
        new(entity.ProductId, entity.ProductName, entity.Price, entity.StockQuantity, entity.CategoryId, entity.Category.CategoryName);
}
