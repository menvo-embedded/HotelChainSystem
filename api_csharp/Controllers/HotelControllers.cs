// ============================================================
//  Controllers/HotelControllers.cs — REST API Controllers
//  AuthController · HotelController · BookingController · ReportController
//  LuxeStay Hotel Chain System — C# .NET API Layer
// ============================================================
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using LuxeStay.Api.DTOs;
using LuxeStay.Api.Services;
using System.Text.Json;

namespace LuxeStay.Api.Controllers;

// ── Auth Controller ───────────────────────────────────────────
[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly HotelBridgeService _bridge;
    private readonly JwtService         _jwt;
    private readonly ILogger<AuthController> _log;

    public AuthController(HotelBridgeService b, JwtService j, ILogger<AuthController> log)
        => (_bridge, _jwt, _log) = (b, j, log);

    /// <summary>POST /api/auth/login — Authenticate staff member</summary>
    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest(ApiResponse<object>.Fail("Username và password không được để trống"));

        var json    = _bridge.Authenticate(req.Username, req.Password);
        var wrapper = JsonSerializer.Deserialize<JsonElement>(json);
        if (!wrapper.GetProperty("success").GetBoolean())
            return Unauthorized(ApiResponse<object>.Fail("Sai tài khoản hoặc mật khẩu"));

        var staffEl = wrapper.GetProperty("data");
        var staffId = staffEl.GetProperty("id").GetString()!;
        var role    = staffEl.GetProperty("role").GetString()!;
        var token   = _jwt.Generate(staffId, role);

        _log.LogInformation("Login OK: {user} ({role})", req.Username, role);
        return Ok(new { success=true, token, data=staffEl });
    }

    /// <summary>POST /api/auth/logout</summary>
    [HttpPost("logout"), Authorize]
    public IActionResult Logout()
    {
        _log.LogInformation("Logout: {user}", User.Identity?.Name);
        return Ok(new { success=true, message="Đã đăng xuất" });
    }
}

// ── Hotel Controller (Rooms, Guests, Services, Staff) ─────────
[ApiController]
[Route("api")]
public class HotelController : ControllerBase
{
    private readonly HotelBridgeService _bridge;

    public HotelController(HotelBridgeService b) => _bridge = b;

    // ── ROOMS ─────────────────────────────────────────────────
    /// <summary>GET /api/rooms?hotelId=H001&status=available</summary>
    [HttpGet("rooms")]
    public ContentResult GetRooms([FromQuery] string hotelId="", [FromQuery] string status="")
        => Content(_bridge.RoomsList(hotelId, status), "application/json");

    /// <summary>GET /api/rooms/{id}</summary>
    [HttpGet("rooms/{id}")]
    public ContentResult GetRoom(string id)
        => Content(_bridge.RoomGet(id), "application/json");

    /// <summary>POST /api/rooms — Create new room</summary>
    [HttpPost("rooms"), Authorize]
    public ContentResult CreateRoom([FromBody] CreateRoomRequest req)
        => Content(_bridge.RoomAdd(JsonSerializer.Serialize(req)), "application/json");

    /// <summary>PATCH /api/rooms/{id}/status — Update room status</summary>
    [HttpPatch("rooms/{id}/status"), Authorize]
    public ContentResult UpdateRoomStatus(string id, [FromBody] UpdateRoomStatusRequest req)
        => Content(_bridge.RoomStatus(id, req.Status), "application/json");

    // ── GUESTS ────────────────────────────────────────────────
    /// <summary>GET /api/guests?q=search</summary>
    [HttpGet("guests")]
    public ContentResult GetGuests([FromQuery] string q="")
        => Content(_bridge.GuestsList(q), "application/json");

    /// <summary>GET /api/guests/{id}</summary>
    [HttpGet("guests/{id}")]
    public ContentResult GetGuest(string id)
        => Content(_bridge.GuestGet(id), "application/json");

    /// <summary>POST /api/guests</summary>
    [HttpPost("guests"), Authorize]
    public ContentResult CreateGuest([FromBody] CreateGuestRequest req)
        => Content(_bridge.GuestAdd(JsonSerializer.Serialize(req)), "application/json");

    /// <summary>PUT /api/guests/{id}</summary>
    [HttpPut("guests/{id}"), Authorize]
    public ContentResult UpdateGuest(string id, [FromBody] CreateGuestRequest req)
        => Content(_bridge.GuestUpdate(id, JsonSerializer.Serialize(req)), "application/json");

