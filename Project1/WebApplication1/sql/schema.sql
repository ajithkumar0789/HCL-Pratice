-- Run against the application database selected with sqlcmd -d.
SET XACT_ABORT ON;
BEGIN TRANSACTION;

IF OBJECT_ID(N'dbo.Categories', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Categories (
        CategoryId int IDENTITY(1, 1) CONSTRAINT PK_Categories PRIMARY KEY,
        CategoryName nvarchar(100) NOT NULL
    );
END;

IF OBJECT_ID(N'dbo.Products', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Products (
        ProductId int IDENTITY(1, 1) CONSTRAINT PK_Products PRIMARY KEY,
        ProductName nvarchar(150) NOT NULL,
        Price decimal(10, 2) NOT NULL CONSTRAINT CK_Products_Price CHECK (Price >= 0),
        StockQuantity int NOT NULL CONSTRAINT CK_Products_Stock CHECK (StockQuantity >= 0),
        CategoryId int NOT NULL,
        CONSTRAINT FK_Products_Categories FOREIGN KEY (CategoryId) REFERENCES dbo.Categories (CategoryId)
    );
END;

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE object_id = OBJECT_ID(N'dbo.Products') AND name = N'IX_Products_CategoryId'
)
    CREATE INDEX IX_Products_CategoryId ON dbo.Products (CategoryId);

COMMIT TRANSACTION;
