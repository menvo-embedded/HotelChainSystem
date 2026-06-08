#pragma once
// ============================================================
//  hotel_domain.h  —  HotelChain · Hotel (abstract) · Room (abstract)
//  StandardHotel · BoutiqueHotel · LuxuryHotel
//  StandardRoom  · DeluxeRoom   · SuiteRoom
//  LuxeStay Hotel Chain System — C++ OOP Core
// ============================================================
#include "../repository/repository.h"
#include "../utils/utils.h"
#include <string>
#include <vector>
#include <memory>
#include <iostream>
using namespace std;

// ══════════════════════════════════════════════════════════════
//  ROOM HIERARCHY
// ══════════════════════════════════════════════════════════════
struct RoomAmenity {
    string name;
    bool included;
};

class Room {
protected:
    string id_, hotelId_, name_, type_, floor_;
    int    capacity_;
    double pricePerNight_;
    string status_;   // available | occupied | maintenance | reserved
    string amenities_;
    double areaSqm_;
public:
    Room(){}
    Room(string id,string hid,string name,string type,string floor,
         int cap,double price,string status,string amen,double area)
        : id_(id),hotelId_(hid),name_(name),type_(type),floor_(floor),
          capacity_(cap),pricePerNight_(price),status_(status),
          amenities_(amen),areaSqm_(area){}
    virtual ~Room()=default;

    // Getters
    const string& getId()        const { return id_; }
    const string& getHotelId()   const { return hotelId_; }
    const string& getName()      const { return name_; }
    const string& getType()      const { return type_; }
    const string& getFloor()     const { return floor_; }
    int           getCapacity()  const { return capacity_; }
    double        getPrice()     const { return pricePerNight_; }
    const string& getStatus()    const { return status_; }
    const string& getAmenities() const { return amenities_; }
    double        getArea()      const { return areaSqm_; }
    bool          isAvailable()  const { return status_=="available"; }

    // Setters
    void setStatus(const string& s)    { status_=s; }
    void setPrice(double p)            { pricePerNight_=p; }
    void setName(const string& n)      { name_=n; }

    // Polymorphic
    virtual string getTypeLabel()      const = 0;
    virtual string getDescription()    const = 0;
    virtual double calculateStayTotal(int nights) const {
        return pricePerNight_ * nights;
    }
    virtual void   display()           const {
        cout << "  [" << getTypeLabel() << "] " << id_ << " - " << name_
             << " | " << formatMoney(pricePerNight_) << "/đêm"
             << " | " << status_ << " | " << areaSqm_ << "m²\n";
    }
};

// Standard Room ───────────────────────────────────────────────
class StandardRoom : public Room {
public:
    using Room::Room;
    string getTypeLabel()   const override { return "Standard"; }
    string getDescription() const override {
        return "Phòng tiêu chuẩn thoải mái với đầy đủ tiện nghi cơ bản";
    }
};

// Deluxe Room ─────────────────────────────────────────────────
class DeluxeRoom : public Room {
    string viewType_;
    bool   hasBathtub_;
public:
    DeluxeRoom(string id,string hid,string name,string type,string floor,
               int cap,double price,string status,string amen,double area,
               string view="",bool tub=false)
        : Room(id,hid,name,type,floor,cap,price,status,amen,area),
          viewType_(view),hasBathtub_(tub){}
    DeluxeRoom(){}
    string getTypeLabel()   const override { return "Deluxe"; }
    string getDescription() const override {
        return "Phòng cao cấp với view đẹp và trang thiết bị sang trọng";
    }
    double calculateStayTotal(int nights) const override {
        return pricePerNight_ * nights * 1.0; // base
    }
};

// Suite Room ──────────────────────────────────────────────────
class SuiteRoom : public Room {
    bool hasLounge_, hasKitchen_, hasButler_;
public:
    SuiteRoom(string id,string hid,string name,string type,string floor,
              int cap,double price,string status,string amen,double area,
              bool lounge=true,bool kitchen=false,bool butler=false)
        : Room(id,hid,name,type,floor,cap,price,status,amen,area),
          hasLounge_(lounge),hasKitchen_(kitchen),hasButler_(butler){}
    SuiteRoom(){}
    string getTypeLabel()   const override { return "Suite"; }
    string getDescription() const override {
        return "Suite cao cấp với phòng khách riêng biệt và dịch vụ đặc biệt";
    }
    double calculateStayTotal(int nights) const override {
        return pricePerNight_ * nights; // can add butler fee etc
    }
    bool hasButler() const { return hasButler_; }
};

