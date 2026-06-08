# LuxeStay Frontend - AI Context README

Muc dich file nay: tom tat dung va du code trong thu muc `frontend` de dua cho AI khac doc nhanh, khong bo sot luong chay, data model, role, nghiep vu va cac diem de nham.

## Pham Vi Da Doc

Thu muc duoc phan tich chinh:

`D:\HotelChainSystem_v3\HotelChainSystem\frontend`

Workspace hien co them ban copy:

`D:\HotelChainSystem_v3\HotelChainSystem_v3\HotelChainSystem\frontend`

Hai ban gan nhu trung nhau. Diem khac chinh: `user.html` o ban chinh moi hon va dai hon, nen README nay mo ta ban chinh.

## Ket Luan Nhanh

Frontend la ung dung HTML/CSS/JavaScript thuan, khong co `package.json`, khong co bundler, khong co framework nhu React/Vue, khong goi API that trong runtime hien tai.

Runtime chinh dung `index.html` cho Staff/Admin Portal va `user.html` cho Customer Portal. Ca hai cung load `js/data.js`, tao global `DB`, luu du lieu demo vao `localStorage`.

`luxestay-charts.html` la trang tai lieu/so do Mermaid doc lap, co mo ta kien truc du kien Frontend -> C# API -> C++ Core, nhung khong phai luong runtime hien tai.

`js/shared-store.js` va `js/permission.js` co ve la phien ban/phu tro moi hon, nhung hien khong duoc load trong `index.html` hoac `user.html`, nen khong tac dong den app dang chay.

## Cach Chay

Co the mo truc tiep:

- `frontend/index.html`: Staff/Admin Portal.
- `frontend/user.html`: Customer Booking Portal.
- `frontend/luxestay-charts.html`: trang so do he thong.

Ung dung phu thuoc CDN:

- Google Fonts.
- Font Awesome.
- Mermaid CDN trong `luxestay-charts.html`.
- Anh phong trong `user.html` lay tu Unsplash.

Khong co build step. Khong co test frontend.

## File Map

```text
frontend/
  index.html                 Staff/Admin SPA chinh.
  user.html                  Customer Portal dat phong online.
  luxestay-charts.html       Tai lieu so do Mermaid, doc lap.
  css/
    main.css                 Design tokens, layout, sidebar, topbar, login, responsive.
    components.css           Cards, table, button, badge, modal, form, toast, room card.
    animations.css           Page enter, fade, slide, pop, spinner, stagger.
  js/
    data.js                  Data store active: seed data + localStorage + CRUD + analytics.
    app.js                   Auth, router, App state, toast, modal, confirm, theme, sidebar.
    notifications.js         Notification center localStorage + UI panel + override openNotifications.
    permission.js            RBAC config nhung hien khong duoc load.
    shared-store.js          Store v2/cross-tab nhung hien khong duoc load.
    pages/
      dashboard.js           KPI, charts canvas, recent bookings, VIP guests.
      rooms.js               Quan ly phong, form phong, sinh ma phong, doi trang thai, bulk price.
      booking.js             Quan ly booking, state machine, tao booking, check-in/out, invoice checkout.
      guests.js              Quan ly khach, loyalty, profile, cong diem, xoa khach.
      services.js            Quan ly dich vu, Boss-only UI.
      invoices.js            Hoa don, service invoice, mark paid, print placeholder.
      staff.js               Quan ly nhan vien, role/hotel filters, CRUD staff.
      reports.js             Bao cao doanh thu, charts canvas, table thong ke.
```

## Runtime Chinh Cua `index.html`

`index.html` la SPA mot trang cho nhan vien.

HTML co cac vung:

- `#login-screen`: man hinh dang nhap.
- `#main-app`: app sau khi dang nhap.
- `#sidebar`: menu dieu huong.
- `#page-area`: noi render tung page bang JS.
- `#modal-overlay`: modal dung chung.
- `#confirm-overlay`: confirm dialog dung chung.
- `#toast-container`: toast dung chung.
- `<template id="add-room-template">`: template form them/sua phong cho `rooms.js`.

Thu tu script rat quan trong:

