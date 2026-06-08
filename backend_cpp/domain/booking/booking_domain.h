#pragma once
// ============================================================
//  booking_domain.h  —  Booking + State Pattern
//  States: Pending → Confirmed → CheckedIn → CheckedOut | Cancelled
//  LuxeStay Hotel Chain System — C++ OOP Core
// ============================================================
#include "../../repository/repository.h"
#include "../../utils/utils.h"
#include "../../patterns/patterns.h"
#include <string>
#include <vector>
#include <memory>
#include <iostream>
using namespace std;

// ══════════════════════════════════════════════════════════════
//  BOOKING STATE PATTERN
// ══════════════════════════════════════════════════════════════
class Booking;  // forward

class IBookingState {
public:
    virtual ~IBookingState()=default;
    virtual string  stateName()                const = 0;
    virtual string  stateLabel()               const = 0;
    virtual bool    confirm  (Booking&)              = 0;
    virtual bool    checkIn  (Booking&)              = 0;
    virtual bool    checkOut (Booking&)              = 0;
    virtual bool    cancel   (Booking&)              = 0;
    virtual bool    canModify()                const = 0;
};

// Concrete States ─────────────────────────────────────────────
struct Booking; // full def below

class PendingState : public IBookingState {
public:
    string stateName()  const override { return "pending"; }
    string stateLabel() const override { return "⏳ Chờ xác nhận"; }
    bool confirm (Booking& b) override;
    bool checkIn (Booking& b) override { return false; }
    bool checkOut(Booking& b) override { return false; }
    bool cancel  (Booking& b) override;
    bool canModify() const override { return true; }
};

class ConfirmedState : public IBookingState {
public:
    string stateName()  const override { return "confirmed"; }
    string stateLabel() const override { return "✅ Đã xác nhận"; }
    bool confirm (Booking& b) override { return false; }
    bool checkIn (Booking& b) override;
    bool checkOut(Booking& b) override { return false; }
    bool cancel  (Booking& b) override;
    bool canModify() const override { return true; }
};

class CheckedInState : public IBookingState {
public:
    string stateName()  const override { return "checked_in"; }
    string stateLabel() const override { return "🏨 Đang lưu trú"; }
    bool confirm (Booking& b) override { return false; }
    bool checkIn (Booking& b) override { return false; }
    bool checkOut(Booking& b) override;
    bool cancel  (Booking& b) override { return false; } // cannot cancel while staying
    bool canModify() const override { return false; }
};

class CheckedOutState : public IBookingState {
public:
    string stateName()  const override { return "checked_out"; }
    string stateLabel() const override { return "🏁 Đã trả phòng"; }
    bool confirm (Booking& b) override { return false; }
    bool checkIn (Booking& b) override { return false; }
    bool checkOut(Booking& b) override { return false; }
    bool cancel  (Booking& b) override { return false; }
    bool canModify() const override { return false; }
};

class CancelledState : public IBookingState {
public:
    string stateName()  const override { return "cancelled"; }
    string stateLabel() const override { return "❌ Đã huỷ"; }
    bool confirm (Booking& b) override { return false; }
    bool checkIn (Booking& b) override { return false; }
    bool checkOut(Booking& b) override { return false; }
    bool cancel  (Booking& b) override { return false; }
    bool canModify() const override { return false; }
};

// ══════════════════════════════════════════════════════════════
//  BOOKING
// ══════════════════════════════════════════════════════════════
struct Booking {
    string id,guestId,roomId,hotelId,staffId;
    string checkinDate,checkoutDate;
    int    nights;
    double roomRate,serviceTotal,discount,total;
    string status,createdAt,notes;
    unique_ptr<IBookingState> state_;

    // ── Constructors ─────────────────────────────────────────
    Booking(){}
    Booking(string id_,string gid,string rid,string hid,string sid,
            string ci,string co,int n,double rr,double st,double disc,
            double tot,string stat,string created,string notes_)
        : id(id_),guestId(gid),roomId(rid),hotelId(hid),staffId(sid),
          checkinDate(ci),checkoutDate(co),nights(n),
          roomRate(rr),serviceTotal(st),discount(disc),total(tot),
          status(stat),createdAt(created),notes(notes_)
    { setState(stat); }

    Booking(const Booking& o)
        : id(o.id),guestId(o.guestId),roomId(o.roomId),hotelId(o.hotelId),
          staffId(o.staffId),checkinDate(o.checkinDate),checkoutDate(o.checkoutDate),
          nights(o.nights),roomRate(o.roomRate),serviceTotal(o.serviceTotal),
          discount(o.discount),total(o.total),status(o.status),
          createdAt(o.createdAt),notes(o.notes)
    { setState(o.status); }

