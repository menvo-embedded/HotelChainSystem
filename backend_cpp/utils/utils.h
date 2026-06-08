#pragma once
// ============================================================
//  utils.h  —  DateTime · Logger · Validator · FileHelper
//  LuxeStay Hotel Chain System — C++ Business Core
// ============================================================
#include <string>
#include <vector>
#include <sstream>
#include <fstream>
#include <iostream>
#include <iomanip>
#include <chrono>
#include <ctime>
#include <regex>
#include <algorithm>
#include <functional>
using namespace std;

// ── DateTime ─────────────────────────────────────────────────
struct DateTime {
    int day, month, year, hour, minute;
    DateTime() : day(1),month(1),year(2025),hour(0),minute(0){}
    DateTime(int d,int m,int y,int h=0,int mi=0):day(d),month(m),year(y),hour(h),minute(mi){}

    static DateTime now() {
        time_t t = time(nullptr);
        tm* lt = localtime(&t);
        return DateTime(lt->tm_mday, lt->tm_mon+1, lt->tm_year+1900,
                        lt->tm_hour, lt->tm_min);
    }

    static DateTime parse(const string& s) {
        // accepts "dd/mm/yyyy" or "yyyy-mm-dd"
        DateTime d;
        if (s.size()==10 && s[4]=='-')
            sscanf(s.c_str(),"%d-%d-%d",&d.year,&d.month,&d.day);
        else
            sscanf(s.c_str(),"%d/%d/%d",&d.day,&d.month,&d.year);
        return d;
    }

    string toISO()  const { char b[12]; sprintf(b,"%04d-%02d-%02d",year,month,day); return b; }
    string toDisplay() const { char b[12]; sprintf(b,"%02d/%02d/%04d",day,month,year); return b; }
    string toFull() const { char b[20]; sprintf(b,"%02d/%02d/%04d %02d:%02d",day,month,year,hour,minute); return b; }

    int toJulian() const {
        int a=(14-month)/12, y2=year+4800-a, m2=month+12*a-3;
        return day+((153*m2+2)/5)+365*y2+y2/4-y2/100+y2/400-32045;
    }
    int diffDays(const DateTime& o) const { return o.toJulian()-toJulian(); }
    bool operator<(const DateTime& o) const { return toJulian()<o.toJulian(); }
    bool operator<=(const DateTime& o) const { return toJulian()<=o.toJulian(); }

    static bool isLeap(int y){ return (y%4==0&&y%100!=0)||(y%400==0); }
    static bool valid(int d,int m,int y){
        if(m<1||m>12||d<1) return false;
        int mx[]={0,31,isLeap(y)?29:28,31,30,31,30,31,31,30,31,30,31};
        return d<=mx[m];
    }
    bool isValid() const { return valid(day,month,year); }
};

// ── Logger ────────────────────────────────────────────────────
class Logger {
    static string lvlStr(int l){ return l==0?"[INFO] ":l==1?"[WARN] ":"[ERROR]"; }
public:
    static void log(const string& msg, int level=0){
        auto dt = DateTime::now();
        cout << dt.toFull() << " " << lvlStr(level) << " " << msg << "\n";
    }
    static void info (const string& m){ log(m,0); }
    static void warn (const string& m){ log(m,1); }
    static void error(const string& m){ log(m,2); }
};

// ── Validator ─────────────────────────────────────────────────
class Validator {
public:
    static bool email(const string& s){
        return regex_match(s,regex(R"([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})"));
    }
    static bool phone(const string& s){
        return regex_match(s,regex(R"((\+?[0-9]{9,15}))"));
    }
    static bool notEmpty(const string& s){ return !s.empty() && s.find_first_not_of(" \t\n")<s.size(); }
    static bool positiveNum(double v){ return v>0; }
    static bool cccd(const string& s){
        return regex_match(s,regex(R"([0-9]{9,12}|PASSPORT-[A-Z]{2}-[A-Z0-9]+)"));
    }
    static string trim(const string& s){
        size_t a=s.find_first_not_of(" \t\r\n"), b=s.find_last_not_of(" \t\r\n");
        return (a==string::npos)?"":s.substr(a,b-a+1);
    }
};

// ── FileHelper ────────────────────────────────────────────────
class FileHelper {
public:
    static vector<vector<string>> readCSV(const string& path, bool skipHeader=true){
        vector<vector<string>> rows;
        ifstream f(path);
        if(!f.is_open()){ Logger::warn("Cannot open: "+path); return rows; }
        string line;
        if(skipHeader && getline(f,line)); // skip header
        while(getline(f,line)){
            if(line.empty()) continue;
            rows.push_back(parseCSVLine(line));
        }
        return rows;
    }

    static bool writeCSV(const string& path, const string& header,
                         const vector<string>& rows){
        ofstream f(path);
        if(!f.is_open()){ Logger::error("Cannot write: "+path); return false; }
        f << header << "\n";
        for(auto& r:rows) f << r << "\n";
        return true;
    }

    static bool appendCSV(const string& path, const string& row){
        ofstream f(path,ios::app);
        if(!f.is_open()) return false;
        f << row << "\n";
        return true;
    }

    static vector<string> parseCSVLine(const string& line){
        vector<string> fields;
        string cur;
        bool inQ=false;
        for(char c:line){
            if(c=='"')  { inQ=!inQ; }
            else if(c==','&&!inQ) { fields.push_back(Validator::trim(cur)); cur=""; }
            else cur+=c;
        }
        fields.push_back(Validator::trim(cur));
        return fields;
    }

    static string joinCSV(const vector<string>& v){
        string r;
        for(size_t i=0;i<v.size();i++){
            bool need=(v[i].find(',')!=string::npos);
            if(need) r+='"';
            r+=v[i];
            if(need) r+='"';
            if(i+1<v.size()) r+=',';
        }
        return r;
    }

    // Generate new sequential ID from existing rows
    static string nextID(const string& prefix, const vector<vector<string>>& rows){
        int mx=0;
        for(auto& r:rows){
            if(!r.empty()&&r[0].substr(0,prefix.size())==prefix){
                try{ mx=max(mx,stoi(r[0].substr(prefix.size()))); }catch(...){}
            }
        }
        char buf[16]; sprintf(buf,"%s%03d",prefix.c_str(),mx+1);
        return buf;
    }
};

// ── Money formatter ───────────────────────────────────────────
inline string formatMoney(double v){
    long long iv=(long long)v;
    string s=to_string(iv);
    for(int i=(int)s.size()-3;i>0;i-=3) s.insert(i,".");
    return s+" ₫";
}
inline string formatMoneyShort(double v){
    if(v>=1e9) { char b[24]; sprintf(b,"%.1f tỷ",v/1e9); return b; }
    if(v>=1e6) { char b[24]; sprintf(b,"%.1f tr",v/1e6); return b; }
    return formatMoney(v);
}
