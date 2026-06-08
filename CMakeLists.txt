cmake_minimum_required(VERSION 3.18)
project(HotelChainSystem VERSION 2.0.0 LANGUAGES CXX)

# ── Compiler settings ─────────────────────────────────────────
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

# Build type
if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()

# Compiler flags
if(MSVC)
  add_compile_options(/W4 /WX- /O2 /utf-8)
else()
  add_compile_options(-Wall -Wextra -Wpedantic -O2 -fPIC)
endif()

message(STATUS "Build type: ${CMAKE_BUILD_TYPE}")
message(STATUS "Compiler:   ${CMAKE_CXX_COMPILER_ID} ${CMAKE_CXX_COMPILER_VERSION}")

# ── Source files ──────────────────────────────────────────────
set(DOMAIN_HEADERS
    backend_cpp/utils/utils.h
    backend_cpp/patterns/patterns.h
    backend_cpp/repository/repository.h
    backend_cpp/domain/hotel/hotel_domain.h
    backend_cpp/domain/guest/guest_domain.h
    backend_cpp/domain/booking/booking_domain.h
    backend_cpp/domain/staff/staff_domain.h
    backend_cpp/domain/finance/finance_domain.h
)

set(EXPORT_SOURCES
    backend_cpp/exports/hotel_api.cpp
)

# ── Shared Library (for C# P/Invoke) ─────────────────────────
add_library(hotel_core SHARED ${EXPORT_SOURCES} ${DOMAIN_HEADERS})
target_include_directories(hotel_core PUBLIC
    ${CMAKE_SOURCE_DIR}/backend_cpp
)
set_target_properties(hotel_core PROPERTIES
    OUTPUT_NAME   "hotel_core"
    VERSION       ${PROJECT_VERSION}
    SOVERSION     2
    POSITION_INDEPENDENT_CODE ON
)
# Export C symbols
if(WIN32)
    set_target_properties(hotel_core PROPERTIES WINDOWS_EXPORT_ALL_SYMBOLS ON)
endif()

# ── CLI Executable (standalone demo) ─────────────────────────
add_executable(hotel_cli backend_cpp/exports/hotel_api.cpp)
target_include_directories(hotel_cli PRIVATE ${CMAKE_SOURCE_DIR}/backend_cpp)
target_compile_definitions(hotel_cli PRIVATE HOTEL_CLI_MAIN)

# ── Create data directory in build ───────────────────────────
file(MAKE_DIRECTORY ${CMAKE_BINARY_DIR}/data)

# ── Copy data files to build dir ─────────────────────────────
file(GLOB CSV_DATA "${CMAKE_SOURCE_DIR}/data/*.csv")
foreach(CSV ${CSV_DATA})
    get_filename_component(FNAME ${CSV} NAME)
    configure_file(${CSV} ${CMAKE_BINARY_DIR}/data/${FNAME} COPYONLY)
endforeach()

# ── Install ──────────────────────────────────────────────────
install(TARGETS hotel_core
    LIBRARY  DESTINATION lib
    RUNTIME  DESTINATION bin
    ARCHIVE  DESTINATION lib
)
install(TARGETS hotel_cli RUNTIME DESTINATION bin)
install(DIRECTORY data/ DESTINATION share/luxestay/data)

# ── Summary ──────────────────────────────────────────────────
message(STATUS "")
message(STATUS "=== LuxeStay Hotel System Build ===")
message(STATUS "  Shared lib : hotel_core (for C# P/Invoke)")
message(STATUS "  CLI tool   : hotel_cli")
message(STATUS "  Data path  : ${CMAKE_BINARY_DIR}/data/")
message(STATUS "")
message(STATUS "  Build with:")
message(STATUS "    mkdir build && cd build")
message(STATUS "    cmake .. -DCMAKE_BUILD_TYPE=Release")
message(STATUS "    cmake --build . --parallel")
message(STATUS "===================================")
