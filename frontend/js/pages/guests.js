// guests.js — Quản lý khách hàng
'use strict';

Pages['guests'] = function(container) {
  let searchQ = '', filterType = 'all', filterTier = 'all', sortBy = 'name';
  let _composingSearch = false;
  let _searchDebounce = null;

  function normalizeText(s) {
    if(!s) return '';
    try {
      return s.toString().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^\w\s@.-]/g,'').toLowerCase();
    } catch(e) {
      return s.toString().toLowerCase().replace(/[^\w\s@.-]/g,'');
    }
  }

  function getGuests() {
    return DB.guests.filter(g => {
      if (filterType !== 'all' && g.type !== filterType) return false;
      if (filterTier !== 'all' && g.loyaltyTier !== filterTier) return false;
      if (searchQ) {
        const q = normalizeText(searchQ);
        const full = normalizeText((g.firstName+' '+g.lastName+' '+g.phone+' '+g.email+' '+g.cccd));
        if (!full.includes(q)) return false;
      }
      return true;
    }).sort((a,b) => {
      if (sortBy === 'name') return (a.lastName+a.firstName).localeCompare(b.lastName+b.firstName);
      if (sortBy === 'points') return b.loyaltyPoints - a.loyaltyPoints;
      if (sortBy === 'created') return b.createdAt.localeCompare(a.createdAt);
      return 0;
    });
  }

  function guestTypeIcon(type) {
    if(type==='VIP') return '<i class="fa-solid fa-crown" style="color:#f59e0b"></i>';
    if(type==='Loyalty') return '<i class="fa-solid fa-star" style="color:#818cf8"></i>';
    return '<i class="fa-regular fa-user" style="color:var(--text-muted)"></i>';
  }

  function render() {
    const guests = getGuests();
    const vipCount     = DB.guests.filter(g=>g.type==='VIP').length;
    const loyaltyCount = DB.guests.filter(g=>g.type==='Loyalty').length;
    const totalPts     = DB.guests.reduce((s,g)=>s+g.loyaltyPoints,0);

    container.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title"><i class="fa-solid fa-users" style="color:var(--brand-primary);margin-right:8px"></i>Khách hàng</div>
        <div class="page-subtitle">${DB.guests.length} khách hàng · ${vipCount} VIP · ${loyaltyCount} Loyalty</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm"><i class="fa-solid fa-file-export"></i> Xuất</button>
        <button class="btn btn-primary" onclick="openAddGuest()"><i class="fa-solid fa-user-plus"></i> Thêm khách</button>
      </div>
    </div>

    <div class="grid-4" style="margin-bottom:20px">
      <div class="stat-card"><div class="stat-card-left"><div class="stat-label">Tổng khách hàng</div><div class="stat-value">${DB.guests.length}</div><div class="stat-trend">Tất cả loại</div></div><div class="stat-icon indigo"><i class="fa-solid fa-users"></i></div></div>
      <div class="stat-card"><div class="stat-card-left"><div class="stat-label">Khách VIP</div><div class="stat-value" style="color:#f59e0b">${vipCount}</div><div class="stat-trend">Diamond & Platinum+</div></div><div class="stat-icon amber"><i class="fa-solid fa-crown"></i></div></div>
      <div class="stat-card"><div class="stat-card-left"><div class="stat-label">Loyalty Member</div><div class="stat-value" style="color:#818cf8">${loyaltyCount}</div><div class="stat-trend">Có tích luỹ điểm</div></div><div class="stat-icon purple"><i class="fa-solid fa-star"></i></div></div>
      <div class="stat-card"><div class="stat-card-left"><div class="stat-label">Tổng điểm tích luỹ</div><div class="stat-value" style="font-size:1.3rem">${fmt.number(totalPts)}</div><div class="stat-trend">pts hệ thống</div></div><div class="stat-icon green"><i class="fa-solid fa-gem"></i></div></div>
    </div>

    <div class="card" style="margin-bottom:20px">
      <div class="card-body" style="padding:12px 16px">
        <div class="toolbar">
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" id="guest-search" placeholder="Tìm tên, SĐT, email, CCCD..." value="${searchQ}">
          </div>
          <select class="filter-select" id="filter-type">
            <option value="all">Tất cả loại</option>
            <option value="VIP" ${filterType==='VIP'?'selected':''}>VIP ⭐</option>
            <option value="Loyalty" ${filterType==='Loyalty'?'selected':''}>Loyalty</option>
            <option value="Regular" ${filterType==='Regular'?'selected':''}>Regular</option>
          </select>
          <select class="filter-select" id="filter-tier">
            <option value="all">Tất cả hạng</option>
            ${['Diamond','Platinum','Gold','Silver','Standard'].map(t=>`<option value="${t}" ${filterTier===t?'selected':''}>${t}</option>`).join('')}
          </select>
          <select class="filter-select" id="sort-by">
            <option value="name" ${sortBy==='name'?'selected':''}>Sắp xếp: Tên</option>
            <option value="points" ${sortBy==='points'?'selected':''}>Sắp xếp: Điểm</option>
            <option value="created" ${sortBy==='created'?'selected':''}>Sắp xếp: Ngày tạo</option>
          </select>
        </div>
      </div>
    </div>

    ${guests.length === 0
      ? `<div class="empty-state"><i class="fa-solid fa-user-slash"></i><h4>Không tìm thấy khách hàng</h4><p>Thử thay đổi bộ lọc</p></div>`
      : `<div class="table-wrap">
        <table class="table">
          <thead><tr>
            <th>Khách hàng</th><th>Loại / Hạng</th><th>CCCD / Hộ chiếu</th>
            <th>Liên hệ</th><th>Quốc tịch</th><th>Điểm tích luỹ</th><th>Từ ngày</th><th>Thao tác</th>
          </tr></thead>
          <tbody>${guests.map(g => {
            const bookings = DB.bookings.filter(b=>b.guestId===g.id);
            return `
            <tr>
              <td>
                <div style="display:flex;align-items:center;gap:10px">
                  <div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,${g.type==='VIP'?'#f59e0b,#ef4444':g.type==='Loyalty'?'#6366f1,#8b5cf6':'#475569,#334155'});display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;flex-shrink:0;font-size:0.85rem">${g.firstName[0]}</div>
                  <div>
                    <div style="font-weight:700;font-size:0.85rem">${g.lastName} ${g.firstName} ${guestTypeIcon(g.type)}</div>
                    <div style="font-size:0.72rem;color:var(--text-muted)">${g.gender} · ${g.dob} · ${bookings.length} lần lưu trú</div>
                  </div>
                </div>
              </td>
              <td>${tierBadge(g.loyaltyTier)}</td>
              <td><code style="font-size:0.75rem;background:var(--bg-glass);padding:2px 6px;border-radius:4px">${g.cccd}</code></td>
              <td>
                <div style="font-size:0.82rem">${g.phone}</div>
                <div style="font-size:0.72rem;color:var(--text-muted)">${g.email}</div>
              </td>
              <td><span style="font-size:0.8rem">${g.nationality}</span></td>
              <td>
                <div style="font-weight:700;color:${g.loyaltyTier==='Diamond'?'#60a5fa':g.loyaltyTier==='Platinum'?'#cbd5e1':g.loyaltyTier==='Gold'?'#f59e0b':'var(--text-muted)'}">${fmt.number(g.loyaltyPoints)}</div>
                <div style="font-size:0.7rem;color:var(--text-muted)">điểm</div>
              </td>
              <td style="font-size:0.78rem;color:var(--text-muted)">${fmt.date(g.createdAt)}</td>
              <td>
                <div class="table-actions">
                  <button class="btn btn-icon-sm btn-ghost" onclick="openGuestDetail('${g.id}')" title="Chi tiết"><i class="fa-solid fa-eye"></i></button>
                  <button class="btn btn-icon-sm btn-ghost" onclick="openEditGuest('${g.id}')" title="Sửa"><i class="fa-solid fa-pen"></i></button>
                  <button class="btn btn-icon-sm btn-ghost" onclick="openAddPoints('${g.id}')" title="Thêm điểm"><i class="fa-solid fa-plus"></i></button>
                  <button class="btn btn-icon-sm btn-ghost" style="color:var(--brand-danger)" onclick="deleteGuest('${g.id}')" title="Xoá"><i class="fa-solid fa-trash"></i></button>
                </div>
              </td>
            </tr>`;
          }).join('')}
          </tbody>
        </table>
      </div>`
    }
    <div style="margin-top:10px;font-size:0.78rem;color:var(--text-muted);text-align:right">Hiển thị ${guests.length}/${DB.guests.length} khách hàng</div>`;

    const guestSearchEl = document.getElementById('guest-search');
    if (guestSearchEl) {
      guestSearchEl.addEventListener('compositionstart', ()=>{ _composingSearch = true; });
      guestSearchEl.addEventListener('compositionend', (e)=>{
        _composingSearch = false;
        searchQ = e.target.value;
        const start = e.target.selectionStart ?? searchQ.length;
        const end = e.target.selectionEnd ?? start;
        clearTimeout(_searchDebounce);
        render();
        requestAnimationFrame(()=>{
          const nextInput = document.getElementById('guest-search');
          if (nextInput) {
            nextInput.focus({ preventScroll: true });
            try { nextInput.setSelectionRange(start, end); } catch(_) {}
          }
        });
      });
      guestSearchEl.addEventListener('input',  e=>{
        searchQ = e.target.value;
        if (_composingSearch) return;
        const start = e.target.selectionStart ?? searchQ.length;
        const end = e.target.selectionEnd ?? start;
        clearTimeout(_searchDebounce);
        _searchDebounce = setTimeout(()=>{
          render();
          requestAnimationFrame(()=>{
            const nextInput = document.getElementById('guest-search');
            if (nextInput) {
              nextInput.focus({ preventScroll: true });
              try { nextInput.setSelectionRange(start, end); } catch(_) {}
            }
          });
        }, 450);
      });
    }
    document.getElementById('filter-type').addEventListener('change',  e=>{filterType=e.target.value;render();});
    document.getElementById('filter-tier').addEventListener('change',  e=>{filterTier=e.target.value;render();});
    document.getElementById('sort-by').addEventListener('change',      e=>{sortBy=e.target.value;render();});
  }

  function guestForm(g={}) {
    return `<div class="form-grid">
      <div class="form-group-modal"><label class="form-label">Mã KH <span class="required">*</span></label>
        <input class="form-input" id="g-id" value="${g.id||''}" placeholder="G001" ${g.id?'readonly':''}></div>
      <div class="form-group-modal"><label class="form-label">Loại khách</label>
        <select class="form-select" id="g-type">${['Regular','Loyalty','VIP'].map(t=>`<option value="${t}" ${g.type===t?'selected':''}>${t}</option>`).join('')}</select></div>
      <div class="form-group-modal"><label class="form-label">Họ & đệm <span class="required">*</span></label>
        <input class="form-input" id="g-ln" value="${g.lastName||''}" placeholder="Nguyễn Văn"></div>
      <div class="form-group-modal"><label class="form-label">Tên <span class="required">*</span></label>
        <input class="form-input" id="g-fn" value="${g.firstName||''}" placeholder="An"></div>
      <div class="form-group-modal"><label class="form-label">CCCD / Hộ chiếu</label>
        <input class="form-input" id="g-cccd" value="${g.cccd||''}" placeholder="012345678901"></div>
      <div class="form-group-modal"><label class="form-label">Ngày sinh</label>
        <input class="form-input" id="g-dob" value="${g.dob||''}" placeholder="dd/mm/yyyy"></div>
      <div class="form-group-modal"><label class="form-label">Giới tính</label>
        <select class="form-select" id="g-gender"><option value="Nam" ${g.gender==='Nam'?'selected':''}>Nam</option><option value="Nữ" ${g.gender==='Nữ'?'selected':''}>Nữ</option></select></div>
      <div class="form-group-modal"><label class="form-label">Quốc tịch</label>
        <input class="form-input" id="g-nation" value="${g.nationality||'Vietnamese'}" placeholder="Vietnamese"></div>
      <div class="form-group-modal"><label class="form-label">Số điện thoại <span class="required">*</span></label>
        <input class="form-input" id="g-phone" value="${g.phone||''}" placeholder="0901234567"></div>
      <div class="form-group-modal"><label class="form-label">Email</label>
        <input class="form-input" id="g-email" type="email" value="${g.email||''}" placeholder="email@example.com"></div>
      <div class="form-group-modal span-2"><label class="form-label">Địa chỉ</label>
        <input class="form-input" id="g-addr" value="${g.address||''}" placeholder="Địa chỉ đầy đủ"></div>
    </div>`;
  }

  window.openAddGuest = function() {
    openModal('Thêm khách hàng mới', guestForm(),
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
       <button class="btn btn-primary" onclick="submitGuest()"><i class="fa-solid fa-user-plus"></i> Thêm khách</button>`);
  };

  window.openEditGuest = function(id) {
    const g = DB.getGuest(id); if(!g) return;
    openModal(`Chỉnh sửa — ${g.lastName} ${g.firstName}`, guestForm(g),
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
       <button class="btn btn-primary" onclick="submitGuest('${id}')"><i class="fa-solid fa-save"></i> Cập nhật</button>`);
  };

  window.submitGuest = function(editId) {
    const id = document.getElementById('g-id').value.trim();
    const fn = document.getElementById('g-fn').value.trim();
    const ln = document.getElementById('g-ln').value.trim();
    const phone = document.getElementById('g-phone').value.trim();
    if(!id||!fn||!ln||!phone){toast('error','Thiếu thông tin','Vui lòng điền đủ trường bắt buộc');return;}
    const fields = { type:document.getElementById('g-type').value, firstName:fn, lastName:ln,
      cccd:document.getElementById('g-cccd').value, dob:document.getElementById('g-dob').value,
      gender:document.getElementById('g-gender').value, phone, email:document.getElementById('g-email').value,
      address:document.getElementById('g-addr').value, nationality:document.getElementById('g-nation').value };
    const data = { id, ...fields,
      loyaltyPoints:0, loyaltyTier:'Standard', vipButler:'', createdAt:new Date().toISOString().slice(0,10) };
    if(editId) {
      const ok = DB.updateGuest(editId, fields);
      if(!ok){toast('error','Lỗi','Không thể cập nhật khách hàng');return;}
      toast('success','Cập nhật thành công'); try{ Notifications.notify('guest_update','Khách đã được chỉnh sửa', `${ln} ${fn}`, {guestId: editId}); }catch(e){}
    }
    else { if(DB.getGuest(id)){toast('error','Trùng mã','Mã KH đã tồn tại');return;} DB.addGuest(data); toast('success','Thêm thành công',`Khách ${ln} ${fn} đã được thêm`); try{ Notifications.notify('guest_add','Khách mới', `${ln} ${fn}`, {guestId: id}); }catch(e){} }
    closeModalDirect(); render();
  };

  window.openGuestDetail = function(id) {
    const g = DB.getGuest(id); if(!g) return;
    const bookings = DB.bookings.filter(b=>b.guestId===id);
    const totalSpent = bookings.reduce((s,b)=>s+b.total,0);
    openModal(`Hồ sơ khách hàng — ${g.lastName} ${g.firstName}`, `
      <div style="display:grid;grid-template-columns:auto 1fr;gap:20px;align-items:start">
        <div style="text-align:center">
          <div style="width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,${g.type==='VIP'?'#f59e0b,#ef4444':'#6366f1,#8b5cf6'});display:flex;align-items:center;justify-content:center;font-size:1.8rem;font-weight:800;color:#fff;margin:0 auto 8px">${g.firstName[0]}</div>
          <div style="font-weight:700">${g.lastName} ${g.firstName}</div>
          <div>${guestTypeIcon(g.type)} ${g.type}</div>
          <div style="margin-top:6px">${tierBadge(g.loyaltyTier)}</div>
          ${g.vipButler?`<div style="margin-top:6px;font-size:0.75rem;color:var(--brand-accent)"><i class="fa-solid fa-person-dress"></i> ${g.vipButler}</div>`:''}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          ${[['CCCD/Hộ chiếu',g.cccd],['Ngày sinh',g.dob],['Giới tính',g.gender],['Quốc tịch',g.nationality],['Điện thoại',g.phone],['Email',g.email],['Địa chỉ',g.address,'span-2'],['Điểm tích luỹ',fmt.number(g.loyaltyPoints)+' pts'],['Khách từ',fmt.date(g.createdAt)]].map(([k,v,cls])=>`
          <div class="${cls||''}"><div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:2px">${k}</div><div style="font-weight:600;font-size:0.85rem">${v||'—'}</div></div>`).join('')}
        </div>
      </div>
      <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border)">
        <div style="font-weight:700;font-size:0.85rem;margin-bottom:10px">Lịch sử lưu trú (${bookings.length} lần · Tổng chi: ${fmt.moneyShort(totalSpent)})</div>
        ${bookings.length?bookings.map(b=>`
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);font-size:0.82rem">
          <span style="font-weight:600">${b.id}</span>
          <span style="color:var(--text-muted)">${b.checkinDate} → ${b.checkoutDate} (${b.nights}đêm)</span>
          ${badge(b.status)}
          <span style="font-weight:700">${fmt.moneyShort(b.total)}</span>
        </div>`).join(''):`<div style="color:var(--text-muted);font-size:0.82rem">Chưa có lịch sử lưu trú</div>`}
      </div>`,
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Đóng</button>
       <button class="btn btn-primary" onclick="closeModalDirect();openEditGuest('${id}')"><i class="fa-solid fa-pen"></i> Chỉnh sửa</button>`, 'lg');
  };

  window.openAddPoints = function(id) {
    const g = DB.getGuest(id); if(!g) return;
    openModal(`Cộng điểm — ${g.lastName} ${g.firstName}`,
      `<div style="text-align:center;padding:10px 0">
        <div style="font-size:2rem;font-weight:800;color:var(--brand-primary)">${fmt.number(g.loyaltyPoints)}</div>
        <div style="color:var(--text-muted);margin-bottom:16px">điểm hiện tại (${g.loyaltyTier})</div>
        <div class="form-group-modal"><label class="form-label">Số điểm cần cộng</label>
        <input class="form-input" id="pts-add" type="number" placeholder="500" style="text-align:center;font-size:1.2rem"></div>
      </div>`,
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
       <button class="btn btn-primary" onclick="submitPoints('${id}')"><i class="fa-solid fa-plus"></i> Cộng điểm</button>`, 'sm');
  };

  window.submitPoints = function(id) {
    const pts = parseInt(document.getElementById('pts-add').value)||0;
    if(pts<=0){toast('error','Số điểm không hợp lệ');return;}
    const ok = DB.addLoyaltyPoints(id, pts);
    if(!ok){toast('error','Lỗi','Không thể cộng điểm cho khách hàng');return;}
    closeModalDirect(); toast('success','Đã cộng điểm',`+${fmt.number(pts)} điểm`); render();
  };

  window.deleteGuest = function(id) {
    const g=DB.getGuest(id); if(!g) return;
    confirm_(`Xoá khách hàng`, `Xoá "${g.lastName} ${g.firstName}"? Thao tác không thể hoàn tác.`, ()=>{
      // Use DB.deleteGuest if available to ensure persistence and checks
      if (DB.deleteGuest) {
        const res = DB.deleteGuest(id);
        if (res && res.ok) { toast('success','Đã xoá'); try{ Notifications.notify('guest_delete','Khách đã bị xóa', `${g.lastName} ${g.firstName}`, {guestId:id}); }catch(e){}; render(); }
        else if (res && res.reason === 'active_booking') {
          toast('error','Không thể xoá','Khách đang có lưu trú/đặt phòng chưa kết thúc');
        } else {
          toast('error','Lỗi','Không thể xoá khách');
        }
      } else {
        // Fallback
        DB.guests = DB.guests.filter(x=>x.id!==id);
        toast('success','Đã xoá');
        try{ Notifications.notify('guest_delete','Khách đã bị xóa', `${g.lastName} ${g.firstName}`, {guestId:id}); }catch(e){}
        render();
      }
    });
  };

  render();
};
