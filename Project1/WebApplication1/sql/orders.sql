SET XACT_ABORT ON;
BEGIN TRANSACTION;

IF OBJECT_ID(N'dbo.Orders', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Orders (
        OrderId int IDENTITY(1, 1) CONSTRAINT PK_Orders PRIMARY KEY,
        UserId int NOT NULL CONSTRAINT FK_Orders_Users REFERENCES dbo.Users(Id),
        OrderDateUtc datetime2 NOT NULL CONSTRAINT DF_Orders_OrderDateUtc DEFAULT SYSUTCDATETIME(),
        Status nvarchar(20) NOT NULL CONSTRAINT DF_Orders_Status DEFAULT N'Pending',
        TotalAmount decimal(18, 2) NOT NULL,
        CONSTRAINT CK_Orders_Status CHECK (Status IN (N'Pending', N'Paid', N'Cancelled')),
        CONSTRAINT CK_Orders_TotalAmount CHECK (TotalAmount >= 0)
    );
END;

IF OBJECT_ID(N'dbo.OrderItems', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.OrderItems (
        OrderItemId int IDENTITY(1, 1) CONSTRAINT PK_OrderItems PRIMARY KEY,
        OrderId int NOT NULL CONSTRAINT FK_OrderItems_Orders REFERENCES dbo.Orders(OrderId),
        ProductId int NOT NULL CONSTRAINT FK_OrderItems_Products REFERENCES dbo.Products(ProductId),
        Quantity int NOT NULL CONSTRAINT CK_OrderItems_Quantity CHECK (Quantity > 0),
        UnitPrice decimal(10, 2) NOT NULL CONSTRAINT CK_OrderItems_UnitPrice CHECK (UnitPrice >= 0),
        CONSTRAINT UQ_OrderItems_Order_Product UNIQUE (OrderId, ProductId)
    );
END;

IF OBJECT_ID(N'dbo.Payments', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Payments (
        PaymentId int IDENTITY(1, 1) CONSTRAINT PK_Payments PRIMARY KEY,
        OrderId int NOT NULL CONSTRAINT FK_Payments_Orders REFERENCES dbo.Orders(OrderId),
        Amount decimal(18, 2) NOT NULL CONSTRAINT CK_Payments_Amount CHECK (Amount >= 0),
        PaymentDateUtc datetime2 NOT NULL CONSTRAINT DF_Payments_PaymentDateUtc DEFAULT SYSUTCDATETIME(),
        CONSTRAINT UQ_Payments_OrderId UNIQUE (OrderId)
    );
END;

COMMIT TRANSACTION;
