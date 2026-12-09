namespace WebApplication1.Models;

public class Cart
{
    public int CartId { get; set; }
    public int UserId { get; set; }

    public ICollection<CartItem> Items { get; set; } = new List<CartItem>();
}