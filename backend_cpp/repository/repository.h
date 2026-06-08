#pragma once
// ============================================================
//  repository.h  — IRepository<T> template + CSV/SQLite impl
//  LuxeStay Hotel Chain System — C++ Business Core
// ============================================================
#include "../utils/utils.h"
#include <vector>
#include <memory>
#include <string>
#include <functional>
#include <algorithm>
using namespace std;

// ── Generic Repository Interface ─────────────────────────────
template<typename T>
class IRepository {
public:
    virtual ~IRepository() = default;
    virtual bool        add   (const T& item)                = 0;
    virtual bool        update(const T& item)                = 0;
    virtual bool        remove(const string& id)             = 0;
    virtual shared_ptr<T> findById(const string& id)   const = 0;
    virtual vector<T>   findAll()                      const = 0;
    virtual vector<T>   findWhere(function<bool(const T&)> predicate) const = 0;
    virtual bool        save()                               = 0;
    virtual bool        load()                               = 0;
    virtual int         count()                        const = 0;
};

// ── In-Memory CSV Repository (generic base) ───────────────────
template<typename T>
class CsvRepository : public IRepository<T> {
protected:
    vector<T>   items_;
    string      filePath_;
    string      csvHeader_;

    virtual T        fromCSV(const vector<string>& fields) const = 0;
    virtual string   toCSV  (const T& item)                const = 0;
    virtual string   getId  (const T& item)                const = 0;

public:
    explicit CsvRepository(const string& path, const string& header)
        : filePath_(path), csvHeader_(header) { load(); }

    bool add(const T& item) override {
        items_.push_back(item);
        return save();
    }

    bool update(const T& item) override {
        for(auto& x : items_)
            if(getId(x)==getId(item)) { x=item; return save(); }
        return false;
    }

    bool remove(const string& id) override {
        auto it = remove_if(items_.begin(),items_.end(),
                            [&](const T& x){ return getId(x)==id; });
        if(it==items_.end()) return false;
        items_.erase(it,items_.end());
        return save();
    }

    shared_ptr<T> findById(const string& id) const override {
        for(const auto& x:items_)
            if(getId(x)==id) return make_shared<T>(x);
        return nullptr;
    }

    vector<T> findAll() const override { return items_; }

    vector<T> findWhere(function<bool(const T&)> pred) const override {
        vector<T> res;
        for(const auto& x:items_) if(pred(x)) res.push_back(x);
        return res;
    }

    int count() const override { return (int)items_.size(); }

    bool save() override {
        vector<string> rows;
        for(const auto& x:items_) rows.push_back(toCSV(x));
        return FileHelper::writeCSV(filePath_,csvHeader_,rows);
    }

    bool load() override {
        items_.clear();
        auto rows = FileHelper::readCSV(filePath_);
        for(auto& r:rows){
            try{ items_.push_back(fromCSV(r)); }
            catch(...){ Logger::warn("Skip bad row in "+filePath_); }
        }
        Logger::info("Loaded "+to_string(items_.size())+" records from "+filePath_);
        return true;
    }

    // Convenience: next ID
    string nextId(const string& prefix) const {
        int mx=0;
        for(const auto& x:items_){
            const string& id=getId(x);
            if(id.size()>prefix.size()&&id.substr(0,prefix.size())==prefix){
                try{ mx=max(mx,stoi(id.substr(prefix.size()))); }catch(...){}
            }
        }
        char buf[16]; sprintf(buf,"%s%03d",prefix.c_str(),mx+1);
        return buf;
    }
};
