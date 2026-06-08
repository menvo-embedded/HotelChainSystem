// ============================================================
//  data.js — In-browser data store với localStorage persistence
//  LuxeStay Hotel Chain System
// ============================================================
'use strict';

// Utility: normalize text by removing diacritics and non-word chars, for accent-insensitive search
function normalizeText(s) {
  if (!s && s !== 0) return '';
  try {
    return s.toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\s@.\-]/g, '').toLowerCase();
  } catch (e) {
    return s.toString().toLowerCase().replace(/[^\w\s@.\-]/g, '');
  }
}

// ── Seed data (chỉ dùng lần đầu tiên, khi localStorage trống) ──
const _SEED = {
  hotels: [
    { id:'H001', name:'LuxeStay Hanoi',       type:'Luxury',   rating:5, address:'15 Trần Phú, Hoàn Kiếm, Hà Nội',   phone:'024-3825-4321', email:'hanoi@luxestay.vn' },
    { id:'H002', name:'LuxeStay Saigon',      type:'Luxury',   rating:5, address:'88 Đồng Khởi, Quận 1, TP.HCM',    phone:'028-3829-9999', email:'saigon@luxestay.vn' },
    { id:'H003', name:'BoutiqueStay Đà Nẵng', type:'Boutique', rating:4, address:'12 Bạch Đằng, Hải Châu, Đà Nẵng', phone:'0236-3825-111', email:'danang@luxestay.vn' },
  ],
  rooms: [
    { id:'R001',hotelId:'H001',name:'101 - Standard Queen', type:'Standard',floor:'1',capacity:2,price:1200000,status:'available',amenities:'WiFi,TV,AC,Minibar',area:28 },
    { id:'R002',hotelId:'H001',name:'102 - Standard Twin',  type:'Standard',floor:'1',capacity:2,price:1100000,status:'available',amenities:'WiFi,TV,AC',area:28 },
    { id:'R003',hotelId:'H001',name:'201 - Deluxe King',    type:'Deluxe',  floor:'2',capacity:2,price:2500000,status:'occupied', amenities:'WiFi,TV,AC,Minibar,Jacuzzi,City view',area:42 },
    { id:'R004',hotelId:'H001',name:'202 - Deluxe Suite',   type:'Deluxe',  floor:'2',capacity:3,price:3800000,status:'available',amenities:'WiFi,TV,AC,Minibar,Jacuzzi,Balcony',area:65 },
    { id:'R005',hotelId:'H001',name:'301 - Junior Suite',   type:'Suite',   floor:'3',capacity:4,price:5500000,status:'occupied', amenities:'WiFi,TV,AC,Minibar,Lounge,Panorama',area:85 },
    { id:'R006',hotelId:'H001',name:'302 - Presidential',   type:'Suite',   floor:'3',capacity:6,price:12000000,status:'maintenance',amenities:'WiFi,TV,AC,Minibar,Kitchen,Butler',area:150 },
    { id:'R007',hotelId:'H002',name:'A101 - Superior',      type:'Standard',floor:'1',capacity:2,price:1500000,status:'available',amenities:'WiFi,TV,AC,City view',area:32 },
    { id:'R008',hotelId:'H002',name:'A201 - Deluxe River',  type:'Deluxe',  floor:'2',capacity:2,price:3200000,status:'available',amenities:'WiFi,TV,AC,Minibar,River view',area:48 },
    { id:'R009',hotelId:'H002',name:'A301 - Executive Suite',type:'Suite',  floor:'3',capacity:4,price:7500000,status:'occupied', amenities:'WiFi,TV,AC,Minibar,Lounge,River view',area:95 },
    { id:'R010',hotelId:'H003',name:'B101 - Ocean View',    type:'Standard',floor:'1',capacity:2,price:1800000,status:'available',amenities:'WiFi,TV,AC,Ocean view',area:35 },
    { id:'R011',hotelId:'H003',name:'B201 - Boutique Deluxe',type:'Deluxe', floor:'2',capacity:2,price:2800000,status:'available',amenities:'WiFi,TV,AC,Minibar,Sea view',area:45 },
  ],
  guests: [
    { id:'G001',type:'VIP',     firstName:'Minh Tuấn',lastName:'Nguyễn', cccd:'001234567890', dob:'15/03/1985', gender:'Nam', phone:'0901234567', email:'tuan.nguyen@gmail.com',   address:'45 Lý Thường Kiệt, HN',   nationality:'Vietnamese', loyaltyPoints:15420, loyaltyTier:'Platinum', vipButler:'Butler01', createdAt:'2022-01-10' },
    { id:'G002',type:'Loyalty', firstName:'Thị Lan',  lastName:'Trần',   cccd:'002345678901', dob:'22/07/1990', gender:'Nữ',  phone:'0912345678', email:'lan.tran@gmail.com',      address:'12 Nguyễn Huệ, HCM',     nationality:'Vietnamese', loyaltyPoints:4320,  loyaltyTier:'Gold',    vipButler:'',         createdAt:'2022-05-15' },
    { id:'G003',type:'Regular', firstName:'Văn Đức',  lastName:'Lê',     cccd:'003456789012', dob:'05/11/1988', gender:'Nam', phone:'0923456789', email:'duc.le@yahoo.com',         address:'8 Trần Phú, ĐN',         nationality:'Vietnamese', loyaltyPoints:0,     loyaltyTier:'Standard',vipButler:'',         createdAt:'2023-02-20' },
    { id:'G004',type:'VIP',     firstName:'James',    lastName:'Wilson',  cccd:'PASSPORT-US-12345', dob:'10/06/1975', gender:'Nam', phone:'+1-555-9876', email:'james.wilson@corp.com', address:'New York, USA',      nationality:'American',  loyaltyPoints:28900, loyaltyTier:'Diamond', vipButler:'Butler02', createdAt:'2021-11-05' },
    { id:'G005',type:'Loyalty', firstName:'Wei',      lastName:'Chen',    cccd:'PASSPORT-CN-67890', dob:'30/09/1992', gender:'Nữ',  phone:'+86-138-9876', email:'chen.wei@email.com', address:'Shanghai, China',    nationality:'Chinese',   loyaltyPoints:7650,  loyaltyTier:'Gold',    vipButler:'',         createdAt:'2023-01-18' },
    { id:'G006',type:'Regular', firstName:'Thu Hương',lastName:'Phạm',   cccd:'004567890123', dob:'18/04/1995', gender:'Nữ',  phone:'0934567890', email:'huong.pham@gmail.com',    address:'22 Phan Chu Trinh, HN',  nationality:'Vietnamese', loyaltyPoints:0,     loyaltyTier:'Standard',vipButler:'',         createdAt:'2023-08-01' },
  ],
  staff: [
    { id:'S000',role:'Boss',      firstName:'Trọng', lastName:'Nguyễn', username:'boss',   password:'boss123', dob:'01/01/1975', gender:'Nam', phone:'0900000000', email:'trong.nguyen@luxestay.vn', salary:45000000, shift:'Full', hotelId:'ALL', hireDate:'2018-01-01' },
    { id:'S001',role:'Manager',      firstName:'Văn Quân', lastName:'Hoàng',  username:'admin',   password:'admin123', dob:'10/01/1980', gender:'Nam', phone:'0901111111', email:'quan.hoang@luxestay.vn', salary:25000000, shift:'Full',    hotelId:'H001', hireDate:'2020-01-01' },
    { id:'S002',role:'Receptionist', firstName:'Thị Mai',  lastName:'Nguyễn', username:'mai.nv',  password:'pass456',  dob:'05/05/1995', gender:'Nữ',  phone:'0912222222', email:'mai.nguyen@luxestay.vn', salary:9000000,  shift:'Morning', hotelId:'H001', hireDate:'2021-03-15' },
    { id:'S003',role:'Housekeeping', firstName:'Văn Bình', lastName:'Trần',   username:'binh.tv', password:'pass789',  dob:'20/08/1993', gender:'Nam', phone:'0923333333', email:'binh.tran@luxestay.vn',  salary:7500000,  shift:'Morning', hotelId:'H001', hireDate:'2022-06-01' },
    { id:'S004',role:'Accountant',   firstName:'Thị Hoa',  lastName:'Lê',     username:'hoa.lt',  password:'pass321',  dob:'12/12/1988', gender:'Nữ',  phone:'0934444444', email:'hoa.le@luxestay.vn',     salary:13000000, shift:'Full',    hotelId:'H001', hireDate:'2021-09-10' },
    { id:'S005',role:'Manager',      firstName:'Đức Anh',  lastName:'Phạm',   username:'pda',     password:'manager2', dob:'15/03/1978', gender:'Nam', phone:'0945555555', email:'anh.pham@luxestay.vn',   salary:28000000, shift:'Full',    hotelId:'H002', hireDate:'2019-05-01' },
    { id:'S006',role:'Receptionist', firstName:'Thị Thanh',lastName:'Võ',     username:'thanh.vt',password:'pass654',  dob:'08/07/1997', gender:'Nữ',  phone:'0956666666', email:'thanh.vo@luxestay.vn',   salary:9000000,  shift:'Evening', hotelId:'H002', hireDate:'2023-01-10' },
  ],
  bookings: [
    { id:'BK001',guestId:'G001',roomId:'R005',hotelId:'H001',staffId:'S002',checkinDate:'2025-05-10',checkoutDate:'2025-05-15',nights:5,roomRate:5500000,serviceTotal:2800000,discount:500000,total:30800000,status:'checked_out',createdAt:'2025-05-01',notes:'VIP upgrade applied' },
    { id:'BK002',guestId:'G002',roomId:'R003',hotelId:'H001',staffId:'S002',checkinDate:'2025-05-12',checkoutDate:'2025-05-14',nights:2,roomRate:2500000,serviceTotal:450000, discount:0,      total:5450000, status:'checked_out',createdAt:'2025-05-10',notes:'' },
    { id:'BK003',guestId:'G004',roomId:'R009',hotelId:'H002',staffId:'S006',checkinDate:'2025-05-18',checkoutDate:'2025-05-25',nights:7,roomRate:7500000,serviceTotal:5600000,discount:1000000,total:56100000,status:'checked_in', createdAt:'2025-05-17',notes:'VIP Diamond - Butler assigned' },
    { id:'BK004',guestId:'G003',roomId:'R010',hotelId:'H003',staffId:'S002',checkinDate:'2025-05-20',checkoutDate:'2025-05-22',nights:2,roomRate:1800000,serviceTotal:200000, discount:0,      total:3800000, status:'confirmed',  createdAt:'2025-05-15',notes:'' },
    { id:'BK005',guestId:'G005',roomId:'R008',hotelId:'H002',staffId:'S006',checkinDate:'2025-05-22',checkoutDate:'2025-05-26',nights:4,roomRate:3200000,serviceTotal:980000, discount:200000, total:13580000,status:'confirmed',  createdAt:'2025-05-18',notes:'' },
    { id:'BK006',guestId:'G001',roomId:'R006',hotelId:'H001',staffId:'S002',checkinDate:'2025-06-01',checkoutDate:'2025-06-07',nights:6,roomRate:12000000,serviceTotal:8500000,discount:2000000,total:78500000,status:'confirmed',createdAt:'2025-05-20',notes:'Presidential suite - VIP' },
    { id:'BK007',guestId:'G006',roomId:'R001',hotelId:'H001',staffId:'S002',checkinDate:'2025-05-25',checkoutDate:'2025-05-27',nights:2,roomRate:1200000,serviceTotal:150000, discount:0,      total:2550000, status:'pending',    createdAt:'2025-05-22',notes:'' },
  ],
  services: [
    { id:'SV001',name:'Bữa sáng buffet',     category:'Restaurant', price:250000,  unit:'per_person', description:'Buffet sáng quốc tế đa dạng', available:true },
    { id:'SV002',name:'Ăn tối nhà hàng',     category:'Restaurant', price:450000,  unit:'per_person', description:'Set menu 5 món cao cấp',      available:true },
    { id:'SV003',name:'Minibar refill',       category:'Minibar',    price:150000,  unit:'per_use',    description:'Bổ sung minibar theo yêu cầu', available:true },
    { id:'SV004',name:'Giặt ủi express',      category:'Laundry',    price:80000,   unit:'per_kg',     description:'Giặt ủi trả trong 4 giờ',     available:true },
    { id:'SV005',name:'Spa full body',        category:'Spa',        price:850000,  unit:'per_session',description:'Massage body 90 phút',         available:true },
    { id:'SV006',name:'Spa facial',           category:'Spa',        price:550000,  unit:'per_session',description:'Chăm sóc da mặt 60 phút',      available:true },
    { id:'SV007',name:'Thuê xe limousine',    category:'Transport',  price:1200000, unit:'per_trip',   description:'Đưa đón sân bay xe limousine', available:true },
    { id:'SV008',name:'Thuê xe du lịch',      category:'Transport',  price:650000,  unit:'per_day',    description:'Xe 7 chỗ có tài xế riêng',    available:true },
    { id:'SV009',name:'Room service 24/7',    category:'RoomService',price:50000,   unit:'per_order',  description:'Phí giao đồ ăn lên phòng',    available:true },
    { id:'SV010',name:'Hồ bơi & Gym',         category:'Recreation', price:200000,  unit:'per_day',    description:'Sử dụng không giới hạn',       available:true },
    { id:'SV011',name:'Butler service',       category:'VIP',        price:0,       unit:'per_stay',   description:'Butler riêng cho VIP Diamond', available:true },
    { id:'SV012',name:'Early check-in',       category:'Reception',  price:300000,  unit:'per_booking',description:'Check-in trước 12h trưa',      available:true },
    { id:'SV013',name:'Late check-out',       category:'Reception',  price:350000,  unit:'per_booking',description:'Check-out sau 12h trưa',       available:true },
  ],
  invoices: [
    { id:'INV001',bookingId:'BK001',guestId:'G001',staffId:'S004',issueDate:'2025-05-15',dueDate:'2025-05-15',roomTotal:27500000,serviceTotal:2800000,discount:500000,tax:3060000,grandTotal:32860000,status:'paid',   paymentMethod:'Credit Card' },
    { id:'INV002',bookingId:'BK002',guestId:'G002',staffId:'S004',issueDate:'2025-05-14',dueDate:'2025-05-14',roomTotal:5000000, serviceTotal:450000, discount:0,      tax:545000, grandTotal:5995000, status:'paid',   paymentMethod:'Cash' },
    { id:'INV003',bookingId:'BK003',guestId:'G004',staffId:'S004',issueDate:'2025-05-25',dueDate:'2025-05-25',roomTotal:52500000,serviceTotal:5600000,discount:1000000,tax:7210000,grandTotal:64310000,status:'pending',paymentMethod:'Bank Transfer' },
  ],
};

