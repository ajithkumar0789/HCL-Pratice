-- Run after schema.sql, users.sql, cart.sql, orders.sql, and inventory.sql.
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.Orders') AND name = N'IX_Orders_User_History'
)
    CREATE INDEX IX_Orders_User_History
        ON dbo.Orders (UserId, OrderDateUtc DESC, OrderId DESC)
        INCLUDE (Status, TotalAmount);

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.OrderItems') AND name = N'IX_OrderItems_ProductId'
)
    CREATE INDEX IX_OrderItems_ProductId ON dbo.OrderItems (ProductId);

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.CartItems') AND name = N'IX_CartItems_ProductId'
)
    CREATE INDEX IX_CartItems_ProductId ON dbo.CartItems (ProductId);

-- Report order totals and payments that disagree with their line items.
SELECT o.OrderId, o.Status, o.TotalAmount, lines.ItemTotal, p.Amount AS PaidAmount
FROM dbo.Orders AS o
OUTER APPLY (
    SELECT SUM(i.UnitPrice * i.Quantity) AS ItemTotal
    FROM dbo.OrderItems AS i
    WHERE i.OrderId = o.OrderId
) AS lines
LEFT JOIN dbo.Payments AS p ON p.OrderId = o.OrderId
WHERE lines.ItemTotal IS NULL OR o.TotalAmount <> lines.ItemTotal
   OR (o.Status = N'Paid' AND (p.PaymentId IS NULL OR p.Amount <> o.TotalAmount));

DBCC CHECKCONSTRAINTS WITH ALL_CONSTRAINTS;
