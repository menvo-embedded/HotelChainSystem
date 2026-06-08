// ============================================================
//  Program.cs — ASP.NET Core 8 Entry Point
//  LuxeStay Hotel Chain System — C# .NET API Layer
// ============================================================
using LuxeStay.Api.Middleware;
using LuxeStay.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// ── Services ──────────────────────────────────────────────────
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c => {
    c.SwaggerDoc("v1", new() {
        Title       = "LuxeStay Hotel Management API",
        Version     = "v2.0",
        Description = "REST API gateway for LuxeStay Hotel Chain System.\n" +
                      "Bridges HTML/JS frontend → C# .NET → C++ business core via P/Invoke."
    });
    c.AddSecurityDefinition("Bearer", new Microsoft.OpenApi.Models.OpenApiSecurityScheme {
        Name   = "Authorization", Type = Microsoft.OpenApi.Models.SecuritySchemeType.Http,
        Scheme = "Bearer", BearerFormat = "JWT",
        Description = "Enter: Bearer {your_token}"
    });
    c.AddSecurityRequirement(new Microsoft.OpenApi.Models.OpenApiSecurityRequirement {
        { new Microsoft.OpenApi.Models.OpenApiSecurityScheme {
              Reference = new() { Type = Microsoft.OpenApi.Models.ReferenceType.SecurityScheme, Id = "Bearer" }
          }, Array.Empty<string>() }
    });
});

// Register application services
builder.Services.AddSingleton<HotelBridgeService>();
builder.Services.AddSingleton<JwtService>();

// CORS — allow frontend dev server + production domain
builder.Services.AddCors(opt => opt.AddDefaultPolicy(p =>
    p.WithOrigins(
        "http://localhost:5173",   // Vite dev
        "http://localhost:3000",   // CRA dev
        "http://127.0.0.1:5500",  // VS Code Live Server
        "https://luxestay.vn"     // Production
    )
    .AllowAnyHeader()
    .AllowAnyMethod()
    .AllowCredentials()));

// Response compression
builder.Services.AddResponseCompression();

// Logging
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();

var app = builder.Build();

// ── Pipeline ──────────────────────────────────────────────────
app.UseMiddleware<ErrorHandlingMiddleware>();
app.UseMiddleware<RequestLoggingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c => {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "LuxeStay API v2.0");
        c.RoutePrefix = "swagger";
        c.DocumentTitle = "LuxeStay API";
    });
}

app.UseCors();
app.UseResponseCompression();

// Serve frontend static files from ../frontend
app.UseStaticFiles(new StaticFileOptions {
    FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(
        Path.Combine(Directory.GetCurrentDirectory(), "..", "frontend")),
    RequestPath = ""
});

// Fallback → index.html (SPA routing)
app.MapFallbackToFile("index.html", new StaticFileOptions {
    FileProvider = new Microsoft.Extensions.FileProviders.PhysicalFileProvider(
        Path.Combine(Directory.GetCurrentDirectory(), "..", "frontend"))
});

app.UseMiddleware<JwtMiddleware>();
app.MapControllers();

// ── Health check endpoint ─────────────────────────────────────
app.MapGet("/health", () => new {
    status    = "healthy",
    timestamp = DateTime.UtcNow,
    version   = "2.0.0",
    service   = "LuxeStay Hotel Management System"
});

// ── API info ──────────────────────────────────────────────────
app.MapGet("/", () => Results.Redirect("/swagger"));

app.Run();
