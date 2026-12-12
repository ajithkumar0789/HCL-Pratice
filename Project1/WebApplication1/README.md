# Product and category management

The .NET 10 API uses SQL Server. The Angular management screens are in the sibling `ecommerce-ui` directory.

1. Create a development database in SQL Server. The default connection targets `E-Commerce` on `localhost\SQLEXPRESS01` using Windows authentication. Set the `ConnectionStrings__DefaultConnection` environment variable to use another instance or database.
2. From this directory, run `sqlcmd -S "localhost\SQLEXPRESS01" -E -C -d "E-Commerce" -b -i sql/schema.sql` with the server and database for your connection. The script creates missing tables and the category lookup index. Run `sql/crud-and-joins.sql` against that database to practice CRUD, inner joins and left joins in a rolled-back transaction.
3. Apply `sql/users.sql` followed by `sql/cart.sql`, `sql/orders.sql`, and `sql/inventory.sql` in that database. Configure the JWT signing key under Authentication setup, then run `dotnet run --project WebApplication1 --launch-profile https`.
4. From `../ecommerce-ui`, run `npm ci` and `npm start`, then open http://localhost:4200. The development server forwards `/api` to `https://localhost:7012` and accepts the local development certificate. For deployment, serve the Angular app and API on the same origin or configure your host to forward `/api`.

Both `/api/Categories` and `/api/Products` support listing, reading by ID, creating, updating and deleting. Product responses include the category name. Prices accept at most two decimal places and stock quantities are nonnegative integers. Deleting a category with products returns HTTP 409.

Run `dotnet test WebApplication1.slnx` from this directory and `npm test -- --watch=false` from the frontend directory.

## Authentication setup

Apply `sql/users.sql` to the same database as the catalog. Before starting the API, set a random signing key in the API's shell. In PowerShell 7, use:

```powershell
$env:Jwt__SigningKey = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

Keep the key outside source control and use HTTPS in deployed environments. The Angular session lives in memory and users sign in again after reloading. Access tokens expire after 30 minutes.

Public registration creates a Customer. To grant Admin access, use a trusted SQL Server operator to update the role of a specific registered account using its normalized email. Sign in again to obtain a token with the new role.

```sql
UPDATE dbo.Users SET Role = N'Admin' WHERE NormalizedEmail = N'ADMIN@EXAMPLE.TEST';
```

The admin portal manages the catalog. Catalog reads are public and mutations require Admin. The customer portal reads the signed-in account from the protected API.

## Quality checks

Run `sql/quality-checks.sql` after the setup scripts to add the lookup indexes and check constraints, order totals, and payments. Empty results mean the checks found no problems.

Run `dotnet test WebApplication1.slnx --collect "XPlat Code Coverage"` for .NET coverage. From the Angular directory, run `npm test -- --watch=false --coverage` for frontend coverage.

Set `Cors__AllowedOrigins__0` to your deployed frontend origin if you host the API and frontend separately. The local default is `http://localhost:4200`.
