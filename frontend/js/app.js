// ============================================================
//  app.js — Core application: Auth · Router · Toast · Modal
//  LuxeStay Hotel Management System
// ============================================================
'use strict';

// ── State ─────────────────────────────────────────────────────
const App = {
  currentUser: null,
  currentPage: 'dashboard',
  isDark: true,
  sidebarCollapsed: false,
  pages: {},  // registered page renderers
};

// ── Format helpers ────────────────────────────────────────────
const fmt = {
  money(v)    { return new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(v); },
  moneyShort(v){ if(v>=1e9) return (v/1e9).toFixed(1)+' tỷ'; if(v>=1e6) return (v/1e6).toFixed(1)+' tr'; return fmt.money(v); },
  date(s)     { if(!s) return '—'; try { const d=new Date(s); return d.toLocaleDateString('vi-VN'); } catch{return s;} },
  dateTime(s) { if(!s) return '—'; try { const d=new Date(s); return d.toLocaleString('vi-VN'); } catch{return s;} },
  number(v)   { return new Intl.NumberFormat('vi-VN').format(v); },
  pct(v)      { return v.toFixed(1)+'%'; },
};

// ── Status helpers ────────────────────────────────────────────
const statusMap = {
  available:'badge-available',   occupied:'badge-occupied',
  maintenance:'badge-maintenance',reserved:'badge-reserved',
  pending:'badge-pending',       confirmed:'badge-confirmed',
  checked_in:'badge-checked_in', checked_out:'badge-checked_out',
  cancelled:'badge-cancelled',   paid:'badge-paid',            unpaid:'badge-unpaid',
};
const statusLabel = {
  available:'Còn trống', occupied:'Đã thuê', maintenance:'Bảo trì', reserved:'Đã đặt',
  pending:'Chờ xác nhận', confirmed:'Đã xác nhận',
  checked_in:'Đang lưu trú', checked_out:'Đã trả phòng', cancelled:'Đã huỷ',
  paid:'Đã thanh toán', unpaid:'Chưa thanh toán',
};
function badge(status) {
  const cls = statusMap[status] || 'badge-pending';
  const lbl = statusLabel[status] || status;
  return `<span class="badge ${cls}">${lbl}</span>`;
}
function tierBadge(tier) {
  const map = { Diamond:'badge-diamond', Platinum:'badge-platinum', Gold:'badge-gold', Silver:'tier-silver' };
  return `<span class="badge ${map[tier]||'badge-loyalty'}">${tier||'Standard'}</span>`;
}
function roleBadge(role) {
  const map = { Manager:'btn-primary', Boss:'btn-indigo', Receptionist:'btn-info', Housekeeping:'btn-warning', Accountant:'btn-success' };
  return `<span class="badge ${map[role]||'btn-secondary'}" style="background:rgba(99,102,241,0.15);color:#818cf8">${role}</span>`;
}

// ── Toast ─────────────────────────────────────────────────────
function toast(type, title, message='', duration=3500) {
  const icons = { success:'fa-circle-check', error:'fa-circle-xmark', warning:'fa-triangle-exclamation', info:'fa-circle-info' };
  const id = 'toast_'+Date.now();
  const el = document.createElement('div');
  el.className = `toast ${type}`; el.id = id;
  el.innerHTML = `
    <i class="fa-solid ${icons[type]||icons.info} toast-icon"></i>
    <div class="toast-message">
      <div class="toast-title">${title}</div>
      ${message?`<div class="toast-body">${message}</div>`:''}
    </div>
    <button class="toast-close" onclick="dismissToast('${id}')"><i class="fa-solid fa-xmark"></i></button>`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(()=>dismissToast(id), duration);
}
function dismissToast(id) {
  const el = document.getElementById(id);
  if(!el) return;
  el.classList.add('toast-out');
  setTimeout(()=>el.remove(), 300);
}

// ── Modal ─────────────────────────────────────────────────────
function openModal(title, bodyHTML, footerHTML='', size='') {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML  = bodyHTML;
  document.getElementById('modal-footer').innerHTML= footerHTML;
  const box = document.getElementById('modal-box');
  box.className = 'modal-box' + (size?' modal-'+size:'');
  document.getElementById('modal-overlay').classList.remove('hidden');
}
function closeModal(e) {
  if(e && e.target !== document.getElementById('modal-overlay')) return;
  closeModalDirect();
}
function closeModalDirect() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