```html
js/data.js
js/app.js
js/notifications.js
js/pages/dashboard.js
js/pages/rooms.js
js/pages/guests.js
js/pages/booking.js
js/pages/services.js
js/pages/invoices.js
js/pages/staff.js
js/pages/reports.js
```

`permission.js` va `shared-store.js` khong duoc load trong `index.html`.

## Global Objects Va Helpers

### `DB` trong `js/data.js`

`DB` la object global active, gom seed data, CRUD, auth, analytics.

Collections active:

- `DB.hotels`: 3 khach san.
- `DB.rooms`: 11 phong seed.
- `DB.guests`: 6 khach seed.
- `DB.staff`: 7 tai khoan seed, gom Boss.
- `DB.bookings`: 7 booking seed.
- `DB.services`: 13 dich vu seed.
- `DB.invoices`: 3 hoa don seed.

LocalStorage keys active:

- `luxestay_hotels`
- `luxestay_rooms`
- `luxestay_guests`
- `luxestay_staff`
- `luxestay_bookings`
- `luxestay_services`
- `luxestay_invoices`

Reset demo data:

```js
DB.resetToSeed()
```

### `App` trong `js/app.js`

`App` la state global cua Staff/Admin Portal:

- `currentUser`
- `currentPage`
- `isDark`
- `sidebarCollapsed`
- `pages` khong dung nhieu, page registry thuc te la `Pages`.

### `Pages`

`Pages` la registry global:

```js
Pages['dashboard'] = function(container) {}
Pages['rooms'] = function(container) {}
...
```

Router `navigate(page)` trong `app.js` tim `Pages[page]` va render vao `#page-area`.

### UI helpers trong `app.js`

- `fmt.money`, `fmt.moneyShort`, `fmt.date`, `fmt.dateTime`, `fmt.number`, `fmt.pct`.
- `badge(status)`, `tierBadge(tier)`, `roleBadge(role)`.
- `toast(type, title, message, duration)`.
- `openModal(title, bodyHTML, footerHTML, size)`.
- `confirm_(title, message, onOk, danger)`.
- `toggleSidebar()`, `toggleTheme()`, `toggleFullscreen()`.
- `normalizeText()` nam trong `data.js`, dung cho search khong dau.

## Tai Khoan Demo

Seed staff trong `data.js`:

| Role | Username | Password | Hotel |
|---|---|---|---|
| Boss | `boss` | `boss123` | `ALL` |
| Manager | `admin` | `admin123` | `H001` |
| Receptionist | `mai.nv` | `pass456` | `H001` |
| Housekeeping | `binh.tv` | `pass789` | `H001` |
| Accountant | `hoa.lt` | `pass321` | `H001` |
| Manager | `pda` | `manager2` | `H002` |
| Receptionist | `thanh.vt` | `pass654` | `H002` |

`index.html` chi hien goi y 3 account: `admin`, `mai.nv`, `hoa.lt`.

`DB.auth(username, password)` tim trong `DB.staff`. Neu localStorage cu thieu account seed moi, ham auth co co che inject account seed tu `_SEED.staff`.

## Phan Quyen Thuc Te Dang Chay

Nguon quyen active la `App.getAllowedPages(role)` trong `app.js`, khong phai `permission.js`.

| Role | Trang duoc vao theo runtime |
|---|---|
| Boss | dashboard, booking, rooms, guests, services, invoices, staff, reports |
| Manager | dashboard, booking, rooms, guests, services, invoices, staff, reports |
| Receptionist | dashboard, booking, rooms, guests, services, invoices |
| Housekeeping | dashboard, rooms |
| Accountant | dashboard, invoices, reports |

Check quyen con duoc rai trong tung page:

- Rooms: Boss sua moi phong; Manager/Housekeeping chi sua phong cung `hotelId`; role khac chi xem.
- Rooms price: chi Boss duoc sua gia phong va bulk price.
- Booking: Manager chi thao tac booking/phong trong chi nhanh cua minh.
- Services: UI chi Boss duoc them/sua/bat-tat/xoa dich vu.
- Staff: Boss quan ly tat ca; Manager quan ly nhan vien cung chi nhanh va khong duoc tao Boss.
- Invoices: Accountant bi chan tao hoa don dich vu phat sinh, nhung nut `markPaid` van hien voi pending invoice neu vao duoc trang.

