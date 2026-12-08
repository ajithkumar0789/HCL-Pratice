using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using WebApplication1.DTOs;
using WebApplication1.Exceptions;
using WebApplication1.Models;
using WebApplication1.Repositories;

namespace WebApplication1.Services;

public sealed class CategoryService(ICategoryRepository repository) : ICategoryService
{
    public async Task<IReadOnlyList<CategoryDto>> ListAsync(CancellationToken cancellationToken) =>
        (await repository.ListAsync(cancellationToken)).Select(ToDto).ToArray();

    public async Task<CategoryDto?> FindAsync(int id, CancellationToken cancellationToken)
    {
        var entity = await repository.FindAsync(id, cancellationToken);
        return entity is null ? null : ToDto(entity);
    }

    public async Task<CategoryDto> CreateAsync(CategoryRequest request, CancellationToken cancellationToken)
    {
        var entity = new Category();
        Apply(entity, request);
        repository.Add(entity);
        await repository.SaveAsync(cancellationToken);
        return ToDto(entity);
    }

    public async Task<CategoryDto?> UpdateAsync(int id, CategoryRequest request, CancellationToken cancellationToken)
    {
        var entity = await repository.FindAsync(id, cancellationToken);
        if (entity is null)
            return null;

        Apply(entity, request);
        try
        {
            await repository.SaveAsync(cancellationToken);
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

        if (await repository.HasProductsAsync(id, cancellationToken))
            throw new CategoryInUseException();

        repository.Remove(entity);
        try
        {
            await repository.SaveAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return false;
        }
        catch (DbUpdateException exception) when (exception.InnerException is SqlException { Number: 547 })
        {
            throw new CategoryInUseException();
        }
        return true;
    }

    private static void Apply(Category entity, CategoryRequest request) =>
        entity.CategoryName = request.CategoryName.Trim();

    private static CategoryDto ToDto(Category entity) =>
        new(entity.CategoryId, entity.CategoryName);
}
