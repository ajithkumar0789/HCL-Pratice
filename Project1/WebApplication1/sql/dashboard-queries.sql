SELECT c.CategoryId, c.CategoryName, COUNT(p.ProductId) AS ProductCount,
       COALESCE(SUM(CONVERT(bigint, p.StockQuantity)), 0) AS StockUnits
FROM dbo.Categories AS c
LEFT JOIN dbo.Products AS p ON p.CategoryId = c.CategoryId
GROUP BY c.CategoryId, c.CategoryName
ORDER BY c.CategoryName, c.CategoryId;

SELECT COUNT(*) AS PaidOrders, COALESCE(SUM(TotalAmount), 0) AS PaidRevenue
FROM dbo.Orders
WHERE Status = N'Paid';
