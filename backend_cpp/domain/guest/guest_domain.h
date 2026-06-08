#pragma once
// ============================================================
//  guest_domain.h  —  Guest (abstract) · RegularGuest
//                     LoyaltyMember · VIPGuest
//  LuxeStay Hotel Chain System — C++ OOP Core
// ============================================================
#include "../../repository/repository.h"
#include "../../utils/utils.h"
#include <string>
#include <vector>
#include <memory>
#include <iostream>
using namespace std;

// ══════════════════════════════════════════════════════════════
//  GUEST HIERARCHY (Abstract Base)
// ══════════════════════════════════════════════════════════════
class Guest {
protected:
    string id_, type_, firstName_, lastName_, cccd_, dob_;
    string gender_, phone_, email_, address_, nationality_;
    string createdAt_;
public:
    Guest(){}
    Guest(string id,string type,string fn,string ln,string cccd,
          string dob,string gender,string phone,string email,
          string addr,string nation,string created)
        : id_(id),type_(type),firstName_(fn),lastName_(ln),cccd_(cccd),
          dob_(dob),gender_(gender),phone_(phone),email_(email),
          address_(addr),nationality_(nation),createdAt_(created){}
    virtual ~Guest()=default;

    // Getters
    const string& getId()          const { return id_; }
    const string& getType()        const { return type_; }
    const string& getFirstName()   const { return firstName_; }
    const string& getLastName()    const { return lastName_; }
    string        getFullName()    const { return lastName_+" "+firstName_; }
    const string& getCCCD()        const { return cccd_; }
    const string& getDob()         const { return dob_; }
    const string& getGender()      const { return gender_; }
    const string& getPhone()       const { return phone_; }
    const string& getEmail()       const { return email_; }
    const string& getAddress()     const { return address_; }
    const string& getNationality() const { return nationality_; }
    const string& getCreatedAt()   const { return createdAt_; }

    // Setters
    void setPhone(const string& v)  { phone_=v; }
    void setEmail(const string& v)  { email_=v; }
    void setAddress(const string& v){ address_=v; }

    // Pure virtual — must override in subclasses
    virtual string  getTypeLabel()      const = 0;
    virtual double  getDiscountRate()   const = 0;
    virtual string  getBenefits()       const = 0;
    virtual bool    hasButler()         const { return false; }
    virtual int     getLoyaltyPoints()  const { return 0; }
    virtual string  getLoyaltyTier()    const { return "Standard"; }
    virtual void    addPoints(int) {}

    virtual void display() const {
        cout << "  [" << getTypeLabel() << "] " << id_ << " - "
             << getFullName() << " | " << phone_
             << " | Tier: " << getLoyaltyTier()
             << " | Giảm: " << (int)(getDiscountRate()*100) << "%\n";
    }
};

// ── Regular Guest ─────────────────────────────────────────────
class RegularGuest : public Guest {
public:
    using Guest::Guest;
    string getTypeLabel()    const override { return "Regular"; }
    double getDiscountRate() const override { return 0.0; }
    string getBenefits()     const override { return "Tiêu chuẩn - không ưu đãi đặc biệt"; }
};

// ── Loyalty Member ────────────────────────────────────────────
class LoyaltyMember : public Guest {
    int    points_;
    string tier_;  // Silver | Gold | Platinum | Diamond
public:
    LoyaltyMember(string id,string type,string fn,string ln,string cccd,
                  string dob,string gender,string phone,string email,
                  string addr,string nation,string created,
                  int pts,string tier)
        : Guest(id,type,fn,ln,cccd,dob,gender,phone,email,addr,nation,created),
          points_(pts),tier_(tier){}
    LoyaltyMember(){}

    string getTypeLabel()    const override { return "Loyalty ("+tier_+")"; }
    int    getLoyaltyPoints()const override { return points_; }
    string getLoyaltyTier()  const override { return tier_; }
    void   addPoints(int p)  override { points_+=p; updateTier(); }

    double getDiscountRate() const override {
        if(tier_=="Diamond")  return 0.20;
        if(tier_=="Platinum") return 0.15;
        if(tier_=="Gold")     return 0.10;
        if(tier_=="Silver")   return 0.05;
        return 0.0;
    }
    string getBenefits() const override {
        if(tier_=="Diamond")  return "20% giảm, butler, upgrade ưu tiên, lounge riêng";
        if(tier_=="Platinum") return "15% giảm, upgrade phòng, breakfast miễn phí";
        if(tier_=="Gold")     return "10% giảm, late checkout, welcome amenity";
        return "5% giảm, điểm tích luỹ";
    }

private:
    void updateTier(){
        if(points_>=20000) tier_="Diamond";
        else if(points_>=10000) tier_="Platinum";
        else if(points_>=3000)  tier_="Gold";
        else if(points_>=500)   tier_="Silver";
        else tier_="Standard";
    }
};

