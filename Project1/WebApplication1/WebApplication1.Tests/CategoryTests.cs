using Microsoft.AspNetCore.Mvc;
using Moq;
using WebApplication1.Controllers;
using WebApplication1.DTOs;
using WebApplication1.Exceptions;
using WebApplication1.Models;
using WebApplication1.Repositories;
using WebApplication1.Services;

namespace WebApplication1.Tests;

public sealed class CategoryTests
{
    private readonly Mock<ICategoryRepository> repository = new();
    private static readonly CategoryRequest Request = new() { CategoryName = " Office " };
    private CategoryService Service => new(repository.Object);
    private CategoriesController Controller => new(Service);

    [Fact]
    public async Task ListAndGetMapTheStoredRecord()
    {
        Category row = new() { CategoryId = 7, CategoryName = "Office" };
        repository.Setup(r => r.ListAsync(default)).ReturnsAsync([row]);
        repository.Setup(r => r.FindAsync(7, default)).ReturnsAsync(row);

        var listed = Assert.Single(await Controller.List(default));
        Assert.Equal(7, listed.CategoryId);
        Assert.Equal(row.CategoryName, listed.CategoryName);
        Assert.Equal(listed, (await Controller.Get(7, default)).Value);
    }

    [Fact]
    public async Task CreateSavesTrimmedDataAndReturnsTheNewLocation()
    {
        repository.Setup(r => r.Add(It.IsAny<Category>()))
            .Callback<Category>(row => row.CategoryId = 7);

        var result = Assert.IsType<CreatedAtActionResult>((await Controller.Create(Request, default)).Result);
        var created = Assert.IsType<CategoryDto>(result.Value);
        Assert.Equal("Get", result.ActionName);
        Assert.Equal(7, result.RouteValues!["id"]);
        Assert.Equal("Office", created.CategoryName);
        repository.Verify(r => r.SaveAsync(default), Times.Once);
    }

    [Fact]
    public async Task UpdateMutatesTheExistingRecordAndSaves()
    {
        var row = new Category { CategoryId = 7, CategoryName = "Previous" };
        repository.Setup(r => r.FindAsync(7, default)).ReturnsAsync(row);
        Assert.IsType<NoContentResult>(await Controller.Update(7, Request, default));

        Assert.Equal("Office", row.CategoryName);
        repository.Verify(r => r.SaveAsync(default), Times.Once);
    }

    [Fact]
    public async Task DeleteRemovesAndSavesTheExistingRecord()
    {
        var row = new Category { CategoryId = 7 };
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
    public async Task DeleteRejectsCategoriesWithProducts()
    {
        var row = new Category { CategoryId = 7 };
        repository.Setup(r => r.FindAsync(7, default)).ReturnsAsync(row);
        repository.Setup(r => r.HasProductsAsync(7, default)).ReturnsAsync(true);

        Assert.IsType<ConflictObjectResult>(await Controller.Delete(7, default));

        repository.Verify(r => r.Remove(It.IsAny<Category>()), Times.Never);
        repository.Verify(r => r.SaveAsync(default), Times.Never);
    }
}