// ── Confirm Dialog ────────────────────────────────────────────
let _confirmCb = null;
function confirm_(title, message, onOk, danger=true) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-message').textContent = message;
  const okBtn = document.getElementById('confirm-ok');
  okBtn.className = 'btn ' + (danger?'btn-danger':'btn-primary');
  _confirmCb = onOk;
  document.getElementById('confirm-overlay').classList.remove('hidden');
}
function confirmCancel() { document.getElementById('confirm-overlay').classList.add('hidden'); _confirmCb=null; }
function confirmOk() { if(_confirmCb) _confirmCb(); confirmCancel(); }
document.getElementById('confirm-ok')?.addEventListener('click', confirmOk);

// ── Auth ──────────────────────────────────────────────────────
function togglePassword() {
  const inp = document.getElementById('login-password');
  const icon = document.getElementById('eye-icon');
  if(inp.type==='password') { inp.type='text'; icon.className='fa-regular fa-eye-slash'; }
  else { inp.type='password'; icon.className='fa-regular fa-eye'; }
}

document.getElementById('login-form')?.addEventListener('submit', e=>{
  e.preventDefault();
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value.trim();
  const btn  = document.getElementById('login-btn');
  const err  = document.getElementById('login-error');
  btn.querySelector('.btn-text').classList.add('hidden');
  btn.querySelector('.btn-loader').classList.remove('hidden');
  setTimeout(()=>{
    const user = DB.auth(username, password);
    btn.querySelector('.btn-text').classList.remove('hidden');
    btn.querySelector('.btn-loader').classList.add('hidden');
    if(user) {
      App.currentUser = user;
      err.classList.add('hidden');
      document.getElementById('login-screen').classList.add('hidden');
      document.getElementById('main-app').classList.remove('hidden');
      initApp();
      toast('success', `Chào mừng, ${user.firstName}!`, user.role==='Manager'?'Đăng nhập với quyền Quản lý':'');
    } else {
      err.classList.remove('hidden');
    }
  }, 600);
});

function logout() {
  confirm_('Đăng xuất', 'Bạn có chắc muốn đăng xuất không?', ()=>{
    App.currentUser = null;
    document.getElementById('main-app').classList.add('hidden');
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('login-username').value='';
    document.getElementById('login-password').value='';
    toast('info','Đã đăng xuất','Hẹn gặp lại!');
  });
}

// ── App Init ──────────────────────────────────────────────────
function initApp() {
  const u = App.currentUser;
  // Update UI
  document.getElementById('user-name').textContent = u.firstName;
  const roleLabel = u.role==='Manager' ? 'Quản lý' : u.role==='Boss' ? 'Giám đốc' : u.role;
  document.getElementById('user-role').innerHTML = `<i class="fa-solid fa-circle status-online"></i> ${roleLabel}`;
  document.getElementById('user-avatar').textContent = u.firstName[0].toUpperCase();
  document.getElementById('topbar-name').textContent = u.firstName;
  document.getElementById('topbar-avatar').textContent = u.firstName[0].toUpperCase();

  // Permissions — ẩn/hiện nav dựa theo role (không xóa DOM để logout/login lại vẫn đúng)
  const allowedPages = App.getAllowedPages(u.role);
  document.querySelectorAll('.nav-item[data-page]').forEach(el => {
    const page = el.dataset.page;
    el.style.display = allowedPages.includes(page) ? '' : 'none';
  });
  // Ẩn luôn section admin nếu không phải Manager
  const adminSection = document.getElementById('nav-admin-section');
  if (adminSection) adminSection.style.display = (u.role === 'Manager' || u.role === 'Boss') ? '' : 'none';

  // Clock
  updateClock();
  setInterval(updateClock, 1000);

  navigate('dashboard');
}

function updateClock() {
  const now = new Date();
  const el = document.getElementById('topbar-clock');
  if(el) el.textContent = now.toLocaleDateString('vi-VN',{weekday:'short'}) + ' ' + now.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
}

