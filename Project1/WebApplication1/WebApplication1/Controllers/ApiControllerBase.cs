using Microsoft.AspNetCore.Mvc;

namespace WebApplication1.Controllers;

[ApiController]
[Route("api/[controller]")]
public abstract class ApiControllerBase : ControllerBase
{
    protected NotFoundObjectResult Missing(string entity, int id) =>
        NotFound(new ProblemDetails { Title = $"{entity} {id} was not found.", Status = 404 });
}
