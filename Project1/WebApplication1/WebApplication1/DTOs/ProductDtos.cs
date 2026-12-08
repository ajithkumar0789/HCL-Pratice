using System.ComponentModel.DataAnnotations;

namespace WebApplication1.DTOs;

public sealed record ProductDto(int ProductId, string ProductName, decimal Price, int StockQuantity, int CategoryId, string CategoryName);

public sealed class ProductRequest : IValidatableObject
{
    [Required, StringLength(150)]
    public string ProductName { get; init; } = string.Empty;

    [Range(typeof(decimal), "0.00", "99999999.99")]
    public decimal Price { get; init; }

    [Range(0, int.MaxValue)]
    public int StockQuantity { get; init; }

    [Range(1, int.MaxValue)]
    public int CategoryId { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (decimal.Round(Price, 2) != Price)
            yield return new ValidationResult("Price must have at most two decimal places.", [nameof(Price)]);
    }
}
