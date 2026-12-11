IF OBJECT_ID(N'dbo.InventoryAdjustments', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.InventoryAdjustments (
        InventoryAdjustmentId int IDENTITY(1, 1) PRIMARY KEY,
        ProductId int NOT NULL, -- Keep the recorded product ID if the product is later removed.
        QuantityChange int NOT NULL CHECK (QuantityChange <> 0),
        StockAfter int NOT NULL CHECK (StockAfter >= 0),
        AdjustedAtUtc datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;
