#pragma once
// ============================================================
//  finance_service_domain.h — Invoice(abstract) · Service(IService)
//  RoomService · SpaService · RestaurantService · TransportService
//  LuxeStay Hotel Chain System — C++ OOP Core
// ============================================================
#include "../../repository/repository.h"
#include "../../utils/utils.h"
#include "../../patterns/patterns.h"
#include <string>
#include <vector>
#include <memory>
#include <numeric>
#include <iostream>
using namespace std;

// ══════════════════════════════════════════════════════════════
//  SERVICE DOMAIN  — IService interface + polymorphism
// ══════════════════════════════════════════════════════════════
class IService {
public:
    virtual ~IService()=default;
    virtual string getId()          const = 0;
    virtual string getName()        const = 0;
    virtual string getCategory()    const = 0;
    virtual double getPrice()       const = 0;
    virtual string getUnit()        const = 0;
    virtual string getDescription() const = 0;
    virtual bool   isAvailable()    const = 0;
    virtual string getCategoryIcon()const = 0;
};

class BaseService : public IService {
protected:
    string id_,name_,category_,unit_,description_;
    double price_;
    bool   available_;
public:
    BaseService(){}
    BaseService(string id,string name,string cat,double price,string unit,
                string desc,bool avail)
        : id_(id),name_(name),category_(cat),unit_(unit),description_(desc),
          price_(price),available_(avail){}
    string getId()          const override { return id_; }
    string getName()        const override { return name_; }
    string getCategory()    const override { return category_; }
    double getPrice()       const override { return price_; }
    string getUnit()        const override { return unit_; }
    string getDescription() const override { return description_; }
    bool   isAvailable()    const override { return available_; }
    void   setPrice(double p){ price_=p; }
    void   setAvailable(bool v){ available_=v; }
    void   setName(const string& v){ name_=v; }
};

class RoomService     : public BaseService {
public: using BaseService::BaseService;
    string getCategoryIcon() const override { return "🛎"; }
};
class SpaService      : public BaseService {
public: using BaseService::BaseService;
    string getCategoryIcon() const override { return "💆"; }
};
class RestaurantService: public BaseService {
public: using BaseService::BaseService;
    string getCategoryIcon() const override { return "🍽"; }
};
class TransportService: public BaseService {
public: using BaseService::BaseService;
    string getCategoryIcon() const override { return "🚗"; }
};
class ReceptionService: public BaseService {
public: using BaseService::BaseService;
    string getCategoryIcon() const override { return "📋"; }
};

// ── Service Record (CSV) ──────────────────────────────────────
struct ServiceRecord {
    string id,name,category,unit,description;
    double price;
    bool   available;

    void display() const {
        cout << "  " << id << " | " << name << " [" << category << "]"
             << " | " << formatMoney(price) << "/" << unit << "\n";
    }
    string getCategoryIcon() const {
        if(category=="Spa")        return "💆";
        if(category=="Restaurant") return "🍽";
        if(category=="Transport")  return "🚗";
        if(category=="RoomService")return "🛎";
        return "📋";
    }
};

// Service Repository ──────────────────────────────────────────
class ServiceRepository : public CsvRepository<ServiceRecord> {
protected:
    ServiceRecord fromCSV(const vector<string>& f) const override {
        ServiceRecord s;
        if(f.size()<7) return s;
        s.id=f[0]; s.name=f[1]; s.category=f[2];
        try{s.price=stod(f[3]);}catch(...){s.price=0;}
        s.unit=f[4]; s.description=f[5];
        s.available=(f[6]=="true"||f[6]=="1");
        return s;
    }
    string toCSV(const ServiceRecord& s) const override {
        return s.id+",\""+s.name+"\","+s.category+","+to_string((long long)s.price)+","
              +s.unit+",\""+s.description+"\","+(s.available?"true":"false");
    }
    string getId(const ServiceRecord& s) const override { return s.id; }
public:
    ServiceRepository(const string& path)
        : CsvRepository(path,"id,name,category,price,unit,description,available"){}

    vector<ServiceRecord> findByCategory(const string& cat) const {
        return findWhere([&](const ServiceRecord& s){ return s.category==cat; });
    }
};

// ══════════════════════════════════════════════════════════════
//  FINANCE DOMAIN  — Invoice (abstract)
// ══════════════════════════════════════════════════════════════
class Invoice {
protected:
    string id_,bookingId_,guestId_,staffId_;
    string issueDate_,dueDate_;
    double roomTotal_,serviceTotal_,discount_,tax_,grandTotal_;
    string status_,paymentMethod_;
public:
    Invoice(){}
    Invoice(string id,string bid,string gid,string sid,
            string issued,string due,
            double room,double svc,double disc,double tax,double grand,
            string stat,string pmeth)
        : id_(id),bookingId_(bid),guestId_(gid),staffId_(sid),
          issueDate_(issued),dueDate_(due),
          roomTotal_(room),serviceTotal_(svc),discount_(disc),tax_(tax),
          grandTotal_(grand),status_(stat),paymentMethod_(pmeth){}
    virtual ~Invoice()=default;