// ── Role → allowed pages map ──────────────────────────────────
App.getAllowedPages = function(role) {
  const base = ['dashboard', 'booking', 'rooms', 'guests', 'services'];
  const byRole = {
    Boss:         [...base, 'invoices', 'staff', 'reports'],
    Manager:      [...base, 'invoices', 'staff', 'reports'],
    Receptionist: base,
    Housekeeping: ['dashboard', 'rooms'],
    Accountant:   ['dashboard', 'invoices', 'reports'],
  };
  return byRole[role] || base;
};

// ── Router ────────────────────────────────────────────────────
function navigate(page) {
  // Guard: chặn truy cập trang không có quyền
  if (App.currentUser) {
    const allowed = App.getAllowedPages(App.currentUser.role);
    if (!allowed.includes(page)) {
      toast('warning', 'Không có quyền truy cập', `Role "${App.currentUser.role}" không được vào trang này.`);
      return;
    }
  }
  App.currentPage = page;
  // Update nav active
  document.querySelectorAll('.nav-item').forEach(el=>{
    el.classList.toggle('active', el.dataset.page===page);
  });
  // Breadcrumb
  const labels = { dashboard:'Dashboard', booking:'Đặt phòng', rooms:'Quản lý phòng',
    guests:'Khách hàng', services:'Dịch vụ', invoices:'Hóa đơn', staff:'Nhân viên', reports:'Báo cáo' };
  document.getElementById('breadcrumb').innerHTML = `<span>${labels[page]||page}</span>`;

  const area = document.getElementById('page-area');
  area.innerHTML = `<div class="flex-center" style="height:200px"><div class="spinner"></div></div>`;
  setTimeout(()=>{
    area.innerHTML = '';
    area.className = 'page-area page-enter';
    const renderer = Pages[page];
    if(renderer) renderer(area);
    else area.innerHTML = `<div class="empty-state"><i class="fa-solid fa-hammer"></i><h4>Đang phát triển</h4><p>Tính năng "${page}" sắp ra mắt.</p></div>`;
  }, 150);
}

// ── Sidebar ───────────────────────────────────────────────────
function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  if(window.innerWidth <= 768) { sb.classList.toggle('mobile-open'); }
  else { App.sidebarCollapsed = !App.sidebarCollapsed; sb.classList.toggle('collapsed', App.sidebarCollapsed); }
}

// ── Theme ─────────────────────────────────────────────────────
function toggleTheme() {
  App.isDark = !App.isDark;
  document.getElementById('app-body').className = App.isDark ? 'dark-mode' : 'light-mode';
  document.getElementById('theme-icon').className = App.isDark ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
  document.querySelector('.btn-theme span').textContent = App.isDark ? 'Dark Mode' : 'Light Mode';
}

// ── Sidebar search filter ─────────────────────────────────────
const _sbSearch = document.getElementById('sidebar-search-input');
if (_sbSearch) {
  let _sbComposing = false;
  _sbSearch.addEventListener('compositionstart', ()=>{ _sbComposing = true; });
  _sbSearch.addEventListener('compositionend', (e)=>{ _sbComposing = false; const q = normalizeText(e.target.value); document.querySelectorAll('.nav-item').forEach(item=>{ const label = normalizeText(item.querySelector('span')?.textContent||''); item.style.display = (!q || label.includes(q)) ? '' : 'none'; }); });
  _sbSearch.addEventListener('input', e=>{ if(_sbComposing) return; const q = normalizeText(e.target.value); document.querySelectorAll('.nav-item').forEach(item=>{ const label = normalizeText(item.querySelector('span')?.textContent||''); item.style.display = (!q || label.includes(q)) ? '' : 'none'; }); });
}

// ── Notification / Settings / Profile (placeholder) ──────────
function openNotifications() { toast('info','Thông báo','Không có thông báo mới.'); }
function openSettings() { toast('info','Cài đặt','Tính năng đang phát triển.'); }
function openProfile() { navigate('staff'); }

// ── Pages registry ────────────────────────────────────────────
const Pages = {};