    Booking& operator=(const Booking& o){
        if(this==&o) return *this;
        id=o.id; guestId=o.guestId; roomId=o.roomId; hotelId=o.hotelId;
        staffId=o.staffId; checkinDate=o.checkinDate; checkoutDate=o.checkoutDate;
        nights=o.nights; roomRate=o.roomRate; serviceTotal=o.serviceTotal;
        discount=o.discount; total=o.total; status=o.status;
        createdAt=o.createdAt; notes=o.notes;
        setState(o.status); return *this;
    }

    void setState(const string& s){
        if(s=="confirmed")    state_=make_unique<ConfirmedState>();
        else if(s=="checked_in")  state_=make_unique<CheckedInState>();
        else if(s=="checked_out") state_=make_unique<CheckedOutState>();
        else if(s=="cancelled")   state_=make_unique<CancelledState>();
        else                       state_=make_unique<PendingState>();
        status=state_->stateName();
    }

    bool confirm()  { return state_?state_->confirm(*this):false; }
    bool checkIn()  { return state_?state_->checkIn(*this):false; }
    bool checkOut() { return state_?state_->checkOut(*this):false; }
    bool cancel()   { return state_?state_->cancel(*this):false; }

    string stateLabel() const { return state_?state_->stateLabel():status; }
    bool   canModify()  const { return state_?state_->canModify():false; }

    double calcTotal() const {
        return roomRate*nights + serviceTotal - discount;
    }

    void display() const {
        cout << "  " << id << " | " << guestId << " | " << roomId
             << " | " << checkinDate << " → " << checkoutDate
             << " (" << nights << "đêm)"
             << " | " << stateLabel()
             << " | " << formatMoney(total) << "\n";
    }
};

// ── State transitions ─────────────────────────────────────────
inline bool PendingState::confirm(Booking& b){
    b.setState("confirmed");
    EventBus::get().publish("booking.confirmed",b.id);
    return true;
}
inline bool PendingState::cancel(Booking& b){
    b.setState("cancelled");
    EventBus::get().publish("booking.cancelled",b.id);
    return true;
}
inline bool ConfirmedState::checkIn(Booking& b){
    b.setState("checked_in");
    EventBus::get().publish("booking.checkin",b.id);
    return true;
}
inline bool ConfirmedState::cancel(Booking& b){
    b.setState("cancelled");
    EventBus::get().publish("booking.cancelled",b.id);
    return true;
}
inline bool CheckedInState::checkOut(Booking& b){
    b.setState("checked_out");
    EventBus::get().publish("booking.checkout",b.id);
    return true;
}

// ══════════════════════════════════════════════════════════════
//  BOOKING REPOSITORY
// ══════════════════════════════════════════════════════════════
class BookingRepository : public CsvRepository<Booking> {
protected:
    Booking fromCSV(const vector<string>& f) const override {
        if(f.size()<15) return Booking();
        int nights=0;
        try{nights=stoi(f[7]);}catch(...){}
        double rr=0,st=0,disc=0,tot=0;
        try{rr=stod(f[8]);}catch(...){}
        try{st=stod(f[9]);}catch(...){}
        try{disc=stod(f[10]);}catch(...){}
        try{tot=stod(f[11]);}catch(...){}
        return Booking(f[0],f[1],f[2],f[3],f[4],f[5],f[6],nights,
                       rr,st,disc,tot,f[12],f[13],f.size()>14?f[14]:"");
    }
    string toCSV(const Booking& b) const override {
        return b.id+","+b.guestId+","+b.roomId+","+b.hotelId+","+b.staffId+","
              +b.checkinDate+","+b.checkoutDate+","+to_string(b.nights)+","
              +to_string((long long)b.roomRate)+","+to_string((long long)b.serviceTotal)+","
              +to_string((long long)b.discount)+","+to_string((long long)b.total)+","
              +b.status+","+b.createdAt+",\""+b.notes+"\"";
    }
    string getId(const Booking& b) const override { return b.id; }
public:
    BookingRepository(const string& path)
        : CsvRepository(path,"id,guest_id,room_id,hotel_id,staff_id,checkin_date,checkout_date,nights,room_rate,service_total,discount,total,status,created_at,notes"){}

    vector<Booking> findByGuest(const string& gid) const {
        return findWhere([&](const Booking& b){ return b.guestId==gid; });
    }
    vector<Booking> findByHotel(const string& hid) const {
        return findWhere([&](const Booking& b){ return b.hotelId==hid; });
    }
    vector<Booking> findActive() const {
        return findWhere([](const Booking& b){
            return b.status=="confirmed"||b.status=="checked_in"||b.status=="pending";
        });
    }
    double totalRevenue() const {
        double s=0;
        for(auto& b:items_)
            if(b.status=="checked_out"||b.status=="checked_in") s+=b.total;
        return s;
    }
    double revenueInMonth(int month, int year) const {
        double s=0;
        for(auto& b:items_){
            if(b.status!="checked_out"&&b.status!="checked_in") continue;
            DateTime d=DateTime::parse(b.checkinDate);
            if(d.month==month&&d.year==year) s+=b.total;
        }
        return s;
    }
};
