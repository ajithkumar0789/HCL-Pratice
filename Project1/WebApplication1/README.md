# Product and category management

The .NET 10 API uses SQL Server. The Angular management screens are in the sibling `ecommerce-ui` directory.

1. Create a development database in SQL Server. The default connection targets `E-Commerce` on `localhost\SQLEXPRESS01` using Windows authentication. Set the `ConnectionStrings__DefaultConnection` environment variable to use another instance or database.
2. From this directory, run `sqlcmd -S "localhost\SQLEXPRESS01" -E -C -d "E-Commerce" -b -i sql/schema.sql` with the server and database for your connection. The script creates missing tables and the category lookup index. Run `sql/crud-and-joins.sql` against that database to practice CRUD, inner joins and left joins in a rolled-back transaction.
3. Run `dotnet run --project WebApplication1 --launch-profile http`.
4. From `../ecommerce-ui`, run `npm ci` and `npm start`, then open http://localhost:4200. The development server forwards `/api` to port 5162. For deployment, serve the Angular app and API on the same origin or configure your host to forward `/api`.

Both `/api/Categories` and `/api/Products` support listing, reading by ID, creating, updating and deleting. Product responses include the category name. Prices accept at most two decimal places and stock quantities are nonnegative integers. Deleting a category with products returns HTTP 409.

Run `dotnet test WebApplication1.slnx` from this directory and `npm test -- --watch=false` from the frontend directory.
