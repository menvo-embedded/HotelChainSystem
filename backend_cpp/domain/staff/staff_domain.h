#pragma once
// ============================================================
//  staff_domain.h  —  Staff (abstract) · Manager · Receptionist
//                     Housekeeping · Accountant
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
//  STAFF HIERARCHY
// ══════════════════════════════════════════════════════════════
class Staff {
protected:
    string id_,role_,firstName_,lastName_,username_,password_;
    string dob_,gender_,phone_,email_;
    double salary_;
    string shift_,hotelId_,hireDate_;
public:
    Staff(){}
    Staff(string id,string role,string fn,string ln,string uname,string pass,
          string dob,string gender,string phone,string email,
          double salary,string shift,string hid,string hired)
        : id_(id),role_(role),firstName_(fn),lastName_(ln),username_(uname),
          password_(pass),dob_(dob),gender_(gender),phone_(phone),email_(email),
          salary_(salary),shift_(shift),hotelId_(hid),hireDate_(hired){}
    virtual ~Staff()=default;

    const string& getId()        const { return id_; }
    const string& getRole()      const { return role_; }
    const string& getFirstName() const { return firstName_; }
    const string& getLastName()  const { return lastName_; }
    string        getFullName()  const { return lastName_+" "+firstName_; }
    const string& getUsername()  const { return username_; }
    const string& getPassword()  const { return password_; }
    const string& getDob()       const { return dob_; }
    const string& getGender()    const { return gender_; }
    const string& getPhone()     const { return phone_; }
    const string& getEmail()     const { return email_; }
    double        getSalary()    const { return salary_; }
    const string& getShift()     const { return shift_; }
    const string& getHotelId()  const { return hotelId_; }
    const string& getHireDate() const { return hireDate_; }

    void setPhone(const string& v)    { phone_=v; }
    void setEmail(const string& v)    { email_=v; }
    void setSalary(double v)          { salary_=v; }
    void setPassword(const string& v) { password_=v; }

    // Polymorphic interface
    virtual string  getRoleLabel()       const = 0;
    virtual string  getRoleIcon()        const = 0;
    virtual string  getPermissions()     const = 0;
    virtual bool    canManageStaff()     const { return false; }
    virtual bool    canViewFinance()     const { return false; }
    virtual bool    canCheckInOut()      const { return false; }
    virtual bool    canManageRooms()     const { return false; }
    virtual bool    isAdmin()            const { return false; }

    virtual void display() const {
        cout << "  [" << getRoleIcon() << " " << getRoleLabel() << "] "
             << id_ << " - " << getFullName()
             << " | " << hotelId_ << " | " << shift_ << " shift"
             << " | " << formatMoney(salary_) << "/tháng\n";
    }
};

// ── Manager ──────────────────────────────────────────────────
class Manager : public Staff {
public:
    using Staff::Staff;
    string getRoleLabel()   const override { return "Quản lý"; }
    string getRoleIcon()    const override { return "👔"; }
    string getPermissions() const override {
        return "Toàn quyền: quản lý nhân viên, phòng, hóa đơn, báo cáo";
    }
    bool canManageStaff() const override { return true; }
    bool canViewFinance() const override { return true; }
    bool canCheckInOut()  const override { return true; }
    bool canManageRooms() const override { return true; }
    bool isAdmin()        const override { return true; }
};

// ── Receptionist ─────────────────────────────────────────────
class Receptionist : public Staff {
public:
    using Staff::Staff;
    string getRoleLabel()   const override { return "Lễ tân"; }
    string getRoleIcon()    const override { return "🎫"; }
    string getPermissions() const override {
        return "Check-in/out, đặt phòng, quản lý khách hàng";
    }
    bool canCheckInOut()  const override { return true; }
    bool canManageRooms() const override { return false; }
};

// ── Housekeeping ─────────────────────────────────────────────
class Housekeeping : public Staff {
public:
    using Staff::Staff;
    string getRoleLabel()   const override { return "Buồng phòng"; }
    string getRoleIcon()    const override { return "🛎"; }
    string getPermissions() const override {
        return "Cập nhật trạng thái phòng, báo cáo dọn dẹp";
    }
    bool canManageRooms() const override { return true; }
};

// ── Accountant ───────────────────────────────────────────────
class Accountant : public Staff {
public:
    using Staff::Staff;
    string getRoleLabel()   const override { return "Kế toán"; }
    string getRoleIcon()    const override { return "💰"; }
    string getPermissions() const override {
        return "Hóa đơn, thu chi, báo cáo tài chính";
    }
    bool canViewFinance() const override { return true; }
};

// ══════════════════════════════════════════════════════════════
//  STAFF RECORD (flat for CSV)
// ══════════════════════════════════════════════════════════════
struct StaffRecord {
    string id,role,firstName,lastName,username,password;
    string dob,gender,phone,email;
    double salary;
    string shift,hotelId,hireDate;

    string getFullName() const { return lastName+" "+firstName; }

    void display() const {
        cout << "  " << id << " | " << role << " | " << getFullName()
             << " | " << hotelId << " | " << shift << "\n";
    }

    bool authenticate(const string& u, const string& p) const {
        return username==u && password==p;
    }

    string getRoleLabel() const {
        if(role=="Manager")     return "Quản lý";
        if(role=="Receptionist") return "Lễ tân";
        if(role=="Housekeeping") return "Buồng phòng";
        if(role=="Accountant")   return "Kế toán";
        return role;
    }
    bool isAdmin() const { return role=="Manager"; }
    bool canCheckInOut() const { return role=="Manager"||role=="Receptionist"; }
    bool canViewFinance() const { return role=="Manager"||role=="Accountant"; }
};

// ══════════════════════════════════════════════════════════════
//  STAFF REPOSITORY
// ══════════════════════════════════════════════════════════════
class StaffRepository : public CsvRepository<StaffRecord> {
protected:
    StaffRecord fromCSV(const vector<string>& f) const override {
        StaffRecord s;
        if(f.size()<14) return s;
        s.id=f[0]; s.role=f[1]; s.firstName=f[2]; s.lastName=f[3];
        s.username=f[4]; s.password=f[5]; s.dob=f[6]; s.gender=f[7];
        s.phone=f[8]; s.email=f[9];
        try{s.salary=stod(f[10]);}catch(...){s.salary=0;}
        s.shift=f[11]; s.hotelId=f[12]; s.hireDate=f[13];
        return s;
    }
    string toCSV(const StaffRecord& s) const override {
        return s.id+","+s.role+","+s.firstName+","+s.lastName+","
              +s.username+","+s.password+","+s.dob+","+s.gender+","
              +s.phone+","+s.email+","+to_string((long long)s.salary)+","
              +s.shift+","+s.hotelId+","+s.hireDate;
    }
    string getId(const StaffRecord& s) const override { return s.id; }
public:
    StaffRepository(const string& path)
        : CsvRepository(path,"id,role,first_name,last_name,username,password,dob,gender,phone,email,salary,shift,hotel_id,hire_date"){}

    StaffRecord* authenticate(const string& uname, const string& pass){
        for(auto& s:items_) if(s.authenticate(uname,pass)) return &s;
        return nullptr;
    }
    vector<StaffRecord> findByHotel(const string& hid) const {
        return findWhere([&](const StaffRecord& s){ return s.hotelId==hid; });
    }
};
