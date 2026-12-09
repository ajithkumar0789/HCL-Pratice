using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using WebApplication1.Exceptions;
using WebApplication1.DTOs;
using WebApplication1.Services;

namespace WebApplication1.Controllers;

public sealed class ProductsController(IProductService service) : ApiControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<ProductDto>> List(CancellationToken cancellationToken) =>
        service.ListAsync(cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductDto>> Get(int id, CancellationToken cancellationToken)
    {
        var entity = await service.FindAsync(id, cancellationToken);
        return entity is null ? Missing("Product", id) : entity;
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<ProductDto>> Create(ProductRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var entity = await service.CreateAsync(request, cancellationToken);
            return CreatedAtAction(nameof(Get), new { id = entity.ProductId }, entity);
        }
        catch (InvalidCategoryException exception)
        {
            ModelState.AddModelError(nameof(ProductRequest.CategoryId), exception.Message);
            return ValidationProblem(ModelState);
        }
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, ProductRequest request, CancellationToken cancellationToken)
    {
        try
        {
            return await service.UpdateAsync(id, request, cancellationToken) is null
                ? Missing("Product", id) : NoContent();
        }
        catch (InvalidCategoryException exception)
        {
            ModelState.AddModelError(nameof(ProductRequest.CategoryId), exception.Message);
            return ValidationProblem(ModelState);
        }
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        return await service.DeleteAsync(id, cancellationToken) ? NoContent() : Missing("Product", id);
    }
    [HttpGet("search")]
    public Task<IReadOnlyList<ProductDto>> Search(
    [FromQuery] ProductSearchQuery query,
    CancellationToken cancellationToken) =>
    service.SearchAsync(query, cancellationToken);
}
