IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users (
        Id int IDENTITY(1, 1) CONSTRAINT PK_Users PRIMARY KEY,
        Email nvarchar(254) NOT NULL,
        NormalizedEmail nvarchar(254) COLLATE Latin1_General_100_BIN2 NOT NULL,
        PasswordHash nvarchar(512) NOT NULL,
        Role nvarchar(16) COLLATE Latin1_General_100_BIN2 NOT NULL CONSTRAINT DF_Users_Role DEFAULT N'Customer',
        CONSTRAINT UQ_Users_NormalizedEmail UNIQUE (NormalizedEmail),
        CONSTRAINT CK_Users_Role CHECK (Role IN (N'Customer', N'Admin'))
    );
END;
