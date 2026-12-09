using Microsoft.AspNetCore.Mvc;
using Moq;
using WebApplication1.Controllers;
using WebApplication1.DTOs;
using WebApplication1.Exceptions;
using WebApplication1.Models;
using WebApplication1.Repositories;
using WebApplication1.Services;

namespace WebApplication1.Tests;

public sealed class ProductTests
{
    private readonly Mock<IProductRepository> repository = new();
    private readonly Mock<ICategoryRepository> categories = new();
    private static readonly Category Office = new() { CategoryId = 3, CategoryName = "Office" };
    private static readonly ProductRequest Request = new() { ProductName = " Notebook ", CategoryId = 3, Price = 4.50m, StockQuantity = 5 };
    private ProductService Service => new(repository.Object, categories.Object);
    private ProductsController Controller => new(Service);

    [Fact]
    public async Task ListAndGetMapTheStoredRecord()
    {
        Product row = new() { ProductId = 7, ProductName = "Notebook", CategoryId = 3, Category = Office, Price = 4.50m, StockQuantity = 5 };
        repository.Setup(r => r.ListAsync(default)).ReturnsAsync([row]);
        repository.Setup(r => r.FindAsync(7, default)).ReturnsAsync(row);

        var listed = Assert.Single(await Controller.List(default));
        Assert.Equal(7, listed.ProductId);
        Assert.Equal(row.ProductName, listed.ProductName);
        Assert.Equal("Office", listed.CategoryName);
        Assert.Equal(4.50m, listed.Price);
        Assert.Equal(5, listed.StockQuantity);
        Assert.Equal(listed, (await Controller.Get(7, default)).Value);
    }

    [Fact]
    public async Task SearchPassesQueryToRepositoryAndMapsResults()
    {
        var query = new ProductSearchQuery
        {
            Search = "Notebook", CategoryId = 3, Sort = "price-desc", Page = 2, PageSize = 5
        };
        var product = new Product
        {
            ProductId = 7, ProductName = "Notebook", CategoryId = 3, Category = Office,
            Price = 4.50m, StockQuantity = 5
        };
        repository.Setup(r => r.SearchAsync(query, default)).ReturnsAsync([product]);

        var result = Assert.Single(await Controller.Search(query, default));

        Assert.Equal(7, result.ProductId);
        Assert.Equal("Office", result.CategoryName);
        repository.Verify(r => r.SearchAsync(query, default), Times.Once);
    }


    [Fact]
    public async Task CreateSavesTrimmedDataAndReturnsTheNewLocation()
    {
        categories.Setup(r => r.FindAsync(3, default)).ReturnsAsync(Office);
        repository.Setup(r => r.Add(It.IsAny<Product>()))
            .Callback<Product>(row => row.ProductId = 7);

        var result = Assert.IsType<CreatedAtActionResult>((await Controller.Create(Request, default)).Result);
        var created = Assert.IsType<ProductDto>(result.Value);
        Assert.Equal("Get", result.ActionName);
        Assert.Equal(7, result.RouteValues!["id"]);
        Assert.Equal("Notebook", created.ProductName);
        repository.Verify(r => r.SaveAsync(default), Times.Once);
    }

    [Fact]
    public async Task UpdateMutatesTheExistingRecordAndSaves()
    {
        var row = new Product { ProductId = 7, ProductName = "Previous" };
        repository.Setup(r => r.FindAsync(7, default)).ReturnsAsync(row);
        categories.Setup(r => r.FindAsync(3, default)).ReturnsAsync(Office);
        Assert.IsType<NoContentResult>(await Controller.Update(7, Request, default));

        Assert.Equal("Notebook", row.ProductName);
        Assert.Same(Office, row.Category);
        Assert.Equal(3, row.CategoryId);
        Assert.Equal(4.50m, row.Price);
        Assert.Equal(5, row.StockQuantity);
        repository.Verify(r => r.SaveAsync(default), Times.Once);
    }

    [Fact]
    public async Task DeleteRemovesAndSavesTheExistingRecord()
    {
        var row = new Product { ProductId = 7 };
        repository.Setup(r => r.FindAsync(7, default)).ReturnsAsync(row);

        Assert.IsType<NoContentResult>(await Controller.Delete(7, default));

        repository.Verify(r => r.Remove(row), Times.Once);
        repository.Verify(r => r.SaveAsync(default), Times.Once);
    }

    [Fact]
    public async Task MissingRecordsReturnNotFoundWithoutSaving()
    {
        Assert.IsType<NotFoundObjectResult>((await Controller.Get(99, default)).Result);
        Assert.IsType<NotFoundObjectResult>(await Controller.Update(99, Request, default));
        Assert.IsType<NotFoundObjectResult>(await Controller.Delete(99, default));
        repository.Verify(r => r.SaveAsync(default), Times.Never);
    }

    [Fact]
    public async Task CreateAndUpdateRejectUnknownCategories()
    {
        repository.Setup(r => r.FindAsync(7, default)).ReturnsAsync(new Product { ProductId = 7 });

        await Assert.ThrowsAsync<InvalidCategoryException>(() => Service.CreateAsync(Request, default));
        await Assert.ThrowsAsync<InvalidCategoryException>(() => Service.UpdateAsync(7, Request, default));

        repository.Verify(r => r.Add(It.IsAny<Product>()), Times.Never);
        repository.Verify(r => r.SaveAsync(default), Times.Never);
    }
}