Luu y mau thuan: `permission.js` noi Receptionist khong xem invoices va Accountant khong edit invoices, nhung file nay khong duoc load. Runtime hien tai cho Receptionist vao invoices va cho Accountant co the bam thu tien pending invoice.

## Data Model Tom Tat

### Hotel

```js
{ id, name, type, rating, address, phone, email }
```

### Room

```js
{ id, hotelId, name, type, floor, capacity, price, status, amenities, area }
```

Room status:

- `available`
- `occupied`
- `maintenance`
- `reserved`

### Guest

```js
{
  id, type, firstName, lastName, cccd, dob, gender, phone, email,
  address, nationality, loyaltyPoints, loyaltyTier, vipButler, createdAt
}
```

Guest type:

- `VIP`
- `Loyalty`
- `Regular`

Loyalty tier:

- `Standard`
- `Silver`
- `Gold`
- `Platinum`
- `Diamond`

### Staff

```js
{
  id, role, firstName, lastName, username, password, dob, gender,
  phone, email, salary, shift, hotelId, hireDate
}
```

Roles:

- `Boss`
- `Manager`
- `Receptionist`
- `Housekeeping`
- `Accountant`

### Booking

```js
{
  id, guestId, roomId, hotelId, staffId,
  checkinDate, checkoutDate, nights,
  roomRate, serviceTotal, discount, total,
  status, createdAt, notes
}
```

Booking status:

- `pending`
- `confirmed`
- `checked_in`
- `checked_out`
- `cancelled`

### Service

```js
{ id, name, category, price, unit, description, available }
```

Seed categories:

- `Restaurant`
- `Minibar`
- `Laundry`
- `Spa`
- `Transport`
- `RoomService`
- `Recreation`
- `VIP`
- `Reception`

### Invoice

```js
{
  id, bookingId, guestId, staffId,
  issueDate, dueDate,
  roomTotal, serviceTotal, discount, tax, grandTotal,
  status, paymentMethod,
  type?
}
```

Invoice status:

- `paid`
- `pending`

Invoice type tu code:

- undefined: invoice seed/cu.
- `checkout`: invoice tao khi checkout.
- `service_addon`: hoa don dich vu phat sinh.

## Luong Staff/Admin Portal

### 1. Dang Nhap

File: `index.html`, `js/app.js`, `js/data.js`.

Luong:

1. User submit `#login-form`.
2. `app.js` lay `login-username`, `login-password`.
3. Goi `DB.auth(username, password)`.
4. Neu dung: set `App.currentUser`, an `#login-screen`, hien `#main-app`, goi `initApp()`.
5. `initApp()` cap nhat avatar/ten/role, an hien nav theo `App.getAllowedPages`, chay clock, navigate dashboard.
6. Neu sai: hien `#login-error`.

Khong co token/JWT trong runtime frontend hien tai.

### 2. Router

File: `js/app.js`.

`navigate(page)`:

1. Neu da login, kiem tra page co nam trong `App.getAllowedPages(role)` khong.
2. Update active nav.
3. Update breadcrumb.
4. Hien spinner ngan.
5. Goi renderer `Pages[page](area)`.

Neu khong co renderer, hien empty state "Dang phat trien".

### 3. Dashboard

File: `js/pages/dashboard.js`.

Nguon data:

- `DB.dashboardStats()`
- `DB.monthlyRevenue()`
- `DB.bookings`, `DB.hotels`, `DB.rooms`, `DB.guests`

Noi dung:

- KPI tong phong, phong trong, dang luu tru, doanh thu thang.
- KPI booking active, checkout hom nay, invoice pending, tong doanh thu da thu.
- Canvas chart doanh thu theo thang.
- Canvas donut trang thai phong.
- Cong suat tung chi nhanh.
- Booking gan day.
- Activity timeline hard-coded.
- VIP/Loyalty guests.

Charts duoc ve bang Canvas API thuan, khong dung Chart.js.

### 4. Rooms

File: `js/pages/rooms.js`.

Tinh nang:

