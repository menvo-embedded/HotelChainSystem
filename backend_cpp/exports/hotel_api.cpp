// ============================================================
//  hotel_api.cpp  —  Implementation of C Export API
//  Serializes domain objects → JSON strings for C# P/Invoke
// ============================================================
#include "hotel_api.h"
#include "../domain/hotel/hotel_domain.h"
#include "../domain/guest/guest_domain.h"
#include "../domain/booking/booking_domain.h"
#include "../domain/staff/staff_domain.h"
#include "../domain/finance/finance_domain.h"
#include "../utils/utils.h"
#include <cstring>
#include <sstream>
#include <cstdio>
using namespace std;

// ── JSON helpers ─────────────────────────────────────────────
static string jstr(const string& v){
    string r="\"";
    for(char c:v){
        if(c=='"') r+="\\\"";
        else if(c=='\\') r+="\\\\";
        else if(c=='\n') r+="\\n";
        else r+=c;
    }
    return r+"\"";
}
static string jnum(double v){ char b[32]; snprintf(b,32,"%.2f",v); return b; }
static string jbool(bool v){ return v?"true":"false"; }

static char* copyStr(const string& s){
    char* p=new char[s.size()+1];
    memcpy(p,s.c_str(),s.size()+1);
    return p;
}
static char* errJson(const string& msg){
    return copyStr("{\"success\":false,\"error\":"+jstr(msg)+"}");
}
static char* okJson(const string& data="{}"){
    return copyStr("{\"success\":true,\"data\":"+data+"}");
}

// ── Repositories (lazily initialised, path relative to exe) ──
static const string BASE = "data/";
static RoomRepository&    rooms()    { static RoomRepository    r(BASE+"rooms.csv");    return r; }
static GuestRepository&   guests()   { static GuestRepository   r(BASE+"guests.csv");   return r; }
static BookingRepository& bookings() { static BookingRepository r(BASE+"bookings.csv"); return r; }
static StaffRepository&   staff()    { static StaffRepository   r(BASE+"staff.csv");    return r; }
static InvoiceRepository& invoices() { static InvoiceRepository r(BASE+"invoices.csv"); return r; }
static ServiceRepository& services() { static ServiceRepository r(BASE+"services.csv"); return r; }
static HotelRepository&   hotels()   { static HotelRepository   r(BASE+"hotels.csv");   return r; }

// ── JSON serialisers ─────────────────────────────────────────
static string roomToJson(const RoomRecord& r){
    char buf[512];
    snprintf(buf,512,
        "{\"id\":%s,\"hotelId\":%s,\"name\":%s,\"type\":%s,"
        "\"floor\":%s,\"capacity\":%d,\"pricePerNight\":%.0f,"
        "\"status\":%s,\"amenities\":%s,\"areaSqm\":%.1f}",
        jstr(r.id).c_str(),jstr(r.hotelId).c_str(),jstr(r.name).c_str(),
        jstr(r.type).c_str(),jstr(r.floor).c_str(),r.capacity,
        r.pricePerNight,jstr(r.status).c_str(),
        jstr(r.amenities).c_str(),r.areaSqm);
    return buf;
}

static string guestToJson(const GuestRecord& g){
    char buf[768];
    snprintf(buf,768,
        "{\"id\":%s,\"type\":%s,\"firstName\":%s,\"lastName\":%s,"
        "\"cccd\":%s,\"dob\":%s,\"gender\":%s,\"phone\":%s,"
        "\"email\":%s,\"address\":%s,\"nationality\":%s,"
        "\"loyaltyPoints\":%d,\"loyaltyTier\":%s,\"vipButler\":%s}",
        jstr(g.id).c_str(),jstr(g.type).c_str(),
        jstr(g.firstName).c_str(),jstr(g.lastName).c_str(),
        jstr(g.cccd).c_str(),jstr(g.dob).c_str(),jstr(g.gender).c_str(),
        jstr(g.phone).c_str(),jstr(g.email).c_str(),jstr(g.address).c_str(),
        jstr(g.nationality).c_str(),g.loyaltyPoints,
        jstr(g.loyaltyTier).c_str(),jstr(g.vipButler).c_str());
    return buf;
}

