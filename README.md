# 🏨 LuxeStay — Hotel Chain Management System

> Hệ thống quản lý khách sạn toàn diện theo kiến trúc 3-tầng:  
> **C++ Business Core** ↔ **C# .NET API Gateway** ↔ **HTML/JS Frontend**

---

## 📐 Kiến trúc hệ thống

```
┌─────────────────────────────────────────────────────────────┐
│          TẦNG GIAO DIỆN — Presentation Layer                │
│         HTML5 · CSS3 · Vanilla JavaScript                   │
│  Dashboard │ Booking Portal │ Staff Portal │ Billing Portal  │
└──────────────────────┬──────────────────────────────────────┘
                       │ REST / HTTP + JSON
┌──────────────────────▼──────────────────────────────────────┐
│          TẦNG ỨNG DỤNG — Application Layer                  │
│              C# .NET 8 — API Gateway                        │
│  AuthController │ HotelController │ BookingCtrl │ ReportCtrl │
│        C# P/Invoke Bridge → gọi C++ native (.dll/.so)       │
└──────────────────────┬──────────────────────────────────────┘
                       │ Native call (P/Invoke)
┌──────────────────────▼──────────────────────────────────────┐
│          TẦNG NGHIỆP VỤ — Business Core                     │
│         C++ OOP · Design Patterns · File I/O                │
│  Hotel Domain │ Guest Domain │ Booking Engine │ Finance      │
│    Repository Layer (CSV/JSON) │ Factory · Observer · State  │
└─────────────────────────────────────────────────────────────┘
```

## 🗂️ Cấu trúc dự án

```
HotelChainSystem/
├── backend_cpp/                    ← C++ Business Core
│   ├── domain/
│   │   ├── hotel/hotel_domain.h    ← HotelChain, Hotel, Room hierarchy
│   │   ├── guest/guest_domain.h    ← Guest, LoyaltyMember, VIPGuest
│   │   ├── booking/booking_domain.h← Booking + State Pattern
│   │   ├── staff/staff_domain.h    ← Manager, Receptionist, ...
│   │   └── finance/finance_domain.h← Invoice, Service (IService)
│   ├── repository/repository.h     ← IRepository<T> template + CSV impl
│   ├── patterns/patterns.h         ← Factory, Observer, Singleton, Strategy
│   ├── utils/utils.h               ← DateTime, Logger, Validator, FileHelper
│   └── exports/
│       ├── hotel_api.h             ← C API header (for P/Invoke)
│       └── hotel_api.cpp           ← JSON serialization + all endpoints
│
├── api_csharp/                     ← C# .NET 8 API Gateway
│   ├── Controllers/HotelControllers.cs ← REST controllers
│   ├── DTOs/HotelDTOs.cs           ← Data transfer objects
│   ├── Services/HotelBridgeService.cs  ← P/Invoke bridge + JWT
│   ├── Middleware/ApiMiddleware.cs  ← Auth, Error, Logging
│   ├── Program.cs                  ← Entry point + DI setup
│   ├── appsettings.json            ← Configuration
│   └── LuxeStay.Api.csproj         ← Project file
│
├── frontend/                       ← HTML/CSS/JS SPA
│   ├── index.html                  ← Main shell
│   ├── css/
│   │   ├── main.css                ← Design tokens, layout, sidebar
│   │   ├── components.css          ← Cards, tables, buttons, modals
│   │   └── animations.css          ← Transitions, micro-interactions
│   └── js/
│       ├── data.js                 ← In-browser data store (mirrors CSV)
│       ├── app.js                  ← Auth, router, toast, modal, theme
│       └── pages/
│           ├── dashboard.js        ← KPI cards + canvas charts
│           ├── rooms.js            ← Grid/list view + CRUD
│           ├── guests.js           ← VIP/Loyalty/Regular + points
│           ├── booking.js          ← State machine + check-in/out flow
│           ├── services.js         ← Service catalogue management
│           ├── invoices.js         ← Invoice list + payment flow
│           ├── staff.js            ← Staff cards + role management
│           └── reports.js          ← Revenue charts + analytics
│
├── data/                           ← CSV data files
│   ├── hotels.csv
│   ├── rooms.csv
│   ├── guests.csv
│   ├── staff.csv
│   ├── bookings.csv
│   ├── services.csv
│   └── invoices.csv
│
├── CMakeLists.txt                  ← C++ build (cmake)
├── Makefile                        ← One-command build all
└── README.md
```

---

## 🏛️ OOP Design — C++ Class Hierarchy

### Hotel Domain
```
HotelChain (Singleton)
  └── Hotel (abstract)
        ├── StandardHotel  — 3★, amenities cơ bản
        ├── BoutiqueHotel  — 4★ boutique, phong cách độc đáo
        └── LuxuryHotel    — 5★ full service
              └── Room (abstract)
                    ├── StandardRoom
                    ├── DeluxeRoom
                    └── SuiteRoom
```

### Guest Domain
```
Guest (abstract) — id, name, CCCD, getInfo()
  ├── RegularGuest    — Khách thông thường
  ├── LoyaltyMember   — Điểm tích luỹ, hạng Silver/Gold/Platinum
  └── VIPGuest        — Diamond, butler riêng, ưu đãi tối đa
```

