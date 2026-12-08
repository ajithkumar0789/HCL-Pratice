namespace WebApplication1.Exceptions;

public sealed class InvalidCategoryException() : Exception("Select an existing category.");
public sealed class CategoryInUseException() : Exception("Move or delete the products in this category before deleting it.");