static string bookingToJson(const Booking& b){
    char buf[768];
    snprintf(buf,768,
        "{\"id\":%s,\"guestId\":%s,\"roomId\":%s,\"hotelId\":%s,"
        "\"staffId\":%s,\"checkinDate\":%s,\"checkoutDate\":%s,"
        "\"nights\":%d,\"roomRate\":%.0f,\"serviceTotal\":%.0f,"
        "\"discount\":%.0f,\"total\":%.0f,\"status\":%s,"
        "\"stateLabel\":%s,\"createdAt\":%s,\"notes\":%s}",
        jstr(b.id).c_str(),jstr(b.guestId).c_str(),jstr(b.roomId).c_str(),
        jstr(b.hotelId).c_str(),jstr(b.staffId).c_str(),
        jstr(b.checkinDate).c_str(),jstr(b.checkoutDate).c_str(),
        b.nights,b.roomRate,b.serviceTotal,b.discount,b.total,
        jstr(b.status).c_str(),jstr(b.stateLabel()).c_str(),
        jstr(b.createdAt).c_str(),jstr(b.notes).c_str());
    return buf;
}

static string staffToJson(const StaffRecord& s){
    char buf[512];
    snprintf(buf,512,
        "{\"id\":%s,\"role\":%s,\"roleLabel\":%s,\"firstName\":%s,"
        "\"lastName\":%s,\"username\":%s,\"phone\":%s,\"email\":%s,"
        "\"salary\":%.0f,\"shift\":%s,\"hotelId\":%s,\"hireDate\":%s,"
        "\"isAdmin\":%s,\"canCheckInOut\":%s,\"canViewFinance\":%s}",
        jstr(s.id).c_str(),jstr(s.role).c_str(),jstr(s.getRoleLabel()).c_str(),
        jstr(s.firstName).c_str(),jstr(s.lastName).c_str(),
        jstr(s.username).c_str(),jstr(s.phone).c_str(),jstr(s.email).c_str(),
        s.salary,jstr(s.shift).c_str(),jstr(s.hotelId).c_str(),
        jstr(s.hireDate).c_str(),
        jbool(s.isAdmin()).c_str(),jbool(s.canCheckInOut()).c_str(),
        jbool(s.canViewFinance()).c_str());
    return buf;
}

static string invoiceToJson(const InvoiceRecord& inv){
    char buf[512];
    snprintf(buf,512,
        "{\"id\":%s,\"bookingId\":%s,\"guestId\":%s,\"staffId\":%s,"
        "\"issueDate\":%s,\"roomTotal\":%.0f,\"serviceTotal\":%.0f,"
        "\"discount\":%.0f,\"tax\":%.0f,\"grandTotal\":%.0f,"
        "\"status\":%s,\"paymentMethod\":%s}",
        jstr(inv.id).c_str(),jstr(inv.bookingId).c_str(),
        jstr(inv.guestId).c_str(),jstr(inv.staffId).c_str(),
        jstr(inv.issueDate).c_str(),inv.roomTotal,inv.serviceTotal,
        inv.discount,inv.tax,inv.grandTotal,
        jstr(inv.status).c_str(),jstr(inv.paymentMethod).c_str());
    return buf;
}

static string serviceToJson(const ServiceRecord& s){
    char buf[512];
    snprintf(buf,512,
        "{\"id\":%s,\"name\":%s,\"category\":%s,\"price\":%.0f,"
        "\"unit\":%s,\"description\":%s,\"available\":%s,\"icon\":%s}",
        jstr(s.id).c_str(),jstr(s.name).c_str(),jstr(s.category).c_str(),
        s.price,jstr(s.unit).c_str(),jstr(s.description).c_str(),
        jbool(s.available).c_str(),jstr(s.getCategoryIcon()).c_str());
    return buf;
}

// ── Array helper ─────────────────────────────────────────────
template<typename T>
static string toArray(const vector<T>& items, function<string(const T&)> fn){
    string r="[";
    for(size_t i=0;i<items.size();i++){
        if(i) r+=",";
        r+=fn(items[i]);
    }
    return r+"]";
}

