#pragma once
#include <string>
#include <ctime>
#include <sstream>
#include <iomanip>
#include <stdexcept>

namespace HotelChain::Utils {

struct DateTime {
    int year, month, day, hour, minute, second;

    DateTime() {
        auto t = std::time(nullptr);
        auto* tm = std::localtime(&t);
        year = tm->tm_year + 1900; month = tm->tm_mon + 1; day = tm->tm_mday;
        hour = tm->tm_hour; minute = tm->tm_min; second = tm->tm_sec;
    }
    DateTime(int y, int mo, int d, int h=0, int mi=0, int s=0)
        : year(y), month(mo), day(d), hour(h), minute(mi), second(s) {}

    static DateTime now() { return DateTime(); }

    static DateTime parse(const std::string& s) {
        // Format: YYYY-MM-DD or YYYY-MM-DD HH:MM:SS
        DateTime dt;
        if (s.size() >= 10) {
            dt.year  = std::stoi(s.substr(0,4));
            dt.month = std::stoi(s.substr(5,2));
            dt.day   = std::stoi(s.substr(8,2));
        }
        if (s.size() >= 19) {
            dt.hour   = std::stoi(s.substr(11,2));
            dt.minute = std::stoi(s.substr(14,2));
            dt.second = std::stoi(s.substr(17,2));
        }
        return dt;
    }

    std::string toDateString() const {
        std::ostringstream oss;
        oss << std::setfill('0')
            << std::setw(4) << year << "-"
            << std::setw(2) << month << "-"
            << std::setw(2) << day;
        return oss.str();
    }

    std::string toString() const {
        std::ostringstream oss;
        oss << std::setfill('0')
            << std::setw(4) << year << "-"
            << std::setw(2) << month << "-"
            << std::setw(2) << day << " "
            << std::setw(2) << hour << ":"
            << std::setw(2) << minute << ":"
            << std::setw(2) << second;
        return oss.str();
    }

    std::string toDisplayString() const {
        std::ostringstream oss;
        oss << std::setfill('0')
            << std::setw(2) << day << "/"
            << std::setw(2) << month << "/"
            << std::setw(4) << year;
        return oss.str();
    }

    long toTimestamp() const {
        struct tm t{};
        t.tm_year = year - 1900; t.tm_mon = month - 1; t.tm_mday = day;
        t.tm_hour = hour; t.tm_min = minute; t.tm_sec = second;
        return (long)std::mktime(&t);
    }

    int daysBetween(const DateTime& other) const {
        long diff = other.toTimestamp() - toTimestamp();
        return (int)(diff / 86400);
    }

    bool operator<(const DateTime& o)  const { return toTimestamp() < o.toTimestamp(); }
    bool operator<=(const DateTime& o) const { return toTimestamp() <= o.toTimestamp(); }
    bool operator>(const DateTime& o)  const { return toTimestamp() > o.toTimestamp(); }
    bool operator==(const DateTime& o) const { return toTimestamp() == o.toTimestamp(); }

    bool isValid() const {
        if (month < 1 || month > 12 || day < 1 || day > 31) return false;
        if (year < 1900 || year > 2100) return false;
        return true;
    }

    std::string getQuarter() const {
        int q = (month - 1) / 3 + 1;
        return "Q" + std::to_string(q) + "/" + std::to_string(year);
    }
};

} // namespace HotelChain::Utils