    // ── SERVICES ──────────────────────────────────────────────
    /// <summary>GET /api/services?category=Spa</summary>
    [HttpGet("services")]
    public ContentResult GetServices([FromQuery] string category="")
        => Content(_bridge.ServicesList(category), "application/json");

    // ── STAFF ─────────────────────────────────────────────────
    /// <summary>GET /api/staff?hotelId=H001</summary>
    [HttpGet("staff"), Authorize]
    public ContentResult GetStaff([FromQuery] string hotelId="")
        => Content(_bridge.StaffList(hotelId), "application/json");

    /// <summary>POST /api/staff</summary>
    [HttpPost("staff"), Authorize]
    public ContentResult CreateStaff([FromBody] CreateStaffRequest req)
        => Content(_bridge.StaffAdd(JsonSerializer.Serialize(req)), "application/json");
}

// ── Booking Controller ────────────────────────────────────────
[ApiController]
[Route("api/bookings")]
public class BookingController : ControllerBase
{
    private readonly HotelBridgeService _bridge;
    private readonly ILogger<BookingController> _log;

    public BookingController(HotelBridgeService b, ILogger<BookingController> log)
        => (_bridge, _log) = (b, log);

    /// <summary>GET /api/bookings?status=confirmed</summary>
    [HttpGet]
    public ContentResult GetBookings([FromQuery] string status="")
        => Content(_bridge.BookingsList(status), "application/json");

    /// <summary>GET /api/bookings/{id}</summary>
    [HttpGet("{id}")]
    public ContentResult GetBooking(string id)
        => Content(_bridge.BookingGet(id), "application/json");

    /// <summary>POST /api/bookings — Create new booking</summary>
    [HttpPost, Authorize]
    public ContentResult CreateBooking([FromBody] CreateBookingRequest req)
    {
        _log.LogInformation("Create booking: Guest={g} Room={r}", req.GuestId, req.RoomId);
        return Content(_bridge.BookingCreate(JsonSerializer.Serialize(req)), "application/json");
    }

    /// <summary>POST /api/bookings/{id}/action — confirm|checkin|checkout|cancel</summary>
    [HttpPost("{id}/action"), Authorize]
    public ContentResult BookingAction(string id, [FromBody] BookingActionRequest req)
    {
        _log.LogInformation("Booking action: {id} → {action}", id, req.Action);
        return Content(_bridge.BookingAction(id, req.Action), "application/json");
    }
}

// ── Invoice Controller ────────────────────────────────────────
[ApiController]
[Route("api/invoices")]
public class InvoiceController : ControllerBase
{
    private readonly HotelBridgeService _bridge;

    public InvoiceController(HotelBridgeService b) => _bridge = b;

    /// <summary>GET /api/invoices?status=pending</summary>
    [HttpGet, Authorize]
    public ContentResult GetInvoices([FromQuery] string status="")
        => Content(_bridge.InvoicesList(status), "application/json");

    /// <summary>GET /api/invoices/{id}</summary>
    [HttpGet("{id}"), Authorize]
    public ContentResult GetInvoice(string id)
        => Content(_bridge.InvoiceGet(id), "application/json");

    /// <summary>PATCH /api/invoices/{id}/pay</summary>
    [HttpPatch("{id}/pay"), Authorize]
    public IActionResult MarkPaid(string id, [FromBody] MarkPaidRequest req)
    {
        // In real impl: call C++ to update invoice status
        return Ok(new { success=true, message=$"Hóa đơn {id} đã được thanh toán qua {req.PaymentMethod}" });
    }
}

// ── Report / Dashboard Controller ────────────────────────────
[ApiController]
[Route("api/reports")]
[Authorize]
public class ReportController : ControllerBase
{
    private readonly HotelBridgeService _bridge;

    public ReportController(HotelBridgeService b) => _bridge = b;

    /// <summary>GET /api/reports/dashboard</summary>
    [HttpGet("dashboard")]
    public ContentResult DashboardStats()
        => Content(_bridge.DashboardStats(), "application/json");

    /// <summary>GET /api/reports/revenue/monthly?year=2025</summary>
    [HttpGet("revenue/monthly")]
    public ContentResult MonthlyRevenue([FromQuery] int year=0)
        => Content(_bridge.RevenueMonthly(year==0?DateTime.Now.Year:year), "application/json");

    /// <summary>GET /api/reports/occupancy</summary>
    [HttpGet("occupancy")]
    public IActionResult OccupancyReport()
        => Ok(new { success=true, message="Occupancy report - coming soon" });
}