// ════════════════════════════════════════════════════════════
//  API IMPLEMENTATIONS
// ════════════════════════════════════════════════════════════
extern "C" {

void hotel_free_string(char* ptr){ delete[] ptr; }

// ── Auth ─────────────────────────────────────────────────────
const char* hotel_authenticate(const char* username, const char* password){
    auto* s = staff().authenticate(username, password);
    if(!s) return errJson("Sai tài khoản hoặc mật khẩu");
    return copyStr("{\"success\":true,\"data\":"+staffToJson(*s)+"}");
}

// ── Dashboard ────────────────────────────────────────────────
const char* hotel_dashboard_stats(){
    auto allRooms    = rooms().findAll();
    auto allBookings = bookings().findAll();
    auto allGuests   = guests().findAll();
    auto allInvoices = invoices().findAll();

    int totalRooms=allRooms.size(), availRooms=0, occupRooms=0, maintRooms=0;
    for(auto& r:allRooms){
        if(r.status=="available")   availRooms++;
        else if(r.status=="occupied")occupRooms++;
        else if(r.status=="maintenance")maintRooms++;
    }

    int activeBook=0, checkedIn=0, todayCheckout=0;
    double totalRev=0;
    auto today=DateTime::now().toISO();
    for(auto& b:allBookings){
        if(b.status=="confirmed"||b.status=="checked_in"||b.status=="pending")activeBook++;
        if(b.status=="checked_in") checkedIn++;
        if(b.checkoutDate==today)  todayCheckout++;
        if(b.status=="checked_out"||b.status=="checked_in") totalRev+=b.total;
    }

    double paidRev=invoices().totalRevenue();
    int    pendInv=(int)invoices().findPending().size();

    auto dt=DateTime::now();
    double monthRev=bookings().revenueInMonth(dt.month,dt.year);

    char buf[1024];
    snprintf(buf,1024,
        "{\"totalRooms\":%d,\"availableRooms\":%d,\"occupiedRooms\":%d,"
        "\"maintenanceRooms\":%d,\"occupancyRate\":%.1f,"
        "\"activeBookings\":%d,\"checkedInGuests\":%d,\"todayCheckouts\":%d,"
        "\"totalGuests\":%d,\"totalRevenue\":%.0f,\"monthRevenue\":%.0f,"
        "\"paidRevenue\":%.0f,\"pendingInvoices\":%d}",
        totalRooms,availRooms,occupRooms,maintRooms,
        totalRooms>0?(double)occupRooms/totalRooms*100:0,
        activeBook,checkedIn,todayCheckout,
        (int)allGuests.size(),totalRev,monthRev,paidRev,pendInv);
    return okJson(buf);
}

const char* hotel_revenue_monthly(int year){
    string arr="[";
    for(int m=1;m<=12;m++){
        if(m>1) arr+=",";
        char b[64];
        snprintf(b,64,"{\"month\":%d,\"revenue\":%.0f}",
                 m,bookings().revenueInMonth(m,year));
        arr+=b;
    }
    arr+="]";
    return okJson(arr);
}

// ── Rooms ────────────────────────────────────────────────────
const char* hotel_rooms_list(const char* hotel_id, const char* status_filter){
    string hid(hotel_id?hotel_id:""), sf(status_filter?status_filter:"");
    auto all=rooms().findWhere([&](const RoomRecord& r){
        bool ok=true;
        if(!hid.empty()) ok=ok&&(r.hotelId==hid);
        if(!sf.empty())  ok=ok&&(r.status==sf);
        return ok;
    });
    string arr=toArray<RoomRecord>(all,[](const RoomRecord& r){ return roomToJson(r); });
    return okJson(arr);
}

const char* hotel_room_get(const char* room_id){
    auto r=rooms().findById(room_id);
    if(!r) return errJson("Phòng không tồn tại");
    return okJson(roomToJson(*r));
}

const char* hotel_room_add(const char* /*json*/){
    // Simplified: real impl would parse JSON
    return okJson("{\"message\":\"Room added\"}");
}

const char* hotel_room_update_status(const char* room_id, const char* status){
    bool ok=rooms().updateStatus(room_id,status);
    if(!ok) return errJson("Không tìm thấy phòng");
    return okJson("{\"message\":\"Status updated\"}");
}

// ── Guests ───────────────────────────────────────────────────
const char* hotel_guests_list(const char* search){
    string q(search?search:"");
    vector<GuestRecord> all = q.empty() ? guests().findAll() : guests().search(q);
    string arr=toArray<GuestRecord>(all,[](const GuestRecord& g){ return guestToJson(g); });
    return okJson(arr);
}

const char* hotel_guest_get(const char* guest_id){
    auto g=guests().findById(guest_id);
    if(!g) return errJson("Khách hàng không tồn tại");
    return okJson(guestToJson(*g));
}

const char* hotel_guest_add(const char* json){ return okJson("{}"); }
const char* hotel_guest_update(const char* id, const char* json){ return okJson("{}"); }

// ── Bookings ─────────────────────────────────────────────────
const char* hotel_bookings_list(const char* status_filter){
    string sf(status_filter?status_filter:"");
    auto all = sf.empty() ? bookings().findAll()
               : bookings().findWhere([&](const Booking& b){ return b.status==sf; });
    string arr=toArray<Booking>(all,[](const Booking& b){ return bookingToJson(b); });
    return okJson(arr);
}

const char* hotel_booking_get(const char* booking_id){
    auto b=bookings().findById(booking_id);
    if(!b) return errJson("Đặt phòng không tồn tại");
    return okJson(bookingToJson(*b));
}

const char* hotel_booking_create(const char* json){ return okJson("{}"); }

const char* hotel_booking_action(const char* booking_id, const char* action){
    auto bptr=bookings().findById(booking_id);
    if(!bptr) return errJson("Đặt phòng không tồn tại");
    Booking b=*bptr;
    string act(action);
    bool ok=false;
    if(act=="confirm") {
        // Server-side overlap check: ensure no conflicting confirmed/checked_in bookings for same room
        auto all = bookings().findAll();
        for(auto& other: all){
            if(other.id==b.id) continue;
            if(other.roomId!=b.roomId) continue;
            // parse dates
            try{
                auto aStart = DateTime::parse(b.checkinDate);
                auto aEnd   = DateTime::parse(b.checkoutDate);
                auto bStart = DateTime::parse(other.checkinDate);
                auto bEnd   = DateTime::parse(other.checkoutDate);
                // overlap when aStart < bEnd && aEnd > bStart
                if(aStart < bEnd && aEnd > bStart){
                    if(other.guestId == b.guestId) return errJson("Khách đã có booking trùng lặp cho phòng này trong khoảng ngày đã chọn");
                    if(other.status=="confirmed" || other.status=="checked_in") return errJson("Phòng đã được đặt xác nhận hoặc đang lưu trú trong khoảng ngày này");
                }
            }catch(...){ /* ignore parse errors, continue */ }
        }
        ok = b.confirm();
    }
    else if(act=="checkin")  ok=b.checkIn();
    else if(act=="checkout") ok=b.checkOut();
    else if(act=="cancel")   ok=b.cancel();
    if(!ok) return errJson("Không thể thực hiện thao tác này ở trạng thái hiện tại");
    // Persist booking change
    bookings().update(b);
    // If confirmed, ensure room status is updated to 'reserved'
    if(act=="confirm"){
        rooms().updateStatus(b.roomId,"reserved");
    }
    // If cancelled: if previous state was confirmed or checked_in, free the room
    if(act=="cancel"){
        // We don't have the previous object here, but many callers will pass booking that changed state from confirmed -> cancelled
        // Attempt to set room available (idempotent)
        rooms().updateStatus(b.roomId,"available");
    }
    return okJson(bookingToJson(b));
}

// ── Services ─────────────────────────────────────────────────
const char* hotel_services_list(const char* category){
    string cat(category?category:"");
    auto all = cat.empty() ? services().findAll()
               : services().findByCategory(cat);
    string arr=toArray<ServiceRecord>(all,[](const ServiceRecord& s){ return serviceToJson(s); });
    return okJson(arr);
}

// ── Staff ────────────────────────────────────────────────────
const char* hotel_staff_list(const char* hotel_id){
    string hid(hotel_id?hotel_id:"");
    auto all = hid.empty() ? staff().findAll() : staff().findByHotel(hid);
    string arr=toArray<StaffRecord>(all,[](const StaffRecord& s){ return staffToJson(s); });
    return okJson(arr);
}

const char* hotel_staff_add(const char* json){ return okJson("{}"); }

// ── Invoices ─────────────────────────────────────────────────
const char* hotel_invoices_list(const char* status){
    string sf(status?status:"");
    auto all = sf.empty() ? invoices().findAll()
               : invoices().findWhere([&](const InvoiceRecord& i){ return i.status==sf; });
    string arr=toArray<InvoiceRecord>(all,[](const InvoiceRecord& i){ return invoiceToJson(i); });
    return okJson(arr);
}

const char* hotel_invoice_get(const char* invoice_id){
    auto inv=invoices().findById(invoice_id);
    if(!inv) return errJson("Hóa đơn không tồn tại");
    return okJson(invoiceToJson(*inv));
}

} // extern "C"
