using System.ComponentModel.DataAnnotations;

namespace WebApplication1.DTOs;

public sealed class ProductSearchQuery
{
    [StringLength(150)]
    public string? Search { get; set; }

    [Range(1, int.MaxValue)]
    public int? CategoryId { get; set; }

    [Range(1, 100000)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 10;

    [RegularExpression("^(name|price-asc|price-desc)$")]
    public string Sort { get; set; } = "name";
}