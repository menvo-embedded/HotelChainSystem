#pragma once
#include <string>
#include <fstream>
#include <iostream>
#include <mutex>
#include <sstream>
#include "DateTime.h"

namespace HotelChain::Utils {

enum class LogLevel { DEBUG, INFO, WARNING, ERROR, CRITICAL };

class Logger {
public:
    static Logger& getInstance() {
        static Logger instance;
        return instance;
    }
    Logger(const Logger&) = delete;
    Logger& operator=(const Logger&) = delete;

    void setLogFile(const std::string& path) {
        std::lock_guard<std::mutex> lock(mtx_);
        if (logFile_.is_open()) logFile_.close();
        logFile_.open(path, std::ios::app);
    }

    void log(LogLevel level, const std::string& msg, const std::string& module = "SYSTEM") {
        std::lock_guard<std::mutex> lock(mtx_);
        std::string entry = formatEntry(level, msg, module);
        std::cout << entry;
        if (logFile_.is_open()) logFile_ << entry;
    }

    void debug(const std::string& m, const std::string& mod="") { log(LogLevel::DEBUG, m, mod); }
    void info (const std::string& m, const std::string& mod="") { log(LogLevel::INFO,  m, mod); }
    void warn (const std::string& m, const std::string& mod="") { log(LogLevel::WARNING,m, mod); }
    void error(const std::string& m, const std::string& mod="") { log(LogLevel::ERROR,  m, mod); }

private:
    Logger() = default;
    std::ofstream logFile_;
    std::mutex    mtx_;

    std::string levelStr(LogLevel l) const {
        switch(l) {
            case LogLevel::DEBUG:    return "\033[36m[DEBUG]   \033[0m";
            case LogLevel::INFO:     return "\033[32m[INFO]    \033[0m";
            case LogLevel::WARNING:  return "\033[33m[WARN]    \033[0m";
            case LogLevel::ERROR:    return "\033[31m[ERROR]   \033[0m";
            case LogLevel::CRITICAL: return "\033[35m[CRITICAL]\033[0m";
            default: return "[UNKNOWN] ";
        }
    }
    std::string formatEntry(LogLevel l, const std::string& msg, const std::string& mod) const {
        auto now = DateTime::now();
        std::ostringstream oss;
        oss << now.toString() << " " << levelStr(l);
        if (!mod.empty()) oss << " [" << mod << "]";
        oss << " " << msg << "\n";
        return oss.str();
    }
};

#define LOG_INFO(msg)  HotelChain::Utils::Logger::getInstance().info(msg,  __func__)
#define LOG_WARN(msg)  HotelChain::Utils::Logger::getInstance().warn(msg,  __func__)
#define LOG_ERROR(msg) HotelChain::Utils::Logger::getInstance().error(msg, __func__)
#define LOG_DEBUG(msg) HotelChain::Utils::Logger::getInstance().debug(msg, __func__)

} // namespace HotelChain::Utils
