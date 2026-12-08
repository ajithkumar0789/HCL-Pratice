using System.ComponentModel.DataAnnotations;
using WebApplication1.DTOs;

namespace WebApplication1.Tests;

public sealed class RequestValidationTests
{
    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void CategoryNameIsRequired(string name) =>
        Assert.Contains(Errors(new CategoryRequest { CategoryName = name }),
            error => error.MemberNames.Contains(nameof(CategoryRequest.CategoryName)));

    [Fact]
    public void NamesMustFitTheirDatabaseColumns()
    {
        Assert.NotEmpty(Errors(new CategoryRequest { CategoryName = new string('a', 101) }));
        Assert.NotEmpty(Errors(new ProductRequest { ProductName = new string('a', 151), CategoryId = 1 }));
    }

    [Theory]
    [InlineData("-0.01", 0, 1, nameof(ProductRequest.Price))]
    [InlineData("100000000", 0, 1, nameof(ProductRequest.Price))]
    [InlineData("1.234", 0, 1, nameof(ProductRequest.Price))]
    [InlineData("1.00", -1, 1, nameof(ProductRequest.StockQuantity))]
    [InlineData("1.00", 0, 0, nameof(ProductRequest.CategoryId))]
    public void InvalidProductValuesAreRejected(string price, int stock, int categoryId, string field)
    {
        var request = new ProductRequest
        {
            ProductName = "Notebook", Price = decimal.Parse(price, System.Globalization.CultureInfo.InvariantCulture),
            StockQuantity = stock, CategoryId = categoryId
        };

        Assert.Contains(Errors(request), error => error.MemberNames.Contains(field));
    }

    private static List<ValidationResult> Errors(object request)
    {
        var errors = new List<ValidationResult>();
        Validator.TryValidateObject(request, new ValidationContext(request), errors, validateAllProperties: true);
        return errors;
    }
}