    const string& getId()           const { return id_; }
    const string& getBookingId()    const { return bookingId_; }
    const string& getGuestId()      const { return guestId_; }
    const string& getStaffId()      const { return staffId_; }
    const string& getIssueDate()    const { return issueDate_; }
    double        getRoomTotal()    const { return roomTotal_; }
    double        getServiceTotal() const { return serviceTotal_; }
    double        getDiscount()     const { return discount_; }
    double        getTax()          const { return tax_; }
    double        getGrandTotal()   const { return grandTotal_; }
    const string& getStatus()       const { return status_; }
    const string& getPaymentMethod()const { return paymentMethod_; }

    void   setStatus(const string& s)       { status_=s; }
    void   setPaymentMethod(const string& p){ paymentMethod_=p; }

    virtual double calculate() const {
        return roomTotal_ + serviceTotal_ - discount_ + tax_;
    }
    virtual void print() const {
        cout << "═══════════════════════════════════════\n"
             << "  HÓA ĐƠN: " << id_ << "\n"
             << "  Đặt phòng: " << bookingId_ << " | KH: " << guestId_ << "\n"
             << "  Ngày xuất: " << issueDate_ << "\n"
             << "───────────────────────────────────────\n"
             << "  Tiền phòng:   " << formatMoney(roomTotal_) << "\n"
             << "  Tiền dịch vụ: " << formatMoney(serviceTotal_) << "\n"
             << "  Giảm giá:    -" << formatMoney(discount_) << "\n"
             << "  Thuế VAT 10%: " << formatMoney(tax_) << "\n"
             << "═══════════════════════════════════════\n"
             << "  TỔNG CỘNG:   " << formatMoney(grandTotal_) << "\n"
             << "  TT: " << status_ << " | " << paymentMethod_ << "\n"
             << "═══════════════════════════════════════\n";
    }
    virtual string getType() const { return "Standard"; }
};

// ── Invoice Record (flat CSV) ──────────────────────────────────
struct InvoiceRecord {
    string id,bookingId,guestId,staffId,issueDate,dueDate;
    double roomTotal,serviceTotal,discount,tax,grandTotal;
    string status,paymentMethod;

    void display() const {
        cout << "  " << id << " | " << bookingId << " | " << guestId
             << " | " << formatMoney(grandTotal)
             << " | " << status << " | " << paymentMethod << "\n";
    }
};

// Invoice Repository ───────────────────────────────────────────
class InvoiceRepository : public CsvRepository<InvoiceRecord> {
protected:
    InvoiceRecord fromCSV(const vector<string>& f) const override {
        InvoiceRecord inv;
        if(f.size()<13) return inv;
        inv.id=f[0]; inv.bookingId=f[1]; inv.guestId=f[2]; inv.staffId=f[3];
        inv.issueDate=f[4]; inv.dueDate=f[5];
        try{inv.roomTotal=stod(f[6]);}catch(...){inv.roomTotal=0;}
        try{inv.serviceTotal=stod(f[7]);}catch(...){inv.serviceTotal=0;}
        try{inv.discount=stod(f[8]);}catch(...){inv.discount=0;}
        try{inv.tax=stod(f[9]);}catch(...){inv.tax=0;}
        try{inv.grandTotal=stod(f[10]);}catch(...){inv.grandTotal=0;}
        inv.status=f[11]; inv.paymentMethod=f[12];
        return inv;
    }
    string toCSV(const InvoiceRecord& inv) const override {
        return inv.id+","+inv.bookingId+","+inv.guestId+","+inv.staffId+","
              +inv.issueDate+","+inv.dueDate+","
              +to_string((long long)inv.roomTotal)+","
              +to_string((long long)inv.serviceTotal)+","
              +to_string((long long)inv.discount)+","
              +to_string((long long)inv.tax)+","
              +to_string((long long)inv.grandTotal)+","
              +inv.status+","+inv.paymentMethod;
    }
    string getId(const InvoiceRecord& inv) const override { return inv.id; }
public:
    InvoiceRepository(const string& path)
        : CsvRepository(path,"id,booking_id,guest_id,staff_id,issue_date,due_date,room_total,service_total,discount,tax,grand_total,status,payment_method"){}

    double totalRevenue() const {
        double s=0;
        for(auto& inv:items_) if(inv.status=="paid") s+=inv.grandTotal;
        return s;
    }
    double revenueInMonth(int month, int year) const {
        double s=0;
        for(auto& inv:items_){
            if(inv.status!="paid") continue;
            DateTime d=DateTime::parse(inv.issueDate);
            if(d.month==month&&d.year==year) s+=inv.grandTotal;
        }
        return s;
    }
    vector<InvoiceRecord> findPending() const {
        return findWhere([](const InvoiceRecord& i){ return i.status=="pending"; });
    }
};
