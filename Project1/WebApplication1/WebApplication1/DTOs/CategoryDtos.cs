using System.ComponentModel.DataAnnotations;

namespace WebApplication1.DTOs;

public sealed record CategoryDto(int CategoryId, string CategoryName);

public sealed class CategoryRequest
{
    [Required, StringLength(100)]
    public string CategoryName { get; init; } = string.Empty;

}
