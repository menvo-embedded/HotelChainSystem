// ============================================================
//  Services/HotelCppBridge.cs — P/Invoke bridge to C++ core
//  Marshals JSON strings between C# and C++ shared library
//  LuxeStay Hotel Chain System — C# .NET API Layer
// ============================================================
using System.Runtime.InteropServices;
using System.Text.Json;

namespace LuxeStay.Api.Services;

/// <summary>
/// P/Invoke declarations for the C++ hotel_api shared library.
/// On Windows: hotel_core.dll  |  On Linux: libhotel_core.so
/// </summary>
internal static class HotelNative
{
    private const string LIB = "hotel_core";  // resolved by OS (dll/so/dylib)

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_authenticate(string username, string password);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_dashboard_stats();

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_revenue_monthly(int year);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_rooms_list(string hotelId, string statusFilter);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_room_get(string roomId);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_room_add(string json);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_room_update_status(string roomId, string status);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_guests_list(string search);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_guest_get(string guestId);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_guest_add(string json);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_guest_update(string guestId, string json);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_bookings_list(string statusFilter);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_booking_get(string bookingId);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_booking_create(string json);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_booking_action(string bookingId, string action);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_services_list(string category);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_staff_list(string hotelId);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_staff_add(string json);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_invoices_list(string status);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl, CharSet = CharSet.Ansi)]
    public static extern IntPtr hotel_invoice_get(string invoiceId);

    [DllImport(LIB, CallingConvention = CallingConvention.Cdecl)]
    public static extern void hotel_free_string(IntPtr ptr);
}

/// <summary>
/// High-level service wrapping all P/Invoke calls.
/// Marshals char* → string, parses JSON, handles errors.
/// </summary>
public class HotelBridgeService
{
    private readonly ILogger<HotelBridgeService> _log;
    private static readonly JsonSerializerOptions _jOpts = new() { PropertyNameCaseInsensitive = true };

    public HotelBridgeService(ILogger<HotelBridgeService> log) => _log = log;

    // ── Core helper ───────────────────────────────────────────
    private string Call(Func<IntPtr> native)
    {
        IntPtr ptr = IntPtr.Zero;
        try
        {
            ptr = native();
            return Marshal.PtrToStringAnsi(ptr) ?? "{}";
        }
        catch (Exception ex)
        {
            _log.LogError(ex, "C++ bridge call failed");
            return """{"success":false,"error":"C++ bridge error"}""";
        }
        finally
        {
            if (ptr != IntPtr.Zero) HotelNative.hotel_free_string(ptr);
        }
    }

    private T? Parse<T>(string json)
    {
        try { return JsonSerializer.Deserialize<T>(json, _jOpts); }
        catch (Exception ex) { _log.LogWarning(ex,"JSON parse failed: {json}", json[..Math.Min(200,json.Length)]); return default; }
    }

    // ── Auth ──────────────────────────────────────────────────
    public string Authenticate(string username, string password)
        => Call(()=>HotelNative.hotel_authenticate(username, password));

    // ── Dashboard ─────────────────────────────────────────────
    public string DashboardStats()        => Call(HotelNative.hotel_dashboard_stats);
    public string RevenueMonthly(int yr)  => Call(()=>HotelNative.hotel_revenue_monthly(yr));

    // ── Rooms ─────────────────────────────────────────────────
    public string RoomsList(string hotelId="", string status="")
        => Call(()=>HotelNative.hotel_rooms_list(hotelId, status));
    public string RoomGet(string id)         => Call(()=>HotelNative.hotel_room_get(id));
    public string RoomAdd(string json)       => Call(()=>HotelNative.hotel_room_add(json));
    public string RoomStatus(string id, string s) => Call(()=>HotelNative.hotel_room_update_status(id, s));

    // ── Guests ────────────────────────────────────────────────
    public string GuestsList(string q="")    => Call(()=>HotelNative.hotel_guests_list(q));
    public string GuestGet(string id)        => Call(()=>HotelNative.hotel_guest_get(id));
    public string GuestAdd(string json)      => Call(()=>HotelNative.hotel_guest_add(json));
    public string GuestUpdate(string id, string json) => Call(()=>HotelNative.hotel_guest_update(id, json));

    // ── Bookings ──────────────────────────────────────────────
    public string BookingsList(string status="") => Call(()=>HotelNative.hotel_bookings_list(status));
    public string BookingGet(string id)          => Call(()=>HotelNative.hotel_booking_get(id));
    public string BookingCreate(string json)     => Call(()=>HotelNative.hotel_booking_create(json));
    public string BookingAction(string id, string action) => Call(()=>HotelNative.hotel_booking_action(id, action));

    // ── Services ──────────────────────────────────────────────
    public string ServicesList(string cat="") => Call(()=>HotelNative.hotel_services_list(cat));

    // ── Staff ─────────────────────────────────────────────────
    public string StaffList(string hotelId="") => Call(()=>HotelNative.hotel_staff_list(hotelId));
    public string StaffAdd(string json)        => Call(()=>HotelNative.hotel_staff_add(json));

    // ── Invoices ──────────────────────────────────────────────
    public string InvoicesList(string status="") => Call(()=>HotelNative.hotel_invoices_list(status));
    public string InvoiceGet(string id)          => Call(()=>HotelNative.hotel_invoice_get(id));
}

/// <summary>JWT helper — generates / validates simple tokens.</summary>
public class JwtService
{
    private readonly string _secret;
    public JwtService(IConfiguration cfg)
        => _secret = cfg["Jwt:Secret"] ?? "LuxeStay-SuperSecret-2025!";

    public string Generate(string staffId, string role)
    {
        // Simplified — real implementation uses Microsoft.IdentityModel.Tokens
        var payload = $"{staffId}|{role}|{DateTime.UtcNow.AddHours(8):O}";
        var bytes   = System.Text.Encoding.UTF8.GetBytes(payload + _secret);
        var hash    = Convert.ToBase64String(System.Security.Cryptography.SHA256.HashData(bytes));
        return Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(payload)) + "." + hash[..16];
    }

    public (string? staffId, string? role) Validate(string token)
    {
        try
        {
            var parts   = token.Split('.');
            var payload = System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(parts[0]));
            var segs    = payload.Split('|');
            if (segs.Length < 3) return (null, null);
            if (DateTime.Parse(segs[2]) < DateTime.UtcNow) return (null, null);
            return (segs[0], segs[1]);
        }
        catch { return (null, null); }
    }
}