// Room Factory ─────────────────────────────────────────────────
inline unique_ptr<Room> createRoom(const vector<string>& f){
    // f: id,hotel_id,name,type,floor,capacity,price,status,amenities,area
    if(f.size()<10) return nullptr;
    string id=f[0],hid=f[1],name=f[2],type=f[3],floor=f[4];
    int cap=0; try{cap=stoi(f[5]);}catch(...){}
    double price=0; try{price=stod(f[6]);}catch(...){}
    string status=f[7],amen=f[8];
    double area=0; try{area=stod(f[9]);}catch(...){}

    if(type=="Suite")
        return make_unique<SuiteRoom>(id,hid,name,type,floor,cap,price,status,amen,area,true,false,false);
    if(type=="Deluxe")
        return make_unique<DeluxeRoom>(id,hid,name,type,floor,cap,price,status,amen,area);
    return make_unique<StandardRoom>(id,hid,name,type,floor,cap,price,status,amen,area);
}

// ── Room as plain struct for repository ──────────────────────
struct RoomRecord {
    string id,hotelId,name,type,floor;
    int    capacity;
    double pricePerNight;
    string status,amenities;
    double areaSqm;

    void display() const {
        cout << "  " << id << " | " << name << " | " << type
             << " | " << formatMoney(pricePerNight) << "/đêm"
             << " | " << status << "\n";
    }
};

// ══════════════════════════════════════════════════════════════
//  HOTEL HIERARCHY
// ══════════════════════════════════════════════════════════════
struct HotelRecord {
    string id,name,type,address,phone,email;
    int    rating,branchCount;
    vector<RoomRecord> rooms;

    void display() const {
        cout << "  [" << type << " " << rating << "★] " << id
             << " - " << name << "\n"
             << "    " << address << " | " << phone << "\n";
    }
};

class Hotel {
protected:
    HotelRecord info_;
public:
    Hotel(){}
    explicit Hotel(const HotelRecord& r): info_(r){}
    virtual ~Hotel()=default;

    const HotelRecord& getInfo() const { return info_; }
    const string& getId()    const { return info_.id; }
    const string& getName()  const { return info_.name; }
    int           getRating()const { return info_.rating; }

    virtual string getStarLabel()   const = 0;
    virtual string getServiceLevel()const = 0;
    virtual double getPriceMultiplier() const = 0;

    void addRoom(const RoomRecord& r){ info_.rooms.push_back(r); }
    const vector<RoomRecord>& getRooms() const { return info_.rooms; }
    int availableRooms() const {
        int c=0; for(auto& r:info_.rooms) if(r.status=="available") c++;
        return c;
    }

    virtual void display() const {
        cout << getStarLabel() << " " << info_.name
             << " (" << info_.id << ")\n"
             << "  Service: " << getServiceLevel() << "\n"
             << "  Address: " << info_.address << "\n"
             << "  Rooms: " << info_.rooms.size()
             << " (available: " << availableRooms() << ")\n";
    }
};

class StandardHotel : public Hotel {
public:
    using Hotel::Hotel;
    string getStarLabel()    const override { return "★★★"; }
    string getServiceLevel() const override { return "Tiện nghi cơ bản, phục vụ tốt"; }
    double getPriceMultiplier() const override { return 1.0; }
};

class BoutiqueHotel : public Hotel {
public:
    using Hotel::Hotel;
    string getStarLabel()    const override { return "★★★★ Boutique"; }
    string getServiceLevel() const override { return "Phong cách độc đáo, cá nhân hoá cao"; }
    double getPriceMultiplier() const override { return 1.3; }
};

class LuxuryHotel : public Hotel {
public:
    using Hotel::Hotel;
    string getStarLabel()    const override { return "★★★★★"; }
    string getServiceLevel() const override { return "5 sao toàn diện, butler service, full amenity"; }
    double getPriceMultiplier() const override { return 1.8; }
};

