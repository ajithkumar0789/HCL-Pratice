using Microsoft.EntityFrameworkCore;
using WebApplication1.Auth;
using WebApplication1.Models;

namespace WebApplication1.Data;

public partial class ECommerceDbContext : DbContext
{
    public ECommerceDbContext(DbContextOptions<ECommerceDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Category> Categories { get; set; }
    public virtual DbSet<Product> Products { get; set; }

    public DbSet<Cart> Carts => Set<Cart>();
    public DbSet<CartItem> CartItems => Set<CartItem>();

    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<Payment> Payments => Set<Payment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Category>(entity =>
        {
            entity.HasKey(category => category.CategoryId)
                .HasName("PK__Categori__19093A0BB08BD37E");

            entity.Property(category => category.CategoryName).HasMaxLength(100);
        });

        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasKey(product => product.ProductId)
                .HasName("PK__Products__B40CC6CD1ECAF9D7");

            entity.Property(product => product.Price).HasColumnType("decimal(10, 2)");
            entity.Property(product => product.ProductName).HasMaxLength(150);

            entity.HasOne(product => product.Category)
                .WithMany(category => category.Products)
                .HasForeignKey(product => product.CategoryId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK__Products__Catego__4CA06362");
        });

        modelBuilder.Entity<Account>(entity =>
        {
            entity.ToTable("Users", "dbo");
            entity.HasIndex(account => account.NormalizedEmail).IsUnique();
            entity.Property(account => account.Email).HasMaxLength(254);
            entity.Property(account => account.NormalizedEmail).HasMaxLength(254);
            entity.Property(account => account.PasswordHash).HasMaxLength(512);
            entity.Property(account => account.Role).HasMaxLength(16);
        });

        modelBuilder.Entity<Cart>(entity =>
        {
            entity.ToTable("Carts", "dbo");
            entity.HasKey(cart => cart.CartId);
            entity.HasIndex(cart => cart.UserId).IsUnique();

            entity.HasOne<Account>()
                .WithOne()
                .HasForeignKey<Cart>(cart => cart.UserId)
                .OnDelete(DeleteBehavior.NoAction)
                .HasConstraintName("FK_Carts_Users");
        });

        modelBuilder.Entity<CartItem>(entity =>
        {
            entity.ToTable("CartItems", "dbo");
            entity.HasKey(item => item.CartItemId);
            entity.HasIndex(item => new { item.CartId, item.ProductId }).IsUnique();

            entity.HasOne(item => item.Cart)
                .WithMany(cart => cart.Items)
                .HasForeignKey(item => item.CartId)
                .OnDelete(DeleteBehavior.NoAction)
                .HasConstraintName("FK_CartItems_Carts");

            entity.HasOne(item => item.Product)
                .WithMany()
                .HasForeignKey(item => item.ProductId)
                .OnDelete(DeleteBehavior.NoAction)
                .HasConstraintName("FK_CartItems_Products");
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.ToTable("Orders", "dbo");
            entity.HasKey(order => order.OrderId).HasName("PK_Orders");

            entity.Property(order => order.OrderDateUtc)
                .HasDefaultValueSql("SYSUTCDATETIME()");

            entity.Property(order => order.Status)
                .HasMaxLength(20)
                .HasDefaultValue("Pending");

            entity.Property(order => order.TotalAmount).HasPrecision(18, 2);

            entity.HasOne<Account>()
                .WithMany()
                .HasForeignKey(order => order.UserId)
                .OnDelete(DeleteBehavior.NoAction)
                .HasConstraintName("FK_Orders_Users");
        });

        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.ToTable("OrderItems", "dbo");
            entity.HasKey(item => item.OrderItemId).HasName("PK_OrderItems");
            entity.Property(item => item.UnitPrice).HasPrecision(10, 2);

            entity.HasIndex(item => new { item.OrderId, item.ProductId })
                .IsUnique()
                .HasDatabaseName("UQ_OrderItems_Order_Product");

            entity.HasOne(item => item.Order)
                .WithMany(order => order.Items)
                .HasForeignKey(item => item.OrderId)
                .OnDelete(DeleteBehavior.NoAction)
                .HasConstraintName("FK_OrderItems_Orders");

            entity.HasOne(item => item.Product)
                .WithMany()
                .HasForeignKey(item => item.ProductId)
                .OnDelete(DeleteBehavior.NoAction)
                .HasConstraintName("FK_OrderItems_Products");
        });

        modelBuilder.Entity<Payment>(entity =>
        {
            entity.ToTable("Payments", "dbo");
            entity.HasKey(payment => payment.PaymentId).HasName("PK_Payments");
            entity.Property(payment => payment.Amount).HasPrecision(18, 2);

            entity.Property(payment => payment.PaymentDateUtc)
                .HasDefaultValueSql("SYSUTCDATETIME()");

            entity.HasIndex(payment => payment.OrderId)
                .IsUnique()
                .HasDatabaseName("UQ_Payments_OrderId");

            entity.HasOne(payment => payment.Order)
                .WithOne(order => order.Payment)
                .HasForeignKey<Payment>(payment => payment.OrderId)
                .OnDelete(DeleteBehavior.NoAction)
                .HasConstraintName("FK_Payments_Orders");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}