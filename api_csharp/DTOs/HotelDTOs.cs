// ============================================================
//  DTOs/HotelDTOs.cs — Data Transfer Objects
//  LuxeStay Hotel Chain System — C# .NET API Layer
// ============================================================
namespace LuxeStay.Api.DTOs;

// ── Auth ──────────────────────────────────────────────────────
public record LoginRequest(string Username, string Password);
public record LoginResponse(bool Success, string? Error, StaffDTO? Staff, string? Token);

// ── Staff ─────────────────────────────────────────────────────
public record StaffDTO(
    string Id, string Role, string RoleLabel,
    string FirstName, string LastName,
    string Username, string Phone, string Email,
    decimal Salary, string Shift, string HotelId, string HireDate,
    bool IsAdmin, bool CanCheckInOut, bool CanViewFinance);

public record CreateStaffRequest(
    string Role, string FirstName, string LastName,
    string Username, string Password, string Dob, string Gender,
    string Phone, string Email, decimal Salary,
    string Shift, string HotelId);

// ── Room ──────────────────────────────────────────────────────
public record RoomDTO(
    string Id, string HotelId, string Name, string Type,
    string Floor, int Capacity, decimal PricePerNight,
    string Status, string Amenities, double AreaSqm);

public record CreateRoomRequest(
    string HotelId, string Name, string Type, string Floor,
    int Capacity, decimal PricePerNight, string Amenities, double AreaSqm);

public record UpdateRoomStatusRequest(string Status);

// ── Guest ─────────────────────────────────────────────────────
public record GuestDTO(
    string Id, string Type, string FirstName, string LastName,
    string Cccd, string Dob, string Gender,
    string Phone, string Email, string Address, string Nationality,
    int LoyaltyPoints, string LoyaltyTier, string VipButler, string CreatedAt);

public record CreateGuestRequest(
    string Type, string FirstName, string LastName,
    string Cccd, string Dob, string Gender,
    string Phone, string Email, string Address, string Nationality);

// ── Booking ───────────────────────────────────────────────────
public record BookingDTO(
    string Id, string GuestId, string RoomId, string HotelId, string StaffId,
    string CheckinDate, string CheckoutDate, int Nights,
    decimal RoomRate, decimal ServiceTotal, decimal Discount, decimal Total,
    string Status, string StateLabel, string CreatedAt, string Notes);

public record CreateBookingRequest(
    string GuestId, string RoomId, string StaffId,
    string CheckinDate, string CheckoutDate,
    decimal ServiceTotal = 0, decimal Discount = 0,
    string Notes = "");

public record BookingActionRequest(string Action); // confirm|checkin|checkout|cancel

// ── Service ───────────────────────────────────────────────────
public record ServiceDTO(
    string Id, string Name, string Category, decimal Price,
    string Unit, string Description, bool Available, string Icon);

public record CreateServiceRequest(
    string Name, string Category, decimal Price,
    string Unit, string Description);

// ── Invoice ───────────────────────────────────────────────────
public record InvoiceDTO(
    string Id, string BookingId, string GuestId, string StaffId,
    string IssueDate, string DueDate,
    decimal RoomTotal, decimal ServiceTotal, decimal Discount,
    decimal Tax, decimal GrandTotal,
    string Status, string PaymentMethod);

public record MarkPaidRequest(string PaymentMethod);

// ── Dashboard ─────────────────────────────────────────────────
public record DashboardStatsDTO(
    int TotalRooms, int AvailableRooms, int OccupiedRooms, int MaintenanceRooms,
    double OccupancyRate, int ActiveBookings, int CheckedInGuests,
    int TodayCheckouts, int TotalGuests,
    decimal TotalRevenue, decimal MonthRevenue, decimal PaidRevenue,
    int PendingInvoices);

public record MonthlyRevenueDTO(int Month, string Label, decimal Revenue, int Bookings);

// ── Generic response wrapper ──────────────────────────────────
public record ApiResponse<T>(bool Success, T? Data, string? Error = null)
{
    public static ApiResponse<T> Ok(T data)   => new(true, data);
    public static ApiResponse<T> Fail(string err) => new(false, default, err);
}
public record ApiListResponse<T>(bool Success, IEnumerable<T>? Data,
    int Total = 0, string? Error = null);
