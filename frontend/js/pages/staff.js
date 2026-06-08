// ============================================================
//  staff.js — Quản lý Nhân viên
// ============================================================
'use strict';

Pages['staff'] = function(container) {
  let searchQ = '', filterRole = 'all', filterHotel = 'all';
  let _staffSearchDebounce = null;

  function getBaseStaff() {
    const user = App.currentUser;
    if (user?.role === 'Manager') return DB.staff.filter(s => s.hotelId === user.hotelId);
    return DB.staff;
  }

  function getStaff() {
    const user = App.currentUser;
    return getBaseStaff().filter(s => {
      if (filterRole  !== 'all' && s.role    !== filterRole)  return false;
      if (user?.role !== 'Manager' && filterHotel !== 'all' && s.hotelId !== filterHotel) return false;
      if (searchQ) {
        const q = normalizeText(searchQ);
        const full = normalizeText(s.firstName+' '+s.lastName+' '+s.id+' '+s.username+' '+s.phone);
        if(!full.includes(q)) return false;
      }
      return true;
    });
  }

  const roleConfig = {
    Boss:         { color:'#7c3aed', bg:'rgba(124,58,237,0.15)', icon:'fa-crown',         label:'Giám đốc' },
    Manager:      { color:'#6366f1', bg:'rgba(99,102,241,0.15)',  icon:'fa-user-tie',      label:'Quản lý' },
    Receptionist: { color:'#3b82f6', bg:'rgba(59,130,246,0.15)',  icon:'fa-person-booth',  label:'Lễ tân' },
    Housekeeping: { color:'#10b981', bg:'rgba(16,185,129,0.15)',  icon:'fa-broom',         label:'Buồng phòng' },
    Accountant:   { color:'#f59e0b', bg:'rgba(245,158,11,0.15)', icon:'fa-calculator',    label:'Kế toán' },
  };

  function getRoleTag(role) {
    const c = roleConfig[role] || { color:'#94a3b8', bg:'rgba(148,163,184,0.15)', icon:'fa-user', label:role };
    return `<span class="badge" style="background:${c.bg};color:${c.color}"><i class="fa-solid ${c.icon}"></i> ${c.label}</span>`;
  }

  function render() {
    const baseStaff = getBaseStaff();
    const staff   = getStaff();
    const canManageStaff = App.currentUser?.role==='Boss' || App.currentUser?.role==='Manager';
    const roleCounts = Object.keys(roleConfig).reduce((o,r)=>{ o[r]=baseStaff.filter(s=>s.role===r).length; return o; }, {});
    const totalSalary = baseStaff.reduce((s,x)=>s+x.salary, 0);

    container.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title"><i class="fa-solid fa-id-badge" style="color:var(--brand-primary);margin-right:8px"></i>Nhân viên</div>
        <div class="page-subtitle">${baseStaff.length} nhân viên · Tổng lương: ${fmt.moneyShort(totalSalary)}/tháng</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm" onclick="exportStaff()"><i class="fa-solid fa-file-export"></i> Xuất</button>
        ${canManageStaff ? `<button class="btn btn-primary" onclick="openAddStaff()"><i class="fa-solid fa-user-plus"></i> Thêm nhân viên</button>` : ''}
      </div>
    </div>

    <!-- Role KPI Cards -->
    <div class="grid-4" style="margin-bottom:20px">
      ${Object.entries(roleConfig).map(([role,c])=>`
      <div class="stat-card" style="cursor:pointer;border-left:3px solid ${c.color}" onclick="setRoleFilter('${role}')">
        <div class="stat-card-left">
          <div class="stat-label">${c.label}</div>
          <div class="stat-value" style="color:${c.color}">${roleCounts[role]||0}</div>
          <div class="stat-trend">nhân viên</div>
        </div>
        <div class="stat-icon" style="background:${c.bg};color:${c.color}"><i class="fa-solid ${c.icon}"></i></div>
      </div>`).join('')}
    </div>

    <!-- Toolbar -->
    <div class="card" style="margin-bottom:20px">
      <div class="card-body" style="padding:12px 16px">
        <div class="toolbar">
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" id="staff-search" placeholder="Tìm tên, mã NV, username, SĐT..." value="${searchQ}">
          </div>
          <select class="filter-select" id="filter-role">
            <option value="all">Tất cả chức vụ</option>
            ${Object.entries(roleConfig).map(([r,c])=>`<option value="${r}" ${filterRole===r?'selected':''}>${c.label}</option>`).join('')}
          </select>
          <select class="filter-select" id="filter-hotel-s">
            <option value="all">Tất cả chi nhánh</option>
            ${DB.hotels.map(h=>`<option value="${h.id}" ${filterHotel===h.id?'selected':''}>${h.name}</option>`).join('')}
          </select>
        </div>
      </div>
    </div>

    <!-- Staff Cards Grid -->
    ${staff.length === 0
      ? `<div class="empty-state"><i class="fa-solid fa-users-slash"></i><h4>Không tìm thấy nhân viên</h4><p>Thử thay đổi bộ lọc hoặc từ khoá</p></div>`
      : `<div class="grid-3 stagger-children">
          ${staff.map(s => {
            const hotel = DB.getHotel(s.hotelId);
            const c = roleConfig[s.role] || roleConfig.Manager;
            const bk = DB.bookings.filter(b=>b.staffId===s.id).length;
            return `
            <div class="card" style="transition:var(--t-base);cursor:pointer;overflow:visible" onclick="openStaffDetail('${s.id}')">
              <div style="padding:20px 20px 0">
                <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:14px">
                  <div style="display:flex;align-items:center;gap:12px">
                    <div style="width:48px;height:48px;border-radius:50%;background:linear-gradient(135deg,${c.color},${c.color}88);display:flex;align-items:center;justify-content:center;font-size:1.2rem;font-weight:800;color:#fff;flex-shrink:0;border:2px solid ${c.color}44">
                      ${s.firstName[0]}
                    </div>
                    <div>
                      <div style="font-weight:700;font-size:0.95rem">${s.lastName} ${s.firstName}</div>
                      <div style="font-size:0.72rem;color:var(--text-muted)">@${s.username}</div>
                    </div>
                  </div>
                  ${s.id===App.currentUser?.id?`<span style="font-size:0.65rem;padding:2px 8px;background:rgba(99,102,241,0.15);color:#818cf8;border-radius:var(--r-full);border:1px solid rgba(99,102,241,0.2)">Bạn</span>`:''}
                </div>
                <div style="margin-bottom:12px">${getRoleTag(s.role)}</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:0.78rem;color:var(--text-secondary);margin-bottom:14px">
                  <div><i class="fa-solid fa-hotel" style="width:14px;color:${c.color}"></i> ${hotel?.name||s.hotelId}</div>
                  <div><i class="fa-solid fa-clock" style="width:14px;color:${c.color}"></i> Ca ${s.shift}</div>
                  <div><i class="fa-solid fa-phone" style="width:14px;color:${c.color}"></i> ${s.phone}</div>
                  <div><i class="fa-solid fa-calendar-day" style="width:14px;color:${c.color}"></i> ${bk} booking</div>
                </div>
              </div>
              <div class="room-card-footer" style="justify-content:space-between">
                <span style="font-size:0.8rem;font-weight:700;color:${c.color}">${fmt.moneyShort(s.salary)}/tháng</span>
                <div style="display:flex;gap:4px" onclick="event.stopPropagation()">
                  <button class="btn btn-icon-sm btn-ghost" onclick="openStaffDetail('${s.id}')" title="Chi tiết"><i class="fa-solid fa-eye"></i></button>
                  ${((App.currentUser?.role==='Boss') || (App.currentUser?.role==='Manager' && s.hotelId===App.currentUser?.hotelId)) ? `<button class="btn btn-icon-sm btn-ghost" onclick="openEditStaff('${s.id}')" title="Sửa"><i class="fa-solid fa-pen"></i></button>` : ''}
                  ${((App.currentUser?.role==='Boss') || (App.currentUser?.role==='Manager' && s.hotelId===App.currentUser?.hotelId)) && s.id!==App.currentUser?.id ? `<button class="btn btn-icon-sm btn-ghost" style="color:var(--brand-danger)" onclick="deleteStaff('${s.id}')" title="Xoá"><i class="fa-solid fa-trash"></i></button>` : ''}
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>`
    }
    <div style="margin-top:12px;text-align:right;font-size:0.78rem;color:var(--text-muted)">Hiển thị ${staff.length}/${baseStaff.length} nhân viên</div>`;

    const staffSearchEl = document.getElementById('staff-search');
    if (staffSearchEl) {
      let composingStaff = false;
      staffSearchEl.addEventListener('compositionstart', ()=>{ composingStaff = true; });
      staffSearchEl.addEventListener('compositionend', (e)=>{ composingStaff = false; searchQ = e.target.value; clearTimeout(_staffSearchDebounce); render(); });
      staffSearchEl.addEventListener('input', e=>{ searchQ = e.target.value; if (composingStaff) return; clearTimeout(_staffSearchDebounce); _staffSearchDebounce = setTimeout(()=>{ render(); }, 160); });
    }
    document.getElementById('filter-role').addEventListener('change', e=>{filterRole=e.target.value;render();});
    document.getElementById('filter-hotel-s').addEventListener('change', e=>{filterHotel=e.target.value;render();});
  }

  window.setRoleFilter = r => { filterRole=(filterRole===r?'all':r); render(); };

  function staffForm(s={}) {
    return `<div class="form-grid">
      <div class="form-group-modal">
        <label class="form-label">Mã nhân viên <span class="required">*</span></label>
        <input class="form-input" id="sf-id" value="${s.id||''}" placeholder="S007" ${s.id?'readonly':''}>
      </div>
      <div class="form-group-modal">
        <label class="form-label">Chức vụ <span class="required">*</span></label>
        <select class="form-select" id="sf-role">
          ${Object.entries(roleConfig)
            .filter(([r]) => !(App.currentUser?.role==='Manager' && ['Boss','Manager'].includes(r)))
            .map(([r,c])=>`<option value="${r}" ${s.role===r?'selected':''}>${c.label}</option>`).join('')}
        </select>
      </div>
      <div class="form-group-modal">
        <label class="form-label">Họ & đệm <span class="required">*</span></label>
        <input class="form-input" id="sf-ln" value="${s.lastName||''}" placeholder="Nguyễn Thị">
      </div>
      <div class="form-group-modal">
        <label class="form-label">Tên <span class="required">*</span></label>
        <input class="form-input" id="sf-fn" value="${s.firstName||''}" placeholder="Hoa">
      </div>
      <div class="form-group-modal">
        <label class="form-label">Username <span class="required">*</span></label>
        <input class="form-input" id="sf-user" value="${s.username||''}" placeholder="hoa.nt">
      </div>
      <div class="form-group-modal">
        <label class="form-label">Mật khẩu <span class="required">*</span></label>
        <input class="form-input" id="sf-pass" type="text" value="${s.password||''}" placeholder="Nhập mật khẩu">
      </div>
      <div class="form-group-modal">
        <label class="form-label">Ngày sinh</label>
        <input class="form-input" id="sf-dob" value="${s.dob||''}" placeholder="dd/mm/yyyy">
      </div>
      <div class="form-group-modal">
        <label class="form-label">Giới tính</label>
        <select class="form-select" id="sf-gender">
          <option value="Nam" ${s.gender==='Nam'?'selected':''}>Nam</option>
          <option value="Nữ"  ${s.gender==='Nữ' ?'selected':''}>Nữ</option>
        </select>
      </div>
      <div class="form-group-modal">
        <label class="form-label">Số điện thoại <span class="required">*</span></label>
        <input class="form-input" id="sf-phone" value="${s.phone||''}" placeholder="0901234567">
      </div>
      <div class="form-group-modal">
        <label class="form-label">Email</label>
        <input class="form-input" id="sf-email" type="email" value="${s.email||''}" placeholder="email@luxestay.vn">
      </div>
      <div class="form-group-modal">
        <label class="form-label">Lương (VNĐ/tháng) <span class="required">*</span></label>
        <input class="form-input" id="sf-salary" type="number" value="${s.salary||''}" placeholder="9000000">
      </div>
      <div class="form-group-modal">
        <label class="form-label">Ca làm việc</label>
        <select class="form-select" id="sf-shift">
          ${['Morning','Evening','Night','Full'].map(sh=>`<option value="${sh}" ${s.shift===sh?'selected':''}>${{Morning:'Sáng',Evening:'Chiều',Night:'Đêm',Full:'Full-time'}[sh]||sh}</option>`).join('')}
        </select>
      </div>
      <div class="form-group-modal">
        <label class="form-label">Chi nhánh <span class="required">*</span></label>
        <select class="form-select" id="sf-hotel" ${App.currentUser?.role==='Manager'?'disabled':''}>
          ${DB.hotels
            .filter(h => App.currentUser?.role !== 'Manager' || h.id === App.currentUser.hotelId)
            .map(h=>`<option value="${h.id}" ${(s.hotelId || App.currentUser?.hotelId)===h.id?'selected':''}>${h.name}</option>`).join('')}
        </select>
        ${App.currentUser?.role==='Manager'?'<div class="form-note">Quản lý chỉ được thêm/sửa nhân viên thuộc chi nhánh của mình</div>':''}
      </div>
      <div class="form-group-modal">
        <label class="form-label">Ngày vào làm</label>
        <input class="form-input" id="sf-hire" value="${s.hireDate||new Date().toISOString().slice(0,10)}">
      </div>
    </div>`;
  }

  function userCanManageStaff() {
    return App.currentUser?.role === 'Boss' || App.currentUser?.role === 'Manager';
  }

  window.openAddStaff = () => {
    if (!userCanManageStaff()) { toast('error','Không có quyền','Chỉ Boss và Quản lý mới được thêm nhân viên'); return; }
    openModal('Thêm nhân viên mới', staffForm(),
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
       <button class="btn btn-primary" onclick="submitStaff()"><i class="fa-solid fa-user-plus"></i> Thêm</button>`, 'lg');
  };

  window.openEditStaff = id => {
    const s = DB.getStaff(id); if(!s) return;
    if (!(App.currentUser?.role==='Boss' || (App.currentUser?.role==='Manager' && s.hotelId===App.currentUser?.hotelId))) {
      toast('error','Không có quyền','Chỉ Boss hoặc Quản lý chi nhánh mới được sửa nhân viên này'); return;
    }
    openModal(`Chỉnh sửa — ${s.lastName} ${s.firstName}`, staffForm(s),
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
       <button class="btn btn-primary" onclick="submitStaff('${id}')"><i class="fa-solid fa-save"></i> Cập nhật</button>`, 'lg');
  };

  window.submitStaff = editId => {
    if (!userCanManageStaff()) { toast('error','Không có quyền','Chỉ Boss và Quản lý mới được lưu nhân viên'); return; }
    const id      = document.getElementById('sf-id').value.trim();
    const fn      = document.getElementById('sf-fn').value.trim();
    const ln      = document.getElementById('sf-ln').value.trim();
    const uname   = document.getElementById('sf-user').value.trim();
    const pass    = document.getElementById('sf-pass').value.trim();
    const phone   = document.getElementById('sf-phone').value.trim();
    const salary  = parseFloat(document.getElementById('sf-salary').value)||0;
    const role    = document.getElementById('sf-role').value;
    const hotelId = document.getElementById('sf-hotel').value;
    if (!id||!fn||!ln||!uname||!pass||!phone||!salary) {
      toast('error','Thiếu thông tin','Vui lòng điền đủ các trường bắt buộc'); return; }
    if (App.currentUser?.role==='Manager' && ['Boss','Manager'].includes(role)) {
      toast('error','Không hợp lệ','Quản lý chi nhánh không được tạo Boss hoặc Quản lý khác'); return; }
    if (App.currentUser?.role==='Manager' && hotelId!==App.currentUser?.hotelId) {
      toast('error','Không có quyền','Quản lý chỉ được thêm nhân viên cho chi nhánh của mình'); return; }
    const data = {
      id, role,
      firstName:fn, lastName:ln, username:uname, password:pass,
      dob:document.getElementById('sf-dob').value,
      gender:document.getElementById('sf-gender').value,
      phone, email:document.getElementById('sf-email').value,
      salary, shift:document.getElementById('sf-shift').value,
      hotelId,
      hireDate:document.getElementById('sf-hire').value,
    };
    if (editId) {
      const existing = DB.getStaff(editId);
      if (!existing) { toast('error','Nhân viên không tồn tại'); return; }
      if (App.currentUser?.role==='Manager' && existing.hotelId!==App.currentUser?.hotelId) {
        toast('error','Không có quyền','Quản lý không được sửa nhân viên chi nhánh khác'); return; }
      const updated = DB.updateStaff(editId, data);
      if(!updated) { toast('error','Không có quyền','Manager không thể chỉnh sửa nhân viên chi nhánh khác'); return; }
        toast('success','Cập nhật thành công', `${ln} ${fn} đã được cập nhật`);
        try{ Notifications.notify('staff_update','Nhân viên cập nhật', `${ln} ${fn}`, {staffId: editId}); }catch(e){}
    } else {
      if (DB.getStaff(id)) { toast('error','Trùng mã NV','Mã nhân viên đã tồn tại'); return; }
      if (DB.staff.find(s=>s.username===uname)) { toast('error','Trùng username','Username đã được sử dụng'); return; }
      const added = DB.addStaff(data);
      if(!added) { toast('error','Không có quyền','Manager không thể tạo nhân viên cho chi nhánh khác'); return; }
      toast('success','Thêm thành công', `${ln} ${fn} đã được thêm vào hệ thống`);
      try{ Notifications.notify('staff_add','Nhân viên mới', `${ln} ${fn}`, {staffId: id}); }catch(e){}
    }
    closeModalDirect(); render();
  };

  window.openStaffDetail = id => {
    const s = DB.getStaff(id); if(!s) return;
    const hotel  = DB.getHotel(s.hotelId);
    const bks    = DB.bookings.filter(b=>b.staffId===id);
    const c      = roleConfig[s.role]||roleConfig.Manager;
    const perms  = {
      Boss:        ['Quản lý toàn hệ thống','Quản lý nhân sự toàn bộ chi nhánh','Điều chỉnh giá phòng & dịch vụ','Xem báo cáo tài chính'],
      Manager:     ['Quản lý chi nhánh','Xem báo cáo chi nhánh','Quản lý nhân viên','Đặt phòng / Check-in / Check-out','Quản lý phòng & dịch vụ'],
      Receptionist:['Đặt phòng mới','Check-in / Check-out','Quản lý khách hàng','Xem hóa đơn'],
      Housekeeping:['Cập nhật trạng thái phòng','Báo cáo dọn phòng'],
      Accountant:  ['Xem hóa đơn','Báo cáo tài chính','Quản lý thu chi'],
    };

    openModal(`Hồ sơ nhân viên — ${s.lastName} ${s.firstName}`, `
      <div style="display:grid;grid-template-columns:200px 1fr;gap:20px">
        <div style="text-align:center">
          <div style="width:80px;height:80px;border-radius:50%;background:linear-gradient(135deg,${c.color},${c.color}66);display:flex;align-items:center;justify-content:center;font-size:2rem;font-weight:800;color:#fff;margin:0 auto 12px;border:3px solid ${c.color}44">${s.firstName[0]}</div>
          <div style="font-weight:700;font-size:1rem">${s.lastName} ${s.firstName}</div>
          <div style="margin:6px 0">${getRoleTag(s.role)}</div>
          <div style="font-size:0.75rem;color:var(--text-muted)">@${s.username}</div>
          <div style="margin-top:10px;font-size:1rem;font-weight:800;color:${c.color}">${fmt.money(s.salary)}<span style="font-size:0.7rem;font-weight:400">/tháng</span></div>
          ${s.id===App.currentUser?.id?`<div style="margin-top:8px"><span style="font-size:0.72rem;padding:3px 10px;background:rgba(99,102,241,0.15);color:#818cf8;border-radius:var(--r-full)">Tài khoản của bạn</span></div>`:''}
        </div>
        <div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:16px">
            ${[['Mã NV',s.id],['Chi nhánh',hotel?.name||s.hotelId],['Ngày sinh',s.dob],['Giới tính',s.gender],['Điện thoại',s.phone],['Email',s.email],['Ca làm',{Morning:'Sáng',Evening:'Chiều',Night:'Đêm',Full:'Full-time'}[s.shift]||s.shift],['Ngày vào làm',fmt.date(s.hireDate)],['Tổng booking phục vụ',bks.length+' lần']].map(([k,v])=>`
            <div style="padding:6px 0;border-bottom:1px solid var(--border)">
              <div style="font-size:0.7rem;color:var(--text-muted)">${k}</div>
              <div style="font-weight:600;font-size:0.83rem">${v||'—'}</div>
            </div>`).join('')}
          </div>
          <div style="font-size:0.75rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px">Quyền hạn</div>
          <div style="display:flex;flex-direction:column;gap:4px">
            ${(perms[s.role]||[]).map(p=>`<div style="font-size:0.8rem;display:flex;align-items:center;gap:6px"><i class="fa-solid fa-check-circle" style="color:${c.color}"></i>${p}</div>`).join('')}
          </div>
        </div>
      </div>`,
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Đóng</button>
       <button class="btn btn-primary" onclick="closeModalDirect();openEditStaff('${id}')"><i class="fa-solid fa-pen"></i> Chỉnh sửa</button>`, 'lg');
  };

  window.deleteStaff = id => {
    if (id === App.currentUser?.id) { toast('error','Không thể xoá','Không thể xoá tài khoản đang đăng nhập'); return; }
    const s = DB.getStaff(id); if(!s) return;
    if (!(App.currentUser?.role==='Boss' || (App.currentUser?.role==='Manager' && s.hotelId===App.currentUser?.hotelId))) {
      toast('error','Không có quyền','Chỉ Boss hoặc Quản lý chi nhánh của nhân viên mới được xóa'); return;
    }
    confirm_(`Xoá nhân viên`, `Xoá "${s.lastName} ${s.firstName}"? Thao tác không thể hoàn tác.`, ()=>{
      const deleted = DB.deleteStaff(id);
      if(!deleted) { toast('error','Không có quyền','Manager không thể xoá nhân viên chi nhánh khác'); render(); return; }
      toast('success','Đã xoá nhân viên');
      try{ Notifications.notify('staff_delete','Nhân viên bị xóa', `${s.lastName} ${s.firstName}`, {staffId:id}); }catch(e){}
      render();
    });
  };

  window.exportStaff = () => toast('info','Xuất danh sách','Đang chuẩn bị file xuất...');

  render();
};