// ── VIP Guest ─────────────────────────────────────────────────
class VIPGuest : public Guest {
    int    points_;
    string tier_;
    string butlerAssigned_;
public:
    VIPGuest(string id,string type,string fn,string ln,string cccd,
             string dob,string gender,string phone,string email,
             string addr,string nation,string created,
             int pts,string tier,string butler)
        : Guest(id,type,fn,ln,cccd,dob,gender,phone,email,addr,nation,created),
          points_(pts),tier_(tier),butlerAssigned_(butler){}
    VIPGuest(){}

    string getTypeLabel()    const override { return "VIP ⭐ ("+tier_+")"; }
    double getDiscountRate() const override { return tier_=="Diamond"?0.25:0.20; }
    string getBenefits()     const override {
        return "Giảm "+to_string((int)(getDiscountRate()*100))+"%"
               ", butler "+butlerAssigned_+", limousine, suite upgrade, spa complimentary";
    }
    bool   hasButler()       const override { return !butlerAssigned_.empty(); }
    int    getLoyaltyPoints()const override { return points_; }
    string getLoyaltyTier()  const override { return tier_; }
    void   addPoints(int p)  override { points_+=p; }
    const string& getButler()const { return butlerAssigned_; }
};

// ══════════════════════════════════════════════════════════════
//  GUEST RECORD (flat struct for CSV repository)
// ══════════════════════════════════════════════════════════════
struct GuestRecord {
    string id,type,firstName,lastName,cccd,dob,gender,phone,email,address,nationality;
    int    loyaltyPoints;
    string loyaltyTier,vipButler,createdAt;

    string getFullName() const { return lastName+" "+firstName; }

    void display() const {
        cout << "  " << id << " | " << getFullName()
             << " | " << type << " | " << phone
             << " | " << loyaltyTier << " (" << loyaltyPoints << " pts)\n";
    }

    // Factory method: create polymorphic Guest from record
    unique_ptr<Guest> toGuest() const {
        if(type=="VIP")
            return make_unique<VIPGuest>(id,type,firstName,lastName,cccd,dob,
                   gender,phone,email,address,nationality,createdAt,
                   loyaltyPoints,loyaltyTier,vipButler);
        if(type=="Loyalty")
            return make_unique<LoyaltyMember>(id,type,firstName,lastName,cccd,dob,
                   gender,phone,email,address,nationality,createdAt,
                   loyaltyPoints,loyaltyTier);
        return make_unique<RegularGuest>(id,type,firstName,lastName,cccd,dob,
               gender,phone,email,address,nationality,createdAt);
    }
};

// ══════════════════════════════════════════════════════════════
//  GUEST REPOSITORY
// ══════════════════════════════════════════════════════════════
class GuestRepository : public CsvRepository<GuestRecord> {
protected:
    GuestRecord fromCSV(const vector<string>& f) const override {
        GuestRecord g;
        if(f.size()<15) return g;
        g.id=f[0]; g.type=f[1]; g.firstName=f[2]; g.lastName=f[3];
        g.cccd=f[4]; g.dob=f[5]; g.gender=f[6]; g.phone=f[7];
        g.email=f[8]; g.address=f[9]; g.nationality=f[10];
        try{g.loyaltyPoints=stoi(f[11]);}catch(...){g.loyaltyPoints=0;}
        g.loyaltyTier=f[12]; g.vipButler=f[13]; g.createdAt=f[14];
        return g;
    }
    string toCSV(const GuestRecord& g) const override {
        return g.id+","+g.type+","+g.firstName+","+g.lastName+","
              +g.cccd+","+g.dob+","+g.gender+","+g.phone+","
              +g.email+",\""+g.address+"\","+g.nationality+","
              +to_string(g.loyaltyPoints)+","+g.loyaltyTier+","
              +g.vipButler+","+g.createdAt;
    }
    string getId(const GuestRecord& g) const override { return g.id; }
public:
    GuestRepository(const string& path)
        : CsvRepository(path,"id,type,first_name,last_name,cccd,dob,gender,phone,email,address,nationality,loyalty_points,loyalty_tier,vip_butler,created_at"){}

    vector<GuestRecord> search(const string& q) const {
        string lq=q;
        transform(lq.begin(),lq.end(),lq.begin(),::tolower);
        return findWhere([&](const GuestRecord& g){
            auto check=[&](const string& s){
                string ls=s; transform(ls.begin(),ls.end(),ls.begin(),::tolower);
                return ls.find(lq)!=string::npos;
            };
            return check(g.id)||check(g.firstName)||check(g.lastName)||
                   check(g.phone)||check(g.email)||check(g.cccd);
        });
    }

    bool addLoyaltyPoints(const string& id, int pts){
        for(auto& g:items_) if(g.id==id){ g.loyaltyPoints+=pts; return save(); }
        return false;
    }
};
