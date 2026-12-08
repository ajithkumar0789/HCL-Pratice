-- Practice CRUD without retaining the example rows.
SET XACT_ABORT ON;
BEGIN TRANSACTION;

INSERT dbo.Categories (CategoryName) VALUES (N'Office');
DECLARE @CategoryId int = CONVERT(int, SCOPE_IDENTITY());

INSERT dbo.Products (ProductName, Price, StockQuantity, CategoryId)
VALUES (N'Notebook', 4.50, 25, @CategoryId);
DECLARE @ProductId int = CONVERT(int, SCOPE_IDENTITY());

SELECT CategoryId, CategoryName FROM dbo.Categories WHERE CategoryId = @CategoryId;
SELECT ProductId, ProductName, Price, StockQuantity, CategoryId
FROM dbo.Products WHERE ProductId = @ProductId;

UPDATE dbo.Categories SET CategoryName = N'Office Supplies' WHERE CategoryId = @CategoryId;
UPDATE dbo.Products SET Price = 4.75, StockQuantity = 32 WHERE ProductId = @ProductId;

-- Each product paired with its category.
SELECT p.ProductName, p.Price, p.StockQuantity, c.CategoryName
FROM dbo.Products AS p
INNER JOIN dbo.Categories AS c ON c.CategoryId = p.CategoryId
WHERE p.ProductId = @ProductId;

DELETE dbo.Products WHERE ProductId = @ProductId;

-- Include categories without products.
SELECT c.CategoryName, COUNT(p.ProductId) AS ProductCount
FROM dbo.Categories AS c
LEFT JOIN dbo.Products AS p ON p.CategoryId = c.CategoryId
WHERE c.CategoryId = @CategoryId
GROUP BY c.CategoryId, c.CategoryName;

DELETE dbo.Categories WHERE CategoryId = @CategoryId;
ROLLBACK TRANSACTION;
