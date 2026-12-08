using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using WebApplication1.Exceptions;
using WebApplication1.DTOs;
using WebApplication1.Services;

namespace WebApplication1.Controllers;

public sealed class CategoriesController(ICategoryService service) : ApiControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<CategoryDto>> List(CancellationToken cancellationToken) =>
        service.ListAsync(cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CategoryDto>> Get(int id, CancellationToken cancellationToken)
    {
        var entity = await service.FindAsync(id, cancellationToken);
        return entity is null ? Missing("Category", id) : entity;
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<CategoryDto>> Create(CategoryRequest request, CancellationToken cancellationToken)
    {
        var entity = await service.CreateAsync(request, cancellationToken);
        return CreatedAtAction(nameof(Get), new { id = entity.CategoryId }, entity);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, CategoryRequest request, CancellationToken cancellationToken)
    {
        return await service.UpdateAsync(id, request, cancellationToken) is null
            ? Missing("Category", id) : NoContent();
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        try
        {
            return await service.DeleteAsync(id, cancellationToken) ? NoContent() : Missing("Category", id);
        }
        catch (CategoryInUseException exception)
        {
            return Conflict(new ProblemDetails { Title = exception.Message, Status = 409 });
        }
    }
}