- Xem phong dang grid/list.
- Search theo ten/ma phong, ho tro tieng Viet qua `normalizeText`.
- Filter theo hotel, type, status.
- KPI tong phong, con trong, dang thue, bao tri.
- Xem chi tiet phong.
- Them/sua phong.
- Doi status phong theo vong `available -> occupied -> maintenance -> reserved -> available`.
- Xoa phong.
- Boss-only bulk update price by room type.

Room type:

- Co nhom moi: Standard Single/Double/Twin, Superior, Deluxe, Family, Executive, Junior Suite, Suite, Presidential Suite.
- Co legacy type: Standard, Deluxe, Suite, Superior.

Sinh ma phong:

- `getTypeCode(type)` lay code nhu `STD`, `DLX`, `SUI`, `PRES`.
- `extractRoomNumberFromName(name)` lay so phong tu ten, vi du `201 - Deluxe King`.
- `updateGeneratedRoomId()` sinh id dang `<TYPECODE>-<ROOM_NUMBER>`.

Gia phong:

- `updatePriceFromType()` goi y gia tu phong cung type/hotel.
- Non-Boss bi readonly gia.
- Khi edit, non-Boss giu gia cu.

Persistence:

- `DB.addRoom`, `DB.updateRoom`, `DB.updateRoomStatus`, `DB.deleteRoom` trong `data.js` co save vao localStorage.

### 5. Booking

File: `js/pages/booking.js`.

Tinh nang:

- Danh sach booking, sort theo `createdAt` giam dan.
- Filter status: all, pending, confirmed, checked_in, checked_out, cancelled.
- Filter hotel.
- Search theo booking id, ten khach, room id.
- Tao booking moi.
- State actions: confirm, check-in, check-out, cancel.
- Xem chi tiet booking.
- Checkout tao invoice.

State machine trong UI:

```text
pending -> confirmed
pending -> cancelled
confirmed -> checked_in
confirmed -> cancelled
checked_in -> checked_out
```

Side effects:

- Confirm: `DB.updateBooking(status='confirmed')`, sau do `DB.updateRoomStatus(roomId, 'reserved')`.
- Check-in: `DB.updateBooking(status='checked_in')`, `DB.updateRoomStatus(roomId, 'occupied')`.
- Cancel: neu truoc do confirmed/checked_in thi room ve `available`.
- Check-out: mo modal checkout, tinh tien, update booking `checked_out`, room `available`, tao invoice neu chua co.

Tao booking moi tu Staff Portal:

- Chi hien phong co status `available`.
- Manager chi thay phong trong chi nhanh.
- Tinh `nights`, `serviceTotal`, `total`.
- Goi `DB.canCreateBooking(...)` de chan overlap.
- Tao booking status `pending`.
- Khong set room `reserved` ngay khi tao; room chi reserved khi confirm.

Overlap logic trong `DB.canCreateBooking()`:

- Neu cung guest co booking overlap cung phong: block.
- Neu guest khac va booking overlap co status `confirmed` hoac `checked_in`: block.
- Overlap voi `pending` hoac `cancelled`: cho phep.

Checkout invoice:

- `roomTotal = roomRate * nights`
- `afterDiscount = roomTotal + serviceTotal - discount`
- `tax = 10%`
- `grandTotal = afterDiscount + tax`
- Invoice tao voi `status: 'paid'`, `type: 'checkout'`.
- Neu da co invoice khong phai `service_addon` cho booking, chi update booking/room, khong tao trung.

### 6. Guests

File: `js/pages/guests.js`.

Tinh nang:

- Danh sach khach hang bang table.
- Search ten, phone, email, CCCD.
- Filter `type`: VIP, Loyalty, Regular.
- Filter `loyaltyTier`.
- Sort theo ten, diem, ngay tao.
- Them/sua khach.
- Xem ho so khach va lich su luu tru.
- Cong diem.
- Xoa khach.

Delete guest:

- Neu `DB.deleteGuest` ton tai, dung ham nay.
- `data.js` chan xoa guest neu co booking status `checked_in` hoac `confirmed`.

Loyalty tier khi cong diem:

```text
>= 20000: Diamond
>= 10000: Platinum
>= 3000: Gold
>= 500: Silver
else: Standard
```

Can chu y persistence:

- Them guest dung `DB.addGuest()` nen co save.
- Xoa guest dung `DB.deleteGuest()` nen co save.
- Sua guest dang `Object.assign(DB.getGuest(editId), data)` nen voi `data.js` active co the khong save vao localStorage sau refresh.
- Cong diem fallback cung sua object truc tiep neu `DB.addLoyaltyPoints` khong ton tai. `data.js` active khong co `addLoyaltyPoints`, nen cong diem co the khong persist sau refresh.

### 7. Services

File: `js/pages/services.js`.

Tinh nang:

- Hien danh sach dich vu theo category.
- Search theo ten/category/id.
- Filter category.
- Boss-only UI de them/sua/bat-tat/xoa.

Can chu y:

- `requireBoss()` chan non-Boss trong cac thao tac.
- Them dich vu dung `DB.addService(d)` nen persist.
- Sua dich vu dung `Object.assign(DB.getService(editId), d)`, khong goi `DB.updateService`.
- Toggle available sua `s.available` truc tiep.
- Xoa dich vu gan `DB.services = DB.services.filter(...)`.
- Cac thao tac sua/toggle/xoa co the khong persist vao localStorage khi dung `data.js` active.

### 8. Invoices

File: `js/pages/invoices.js`.

Tinh nang:

- Danh sach invoice.
- Search id/booking/guest.
- Filter `paid`/`pending`.
- KPI tong invoice, paid, pending, tong doanh thu da thu.
- Tao hoa don dich vu phat sinh.
- Mark invoice paid.
- Xem chi tiet invoice kieu receipt.
- Print placeholder.

Tao service invoice:

- Chi non-Accountant moi thay nut tao.
- Booking eligible: status `checked_in` hoac `checked_out`.
- Chon dich vu active, so luong, discount, notes.
- Tinh `serviceTotal`, `tax=10%`, `grandTotal`.
- Tao invoice:

```js
{
  roomTotal: 0,
  serviceTotal,
  discount,
  tax,
  grandTotal,
  status: 'pending',
  paymentMethod: 'Chua thanh toan',
  type: 'service_addon'
}
```

Mark paid:

- Modal chon payment method.
- Goi `DB.updateInvoice(id,{status:'paid', paymentMethod:pm})`, co persist trong `data.js`.

Can chu y:

- Accountant khong duoc tao service invoice, nhung UI van cho bam mark paid pending invoice.
- Print chi toast, chua co in that.

### 9. Staff

File: `js/pages/staff.js`.

Tinh nang:

- Grid card nhan vien.
- KPI theo role.
- Search theo ten, id, username, phone.
- Filter role, hotel.
- Them/sua/xoa nhan vien.
- Xem ho so nhan vien, luong, ca, booking phuc vu, permission text.
- Export placeholder.

Quyen:

- Boss: them/sua/xoa moi nhan vien.
- Manager: them/sua/xoa nhan vien cung `hotelId`; khong tao role Boss; khong tao staff cho chi nhanh khac.
- Khong duoc xoa account dang dang nhap.

Persistence:

- `DB.addStaff`, `DB.updateStaff`, `DB.deleteStaff` trong `data.js` co save.

### 10. Reports

File: `js/pages/reports.js`.

Tinh nang:

- Chon nam 2023-2026.
- KPI tong doanh thu da thu, doanh thu phong, doanh thu dich vu, tong giam gia.
- Canvas bar chart doanh thu theo thang.
- Canvas donut booking status.
- Bang hieu suat theo chi nhanh.
- Doanh thu theo room type.
- Doanh thu theo guest type.
- Bang chi tiet theo thang.
- Export PDF/print chi toast placeholder.

Nguon doanh thu:

- KPI tong dung invoices `status === 'paid'`.
- Hotel/room/guest revenue lai tinh tu bookings `checked_out` hoac `checked_in`.

Diem can chu y: co the co chenh lech giua doanh thu invoices da thu va booking total neu data khong dong bo.

## Customer Portal `user.html`

