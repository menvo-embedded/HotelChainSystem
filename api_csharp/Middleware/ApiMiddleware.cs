// ============================================================
//  Middleware/ApiMiddleware.cs — JWT Auth · Error · CORS · Log
//  LuxeStay Hotel Chain System — C# .NET API Layer
// ============================================================
using System.Net;
using System.Text.Json;

namespace LuxeStay.Api.Middleware;

// ── JWT Authentication Middleware ─────────────────────────────
public class JwtMiddleware
{
    private readonly RequestDelegate _next;
    private readonly IConfiguration  _cfg;

    public JwtMiddleware(RequestDelegate next, IConfiguration cfg)
        => (_next, _cfg) = (next, cfg);

    public async Task InvokeAsync(HttpContext ctx,
        LuxeStay.Api.Services.JwtService jwt)
    {
        var token = ctx.Request.Headers["Authorization"]
                       .FirstOrDefault()?.Replace("Bearer ", "");

        if (!string.IsNullOrEmpty(token))
        {
            var (staffId, role) = jwt.Validate(token);
            if (staffId != null)
            {
                // Attach claims to context items for controllers
                ctx.Items["StaffId"] = staffId;
                ctx.Items["Role"]    = role;
                var identity = new System.Security.Claims.ClaimsIdentity(
                    new[] {
                        new System.Security.Claims.Claim("staffId", staffId),
                        new System.Security.Claims.Claim("role", role ?? ""),
                    }, "Bearer");
                ctx.User = new System.Security.Claims.ClaimsPrincipal(identity);
            }
        }
        await _next(ctx);
    }
}

// ── Global Error Handler ──────────────────────────────────────
public class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ErrorHandlingMiddleware> _log;

    public ErrorHandlingMiddleware(RequestDelegate next,
        ILogger<ErrorHandlingMiddleware> log) => (_next, _log) = (next, log);

    public async Task InvokeAsync(HttpContext ctx)
    {
        try { await _next(ctx); }
        catch (Exception ex)
        {
            _log.LogError(ex, "Unhandled exception: {msg}", ex.Message);
            ctx.Response.StatusCode  = (int)HttpStatusCode.InternalServerError;
            ctx.Response.ContentType = "application/json";
            var body = JsonSerializer.Serialize(new {
                success = false,
                error   = "Lỗi hệ thống nội bộ. Vui lòng thử lại sau.",
                detail  = ex.Message  // remove in production
            });
            await ctx.Response.WriteAsync(body);
        }
    }
}

// ── Request Logging Middleware ────────────────────────────────
public class RequestLoggingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<RequestLoggingMiddleware> _log;

    public RequestLoggingMiddleware(RequestDelegate next,
        ILogger<RequestLoggingMiddleware> log) => (_next, _log) = (next, log);

    public async Task InvokeAsync(HttpContext ctx)
    {
        var sw = System.Diagnostics.Stopwatch.StartNew();
        await _next(ctx);
        sw.Stop();
        _log.LogInformation("{method} {path} → {code} ({ms}ms)",
            ctx.Request.Method, ctx.Request.Path,
            ctx.Response.StatusCode, sw.ElapsedMilliseconds);
    }
}
