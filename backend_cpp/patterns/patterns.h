#pragma once
// ============================================================
//  patterns.h  —  Factory · Observer · Singleton · Strategy
//  LuxeStay Hotel Chain System — C++ Business Core
// ============================================================
#include <string>
#include <vector>
#include <functional>
#include <memory>
#include <unordered_map>
#include <iostream>
using namespace std;

// ── Observer Pattern ──────────────────────────────────────────
class IEventListener {
public:
    virtual ~IEventListener() = default;
    virtual void onEvent(const string& event, const string& data) = 0;
};

class EventBus {
    unordered_map<string, vector<IEventListener*>> listeners_;
    static EventBus* instance_;
    EventBus() = default;
public:
    static EventBus& get(){
        if(!instance_) instance_=new EventBus();
        return *instance_;
    }
    void subscribe(const string& event, IEventListener* listener){
        listeners_[event].push_back(listener);
    }
    void publish(const string& event, const string& data){
        for(auto* l : listeners_[event]) l->onEvent(event,data);
    }
};
EventBus* EventBus::instance_ = nullptr;

// ── Notification Listener (Observer impl) ─────────────────────
class NotificationService : public IEventListener {
    vector<pair<string,string>> log_;  // {event, data}
public:
    void onEvent(const string& event, const string& data) override {
        log_.push_back({event,data});
        cerr << "[NOTIF] " << event << ": " << data << "\n";
    }
    const vector<pair<string,string>>& getLog() const { return log_; }
};

// ── Strategy Pattern — Discount ───────────────────────────────
class IDiscountStrategy {
public:
    virtual ~IDiscountStrategy() = default;
    virtual double apply(double base, const string& tier) const = 0;
    virtual string name() const = 0;
};

class NoDiscount : public IDiscountStrategy {
public:
    double apply(double base, const string&) const override { return 0; }
    string name() const override { return "Không giảm"; }
};

class LoyaltyDiscount : public IDiscountStrategy {
public:
    double apply(double base, const string& tier) const override {
        if(tier=="Diamond") return base*0.20;
        if(tier=="Platinum") return base*0.15;
        if(tier=="Gold") return base*0.10;
        if(tier=="Silver") return base*0.05;
        return 0;
    }
    string name() const override { return "Loyalty member"; }
};

class SeasonalDiscount : public IDiscountStrategy {
    double pct_;
public:
    SeasonalDiscount(double pct) : pct_(pct) {}
    double apply(double base, const string&) const override { return base*pct_; }
    string name() const override { return "Seasonal"; }
};

class CorporateDiscount : public IDiscountStrategy {
public:
    double apply(double base, const string&) const override { return base*0.12; }
    string name() const override { return "Corporate"; }
};

// ── Factory Pattern — Room, Guest, Staff ──────────────────────
// Forward declarations satisfied in domain headers
// FactoryRegistry holds lambda creators
template<typename T>
class Factory {
    unordered_map<string, function<unique_ptr<T>()>> registry_;
public:
    void registerType(const string& key, function<unique_ptr<T>()> creator){
        registry_[key] = creator;
    }
    unique_ptr<T> create(const string& key){
        auto it = registry_.find(key);
        if(it==registry_.end()) return nullptr;
        return it->second();
    }
    vector<string> types() const {
        vector<string> v;
        for(auto& p:registry_) v.push_back(p.first);
        return v;
    }
};

// ── Singleton Pattern — Config ─────────────────────────────────
class AppConfig {
    unordered_map<string,string> cfg_;
    static AppConfig* inst_;
    AppConfig(){
        cfg_["app_name"]    = "LuxeStay Hotel Chain";
        cfg_["version"]     = "2.0.0";
        cfg_["currency"]    = "VND";
        cfg_["tax_rate"]    = "0.10";
        cfg_["data_path"]   = "data/";
        cfg_["log_level"]   = "info";
        cfg_["max_booking_days"] = "365";
        cfg_["late_checkout_fee"] = "350000";
        cfg_["early_checkin_fee"] = "300000";
    }
public:
    static AppConfig& get(){
        if(!inst_) inst_=new AppConfig();
        return *inst_;
    }
    string operator[](const string& k) const {
        auto it=cfg_.find(k);
        return it==cfg_.end()?"":it->second;
    }
    double getDouble(const string& k) const {
        try{ return stod((*this)[k]); }catch(...){ return 0; }
    }
    void set(const string& k, const string& v){ cfg_[k]=v; }
};
AppConfig* AppConfig::inst_ = nullptr;