`user.html` la trang rieng cho khach hang dat phong online. File nay gom ca HTML, CSS va JS inline, chi load them `js/data.js`.

Man hinh chinh:

- `#screen-home`: landing/home, hero, quick search, hotels, offers, services.
- `#screen-auth`: login/register/security quiz.
- `#screen-portal`: danh sach phong va dich vu de dat.
- `#booking-overlay`: drawer dat phong 3 buoc / xem booking cua toi.

State global:

```js
const CP = {
  currentUser,
  pendingLogin,
  currentRoom,
  quizStep,
  quizAnswers,
  quizCorrect,
  filters: { type, hotel, status, maxPrice, sort },
  bkStep,
  selectedServices,
  bookingRoom
}
```

Customer session key:

```text
LUXESTAY_CUSTOMER_SESSION_V1
```

Session luu `{ guestId, savedAt }`, restore bang `DB.guests`.

### Customer Login

Khach dang nhap bang:

- username = `firstName`
- password = `phone`

Sau khi match guest, khong vao portal ngay ma phai qua security quiz.

### Customer Register

Form dang ky tao guest moi:

- Bat buoc: firstName, lastName, phone, dob, cccd.
- Phone phai 9-11 chu so.
- Chan trung phone.
- Tao id bang `DB.nextId('G', DB.guests)`.
- Goi `DB.addGuest(newGuest)`, co persist.
- Sau do auto vao security quiz.

### Security Quiz

`buildQuizQuestions(guest)` tao 2 cau:

1. Gioi tinh da dang ky.
2. Ngay sinh, chi hoi phan ngay.

`quizNext()` yeu cau dung it nhat 1/2 cau thi duoc vao portal. Neu dung 1/2 thi message noi "truy cap han che", nhung code van set `CP.currentUser` va vao portal nhu binh thuong.

### Home/Quick Search

Home render:

- Hotels cards tu `DB.hotels`.
- Offers hard-coded.
- Services top 8 tu `DB.services`.
- Quick search set `CP.filters.hotel` va `CP.filters.type`.

Neu chua login ma search/dat phong, app chuyen sang auth login.

### Portal Room List

Filters:

- Type chips dynamic tu `DB.rooms`.
- Hotel select.
- Status select.
- Max price range dynamic theo gia phong lon nhat.
- Sort `price_asc` hoac `price_desc`.

Room card:

- Dung anh Unsplash theo room type.
- Chi phong `available` moi bam dat duoc.
- Phong khac disabled va hien "Khong kha dung".

### Customer Booking Flow

Drawer co 3 buoc:

1. Chon ngay nhan/traphong, gio, so khach, note.
2. Chon dich vu kem theo.
3. Xac nhan thong tin va gia.

Tinh tien:

```text
roomTotal = room.price * nights
svcTotal = tong gia dich vu da chon
discount:
  Diamond: 20% roomTotal
  Platinum: 15% roomTotal
  Gold: 10% roomTotal
  Standard/Silver/khac: 0
total = roomTotal + svcTotal - discount
```

Khi confirm:

- Tao booking id moi bang `DB.nextId('BK', DB.bookings)`.
- `staffId: 'ONLINE'`.
- `status: 'pending'`.
- `notes` co prefix `[Online]`.
- Goi `DB.addBooking(...)`.
- Goi `DB.updateRoomStatus(roomId, 'reserved')`.
- Cong loyalty points `Math.floor(total/100000)*10` vao object guest/currentUser.

Can chu y:

- Customer booking khong goi `DB.canCreateBooking()`, nen khong check overlap nhu Staff Portal.
- Customer booking set room `reserved` ngay khi booking con `pending`.
- Cong loyalty points trong `user.html` sua object truc tiep, voi `data.js` active co the khong persist sau refresh.

### My Bookings

`showMyBookings()` loc:

```js
DB.bookings.filter(b => b.guestId === CP.currentUser.id)
```

Hien status, phong, hotel, date range, total. Khong co cancel/edit booking tu customer portal.

## Notifications

File: `js/notifications.js`.

LocalStorage key:

```text
ls_notifications_v1
```

Expose:

```js
window.Notifications = {
  notify, all, markRead, markAllRead, clearAll,
  unreadCount, renderPanel, togglePanel, updateDot
}
```

