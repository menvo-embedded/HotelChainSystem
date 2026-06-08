// ============================================================
//  shared-store.js — Single Source of Truth
//  Dùng localStorage để đồng bộ giữa Staff Portal & Customer Portal
//  LuxeStay Hotel Chain System v2
// ============================================================
'use strict';

const STORE_KEY = 'luxestay_data_v2';

// ── Seed data (đầy đủ, có dữ liệu doanh thu thực tế) ─────────
const SEED_DATA = {
  _version: 2,
  hotels: [
    { id:'H001', name:'LuxeStay Hà Nội',      type:'Luxury',   rating:5, address:'15 Trần Phú, Hoàn Kiếm, Hà Nội',    phone:'024-3825-4321', email:'hanoi@luxestay.vn' },
    { id:'H002', name:'LuxeStay Sài Gòn',     type:'Luxury',   rating:5, address:'88 Đồng Khởi, Quận 1, TP.HCM',     phone:'028-3829-9999', email:'saigon@luxestay.vn' },
    { id:'H003', name:'BoutiqueStay Đà Nẵng', type:'Boutique', rating:4, address:'12 Bạch Đằng, Hải Châu, Đà Nẵng',  phone:'0236-3825-111', email:'danang@luxestay.vn' },
  ],
  rooms: [
    { id:'R001',hotelId:'H001',name:'101 - Standard Queen', type:'Standard',floor:'1',capacity:2,price:1200000,status:'available', amenities:'WiFi,TV,AC,Minibar',area:28 },
    { id:'R002',hotelId:'H001',name:'102 - Standard Twin',  type:'Standard',floor:'1',capacity:2,price:1100000,status:'available', amenities:'WiFi,TV,AC',area:28 },
    { id:'R003',hotelId:'H001',name:'201 - Deluxe King',    type:'Deluxe',  floor:'2',capacity:2,price:2500000,status:'occupied',  amenities:'WiFi,TV,AC,Minibar,Jacuzzi,City view',area:42 },
    { id:'R004',hotelId:'H001',name:'202 - Deluxe Suite',   type:'Deluxe',  floor:'2',capacity:3,price:3800000,status:'available', amenities:'WiFi,TV,AC,Minibar,Jacuzzi,Balcony',area:65 },
    { id:'R005',hotelId:'H001',name:'301 - Junior Suite',   type:'Suite',   floor:'3',capacity:4,price:5500000,status:'occupied',  amenities:'WiFi,TV,AC,Minibar,Lounge,Panorama',area:85 },
    { id:'R006',hotelId:'H001',name:'302 - Presidential',   type:'Suite',   floor:'3',capacity:6,price:12000000,status:'maintenance',amenities:'WiFi,TV,AC,Minibar,Kitchen,Butler',area:150 },
    { id:'R007',hotelId:'H002',name:'A101 - Superior',      type:'Standard',floor:'1',capacity:2,price:1500000,status:'available', amenities:'WiFi,TV,AC,City view',area:32 },
    { id:'R008',hotelId:'H002',name:'A201 - Deluxe River',  type:'Deluxe',  floor:'2',capacity:2,price:3200000,status:'available', amenities:'WiFi,TV,AC,Minibar,River view,Jacuzzi',area:48 },
    { id:'R009',hotelId:'H002',name:'A301 - Executive Suite',type:'Suite',  floor:'3',capacity:4,price:7500000,status:'occupied',  amenities:'WiFi,TV,AC,Minibar,Lounge,River view',area:95 },
    { id:'R010',hotelId:'H003',name:'B101 - Ocean View',    type:'Standard',floor:'1',capacity:2,price:1800000,status:'available', amenities:'WiFi,TV,AC,Ocean view',area:35 },
    { id:'R011',hotelId:'H003',name:'B201 - Boutique Deluxe',type:'Deluxe', floor:'2',capacity:2,price:2800000,status:'available', amenities:'WiFi,TV,AC,Minibar,Sea view',area:45 },
  ],
  guests: [
    { id:'G001',type:'VIP',     firstName:'Minh Tuấn',  lastName:'Nguyễn', cccd:'001234567890',      dob:'15/03/1985',gender:'Nam',phone:'0901234567',email:'tuan.nguyen@gmail.com',  address:'45 Lý Thường Kiệt, Hà Nội',  nationality:'Vietnamese',loyaltyPoints:15420,loyaltyTier:'Platinum',vipButler:'Butler01',createdAt:'2022-01-10' },
    { id:'G002',type:'Loyalty', firstName:'Thị Lan',    lastName:'Trần',   cccd:'002345678901',      dob:'22/07/1990',gender:'Nữ', phone:'0912345678',email:'lan.tran@gmail.com',      address:'12 Nguyễn Huệ, TP.HCM',     nationality:'Vietnamese',loyaltyPoints:4320, loyaltyTier:'Gold',    vipButler:'',         createdAt:'2022-05-15' },
    { id:'G003',type:'Regular', firstName:'Văn Đức',    lastName:'Lê',     cccd:'003456789012',      dob:'05/11/1988',gender:'Nam',phone:'0923456789',email:'duc.le@yahoo.com',         address:'8 Trần Phú, Đà Nẵng',       nationality:'Vietnamese',loyaltyPoints:0,    loyaltyTier:'Standard',vipButler:'',         createdAt:'2023-02-20' },
    { id:'G004',type:'VIP',     firstName:'James',      lastName:'Wilson', cccd:'PASSPORT-US-12345', dob:'10/06/1975',gender:'Nam',phone:'+15559876',  email:'james.wilson@corp.com',   address:'New York, USA',              nationality:'American', loyaltyPoints:28900,loyaltyTier:'Diamond', vipButler:'Butler02', createdAt:'2021-11-05' },
    { id:'G005',type:'Loyalty', firstName:'Wei',        lastName:'Chen',   cccd:'PASSPORT-CN-67890', dob:'30/09/1992',gender:'Nữ', phone:'+861389876', email:'chen.wei@email.com',      address:'Shanghai, China',            nationality:'Chinese',  loyaltyPoints:7650, loyaltyTier:'Gold',    vipButler:'',         createdAt:'2023-01-18' },
    { id:'G006',type:'Regular', firstName:'Thu Hương',  lastName:'Phạm',   cccd:'004567890123',      dob:'18/04/1995',gender:'Nữ', phone:'0934567890',email:'huong.pham@gmail.com',    address:'22 Phan Chu Trinh, Hà Nội',  nationality:'Vietnamese',loyaltyPoints:0,    loyaltyTier:'Standard',vipButler:'',         createdAt:'2023-08-01' },
  ],
  staff: [
    { id:'S001',role:'Manager',      firstName:'Văn Quân', lastName:'Hoàng',  username:'admin',    password:'admin123', dob:'10/01/1980',gender:'Nam',phone:'0901111111',email:'quan.hoang@luxestay.vn',  salary:25000000,shift:'Full',    hotelId:'H001',hireDate:'2020-01-01' },
    { id:'S002',role:'Receptionist', firstName:'Thị Mai',  lastName:'Nguyễn', username:'mai.nv',   password:'pass456',  dob:'05/05/1995',gender:'Nữ', phone:'0912222222',email:'mai.nguyen@luxestay.vn',  salary:9000000, shift:'Morning', hotelId:'H001',hireDate:'2021-03-15' },
    { id:'S003',role:'Housekeeping', firstName:'Văn Bình', lastName:'Trần',   username:'binh.tv',  password:'pass789',  dob:'20/08/1993',gender:'Nam',phone:'0923333333',email:'binh.tran@luxestay.vn',   salary:7500000, shift:'Morning', hotelId:'H001',hireDate:'2022-06-01' },
    { id:'S004',role:'Accountant',   firstName:'Thị Hoa',  lastName:'Lê',     username:'hoa.lt',   password:'pass321',  dob:'12/12/1988',gender:'Nữ', phone:'0934444444',email:'hoa.le@luxestay.vn',      salary:13000000,shift:'Full',    hotelId:'H001',hireDate:'2021-09-10' },
    { id:'S005',role:'Manager',      firstName:'Đức Anh',  lastName:'Phạm',   username:'pda',      password:'manager2', dob:'15/03/1978',gender:'Nam',phone:'0945555555',email:'anh.pham@luxestay.vn',    salary:28000000,shift:'Full',    hotelId:'H002',hireDate:'2019-05-01' },
    { id:'S006',role:'Receptionist', firstName:'Thị Thanh',lastName:'Võ',     username:'thanh.vt', password:'pass654',  dob:'08/07/1997',gender:'Nữ', phone:'0956666666',email:'thanh.vo@luxestay.vn',    salary:9000000, shift:'Evening', hotelId:'H002',hireDate:'2023-01-10' },
  ],
  bookings: [
    { id:'BK001',guestId:'G001',roomId:'R005',hotelId:'H001',staffId:'S002',checkinDate:'2025-01-10',checkoutDate:'2025-01-15',nights:5, roomRate:5500000, serviceTotal:2800000,discount:1237500,total:34062500,status:'checked_out',createdAt:'2025-01-08', notes:'VIP Platinum - upgrade applied' },
    { id:'BK002',guestId:'G002',roomId:'R003',hotelId:'H001',staffId:'S002',checkinDate:'2025-01-20',checkoutDate:'2025-01-22',nights:2, roomRate:2500000, serviceTotal:450000, discount:250000, total:5700000, status:'checked_out',createdAt:'2025-01-18', notes:'' },
    { id:'BK003',guestId:'G004',roomId:'R009',hotelId:'H002',staffId:'S006',checkinDate:'2025-02-05',checkoutDate:'2025-02-12',nights:7, roomRate:7500000, serviceTotal:5600000,discount:7250000,total:51350000,status:'checked_out',createdAt:'2025-02-01', notes:'VIP Diamond - Butler02' },
    { id:'BK004',guestId:'G005',roomId:'R008',hotelId:'H002',staffId:'S006',checkinDate:'2025-02-18',checkoutDate:'2025-02-22',nights:4, roomRate:3200000, serviceTotal:980000, discount:640000, total:12140000,status:'checked_out',createdAt:'2025-02-15', notes:'Gold member' },
    { id:'BK005',guestId:'G003',roomId:'R010',hotelId:'H003',staffId:'S002',checkinDate:'2025-03-05',checkoutDate:'2025-03-07',nights:2, roomRate:1800000, serviceTotal:200000, discount:0,      total:4000000, status:'checked_out',createdAt:'2025-03-03', notes:'' },
    { id:'BK006',guestId:'G001',roomId:'R004',hotelId:'H001',staffId:'S002',checkinDate:'2025-03-20',checkoutDate:'2025-03-25',nights:5, roomRate:3800000, serviceTotal:1500000,discount:2850000,total:18150000,status:'checked_out',createdAt:'2025-03-18', notes:'Platinum 15%' },
    { id:'BK007',guestId:'G006',roomId:'R001',hotelId:'H001',staffId:'S002',checkinDate:'2025-04-01',checkoutDate:'2025-04-03',nights:2, roomRate:1200000, serviceTotal:150000, discount:0,      total:2550000, status:'checked_out',createdAt:'2025-03-30', notes:'' },
    { id:'BK008',guestId:'G002',roomId:'R011',hotelId:'H003',staffId:'S002',checkinDate:'2025-04-15',checkoutDate:'2025-04-18',nights:3, roomRate:2800000, serviceTotal:600000, discount:840000, total:8160000, status:'checked_out',createdAt:'2025-04-12', notes:'Gold 10%' },
    { id:'BK009',guestId:'G004',roomId:'R009',hotelId:'H002',staffId:'S006',checkinDate:'2025-04-22',checkoutDate:'2025-04-29',nights:7, roomRate:7500000, serviceTotal:6200000,discount:7250000,total:51450000,status:'checked_out',createdAt:'2025-04-20', notes:'Diamond VIP' },
    { id:'BK010',guestId:'G005',roomId:'R008',hotelId:'H002',staffId:'S006',checkinDate:'2025-05-02',checkoutDate:'2025-05-06',nights:4, roomRate:3200000, serviceTotal:1100000,discount:640000, total:13060000,status:'checked_out',createdAt:'2025-04-30', notes:'Gold 10%' },
    { id:'BK011',guestId:'G001',roomId:'R005',hotelId:'H001',staffId:'S002',checkinDate:'2025-05-10',checkoutDate:'2025-05-15',nights:5, roomRate:5500000, serviceTotal:2800000,discount:1237500,total:29062500,status:'checked_out',createdAt:'2025-05-08', notes:'VIP Platinum' },
    { id:'BK012',guestId:'G003',roomId:'R007',hotelId:'H002',staffId:'S006',checkinDate:'2025-05-18',checkoutDate:'2025-05-20',nights:2, roomRate:1500000, serviceTotal:200000, discount:0,      total:3200000, status:'checked_out',createdAt:'2025-05-16', notes:'' },
    { id:'BK013',guestId:'G004',roomId:'R009',hotelId:'H002',staffId:'S006',checkinDate:'2025-05-18',checkoutDate:'2025-05-25',nights:7, roomRate:7500000, serviceTotal:5600000,discount:7250000,total:50850000,status:'checked_in',createdAt:'2025-05-17', notes:'VIP Diamond - Butler02 assigned' },
    { id:'BK014',guestId:'G006',roomId:'R003',hotelId:'H001',staffId:'S002',checkinDate:'2025-05-20',checkoutDate:'2025-05-22',nights:2, roomRate:2500000, serviceTotal:300000, discount:0,      total:5300000, status:'confirmed',  createdAt:'2025-05-19', notes:'' },
    { id:'BK015',guestId:'G001',roomId:'R005',hotelId:'H001',staffId:'S002',checkinDate:'2025-06-01',checkoutDate:'2025-06-07',nights:6, roomRate:5500000, serviceTotal:3200000,discount:1237500,total:35962500,status:'confirmed',  createdAt:'2025-05-20', notes:'Presidential booking VIP Platinum' },
    { id:'BK016',guestId:'G002',roomId:'R004',hotelId:'H001',staffId:'S002',checkinDate:'2025-06-10',checkoutDate:'2025-06-13',nights:3, roomRate:3800000, serviceTotal:500000, discount:1140000,total:9760000, status:'pending',    createdAt:'2025-05-22', notes:'[Online] Booking qua Customer Portal' },
  ],
  services: [
    { id:'SV001',name:'Bữa sáng buffet',      category:'Restaurant', price:250000,  unit:'per_person', description:'Buffet sáng quốc tế đa dạng',          available:true },
  ],
  invoices: [
    { id:'INV001',bookingId:'BK001',guestId:'G001',staffId:'S004',issueDate:'2025-01-15',dueDate:'2025-01-15',roomTotal:27500000,serviceTotal:2800000,discount:1237500,tax:2906250,grandTotal:31968750,status:'paid',paymentMethod:'Credit Card' },
    { id:'INV002',bookingId:'BK002',guestId:'G002',staffId:'S004',issueDate:'2025-01-22',dueDate:'2025-01-22',roomTotal:5000000, serviceTotal:450000, discount:250000, tax:520000,  grandTotal:5720000,  status:'paid',paymentMethod:'Cash' },
    { id:'INV003',bookingId:'BK003',guestId:'G004',staffId:'S004',issueDate:'2025-02-12',dueDate:'2025-02-12',roomTotal:52500000,serviceTotal:5600000,discount:7250000,tax:5085000, grandTotal:55935000, status:'paid',paymentMethod:'Bank Transfer' },
    { id:'INV004',bookingId:'BK004',guestId:'G005',staffId:'S004',issueDate:'2025-02-22',dueDate:'2025-02-22',roomTotal:12800000,serviceTotal:980000, discount:640000, tax:1314000, grandTotal:14454000, status:'paid',paymentMethod:'Credit Card' },
    { id:'INV005',bookingId:'BK005',guestId:'G003',staffId:'S004',issueDate:'2025-03-07',dueDate:'2025-03-07',roomTotal:3600000, serviceTotal:200000, discount:0,      tax:380000,  grandTotal:4180000,  status:'paid',paymentMethod:'Cash' },
    { id:'INV006',bookingId:'BK006',guestId:'G001',staffId:'S004',issueDate:'2025-03-25',dueDate:'2025-03-25',roomTotal:19000000,serviceTotal:1500000,discount:2850000,tax:1765000, grandTotal:19415000, status:'paid',paymentMethod:'Credit Card' },
    { id:'INV007',bookingId:'BK007',guestId:'G006',staffId:'S004',issueDate:'2025-04-03',dueDate:'2025-04-03',roomTotal:2400000, serviceTotal:150000, discount:0,      tax:255000,  grandTotal:2805000,  status:'paid',paymentMethod:'Cash' },
    { id:'INV008',bookingId:'BK008',guestId:'G002',staffId:'S004',issueDate:'2025-04-18',dueDate:'2025-04-18',roomTotal:8400000, serviceTotal:600000, discount:840000, tax:816000,  grandTotal:8976000,  status:'paid',paymentMethod:'Credit Card' },
    { id:'INV009',bookingId:'BK009',guestId:'G004',staffId:'S004',issueDate:'2025-04-29',dueDate:'2025-04-29',roomTotal:52500000,serviceTotal:6200000,discount:7250000,tax:5145000, grandTotal:56595000, status:'paid',paymentMethod:'Bank Transfer' },
    { id:'INV010',bookingId:'BK010',guestId:'G005',staffId:'S004',issueDate:'2025-05-06',dueDate:'2025-05-06',roomTotal:12800000,serviceTotal:1100000,discount:640000, tax:1326000, grandTotal:14586000, status:'paid',paymentMethod:'Credit Card' },
    { id:'INV011',bookingId:'BK011',guestId:'G001',staffId:'S004',issueDate:'2025-05-15',dueDate:'2025-05-15',roomTotal:27500000,serviceTotal:2800000,discount:1237500,tax:2906250, grandTotal:31968750, status:'paid',paymentMethod:'Credit Card' },
    { id:'INV012',bookingId:'BK012',guestId:'G003',staffId:'S004',issueDate:'2025-05-20',dueDate:'2025-05-20',roomTotal:3000000, serviceTotal:200000, discount:0,      tax:320000,  grandTotal:3520000,  status:'paid',paymentMethod:'Cash' },
    { id:'INV013',bookingId:'BK013',guestId:'G004',staffId:'S004',issueDate:'2025-05-25',dueDate:'2025-05-25',roomTotal:52500000,serviceTotal:5600000,discount:7250000,tax:5085000, grandTotal:55935000, status:'pending',paymentMethod:'Bank Transfer' },
    { id:'INV014',bookingId:'BK014',guestId:'G006',staffId:'S004',issueDate:'2025-05-22',dueDate:'2025-05-23',roomTotal:5000000, serviceTotal:300000, discount:0,      tax:530000,  grandTotal:5830000,  status:'pending',paymentMethod:'Cash' },
  ],
};