### Staff Domain
```
Staff (abstract) — id, role, salary, shift
  ├── Manager       — Toàn quyền, branch manager
  ├── Receptionist  — Check-in/out, booking
  ├── Housekeeping  — Trạng thái phòng
  └── Accountant    — Tài chính, báo cáo
```

### Booking — State Pattern
```
Booking
  └── IBookingState
        ├── PendingState    → confirm() / cancel()
        ├── ConfirmedState  → checkIn() / cancel()
        ├── CheckedInState  → checkOut()
        ├── CheckedOutState (terminal)
        └── CancelledState  (terminal)
```

### Service — Interface + Polymorphism
```
IService (interface)
  ├── RoomService       🛎
  ├── SpaService        💆
  ├── RestaurantService 🍽
  ├── TransportService  🚗
  └── ReceptionService  📋
```

### Design Patterns Used
| Pattern   | Where | Purpose |
|-----------|-------|---------|
| **Singleton** | HotelChain, AppConfig | Single chain instance |
| **Factory** | createRoom(), Guest factory | Polymorphic object creation |
| **Observer** | EventBus | booking.confirmed, checkout events |
| **Strategy** | IDiscountStrategy | Loyalty/Seasonal/Corporate discount |
| **State** | Booking states | FSM for booking lifecycle |
| **Repository** | IRepository\<T\> | Generic CSV data access |

---

## 🚀 Cách chạy

### Yêu cầu
- **C++**: GCC 11+ hoặc Clang 13+ hoặc MSVC 2022 + CMake 3.18+
- **C#**: .NET 8 SDK
- **Frontend**: Trình duyệt hiện đại (Chrome/Edge/Firefox)

### Option 1 — Chạy Frontend trực tiếp (nhanh nhất)
```bash
cd frontend
# Dùng Python HTTP server
python3 -m http.server 5500
# Hoặc VS Code Live Server → Open with Live Server
# Mở http://localhost:5500
```

### Option 2 — Build đầy đủ (C++ + C# + Frontend)
```bash
# Clone và build tất cả
make all

# Chạy hệ thống
make run
# → http://localhost:5000
# → http://localhost:5000/swagger (API docs)
```

### Option 3 — Build từng tầng
```bash
# Chỉ C++ shared library
make cpp

# Chỉ C# API
make csharp

# Chỉ frontend
make frontend
```

---

## 🔑 Tài khoản demo

| Username | Password | Vai trò | Quyền hạn |
|----------|----------|---------|-----------|
| `admin` | `admin123` | Quản lý | Toàn quyền |
| `mai.nv` | `pass456` | Lễ tân | Booking, check-in/out, khách hàng |
| `binh.tv` | `pass789` | Buồng phòng | Cập nhật trạng thái phòng |
| `hoa.lt` | `pass321` | Kế toán | Hóa đơn, báo cáo tài chính |

---

## 🛠️ API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/auth/login` | Đăng nhập |
| `GET`  | `/api/rooms` | Danh sách phòng |
| `PATCH`| `/api/rooms/{id}/status` | Đổi trạng thái phòng |
| `GET`  | `/api/guests?q=search` | Tìm kiếm khách hàng |
| `GET`  | `/api/bookings?status=confirmed` | Lọc booking |
| `POST` | `/api/bookings` | Tạo đặt phòng mới |
| `POST` | `/api/bookings/{id}/action` | confirm/checkin/checkout/cancel |
| `GET`  | `/api/invoices` | Danh sách hóa đơn |
| `PATCH`| `/api/invoices/{id}/pay` | Xác nhận thanh toán |
| `GET`  | `/api/reports/dashboard` | Thống kê tổng quan |
| `GET`  | `/api/reports/revenue/monthly?year=2025` | Doanh thu theo tháng |

Full API docs: **http://localhost:5000/swagger**

---

## ✨ Tính năng chính

- **Dashboard** — KPI cards, biểu đồ doanh thu, công suất phòng, hoạt động thời gian thực
- **Đặt phòng** — State machine FSM, check-in/check-out flow, tính tiền tự động
- **Quản lý phòng** — Grid/List view, lọc đa điều kiện, đổi trạng thái phòng
- **Khách hàng** — Phân loại VIP/Loyalty/Regular, hệ thống điểm tích luỹ
- **Dịch vụ** — Catalogue đa danh mục: Spa, Restaurant, Transport, Butler...
- **Hóa đơn** — Tự động tính thuế VAT 10%, đa phương thức thanh toán
- **Nhân viên** — Phân quyền theo role, quản lý ca làm việc
- **Báo cáo** — Biểu đồ canvas, thống kê theo tháng/quý/năm, phân tích theo chi nhánh
- **Dark/Light mode** — Toggle theme toàn hệ thống
- **Responsive** — Tương thích mobile/tablet/desktop

---

## 📋 Công nghệ sử dụng

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Business Core | **C++17** | OOP, Design Patterns, File I/O |
| API Gateway | **C# .NET 8** | REST API, P/Invoke bridge, JWT auth |
| Frontend | **HTML5/CSS3/Vanilla JS** | SPA, Canvas charts, Dark/Light theme |
| Data | **CSV files** | Lightweight, portable storage |
| Build | **CMake + Make + dotnet CLI** | Cross-platform build |

---

*LuxeStay Hotel Management System — Built with C++ · C# · HTML/JS*