File nay cung override:

```js
window.openNotifications = function(){ Notifications.togglePanel(); };
```

Nhieu page goi `Notifications.notify(...)` trong `try/catch` sau thao tac them/sua/xoa.

## CSS Architecture

### `main.css`

Chua:

- CSS variables brand/theme.
- Dark mode default qua `body.dark-mode`.
- Light mode qua `body.light-mode`.
- Layout app: sidebar, topbar, page area.
- Login screen.
- Responsive sidebar/mobile.

Theme toggle trong `app.js` doi class `#app-body` giua `dark-mode` va `light-mode`.

### `components.css`

Chua component dung chung:

- Utility classes.
- Grid classes: `grid-2`, `grid-3`, `grid-4`, `grid-auto`.
- `stat-card`.
- `card`, `card-header`, `card-body`.
- `btn`, `btn-primary`, `btn-success`, `btn-danger`, `btn-warning`, `btn-ghost`.
- `badge-*` cho status/tier.
- Table.
- Toolbar/search/filter.
- Form grid/input/select.
- Modal, confirm dialog.
- Toast.
- Tabs.
- Room cards.
- Occupancy bar.
- Empty state.
- Skeleton, timeline.

### `animations.css`

Chua:

- `.page-enter`
- `.fade-in`
- `.slide-in-right`
- `.pop-in`
- `.count-up`
- `.pulse`
- `.spinner`
- `.stagger-children`

## File Phu Chua Active

### `js/permission.js`

Chua RBAC config `PERMISSIONS` va helper `RBAC`.

Nhung file nay khong duoc load, nen khong anh huong runtime. Neu muon dung no, can sua `index.html` them script va refactor `app.js`/pages de dung `RBAC`.

Diem lech voi runtime:

- `permission.js` noi Receptionist khong xem invoices.
- Runtime `App.getAllowedPages` lai cho Receptionist vao invoices.
- `permission.js` noi Accountant khong edit invoices.
- Runtime van de Accountant mark paid invoice pending.

### `js/shared-store.js`

Chua `SharedDataStore`, localStorage key:

```text
luxestay_data_v2
```

No co:

- Seed data day hon `data.js`, nhieu booking/invoice hon.
- Cross-tab sync bang event `storage`.
- `onChange`.
- `authStaff`, `authGuest`.
- `addLoyaltyPoints`.
- `bookingAction`.
- `revenueByHotel`, `revenueByRoomType`.
- Singleton `const DB = new SharedDataStore()`.

Nhung hien khong active. Khong nen load cung `data.js` vi ca hai cung khai bao `const DB`, se gay redeclare conflict.

## Trang Tai Lieu `luxestay-charts.html`

Trang nay dung Mermaid de hien 17 so do:

- Kien truc tong quan.
- Phan quyen.
- Dang nhap.
- Dashboard.
- Dat phong.
- Booking state.
- Check-in.
- Check-out & invoice.
- Quan ly phong.
- Quan ly khach.
- Dich vu.
- Thanh toan.
- Nhan vien.
- Bao cao.
- API/C++ flow.
- Design patterns.
- Luong tong quan.

No co noi ve C# API Gateway, P/Invoke, C++ Core, CSV, JWT. Day la tai lieu kien truc/du kien, khong phai code runtime cua frontend hien tai.

## Diem De Nham Cho AI Khac

1. Dung `data.js` lam source of truth runtime hien tai, khong phai `shared-store.js`.
2. Dung `App.getAllowedPages` lam source of truth routing permission, khong phai `permission.js`.
3. Khong co API call trong frontend runtime hien tai. Khong co `fetch`, axios, JWT thuc te.
4. `luxestay-charts.html` mo ta kien truc full-stack nhung frontend hien tai van chay demo localStorage.
5. `user.html` va `index.html` cung dung `DB`/localStorage nen co the thay doi du lieu cua nhau.
6. Customer booking set room `reserved` ngay khi booking `pending`; Staff Portal tao booking pending thi chua reserved cho den khi confirm.
7. `data.js` seed it hon `shared-store.js`; neu doc nham shared-store se thay nhieu booking/invoice hon runtime active.
8. Neu localStorage da co du lieu cu, seed moi co the khong tu dong replace, tru khi `DB.resetToSeed()` hoac auth inject missing staff.
9. Mot so thao tac sua truc tiep object/mang nen UI thay doi ngay nhung co the mat sau refresh.
10. Trang reports tinh mot so KPI tu invoices paid, mot so bang/chart tu bookings checked_out/checked_in, nen co the khong khop tuy data.