// ── HotelChain ────────────────────────────────────────────────
class HotelChain {
    string name_;
    vector<unique_ptr<Hotel>> branches_;
    static HotelChain* inst_;
    HotelChain(const string& n): name_(n){}
public:
    static HotelChain& get(const string& name="LuxeStay"){
        if(!inst_) inst_=new HotelChain(name);
        return *inst_;
    }
    const string& getName() const { return name_; }
    void addBranch(unique_ptr<Hotel> h){ branches_.push_back(move(h)); }
    int  branchCount() const { return (int)branches_.size(); }
    const vector<unique_ptr<Hotel>>& getBranches() const { return branches_; }
    Hotel* findBranch(const string& id){
        for(auto& b:branches_) if(b->getId()==id) return b.get();
        return nullptr;
    }
    int totalRooms() const {
        int n=0; for(auto& b:branches_) n+=b->getRooms().size(); return n;
    }
    int totalAvailable() const {
        int n=0; for(auto& b:branches_) n+=b->availableRooms(); return n;
    }
    void display() const {
        cout << "=== " << name_ << " Hotel Chain ===\n";
        cout << "Branches: " << branches_.size() << "\n";
        for(auto& b:branches_) b->display();
    }
};
HotelChain* HotelChain::inst_=nullptr;

// ══════════════════════════════════════════════════════════════
//  ROOM REPOSITORY
// ══════════════════════════════════════════════════════════════
class RoomRepository : public CsvRepository<RoomRecord> {
protected:
    RoomRecord fromCSV(const vector<string>& f) const override {
        RoomRecord r;
        if(f.size()<10) return r;
        r.id=f[0]; r.hotelId=f[1]; r.name=f[2]; r.type=f[3]; r.floor=f[4];
        try{r.capacity=stoi(f[5]);}catch(...){r.capacity=2;}
        try{r.pricePerNight=stod(f[6]);}catch(...){r.pricePerNight=0;}
        r.status=f[7]; r.amenities=f[8];
        try{r.areaSqm=stod(f[9]);}catch(...){r.areaSqm=0;}
        return r;
    }
    string toCSV(const RoomRecord& r) const override {
        return r.id+","+r.hotelId+","+r.name+","+r.type+","+r.floor+","
              +to_string(r.capacity)+","+to_string((int)r.pricePerNight)+","
              +r.status+",\""+r.amenities+"\","+to_string((int)r.areaSqm);
    }
    string getId(const RoomRecord& r) const override { return r.id; }
public:
    RoomRepository(const string& path)
        : CsvRepository(path,"id,hotel_id,name,type,floor,capacity,price_per_night,status,amenities,area_m2"){}

    vector<RoomRecord> findByHotel(const string& hotelId) const {
        return findWhere([&](const RoomRecord& r){ return r.hotelId==hotelId; });
    }
    vector<RoomRecord> findAvailable(const string& hotelId="") const {
        return findWhere([&](const RoomRecord& r){
            return r.status=="available" && (hotelId.empty()||r.hotelId==hotelId);
        });
    }
    bool updateStatus(const string& id, const string& status){
        for(auto& r:items_) if(r.id==id){ r.status=status; return save(); }
        return false;
    }
};

// Hotel Repository ─────────────────────────────────────────────
class HotelRepository : public CsvRepository<HotelRecord> {
protected:
    HotelRecord fromCSV(const vector<string>& f) const override {
        HotelRecord h;
        if(f.size()<8) return h;
        h.id=f[0]; h.name=f[1]; h.type=f[2];
        try{h.rating=stoi(f[3]);}catch(...){h.rating=3;}
        h.address=f[4]; h.phone=f[5]; h.email=f[6];
        try{h.branchCount=stoi(f[7]);}catch(...){h.branchCount=1;}
        return h;
    }
    string toCSV(const HotelRecord& h) const override {
        return h.id+","+h.name+","+h.type+","+to_string(h.rating)+","
              +"\""+h.address+"\","+h.phone+","+h.email+","+to_string(h.branchCount);
    }
    string getId(const HotelRecord& h) const override { return h.id; }
public:
    HotelRepository(const string& path)
        : CsvRepository(path,"id,name,type,rating,address,phone,email,branch_count"){}
};
