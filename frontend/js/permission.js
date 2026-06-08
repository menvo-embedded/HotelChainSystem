// ============================================================
//  permissions.js — Role-Based Access Control (RBAC)
//  LuxeStay Hotel Chain System v2
// ============================================================
'use strict';

const PERMISSIONS = {
  // ── Boss: quyền cao nhất ───────────────────────────────────
  Boss: {
    label: 'Giám đốc',
    icon: 'fa-crown',
    color: '#7c3aed',
    nav: ['dashboard','booking','rooms','guests','services','invoices','staff','reports'],
    can: {
      viewDashboard:   true,
      createBooking:   true,
      editBooking:     true,
      cancelBooking:   true,
      checkinCheckout: true,
      viewRooms:       true,
      editRooms:       true,
      viewGuests:      true,
      editGuests:      true,
      viewServices:    true,
      editServices:    true,
      viewInvoices:    true,
      editInvoices:    true,
      viewStaff:       true,
      editStaff:       true,
      viewReports:     true,
      viewFinance:     true,
    }
  },

  // ── Manager: toàn quyền ──────────────────────────────────
  Manager: {
    label: 'Quản lý',
    icon: 'fa-user-tie',
    color: '#6366f1',
    nav: ['dashboard','booking','rooms','guests','services','invoices','staff','reports'],
    can: {
      viewDashboard:   true,
      createBooking:   true,   // đặt phòng cho khách
      editBooking:     true,
      cancelBooking:   true,
      checkinCheckout: true,
      viewRooms:       true,
      editRooms:       true,
      viewGuests:      true,
      editGuests:      true,
      viewServices:    true,
      editServices:    true,
      viewInvoices:    true,
      editInvoices:    true,   // xác nhận thanh toán
      viewStaff:       true,
      editStaff:       true,   // thêm/sửa/xóa nhân viên
      viewReports:     true,
      viewFinance:     true,
    }
  },

  // ── Receptionist: đặt phòng, check-in/out, khách hàng ──
  Receptionist: {
    label: 'Lễ tân',
    icon: 'fa-person-booth',
    color: '#3b82f6',
    nav: ['dashboard','booking','rooms','guests','services'],
    can: {
      viewDashboard:   true,
      createBooking:   true,   // ✅ được tạo booking
      editBooking:     true,
      cancelBooking:   true,
      checkinCheckout: true,
      viewRooms:       true,
      editRooms:       false,
      viewGuests:      true,
      editGuests:      true,
      viewServices:    true,
      editServices:    false,
      viewInvoices:    false,  // ❌ không xem hóa đơn
      editInvoices:    false,
      viewStaff:       true,   // chỉ xem
      editStaff:       false,  // ❌ không sửa/xóa nhân viên
      viewReports:     false,
      viewFinance:     false,
    }
  },

  // ── Housekeeping: chỉ quản lý trạng thái phòng ──────────
  Housekeeping: {
    label: 'Buồng phòng',
    icon: 'fa-broom',
    color: '#10b981',
    nav: ['dashboard','rooms'],
    can: {
      viewDashboard:   true,
      createBooking:   false,
      editBooking:     false,
      cancelBooking:   false,
      checkinCheckout: false,
      viewRooms:       true,
      editRooms:       true,   // cập nhật trạng thái phòng
      viewGuests:      false,
      editGuests:      false,
      viewServices:    false,
      editServices:    false,
      viewInvoices:    false,
      editInvoices:    false,
      viewStaff:       true,   // chỉ xem
      editStaff:       false,
      viewReports:     false,
      viewFinance:     false,
    }
  },

  // ── Accountant: tài chính, hóa đơn, báo cáo ─────────────
  Accountant: {
    label: 'Kế toán',
    icon: 'fa-calculator',
    color: '#f59e0b',
    nav: ['dashboard','invoices','reports','bookings_readonly'],
    can: {
      viewDashboard:   true,
      createBooking:   false,  // ❌ không tạo booking
      editBooking:     false,
      cancelBooking:   false,
      checkinCheckout: false,
      viewRooms:       true,   // chỉ xem
      editRooms:       false,
      viewGuests:      true,   // chỉ xem
      editGuests:      false,
      viewServices:    true,
      editServices:    false,
      viewInvoices:    true,   // ✅ xem hóa đơn
      editInvoices:    false,  // ❌ không tạo/hủy hóa đơn
      viewStaff:       true,   // chỉ xem
      editStaff:       false,  // ❌ không sửa/xóa nhân viên
      viewReports:     true,   // ✅ xem báo cáo tài chính
      viewFinance:     true,
    }
  }
};

// ── RBAC Helper ───────────────────────────────────────────────
const RBAC = {
  getConfig(role) {
    return PERMISSIONS[role] || PERMISSIONS.Receptionist;
  },
  can(role, permission) {
    const cfg = this.getConfig(role);
    return cfg.can[permission] === true;
  },
  getNavItems(role) {
    return this.getConfig(role).nav;
  },
  getLabel(role) {
    return this.getConfig(role).label;
  },
  // Build nav visibility map for a role
  navMap(role) {
    const cfg = this.getConfig(role);
    return {
      dashboard: true,
      booking:   cfg.can.createBooking || cfg.can.checkinCheckout,
      rooms:     cfg.can.viewRooms,
      guests:    cfg.can.viewGuests,
      services:  cfg.can.viewServices,
      invoices:  cfg.can.viewInvoices,
      staff:     cfg.can.viewStaff,
      reports:   cfg.can.viewReports,
    };
  },
};