// ══════════════════════════════════════════════════════════════
//  SharedDataStore — localStorage-backed, cross-tab sync
// ══════════════════════════════════════════════════════════════
class SharedDataStore {
  constructor() {
    this._listeners = [];
    this._load();
    // Listen for cross-tab changes
    window.addEventListener('storage', (e) => {
      if (e.key === STORE_KEY) {
        this._data = JSON.parse(e.newValue);
        this._notify('storage-sync');
      }
    });
  }

  // ── Persistence ───────────────────────────────────────────
  _load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Migrate: if old version, reset to seed
        if (!parsed._version || parsed._version < SEED_DATA._version) {
          this._data = JSON.parse(JSON.stringify(SEED_DATA));
          this._save();
        } else {
          this._data = parsed;
        }
      } else {
        this._data = JSON.parse(JSON.stringify(SEED_DATA));
        this._save();
      }
    } catch(e) {
      this._data = JSON.parse(JSON.stringify(SEED_DATA));
    }
  }

  _save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(this._data)); }
    catch(e) { console.error('Store save failed:', e); }
  }

  _notify(event, payload) {
    this._listeners.forEach(fn => { try { fn(event, payload); } catch(e){} });
  }

  // Subscribe to changes
  onChange(fn) { this._listeners.push(fn); return () => { this._listeners = this._listeners.filter(f=>f!==fn); }; }

  // Reset to seed (dev)
  reset() { this._data = JSON.parse(JSON.stringify(SEED_DATA)); this._save(); this._notify('reset'); }

  // ── Accessors ─────────────────────────────────────────────
  get hotels()   { return this._data.hotels; }
  get rooms()    { return this._data.rooms; }
  get guests()   { return this._data.guests; }
  get staff()    { return this._data.staff; }
  get bookings() { return this._data.bookings; }
  get services() { return this._data.services; }
  get invoices() { return this._data.invoices; }

  // ── Lookup helpers ────────────────────────────────────────
  getHotel(id)   { return this._data.hotels.find(x=>x.id===id); }
  getRoom(id)    { return this._data.rooms.find(x=>x.id===id); }
  getGuest(id)   { return this._data.guests.find(x=>x.id===id); }
  getStaff(id)   { return this._data.staff.find(x=>x.id===id); }
  getBooking(id) { return this._data.bookings.find(x=>x.id===id); }
  getService(id) { return this._data.services.find(x=>x.id===id); }
  getInvoice(id) { return this._data.invoices.find(x=>x.id===id); }

  // ── Auth ─────────────────────────────────────────────────
  authStaff(username, password) {
    return this._data.staff.find(s=>s.username===username && s.password===password) || null;
  }
  authGuest(firstName, phone) {
    return this._data.guests.find(g=>
      g.firstName.toLowerCase()===firstName.toLowerCase() && g.phone===phone
    ) || null;
  }

  // ── Next ID helper ────────────────────────────────────────
  nextId(prefix, arr) {
    const nums = arr.map(x=>parseInt((x.id||'').replace(prefix,''))||0);
    return prefix + String(Math.max(0,...nums)+1).padStart(3,'0');
  }

  // ── Room CRUD ─────────────────────────────────────────────
  addRoom(room) {
    this._data.rooms.push(room);
    this._save(); this._notify('rooms:add', room); return room;
  }
  updateRoom(id, fields) {
    const r = this.getRoom(id); if(!r) return false;
    // Prevent Managers from modifying rooms of other hotels
    try {
      const actor = window?.App?.currentUser;
      if(actor && actor.role === 'Manager' && r.hotelId !== actor.hotelId) return false;
    } catch(e){}
    Object.assign(r, fields);
    this._save(); this._notify('rooms:update', r); return true;
  }
  updateRoomStatus(id, status) {
    return this.updateRoom(id, {status});
  }
  deleteRoom(id) {
    const r = this.getRoom(id); if(!r) return false;
    try {
      const actor = window?.App?.currentUser;
      if(actor && actor.role === 'Manager' && r.hotelId !== actor.hotelId) return false;
    } catch(e){}
    this._data.rooms = this._data.rooms.filter(r=>r.id!==id);
    this._save(); this._notify('rooms:delete', id); return true;
  }

  // ── Guest CRUD ────────────────────────────────────────────
  addGuest(guest) {
    this._data.guests.push(guest);
    this._save(); this._notify('guests:add', guest); return guest;
  }
  updateGuest(id, fields) {
    const g = this.getGuest(id); if(!g) return false;
    Object.assign(g, fields);
    this._save(); this._notify('guests:update', g); return true;
  }
  deleteGuest(id) {
    this._data.guests = this._data.guests.filter(g=>g.id!==id);
    this._save(); this._notify('guests:delete', id); return true;
  }
  addLoyaltyPoints(id, pts) {
    const g = this.getGuest(id); if(!g) return false;
    g.loyaltyPoints += pts;
    // Auto-upgrade tier
    if(g.loyaltyPoints>=20000) g.loyaltyTier='Diamond';
    else if(g.loyaltyPoints>=10000) g.loyaltyTier='Platinum';
    else if(g.loyaltyPoints>=3000)  g.loyaltyTier='Gold';
    else if(g.loyaltyPoints>=500)   g.loyaltyTier='Silver';
    this._save(); this._notify('guests:update', g); return true;
  }

  // ── Booking CRUD ──────────────────────────────────────────
  addBooking(booking) {
    // Prevent Managers from creating bookings for other hotels
    try {
      const actor = window?.App?.currentUser;
      if(actor && actor.role === 'Manager' && booking.hotelId !== actor.hotelId) return null;
    } catch(e){}
    this._data.bookings.push(booking);
    this._save(); this._notify('bookings:add', booking); return booking;
  }
  updateBooking(id, fields) {
    const b = this.getBooking(id); if(!b) return false;
    // Prevent Managers from modifying bookings of other hotels
    try {
      const actor = window?.App?.currentUser;
      if(actor && actor.role === 'Manager' && b.hotelId !== actor.hotelId) return false;
    } catch(e){}
    const prevStatus = b.status;
    Object.assign(b, fields);
    this._save();
    this._notify('bookings:update', {booking:b, prevStatus});
    return true;
  }
  deleteBooking(id) {
    const b = this.getBooking(id); if(!b) return false;
    try {
      const actor = window?.App?.currentUser;
      if(actor && actor.role === 'Manager' && b.hotelId !== actor.hotelId) return false;
    } catch(e){}
    this._data.bookings = this._data.bookings.filter(b=>b.id!==id);
    this._save(); this._notify('bookings:delete', id); return true;
  }

  // ── Booking State Machine ─────────────────────────────────
  bookingAction(id, action) {
    const b = this.getBooking(id); if(!b) return {ok:false,msg:'Không tìm thấy booking'};
    const transitions = {
      confirm:  {from:['pending'],          to:'confirmed'},
      checkin:  {from:['confirmed'],        to:'checked_in'},
      checkout: {from:['checked_in'],       to:'checked_out'},
      cancel:   {from:['pending','confirmed'],to:'cancelled'},
    };
    const t = transitions[action];
    if(!t) return {ok:false,msg:'Hành động không hợp lệ'};
    if(!t.from.includes(b.status)) return {ok:false,msg:`Không thể ${action} ở trạng thái "${b.status}"`};

    b.status = t.to;
    // Side effects
    if(action==='checkin')  this.updateRoomStatus(b.roomId,'occupied');
    if(action==='checkout') {
      this.updateRoomStatus(b.roomId,'available');
      // Auto-create invoice if not exists
      if(!this._data.invoices.find(i=>i.bookingId===id)) {
        const tax = b.total * 0.1;
        const grand = b.total + tax;
        this.addInvoice({
          id: this.nextId('INV', this._data.invoices),
          bookingId:id, guestId:b.guestId, staffId:b.staffId||'S004',
          issueDate:new Date().toISOString().slice(0,10),
          dueDate:new Date().toISOString().slice(0,10),
          roomTotal: b.roomRate*b.nights, serviceTotal:b.serviceTotal,
          discount:b.discount, tax:Math.round(tax), grandTotal:Math.round(grand),
          status:'pending', paymentMethod:'Chưa thanh toán'
        });
      }
      // Add loyalty points (10 pts per 100k spent)
      this.addLoyaltyPoints(b.guestId, Math.floor(b.total/100000)*10);
    }
    if(action==='cancel') this.updateRoomStatus(b.roomId,'available');

    this._save();
    this._notify('bookings:action', {id,action,booking:b});
    return {ok:true, booking:b};
  }

  // ── Invoice CRUD ──────────────────────────────────────────
  addInvoice(inv) {
    try { const actor = window?.App?.currentUser; if(actor && actor.role === 'Accountant') return null; } catch(e){}
    this._data.invoices.push(inv);
    this._save(); this._notify('invoices:add', inv); return inv;
  }
  updateInvoice(id, fields) {
    const inv = this.getInvoice(id); if(!inv) return false;
    try { const actor = window?.App?.currentUser; if(actor && actor.role === 'Manager' && inv.hotelId && inv.hotelId !== actor.hotelId) return false; } catch(e){}
    Object.assign(inv, fields);
    this._save(); this._notify('invoices:update', inv); return true;
  }
  markInvoicePaid(id, paymentMethod) {
    return this.updateInvoice(id, {status:'paid', paymentMethod,
      paidDate:new Date().toISOString().slice(0,10)});
  }

  // ── Staff CRUD ────────────────────────────────────────────
  addStaff(s) {
    // Prevent Managers from adding staff to other hotels or creating Boss accounts
    try {
      const actor = window?.App?.currentUser;
      if(actor && actor.role === 'Manager') {
        if(s.hotelId !== actor.hotelId) return null;
        if(s.role === 'Boss') return null;
      }
    } catch(e){}
    this._data.staff.push(s);
    this._save(); this._notify('staff:add', s); return s;
  }
  updateStaff(id, fields) {
    const s = this.getStaff(id); if(!s) return false;
    try {
      const actor = window?.App?.currentUser;
      if(actor && actor.role === 'Manager' && s.hotelId !== actor.hotelId) return false;
      if(actor && actor.role === 'Manager' && fields.role === 'Boss') return false;
    } catch(e){}
    Object.assign(s, fields);
    this._save(); this._notify('staff:update', s); return true;
  }
  deleteStaff(id) {
    const s = this.getStaff(id); if(!s) return false;
    try {
      const actor = window?.App?.currentUser;
      if(actor && actor.role === 'Manager' && s.hotelId !== actor.hotelId) return false;
    } catch(e){}
    this._data.staff = this._data.staff.filter(s=>s.id!==id);
    this._save(); this._notify('staff:delete', id); return true;
  }

  // ── Service CRUD ──────────────────────────────────────────
  addService(svc) {
    try { const actor = window?.App?.currentUser; if(actor && actor.role === 'Manager') return null; } catch(e){}
    this._data.services.push(svc);
    this._save(); this._notify('services:add', svc); return svc;
  }
  updateService(id, fields) {
    const s = this.getService(id); if(!s) return false;
    try { const actor = window?.App?.currentUser; if(actor && actor.role === 'Manager') return false; } catch(e){}
    Object.assign(s, fields);
    this._save(); this._notify('services:update', s); return true;
  }
  deleteService(id) {
    try { const actor = window?.App?.currentUser; if(actor && actor.role === 'Manager') return false; } catch(e){}
    this._data.services = this._data.services.filter(s=>s.id!==id);
    this._save(); this._notify('services:delete', id); return true;
  }

  // ── Search ────────────────────────────────────────────────
  searchGuests(q) {
    const lq = (typeof normalizeText === 'function') ? normalizeText(q) : (q||'').toLowerCase();
    return this._data.guests.filter(g => {
      const full = (g.firstName+' '+g.lastName+' '+g.phone+' '+g.email+' '+g.cccd+' '+g.id);
      const norm = (typeof normalizeText === 'function') ? normalizeText(full) : full.toLowerCase();
      return norm.includes(lq);
    });
  }

  // ── Analytics ─────────────────────────────────────────────
  dashboardStats() {
    const rooms    = this._data.rooms;
    const bookings = this._data.bookings;
    const guests   = this._data.guests;
    const invoices = this._data.invoices;

    const total = rooms.length;
    const avail = rooms.filter(r=>r.status==='available').length;
    const occup = rooms.filter(r=>r.status==='occupied').length;
    const maint = rooms.filter(r=>r.status==='maintenance').length;
    const reserved = rooms.filter(r=>r.status==='reserved').length;
    const occupancyRate = total ? ((occup/total)*100).toFixed(1) : '0';

    const active     = bookings.filter(b=>['confirmed','checked_in','pending'].includes(b.status)).length;
    const checkedIn  = bookings.filter(b=>b.status==='checked_in').length;
    const today      = new Date().toISOString().slice(0,10);
    const todayOut   = bookings.filter(b=>b.checkoutDate===today).length;
    const todayIn    = bookings.filter(b=>b.checkinDate===today).length;
    const pending    = bookings.filter(b=>b.status==='pending').length;

    const paid    = invoices.filter(i=>i.status==='paid');
    const paidRev = paid.reduce((s,i)=>s+i.grandTotal,0);
    const pendInv = invoices.filter(i=>i.status==='pending').length;

    const now = new Date();
    const monthRev = bookings.filter(b=>{
      const d = new Date(b.checkinDate);
      return ['checked_out','checked_in'].includes(b.status) &&
             d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();
    }).reduce((s,b)=>s+b.total,0);

    const totalRev = bookings.filter(b=>['checked_out','checked_in'].includes(b.status))
                             .reduce((s,b)=>s+b.total,0);

    return {
      total,avail,occup,maint,reserved,occupancyRate,
      active,checkedIn,todayOut,todayIn,pending,
      totalGuests:guests.length,
      vipGuests:guests.filter(g=>g.type==='VIP').length,
      totalRev,monthRev,paidRev,pendInv,
    };
  }

  monthlyRevenue(year=new Date().getFullYear()) {
    const months = Array.from({length:12},(_,i)=>({
      month:i+1,
      label:['T1','T2','T3','T4','T5','T6','T7','T8','T9','T10','T11','T12'][i],
      revenue:0, bookings:0, roomRevenue:0, serviceRevenue:0
    }));
    this._data.bookings.forEach(b=>{
      if(!['checked_out','checked_in'].includes(b.status)) return;
      const d = new Date(b.checkinDate);
      if(d.getFullYear()!==year) return;
      const m = months[d.getMonth()];
      m.revenue       += b.total;
      m.bookings      += 1;
      m.roomRevenue   += b.roomRate * b.nights;
      m.serviceRevenue+= b.serviceTotal;
    });
    return months;
  }

  revenueByHotel() {
    return this._data.hotels.map(h=>{
      const bks = this._data.bookings.filter(b=>b.hotelId===h.id&&['checked_out','checked_in'].includes(b.status));
      return {
        hotelId:h.id, name:h.name, type:h.type,
        revenue: bks.reduce((s,b)=>s+b.total,0),
        bookings:bks.length,
        nights:  bks.reduce((s,b)=>s+b.nights,0),
      };
    }).sort((a,b)=>b.revenue-a.revenue);
  }

  revenueByRoomType() {
    return ['Standard','Deluxe','Suite'].map(type=>{
      const rooms = this._data.rooms.filter(r=>r.type===type);
      const bks   = this._data.bookings.filter(b=>rooms.some(r=>r.id===b.roomId)&&['checked_out','checked_in'].includes(b.status));
      return {type, count:rooms.length, bookings:bks.length, revenue:bks.reduce((s,b)=>s+b.total,0)};
    });
  }
}

// ── Singleton export ─────────────────────────────────────────
const DB = new SharedDataStore();

// ── Expose for legacy compat ─────────────────────────────────
// Keep old DB.auth(), DB.addGuest() etc. still working
DB.auth = (u,p) => DB.authStaff(u,p);