// ── Storage key prefix ─────────────────────────────────────────
const _KEY = 'luxestay_';

// ── Helper: load từ localStorage, fallback về seed ────────────
function _load(key) {
  try {
    const raw = localStorage.getItem(_KEY + key);
    if (raw) return JSON.parse(raw);
  } catch(e) {
    console.warn('[DB] Load error for', key, e);
  }
  // Lần đầu mở: lưu seed vào localStorage luôn
  const seed = JSON.parse(JSON.stringify(_SEED[key]));
  _persist(key, seed);
  return seed;
}

// ── Helper: lưu vào localStorage ─────────────────────────────
function _persist(key, data) {
  try {
    localStorage.setItem(_KEY + key, JSON.stringify(data));
  } catch(e) {
    console.warn('[DB] Persist error for', key, e);
  }
}

// ── DB object ─────────────────────────────────────────────────
const DB = {
  // Load tất cả collections từ localStorage (hoặc seed nếu chưa có)
  hotels:   _load('hotels'),
  rooms:    _load('rooms'),
  guests:   _load('guests'),
  staff:    _load('staff'),
  bookings: _load('bookings'),
  services: _load('services'),
  invoices: _load('invoices'),

  // ── Internal save helpers ──────────────────────────────────
  _saveRooms()    { _persist('rooms',    this.rooms);    },
  _saveGuests()   { _persist('guests',   this.guests);   },
  _saveBookings() { _persist('bookings', this.bookings); },
  _saveStaff()    { _persist('staff',    this.staff);    },
  _saveServices() { _persist('services', this.services); },
  _saveInvoices() { _persist('invoices', this.invoices); },

  // ── Reset về seed data (dùng khi cần reset demo) ──────────
  resetToSeed() {
    Object.keys(_SEED).forEach(k => {
      const copy = JSON.parse(JSON.stringify(_SEED[k]));
      this[k] = copy;
      _persist(k, copy);
    });
  },

  // ── Getters ────────────────────────────────────────────────
  getHotel(id)    { return this.hotels.find(h=>h.id===id); },
  getRoom(id)     { return this.rooms.find(r=>r.id===id); },
  getGuest(id)    { return this.guests.find(g=>g.id===id); },
  getStaff(id)    { return this.staff.find(s=>s.id===id); },
  getBooking(id)  { return this.bookings.find(b=>b.id===id); },
  getService(id)  { return this.services.find(s=>s.id===id); },
  getInvoice(id)  { return this.invoices.find(i=>i.id===id); },

  // ── Auth ───────────────────────────────────────────────────
  auth(username, password) {
    // Try existing persisted staff first
    const found = this.staff.find(s => s.username === username && s.password === password);
    if (found) return found;
    // If not found, check seed data (useful when localStorage was created before seed update)
    try {
      const seedMatch = _SEED.staff.find(s => s.username === username && s.password === password);
      if (seedMatch) {
        // Inject missing seeded account into current DB and persist
        this.staff.push(JSON.parse(JSON.stringify(seedMatch)));
        this._saveStaff();
        console.info('[DB] Injected missing seed staff:', username);
        return this.getStaff(seedMatch.id) || seedMatch;
      }
    } catch (e) {
      console.warn('[DB] Error while checking seed staff', e);
    }
    return null;
  },

  // ── CRUD: Rooms ────────────────────────────────────────────
  // Helper: phân quyền phòng
  _canManageRoom(hotelId) {
    const user = (typeof App !== 'undefined') ? App.currentUser : null;
    if (!user) return false;
    if (user.role === 'Boss') return true;
    if (user.role === 'Manager') return user.hotelId === hotelId;
    return false;
  },
  _canChangeRoomStatus(hotelId) {
    const user = (typeof App !== 'undefined') ? App.currentUser : null;
    if (!user) return false;
    if (user.role === 'Boss') return true;
    if (user.role === 'Manager' || user.role === 'Housekeeping') return user.hotelId === hotelId;
    return false;
  },
  _canEditRoom(hotelId) {
    // Backward compatibility: edit/manage room info only, not housekeeping status update.
    return this._canManageRoom(hotelId);
  },

  addRoom(r) {
    if (!this._canManageRoom(r.hotelId)) return false;
    this.rooms.push(r);
    this._saveRooms();
    return true;
  },
  updateRoomStatus(id, status) {
    const r = this.getRoom(id);
    if (!r) return false;
    if (!this._canChangeRoomStatus(r.hotelId)) return false;
    r.status = status;
    this._saveRooms();
    return true;
  },
  updateRoom(id, fields) {
    const r = this.getRoom(id);
    if (!r) return false;
    if (!this._canManageRoom(r.hotelId)) return false;
    Object.assign(r, fields);
    this._saveRooms();
    return true;
  },
  deleteRoom(id) {
    const r = this.getRoom(id);
    if (!r) return false;
    if (!this._canManageRoom(r.hotelId)) return false;
    this.rooms = this.rooms.filter(x => x.id !== id);
    this._saveRooms();
    return true;
  },

  // ── CRUD: Guests ───────────────────────────────────────────
  addGuest(g) {
    this.guests.push(g);
    this._saveGuests();
    return true;
  },
  updateGuest(id, fields) {
    const g = this.getGuest(id);
    if (!g) return false;
    Object.assign(g, fields);
    this._saveGuests();
    return true;
  },
  addLoyaltyPoints(id, pts) {
    const g = this.getGuest(id);
    const points = Number(pts) || 0;
    if (!g || points <= 0) return false;
    g.loyaltyPoints = (Number(g.loyaltyPoints) || 0) + points;
    if (g.loyaltyPoints >= 20000) g.loyaltyTier = 'Diamond';
    else if (g.loyaltyPoints >= 10000) g.loyaltyTier = 'Platinum';
    else if (g.loyaltyPoints >= 3000) g.loyaltyTier = 'Gold';
    else if (g.loyaltyPoints >= 500) g.loyaltyTier = 'Silver';
    else g.loyaltyTier = 'Standard';
    this._saveGuests();
    return true;
  },
  deleteGuest(id) {
    // Prevent deleting a guest that currently has an active stay
    const active = this.bookings.find(b => b.guestId === id && (b.status === 'checked_in' || b.status === 'confirmed'));
    if (active) return { ok: false, reason: 'active_booking', booking: active };
    this.guests = this.guests.filter(g => g.id !== id);
    this._saveGuests();
    return { ok: true };
  },

  // ── CRUD: Bookings ─────────────────────────────────────────
  addBooking(b) {
    this.bookings.push(b);
    this._saveBookings();
  },
  updateBooking(id, fields) {
    const b = this.getBooking(id);
    if (b) { Object.assign(b, fields); this._saveBookings(); }
  },

  // ── Booking helpers: overlap checks ─────────────────────────
  // Check if two date ranges overlap. Dates are yyyy-mm-dd strings.
  _datesOverlap(aStart, aEnd, bStart, bEnd) {
    try {
      const as = new Date(aStart);
      const ae = new Date(aEnd);
      const bs = new Date(bStart);
      const be = new Date(bEnd);
      // overlap when startA < endB && endA > startB
      return (as < be) && (ae > bs);
    } catch (e) { return false; }
  },

  // Return list of bookings that overlap given range for a room
  findOverlappingBookingsForRoom(roomId, checkinDate, checkoutDate) {
    return this.bookings.filter(b => b.roomId === roomId && this._datesOverlap(checkinDate, checkoutDate, b.checkinDate, b.checkoutDate));
  },

  // Check whether a new booking is allowed by business rules.
  // Rules implemented:
  // - If same guest already has a booking for same room that overlaps -> block
  // - If different guest and existing booking has status 'confirmed' or 'checked_in' -> block
  canCreateBooking({roomId, guestId, checkinDate, checkoutDate, excludeBookingId=null}) {
    const overlaps = this.bookings.filter(b => {
      if (excludeBookingId && b.id === excludeBookingId) return false;
      if (b.roomId !== roomId) return false;
      return this._datesOverlap(checkinDate, checkoutDate, b.checkinDate, b.checkoutDate);
    });
    if (overlaps.length === 0) return { ok: true };
    // If any overlap is by same guest -> block
    if (overlaps.some(b => b.guestId === guestId)) return { ok: false, reason: 'same_guest_overlap', conflict: overlaps.find(b=>b.guestId===guestId) };
    // If any overlap is confirmed or checked_in -> blocked for other guests
    if (overlaps.some(b => ['confirmed','checked_in'].includes(b.status))) return { ok: false, reason: 'room_unavailable', conflict: overlaps.find(b=>['confirmed','checked_in'].includes(b.status)) };
    // Otherwise allow (e.g., overlapping with pending/cancelled etc.)
    return { ok: true };
  },

  // ── CRUD: Staff ────────────────────────────────────────────
  _canManageStaffRecord(staffRecord) {
    const user = (typeof App !== 'undefined') ? App.currentUser : null;
    if (!user) return true; // allow seed/init operations before login context exists
    if (user.role === 'Boss') return true;
    if (user.role === 'Manager') return staffRecord && staffRecord.hotelId === user.hotelId && !['Boss','Manager'].includes(staffRecord.role);
    return false;
  },
  addStaff(s) {
    if (!this._canManageStaffRecord(s)) return false;
    this.staff.push(s);
    this._saveStaff();
    return true;
  },
  updateStaff(id, fields) {
    const s = this.getStaff(id);
    if (!s) return false;
    const next = { ...s, ...fields };
    if (!this._canManageStaffRecord(next)) return false;
    Object.assign(s, fields);
    this._saveStaff();
    return true;
  },
  deleteStaff(id) {
    const s = this.getStaff(id);
    if (!s) return false;
    if (!this._canManageStaffRecord(s)) return false;
    this.staff = this.staff.filter(x => x.id !== id);
    this._saveStaff();
    return true;
  },

  // ── CRUD: Services ─────────────────────────────────────────
  addService(s) {
    this.services.push(s);
    this._saveServices();
    return true;
  },
  updateService(id, fields) {
    const s = this.getService(id);
    if (!s) return false;
    Object.assign(s, fields);
    this._saveServices();
    return true;
  },
  deleteService(id) {
    const s = this.getService(id);
    if (!s) return false;
    this.services = this.services.filter(x => x.id !== id);
    this._saveServices();
    return true;
  },

  // ── CRUD: Invoices ─────────────────────────────────────────
  addInvoice(inv) {
    this.invoices.push(inv);
    this._saveInvoices();
  },
  updateInvoice(id, fields) {
    const inv = this.getInvoice(id);
    if (inv) { Object.assign(inv, fields); this._saveInvoices(); }
  },
  markInvoicePaid(id, method) {
    this.updateInvoice(id, { status:'paid', paymentMethod: method || 'Cash', paidAt: new Date().toISOString() });
  },

  // ── nextId ─────────────────────────────────────────────────
  nextId(prefix, arr) {
    const nums = arr.map(x=>parseInt(x.id.replace(prefix,''))||0);
    return prefix + String(Math.max(0,...nums)+1).padStart(3,'0');
  },

  // ── Analytics ──────────────────────────────────────────────
  dashboardStats() {
    const total = this.rooms.length;
    const avail = this.rooms.filter(r=>r.status==='available').length;
    const occup = this.rooms.filter(r=>r.status==='occupied').length;
    const maint = this.rooms.filter(r=>r.status==='maintenance').length;
    const active = this.bookings.filter(b=>['confirmed','checked_in','pending'].includes(b.status)).length;
    const checkedIn = this.bookings.filter(b=>b.status==='checked_in').length;
    const today = new Date().toISOString().slice(0,10);
    const todayOut = this.bookings.filter(b=>b.checkoutDate===today).length;
    const todayIn  = this.bookings.filter(b=>b.checkinDate===today).length;
    const totalRev = this.bookings.filter(b=>['checked_out','checked_in'].includes(b.status)).reduce((s,b)=>s+b.total,0);
    const now = new Date();
    const monthRev = this.bookings.filter(b=>{
      const d=new Date(b.checkinDate);
      return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();
    }).reduce((s,b)=>s+b.total,0);
    const paidRev = this.invoices.filter(i=>i.status==='paid').reduce((s,i)=>s+i.grandTotal,0);
    const pendInv = this.invoices.filter(i=>i.status==='pending').length;
    return {total,avail,occup,maint,active,checkedIn,todayOut,todayIn,totalRev,monthRev,paidRev,pendInv,occupancyRate:(occup/total*100).toFixed(1)};
  },

  monthlyRevenue(year=new Date().getFullYear()) {
    const months = Array.from({length:12},(_,i)=>({
      month:i+1,
      label:['T1','T2','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12'][i],
      revenue:0, bookings:0
    }));
    this.bookings.forEach(b=>{
      const d=new Date(b.checkinDate);
      if(d.getFullYear()===year) {
        months[d.getMonth()].revenue+=b.total;
        months[d.getMonth()].bookings++;
      }
    });
    return months;
  },
};