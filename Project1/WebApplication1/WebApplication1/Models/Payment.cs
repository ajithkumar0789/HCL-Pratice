namespace WebApplication1.Models;

public class Payment
{
    public int PaymentId { get; set; }
    public int OrderId { get; set; }
    public decimal Amount { get; set; }
    public DateTime PaymentDateUtc { get; set; }

    public Order Order { get; set; } = null!;
}