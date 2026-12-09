using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using WebApplication1.DTOs;
using WebApplication1.Exceptions;
using WebApplication1.Models;
using WebApplication1.Repositories;

namespace WebApplication1.Services;

public sealed class ProductService(
    IProductRepository repository,
    ICategoryRepository categories) : IProductService
{
    public async Task<IReadOnlyList<ProductDto>> ListAsync(
        CancellationToken cancellationToken)
    {
        var products = await repository.ListAsync(cancellationToken);
        return products.Select(ToDto).ToArray();
    }

    public async Task<IReadOnlyList<ProductDto>> SearchAsync(
        ProductSearchQuery query,
        CancellationToken cancellationToken)
    {
        var products = await repository.SearchAsync(query, cancellationToken);
        return products.Select(ToDto).ToArray();
    }

    public async Task<ProductDto?> FindAsync(
        int id,
        CancellationToken cancellationToken)
    {
        var product = await repository.FindAsync(id, cancellationToken);
        return product is null ? null : ToDto(product);
    }

    public async Task<ProductDto> CreateAsync(
        ProductRequest request,
        CancellationToken cancellationToken)
    {
        var product = new Product();
        await ApplyAsync(product, request, cancellationToken);

        repository.Add(product);
        await SaveAsync(cancellationToken);

        return ToDto(product);
    }

    public async Task<ProductDto?> UpdateAsync(
        int id,
        ProductRequest request,
        CancellationToken cancellationToken)
    {
        var product = await repository.FindAsync(id, cancellationToken);
        if (product is null)
            return null;

        await ApplyAsync(product, request, cancellationToken);

        try
        {
            await SaveAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return null;
        }

        return ToDto(product);
    }

    public async Task<bool> DeleteAsync(
        int id,
        CancellationToken cancellationToken)
    {
        var product = await repository.FindAsync(id, cancellationToken);
        if (product is null)
            return false;

        repository.Remove(product);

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

    private async Task ApplyAsync(
        Product product,
        ProductRequest request,
        CancellationToken cancellationToken)
    {
        var category = await categories.FindAsync(
            request.CategoryId, cancellationToken)
            ?? throw new InvalidCategoryException();

        product.ProductName = request.ProductName.Trim();
        product.Price = request.Price;
        product.StockQuantity = request.StockQuantity;
        product.CategoryId = category.CategoryId;
        product.Category = category;
    }

    private async Task SaveAsync(CancellationToken cancellationToken)
    {
        try
        {
            await repository.SaveAsync(cancellationToken);
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is SqlException { Number: 547 })
        {
            throw new InvalidCategoryException();
        }
    }

    private static ProductDto ToDto(Product product) =>
        new(
            product.ProductId,
            product.ProductName,
            product.Price,
            product.StockQuantity,
            product.CategoryId,
            product.Category.CategoryName);
}