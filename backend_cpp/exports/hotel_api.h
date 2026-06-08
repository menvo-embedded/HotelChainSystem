// ============================================================
//  hotel_api.h + hotel_api.cpp  —  C API exported for C# P/Invoke
//  All functions return JSON strings via char* (caller frees)
//  LuxeStay Hotel Chain System
// ============================================================
#pragma once
#ifdef _WIN32
  #define EXPORT_API __declspec(dllexport)
#else
  #define EXPORT_API __attribute__((visibility("default")))
#endif

#ifdef __cplusplus
extern "C" {
#endif

// ── Auth ──────────────────────────────────────────────────────
EXPORT_API const char* hotel_authenticate(const char* username, const char* password);
EXPORT_API void        hotel_free_string(char* ptr);

// ── Dashboard ─────────────────────────────────────────────────
EXPORT_API const char* hotel_dashboard_stats();
EXPORT_API const char* hotel_revenue_monthly(int year);

// ── Rooms ─────────────────────────────────────────────────────
EXPORT_API const char* hotel_rooms_list(const char* hotel_id, const char* status_filter);
EXPORT_API const char* hotel_room_get(const char* room_id);
EXPORT_API const char* hotel_room_add(const char* json);
EXPORT_API const char* hotel_room_update_status(const char* room_id, const char* status);

// ── Guests ────────────────────────────────────────────────────
EXPORT_API const char* hotel_guests_list(const char* search);
EXPORT_API const char* hotel_guest_get(const char* guest_id);
EXPORT_API const char* hotel_guest_add(const char* json);
EXPORT_API const char* hotel_guest_update(const char* guest_id, const char* json);

// ── Bookings ──────────────────────────────────────────────────
EXPORT_API const char* hotel_bookings_list(const char* status_filter);
EXPORT_API const char* hotel_booking_get(const char* booking_id);
EXPORT_API const char* hotel_booking_create(const char* json);
EXPORT_API const char* hotel_booking_action(const char* booking_id, const char* action);

// ── Services ──────────────────────────────────────────────────
EXPORT_API const char* hotel_services_list(const char* category);

// ── Staff ─────────────────────────────────────────────────────
EXPORT_API const char* hotel_staff_list(const char* hotel_id);
EXPORT_API const char* hotel_staff_add(const char* json);

// ── Invoices ──────────────────────────────────────────────────
EXPORT_API const char* hotel_invoices_list(const char* status);
EXPORT_API const char* hotel_invoice_get(const char* invoice_id);

#ifdef __cplusplus
}
#endif
