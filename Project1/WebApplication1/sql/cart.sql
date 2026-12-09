SET XACT_ABORT ON;
BEGIN TRANSACTION;

IF OBJECT_ID(N'dbo.Carts', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Carts (
        CartId int IDENTITY(1, 1) CONSTRAINT PK_Carts PRIMARY KEY,
        UserId int NOT NULL,
        CONSTRAINT FK_Carts_Users FOREIGN KEY (UserId) REFERENCES dbo.Users (Id),
        CONSTRAINT UQ_Carts_UserId UNIQUE (UserId)
    );
END;

IF OBJECT_ID(N'dbo.CartItems', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.CartItems (
        CartItemId int IDENTITY(1, 1) CONSTRAINT PK_CartItems PRIMARY KEY,
        CartId int NOT NULL,
        ProductId int NOT NULL,
        Quantity int NOT NULL,
        CONSTRAINT FK_CartItems_Carts FOREIGN KEY (CartId) REFERENCES dbo.Carts (CartId),
        CONSTRAINT FK_CartItems_Products FOREIGN KEY (ProductId) REFERENCES dbo.Products (ProductId),
        CONSTRAINT CK_CartItems_Quantity CHECK (Quantity > 0),
        CONSTRAINT UQ_CartItems_Cart_Product UNIQUE (CartId, ProductId)
    );
END;

COMMIT TRANSACTION;