## Diem Ky Thuat Can Luu Y Neu Sua Code

### Persistence khong dong nhat

Nhung ham trong `data.js` co persist:

- Rooms: `addRoom`, `updateRoom`, `updateRoomStatus`, `deleteRoom`.
- Guests: `addGuest`, `updateGuest`, `deleteGuest`.
- Bookings: `addBooking`, `updateBooking`.
- Staff: `addStaff`, `updateStaff`, `deleteStaff`.
- Services: `addService`, `updateService`.
- Invoices: `addInvoice`, `updateInvoice`, `markInvoicePaid`.

Nhung mot so page khong dung ham update:

- `guests.js` edit guest dung `Object.assign(...)`.
- `guests.js` cong diem fallback sua object truc tiep.
- `services.js` edit/toggle/delete sua truc tiep.
- `user.html` cong loyalty points sua object truc tiep.

Neu can dam bao refresh khong mat data, nen goi ham `_saveGuests()`/`DB.updateGuest()`/`DB.updateService()` hoac them API public phu hop.

### Role/UI mismatch

- `app.js` tim `#nav-admin-section` de an section admin, nhung `index.html` khong co id nay; chi co `#nav-admin-label`, `#nav-invoices`, `#nav-staff`, `#nav-reports`.
- Individual nav item van an/hien theo allowed pages, nhung label admin co the con hien.
- `openProfile()` luon `navigate('staff')`; role khong co quyen staff se bi toast warning.

### LocalStorage va stale data

`_load(key)` trong `data.js` chi seed khi key chua co. Neu seed code thay doi sau khi user da chay app, localStorage cu van giu du lieu cu. Can:

```js
DB.resetToSeed()
```

hoac xoa cac key `luxestay_*`.

### Khong co sanitize HTML day du

Nhieu form input duoc dua vao template string va gan `innerHTML`. Neu bien demo thanh production can escape/sanitize input nguoi dung.

### Bao mat demo

- Password staff nam plain text trong frontend seed.
- Customer password la phone.
- Quiz bao mat dua tren thong tin ho so va pass 1/2.
- Khong co auth server, token, role enforcement server-side.

## Neu Muon Ket Noi API That Sau Nay

Hien frontend can thay `DB` localStorage bang client API layer. De it pha code:

1. Tao adapter co cung method names voi `DB`: `getRoom`, `addBooking`, `updateRoomStatus`, `dashboardStats`, ...
2. Doi `data.js` thanh adapter async hoac refactor pages sang async render.
3. Dong bo role permission voi backend, khong chi an UI.
4. Xu ly auth token thay `App.currentUser` local only.
5. Thong nhat `permission.js` voi `App.getAllowedPages`.
6. Quyet dinh dung `shared-store.js` hay bo han de tranh hai source of truth.

## Checklist Ngan Cho AI Khi Lam Viec Voi Repo Nay

- Neu sua Staff/Admin Portal: bat dau tu `index.html`, `js/app.js`, `js/data.js`, va file trong `js/pages`.
- Neu sua Customer Portal: bat dau tu `user.html` va nho no dung `js/data.js`.
- Neu sua data/persistence: uu tien `js/data.js`; kiem tra cac page co dang sua object truc tiep khong.
- Neu sua role: cap nhat `App.getAllowedPages` va cac check rải trong page; `permission.js` hien chua active.
- Neu sua notification: `js/notifications.js` override `openNotifications`.
- Neu sua charts: dashboard/reports dung Canvas API thuan; charts doc dung Mermaid.
- Neu debug data khong cap nhat sau refresh: xem localStorage key `luxestay_*`.
- Neu thay du lieu khong giong README: co the browser dang giu localStorage cu.

