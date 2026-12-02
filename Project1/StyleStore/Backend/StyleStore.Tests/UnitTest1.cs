using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StyleStore.Api.Controllers;
using StyleStore.Api.Data;
using StyleStore.Api.Models;

namespace StyleStore.Tests;

public class UnitTest1
{
    //arrange
    [Fact]
    public async Task GetById_ReturnsProduct_WhenProductExists()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        await using var db = new ApplicationDbContext(options);
        //Act
        db.Products.Add(new Product
        {
            Id = 1,
            Name = "Classic T-Shirt",
            Category = "T-Shirts",
            Price = 19.99m
        });
        await db.SaveChangesAsync();

        var controller = new ProductsController(db);

        var result = await controller.GetById(1);
        //assert
        var okResult = Assert.IsType<OkObjectResult>(result);
        var product = Assert.IsType<Product>(okResult.Value);
        Assert.Equal("Classic T-Shirt", product.Name);
    }
}
