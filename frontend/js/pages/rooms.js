// rooms.js — Quản lý phòng
'use strict';

// Room type groups (shared globally so modal handlers can access them)
const ROOM_TYPE_GROUPS = {
  'Nhóm phòng tiêu chuẩn': ['Standard Single','Standard Double','Standard Twin'],
  'Nhóm phòng nâng cao': ['Superior Double','Superior Twin','Deluxe Double','Deluxe Twin'],
  'Nhóm phòng đặc biệt': ['Family Room','Executive Room','Junior Suite','Suite','Presidential Suite']
};
const LEGACY_TYPES = ['Standard','Deluxe','Suite','Superior'];
const ALL_ROOM_TYPES = Array.from(new Set([].concat(...Object.values(ROOM_TYPE_GROUPS), LEGACY_TYPES)));

// Mapping of human-friendly room type -> short code used in generated room IDs
const ROOM_TYPE_CODE = {
  'Standard Single':'STDS','Standard Double':'STDD','Standard Twin':'STDT',
  'Standard':'STD',
  'Superior Double':'SUPD','Superior Twin':'SUPT','Superior':'SUP',
  'Deluxe Double':'DLXD','Deluxe Twin':'DLXT','Deluxe':'DLX',
  'Family Room':'FAM','Executive Room':'EXEC','Junior Suite':'JSUI','Suite':'SUI','Presidential Suite':'PRES'
};

function getTypeCode(type) {
  if (!type) return 'RM';
  if (ROOM_TYPE_CODE[type]) return ROOM_TYPE_CODE[type];
  // fallback: take up to 4 uppercase letters from words
  return type.split(/\s+/).map(w=>w.replace(/[^A-Za-z0-9]/g,'').toUpperCase().slice(0,2)).join('').slice(0,4);
}

function extractRoomNumberFromName(name) {
  if(!name) return '';
  // common patterns: "201 - Deluxe King" or "A101 - Superior" or just "201"
  const m = name.trim().match(/^([^\s-]+)\s*(?:-|$)/);
  if(m && m[1]) return m[1];
  // fallback: take first numeric sequence
  const n = name.match(/(\d+)/);
  return n ? n[0] : name.replace(/\s+/g,'').slice(0,4);
}

function updateGeneratedRoomId(editing=false) {
  try {
    const inpId = document.getElementById('f-id');
    if(!inpId) return;
    // don't override existing id when editing
    if (editing && inpId.value) return;
    const type = document.getElementById('f-type')?.value || '';
    const name = document.getElementById('f-name')?.value || '';
    const code = getTypeCode(type);
    const num = extractRoomNumberFromName(name) || '';
    if(!num) { return; }
    inpId.value = `${code}-${num}`;
  } catch(e){ console.warn('updateGeneratedRoomId', e); }
}

function updatePriceFromType(editing=false) {
  try {
    const priceInp = document.getElementById('f-price'); if(!priceInp) return;
    const type = document.getElementById('f-type')?.value || '';
    // determine hotel context for price lookup
    const hotelSel = document.getElementById('f-hotel');
    const hotelId = hotelSel ? hotelSel.value : (App.currentUser?.hotelId||'');
    // search for an existing room price for this type in same hotel, else any hotel
    let found = DB.rooms.find(r=>r.type===type && r.hotelId===hotelId);
    if(!found) found = DB.rooms.find(r=>r.type===type);
    const suggested = found ? found.price : '';
    // If creating new room or editing but user is Boss, update price field
    const isBoss = App.currentUser?.role === 'Boss';
    if(!editing) {
      priceInp.value = suggested;
    } else {
      // when editing, only update price if Boss (they can change), otherwise keep existing
      if(isBoss && suggested) priceInp.value = suggested;
    }
    // lock price input for non-Boss
    if(!isBoss) { priceInp.setAttribute('readonly',''); } else { priceInp.removeAttribute('readonly'); }
  } catch(e){ console.warn('updatePriceFromType', e); }
}

function attachRoomFormHandlers(editing=false) {
  try {
    const t = document.getElementById('f-type'); if(t) t.addEventListener('change', ()=>{ updateGeneratedRoomId(editing); updatePriceFromType(editing); const hotel=document.getElementById('f-hotel')?.value||''; populateRoomIdSuggestions(hotel); });
    const n = document.getElementById('f-name'); if(n) n.addEventListener('input', ()=>{ updateGeneratedRoomId(editing); });
    const h = document.getElementById('f-hotel'); if(h) h.addEventListener('change', ()=>{ updatePriceFromType(editing); populateRoomIdSuggestions(h.value); });
    // initialize once
    updateGeneratedRoomId(editing); updatePriceFromType(editing);
  } catch(e){ console.warn('attachRoomFormHandlers', e); }
}

Pages['rooms'] = function(container) {
  let viewMode = 'grid';
  let filterStatus = 'all';
  let filterHotel = 'all';
  let filterType = 'all';
  let searchQ = '';
  let _roomSearchDebounce = null;

  function canViewRoom(r) {
    const user = App.currentUser;
    if (!user || !r) return false;
    if (user.role === 'Housekeeping') return user.hotelId === r.hotelId;
    return true;
  }

  function getVisibleRooms() {
    return DB.rooms.filter(canViewRoom);
  }

  function getRooms() {
    return getVisibleRooms().filter(r => {
      if (filterStatus !== 'all' && r.status !== filterStatus) return false;
      if (filterHotel !== 'all' && r.hotelId !== filterHotel) return false;
      if (filterType !== 'all' && r.type !== filterType) return false;
      if (searchQ) {
        const q = normalizeText(searchQ);
        const name = normalizeText(r.name);
        const idn = normalizeText(r.id);
        if (!name.includes(q) && !idn.includes(q)) return false;
      }
      return true;
    });
  }

  function canAddRoom() {
    const role = App.currentUser?.role;
    return role === 'Boss' || role === 'Manager';
  }

  function canManageRoom(r) {
    const user = App.currentUser;
    if (!user || !r) return false;
    if (user.role === 'Boss') return true;
    if (user.role === 'Manager') return user.hotelId === r.hotelId;
    return false;
  }

  function canChangeRoomStatus(r) {
    const user = App.currentUser;
    if (!user || !r) return false;
    if (user.role === 'Boss') return true;
    if (user.role === 'Manager' || user.role === 'Housekeeping') return user.hotelId === r.hotelId;
    return false;
  }
  

  function renderRoomCard(r) {
    const hotel = DB.getHotel(r.hotelId);
    const amenList = r.amenities.split(',').slice(0,4);
    const dotClass = { available:'available', occupied:'occupied', maintenance:'maintenance', reserved:'reserved' }[r.status] || '';
    return `
    <div class="room-card" onclick="openRoomDetail('${r.id}')">
      <div class="room-card-header" style="display:flex;justify-content:space-between;align-items:flex-start">
        <div>
          <div class="room-card-num">${r.name.split(' - ')[0]}</div>
          <div class="room-card-name">${r.name.split(' - ').slice(1).join(' - ')}</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
          ${badge(r.status)}
          <span class="badge" style="background:var(--bg-glass);color:var(--text-muted);font-size:0.65rem">${r.type}</span>
        </div>
      </div>
      <div class="room-card-body">
        <div class="room-card-price">${fmt.money(r.price)}<span>/đêm</span></div>
        <div style="font-size:0.75rem;color:var(--text-muted);margin-top:4px">
          <i class="fa-solid fa-hotel" style="width:14px"></i>${hotel ? hotel.name : r.hotelId}
          &nbsp;·&nbsp;<i class="fa-solid fa-layer-group" style="width:14px"></i>Tầng ${r.floor}
          &nbsp;·&nbsp;<i class="fa-solid fa-user-group" style="width:14px"></i>${r.capacity} người
          &nbsp;·&nbsp;<i class="fa-solid fa-vector-square" style="width:14px"></i>${r.area}m²
        </div>
        <div class="room-card-amenities">
          ${amenList.map(a=>`<span class="amenity-tag">${a.trim()}</span>`).join('')}
          ${r.amenities.split(',').length > 4 ? `<span class="amenity-tag">+${r.amenities.split(',').length-4}</span>` : ''}
        </div>
      </div>
      <div class="room-card-footer">
        <div style="display:flex;align-items:center;gap:6px">
          <div class="room-status-dot ${dotClass}"></div>
          <span style="font-size:0.75rem;color:var(--text-secondary)">${statusLabel[r.status]||r.status}</span>
        </div>
        <div style="display:flex;gap:4px">
          ${canManageRoom(r) ? `
          <button class="btn btn-icon-sm btn-ghost" onclick="event.stopPropagation();openEditRoom('${r.id}')" title="Sửa"><i class="fa-solid fa-pen"></i></button>
          ` : ''}
          ${canChangeRoomStatus(r) ? `
          <button class="btn btn-icon-sm btn-ghost" onclick="event.stopPropagation();changeRoomStatus('${r.id}')" title="Đổi trạng thái"><i class="fa-solid fa-arrows-rotate"></i></button>
          ` : ''}
          ${!canManageRoom(r) && !canChangeRoomStatus(r) ? `<span style="font-size:0.68rem;color:var(--text-muted);padding:2px 6px;background:var(--bg-glass);border-radius:4px">Chỉ xem</span>` : ''}
        </div>
      </div>
    </div>`;
  }

  function renderRoomRow(r) {
    const hotel = DB.getHotel(r.hotelId);
    return `
    <tr>
      <td><span style="font-weight:700">${r.id}</span></td>
      <td>${r.name}</td>
      <td><span class="badge" style="background:var(--bg-glass);color:var(--text-secondary)">${r.type}</span></td>
      <td>${hotel ? hotel.name : r.hotelId}</td>
      <td>Tầng ${r.floor}</td>
      <td>${r.capacity}</td>
      <td><span style="font-weight:600;color:var(--brand-primary-light)">${fmt.money(r.price)}</span></td>
      <td>${r.area}m²</td>
      <td>${badge(r.status)}</td>
      <td>
        <div class="table-actions">
          <button class="btn btn-icon-sm btn-ghost" onclick="openRoomDetail('${r.id}')" title="Chi tiết"><i class="fa-solid fa-eye"></i></button>
          ${canManageRoom(r) ? `
          <button class="btn btn-icon-sm btn-ghost" onclick="openEditRoom('${r.id}')" title="Sửa"><i class="fa-solid fa-pen"></i></button>
          ` : ''}
          ${canChangeRoomStatus(r) ? `
          <button class="btn btn-icon-sm btn-ghost" onclick="changeRoomStatus('${r.id}')" title="Đổi trạng thái"><i class="fa-solid fa-arrows-rotate"></i></button>
          ` : ''}
          ${canManageRoom(r) ? `
          <button class="btn btn-icon-sm btn-ghost" style="color:var(--brand-danger)" onclick="deleteRoom('${r.id}')" title="Xoá"><i class="fa-solid fa-trash"></i></button>
          ` : ''}
          ${!canManageRoom(r) && !canChangeRoomStatus(r) ? `<span style="font-size:0.75rem;color:var(--text-muted)">Chỉ xem</span>` : ''}
        </div>
      </td>
    </tr>`;
  }

  function render() {
    const rooms = getRooms();
    const canAdjustRoomPrice = App.currentUser?.role === 'Boss';
    const canCreateRoom = canAddRoom();
    const visibleRooms = getVisibleRooms();
    const total  = visibleRooms.length;
    const avail  = visibleRooms.filter(r=>r.status==='available').length;
    const occup  = visibleRooms.filter(r=>r.status==='occupied').length;
    const maint  = visibleRooms.filter(r=>r.status==='maintenance').length;

    container.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title"><i class="fa-solid fa-door-open" style="color:var(--brand-primary);margin-right:8px"></i>Quản lý Phòng</div>
        <div class="page-subtitle">${total} phòng tổng cộng · ${avail} trống · ${occup} đang thuê · ${maint} bảo trì</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm" onclick="exportRooms()"><i class="fa-solid fa-file-export"></i> Xuất</button>
        ${canAdjustRoomPrice?`<button class="btn btn-secondary btn-sm" onclick="openBulkPriceModal()"><i class="fa-solid fa-tag"></i> Cập nhật giá theo loại</button>`:''}
        ${canCreateRoom?`<button class="btn btn-primary" onclick="openAddRoom()"><i class="fa-solid fa-plus"></i> Thêm phòng</button>`:''}
      </div>
    </div>

    <!-- Quick stats -->
    <div class="grid-4" style="margin-bottom:20px">
      ${[
        {label:'Tổng phòng',color:'indigo',icon:'fa-building-columns',val:total,pct:'100%'},
        {label:'Còn trống',color:'green',icon:'fa-circle-check',val:avail,pct:Math.round(avail/total*100)+'%'},
        {label:'Đang thuê',color:'blue',icon:'fa-person-shelter',val:occup,pct:Math.round(occup/total*100)+'%'},
        {label:'Bảo trì',color:'amber',icon:'fa-screwdriver-wrench',val:maint,pct:Math.round(maint/total*100)+'%'},
      ].map(s=>`
      <div class="stat-card" style="cursor:pointer" onclick="filterByStatus('${s.label==='Còn trống'?'available':s.label==='Đang thuê'?'occupied':s.label==='Bảo trì'?'maintenance':'all'}')">
        <div class="stat-card-left">
          <div class="stat-label">${s.label}</div>
          <div class="stat-value">${s.val}</div>
          <div class="stat-trend">${s.pct} tổng số</div>
        </div>
        <div class="stat-icon ${s.color}"><i class="fa-solid ${s.icon}"></i></div>
      </div>`).join('')}
    </div>

    <!-- Toolbar -->
    <div class="card" style="margin-bottom:20px">
      <div class="card-body" style="padding:12px 16px">
        <div class="toolbar">
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" placeholder="Tìm phòng theo tên, mã..." id="room-search" value="${searchQ}">
          </div>
          <select class="filter-select" id="filter-hotel">
            <option value="all">Tất cả khách sạn</option>
            ${DB.hotels.map(h=>`<option value="${h.id}" ${filterHotel===h.id?'selected':''}>${h.name}</option>`).join('')}
          </select>
          <select class="filter-select" id="filter-type">
            <option value="all">Tất cả loại</option>
            ${ALL_ROOM_TYPES.map(t=>`<option value="${t}" ${filterType===t?'selected':''}>${t}</option>`).join('')}
          </select>
          <select class="filter-select" id="filter-status">
            <option value="all">Tất cả trạng thái</option>
            <option value="available" ${filterStatus==='available'?'selected':''}>Còn trống</option>
            <option value="occupied"  ${filterStatus==='occupied'?'selected':''}>Đang thuê</option>
            <option value="maintenance" ${filterStatus==='maintenance'?'selected':''}>Bảo trì</option>
            <option value="reserved"  ${filterStatus==='reserved'?'selected':''}>Đã đặt</option>
          </select>
          <div class="tabs" style="margin-left:auto">
            <button class="tab-btn ${viewMode==='grid'?'active':''}" onclick="setRoomView('grid')"><i class="fa-solid fa-grip"></i></button>
            <button class="tab-btn ${viewMode==='list'?'active':''}" onclick="setRoomView('list')"><i class="fa-solid fa-list"></i></button>
          </div>
        </div>
      </div>
    </div>

    <!-- Results -->
    <div id="rooms-results">
      ${rooms.length === 0
        ? `<div class="empty-state"><i class="fa-solid fa-door-closed"></i><h4>Không tìm thấy phòng</h4><p>Thử thay đổi bộ lọc hoặc từ khoá tìm kiếm</p></div>`
        : viewMode === 'grid'
          ? `<div class="grid-auto stagger-children">${rooms.map(renderRoomCard).join('')}</div>`
          : `<div class="table-wrap"><table class="table"><thead><tr>
              <th>Mã</th><th>Tên phòng</th><th>Loại</th><th>Khách sạn</th>
              <th>Tầng</th><th>Sức chứa</th><th>Giá/đêm</th><th>Diện tích</th><th>Trạng thái</th><th>Thao tác</th>
            </tr></thead><tbody>${rooms.map(renderRoomRow).join('')}</tbody></table></div>`
      }
      <div style="margin-top:12px;font-size:0.78rem;color:var(--text-muted);text-align:right">Hiển thị ${rooms.length}/${total} phòng</div>
    </div>`;

    // Event listeners
    const roomSearchEl = document.getElementById('room-search');
    if (roomSearchEl) {
      let composingRoom = false;
      roomSearchEl.addEventListener('compositionstart', ()=>{ composingRoom = true; });
      roomSearchEl.addEventListener('compositionend', (e)=>{
        composingRoom = false;
        searchQ = e.target.value;
        const start = e.target.selectionStart ?? searchQ.length;
        const end = e.target.selectionEnd ?? start;
        clearTimeout(_roomSearchDebounce);
        render();
        requestAnimationFrame(()=>{
          const nextInput = document.getElementById('room-search');
          if (nextInput) {
            nextInput.focus({ preventScroll: true });
            try { nextInput.setSelectionRange(start, end); } catch(_) {}
          }
        });
      });
      roomSearchEl.addEventListener('input', e=>{
        searchQ = e.target.value;
        if (composingRoom) return;
        const start = e.target.selectionStart ?? searchQ.length;
        const end = e.target.selectionEnd ?? start;
        clearTimeout(_roomSearchDebounce);
        _roomSearchDebounce = setTimeout(()=>{
          render();
          requestAnimationFrame(()=>{
            const nextInput = document.getElementById('room-search');
            if (nextInput) {
              nextInput.focus({ preventScroll: true });
              try { nextInput.setSelectionRange(start, end); } catch(_) {}
            }
          });
        }, 450);
      });
    }
    document.getElementById('filter-hotel').addEventListener('change', e => { filterHotel = e.target.value; render(); });
    document.getElementById('filter-type').addEventListener('change', e => { filterType = e.target.value; render(); });
    document.getElementById('filter-status').addEventListener('change', e => { filterStatus = e.target.value; render(); });
  }

  // Expose helpers to global
  window.setRoomView = function(m) { viewMode = m; render(); };
  window.filterByStatus = function(s) { filterStatus = s; render(); };

  window.openRoomDetail = function(id) {
    const r = DB.getRoom(id); if(!r) return;
    if (!canViewRoom(r)) {
      toast('warning', 'Không có quyền', 'Bạn không được xem phòng này');
      return;
    }
    const hotel = DB.getHotel(r.hotelId);
    const activeBooking = DB.bookings.find(b=>b.roomId===id && ['checked_in','confirmed'].includes(b.status));
    const guest = activeBooking ? DB.getGuest(activeBooking.guestId) : null;
    openModal(`Chi tiết phòng — ${r.name}`, `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
        <div>
          <div style="background:linear-gradient(135deg,var(--brand-primary)20,var(--brand-accent)10);border-radius:var(--r-lg);padding:20px;margin-bottom:16px;border:1px solid var(--border)">
            <div style="font-size:2rem;font-weight:800">${r.name.split(' - ')[0]}</div>
            <div style="color:var(--text-muted)">${r.name.split(' - ').slice(1).join(' ')}</div>
            <div style="margin-top:12px">${badge(r.status)}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${[
              ['Loại phòng', r.type],
              ['Khách sạn', hotel?.name || r.hotelId],
              ['Tầng', r.floor],
              ['Sức chứa', r.capacity + ' người'],
              ['Diện tích', r.area + 'm²'],
              ['Giá/đêm', `<span style="font-weight:700;color:var(--brand-primary-light)">${fmt.money(r.price)}</span>`],
            ].map(([k,v])=>`<div style="display:flex;justify-content:space-between;font-size:0.83rem;padding:6px 0;border-bottom:1px solid var(--border)">
              <span style="color:var(--text-muted)">${k}</span><span style="font-weight:600">${v}</span></div>`).join('')}
          </div>
        </div>
        <div>
          <div style="font-size:0.78rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px">Tiện nghi</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px">
            ${r.amenities.split(',').map(a=>`<span class="amenity-tag" style="padding:4px 10px">${a.trim()}</span>`).join('')}
          </div>
          ${activeBooking ? `
          <div style="background:rgba(59,130,246,0.1);border:1px solid rgba(59,130,246,0.2);border-radius:var(--r-md);padding:14px;margin-top:8px">
            <div style="font-size:0.78rem;font-weight:700;color:#3b82f6;margin-bottom:8px"><i class="fa-solid fa-person-shelter"></i> Đang có khách</div>
            <div style="font-size:0.85rem;font-weight:600">${guest ? guest.lastName+' '+guest.firstName : 'Unknown'}</div>
            <div style="font-size:0.75rem;color:var(--text-muted)">Check-in: ${activeBooking.checkinDate}</div>
            <div style="font-size:0.75rem;color:var(--text-muted)">Check-out: ${activeBooking.checkoutDate}</div>
            <div style="font-size:0.75rem;color:var(--text-muted)">${activeBooking.nights} đêm · ${fmt.money(activeBooking.total)}</div>
          </div>` : `<div style="background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.2);border-radius:var(--r-md);padding:14px"><div style="color:var(--brand-success);font-size:0.85rem"><i class="fa-solid fa-check-circle"></i> Phòng đang trống</div></div>`}
        </div>
      </div>`,
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Đóng</button>
       ${canManageRoom(r) ? `<button class="btn btn-primary" onclick="closeModalDirect();openEditRoom('${id}')"><i class="fa-solid fa-pen"></i> Chỉnh sửa</button>` : `<span style="font-size:0.82rem;color:var(--text-muted);align-self:center"><i class="fa-solid fa-lock" style="margin-right:4px"></i>Chỉ được xem</span>`}`, 'lg');
  };

  window.openAddRoom = function() {
    if (!canAddRoom()) {
      toast('warning', 'Không có quyền', 'Bạn không được thêm phòng');
      return;
    }
    // Managers can only add rooms for their own hotel
    if (App.currentUser?.role === 'Manager') {
      const html = getRoomModalHtml({hotelId: App.currentUser.hotelId});
      openModal('Thêm phòng mới', html, `
        <button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
        <button class="btn btn-primary" onclick="submitRoom()"><i class="fa-solid fa-save"></i> Lưu phòng</button>`);
      setTimeout(()=>{
        const hotelId = App.currentUser.hotelId;
        const sel = document.getElementById('f-hotel'); if(sel){ sel.value = hotelId; sel.setAttribute('disabled',''); }
        // show manager note
        const note = document.createElement('div'); note.className='form-note'; note.textContent='Bạn là Manager nên chỉ có thể quản lý chi nhánh của mình';
        sel?.parentElement?.appendChild(note);
        populateRoomIdSuggestions(hotelId); attachRoomFormHandlers(false);
      },100);
      return;
    }
    const html = getRoomModalHtml({});
    openModal('Thêm phòng mới', html, `
      <button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
      <button class="btn btn-primary" onclick="submitRoom()"><i class="fa-solid fa-save"></i> Lưu phòng</button>`);
    setTimeout(()=>{ const sel=document.getElementById('f-hotel')?.value||''; populateRoomIdSuggestions(sel); attachRoomFormHandlers(false); },100);
  };

  window.openEditRoom = function(id) {
    const r = DB.getRoom(id); if(!r) return;
    if (!canManageRoom(r)) {
      toast('warning', 'Không có quyền', 'Bạn không được chỉnh sửa thông tin phòng này');
      return;
    }
    const html = getRoomModalHtml(r);
    openModal(`Chỉnh sửa — ${r.name}`, html, `
      <button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
      <button class="btn btn-primary" onclick="submitRoom('${id}')"><i class="fa-solid fa-save"></i> Cập nhật</button>`);
    setTimeout(()=>{ 
      // populate fields with existing room values
      try{
        document.getElementById('f-id').value = r.id||'';
        document.getElementById('f-name').value = r.name||'';
        document.getElementById('f-type').value = r.type||'';
        document.getElementById('f-hotel').value = r.hotelId||'';
        document.getElementById('f-price').value = r.price||'';
        document.getElementById('f-cap').value = r.capacity||2;
        document.getElementById('f-floor').value = r.floor||'';
        document.getElementById('f-area').value = r.area||'';
        document.getElementById('f-status').value = r.status||'available';
        document.getElementById('f-amen').value = r.amenities||'';
      }catch(e){}
      populateRoomIdSuggestions(r.hotelId); attachRoomFormHandlers(true); },100);
  };

  // If index.html includes #add-room-template, build modal HTML from it and inject options/values
  function getRoomModalHtml(r={}) {
    const tpl = document.getElementById('add-room-template');
    if(!tpl) return roomForm(r);
    let html = tpl.innerHTML;
    // inject type options
    const typeOptions = ALL_ROOM_TYPES.map(t=>`<option value="${t}" ${r.type===t?'selected':''}>${t}</option>`).join('');
    html = html.replace('<!-- options injected dynamically by rooms.js if needed -->', typeOptions);
    // inject hotel options if placeholder present
    if (html.includes('<!-- hotel options injected dynamically by rooms.js -->')) {
      const hotelOptions = DB.hotels.map(h=>`<option value="${h.id}" ${(r.hotelId||'')===h.id?'selected':''}>${h.name}</option>`).join('');
      html = html.replace('<!-- hotel options injected dynamically by rooms.js -->', hotelOptions);
    }
    // Fill default values for inputs if provided
    html = html.replace(/id="f-name"([^>]*)>/, `id="f-name"$1>${r.name?'' : ''}`);
    // Return built html
    return html;
  }

  function roomForm(r={}) {
    const canAdjustRoomPrice = App.currentUser?.role === 'Boss';
    const isManager = App.currentUser?.role === 'Manager';
    const managerHotel = isManager ? App.currentUser.hotelId : null;
    return `<div class="form-grid">
      <div class="form-group-modal">
        <label class="form-label">Mã phòng <span class="required">*</span></label>
        <input class="form-input" id="f-id" list="f-id-list" value="${r.id||''}" placeholder="R001" readonly>
        <datalist id="f-id-list"></datalist>
      </div>
      <div class="form-group-modal">
        <label class="form-label">Khách sạn <span class="required">*</span></label>
        <select class="form-select" id="f-hotel" ${isManager?'disabled':''}>
          ${DB.hotels.map(h=>`<option value="${h.id}" ${(r.hotelId||managerHotel)===h.id?'selected':''}>${h.name}</option>`).join('')}
        </select>
        ${isManager?'<div class="form-note">Bạn là Manager nên chỉ có thể quản lý chi nhánh của mình</div>':''}
      </div>
      <div class="form-group-modal span-2">
        <label class="form-label">Tên phòng <span class="required">*</span></label>
        <input class="form-input" id="f-name" value="${r.name||''}" placeholder="101 - Standard Queen">
      </div>
      <div class="form-group-modal">
        <label class="form-label">Loại phòng</label>
        <select class="form-select" id="f-type">
          ${ALL_ROOM_TYPES.map(t=>`<option value="${t}" ${r.type===t?'selected':''}>${t}</option>`).join('')}
        </select>
      </div>
      <div class="form-group-modal">
        <label class="form-label">Tầng</label>
        <input class="form-input" id="f-floor" value="${r.floor||'1'}" placeholder="1">
      </div>
      <div class="form-group-modal">
        <label class="form-label">Giá/đêm (VNĐ) <span class="required">*</span></label>
        <input class="form-input" id="f-price" type="number" value="${r.price||''}" placeholder="1200000">
        ${!canAdjustRoomPrice ? '<div class="form-note">Chỉ Boss mới được chỉnh giá phòng</div>' : ''}
      </div>
      <div class="form-group-modal">
        <label class="form-label">Sức chứa (người)</label>
        <input class="form-input" id="f-cap" type="number" value="${r.capacity||2}" min="1" max="20">
      </div>
      <div class="form-group-modal">
        <label class="form-label">Diện tích (m²)</label>
        <input class="form-input" id="f-area" type="number" value="${r.area||''}">
      </div>
      <div class="form-group-modal">
        <label class="form-label">Trạng thái</label>
        <select class="form-select" id="f-status">
          ${['available','occupied','maintenance','reserved'].map(s=>`<option value="${s}" ${r.status===s?'selected':''}>${statusLabel[s]}</option>`).join('')}
        </select>
      </div>
      <div class="form-group-modal span-2">
        <label class="form-label">Tiện nghi (cách nhau bằng dấu phẩy)</label>
        <input class="form-input" id="f-amen" value="${r.amenities||''}" placeholder="WiFi,TV,AC,Minibar">
      </div>
    </div>`;
  }

  window.submitRoom = function(editId) {
    const user = App.currentUser;
    if (editId) {
      const existing = DB.getRoom(editId);
      if (!existing || !canManageRoom(existing)) {
        toast('warning', 'Không có quyền', 'Bạn không được chỉnh sửa thông tin phòng này');
        return;
      }
    } else if (!canAddRoom()) {
      toast('warning', 'Không có quyền', 'Bạn không được thêm phòng');
      return;
    }

    const id    = document.getElementById('f-id').value.trim();
    const name  = document.getElementById('f-name').value.trim();
    const price = parseFloat(document.getElementById('f-price').value);
    if(!id||!name||!price) { toast('error','Thiếu thông tin','Vui lòng điền đủ các trường bắt buộc'); return; }

    const isBoss = user?.role === 'Boss';
    // Manager: hotelId luôn là chi nhánh của mình (select bị disabled)
    const hotelId = user?.role === 'Manager'
      ? user.hotelId
      : document.getElementById('f-hotel').value;

    const data = {
      id, hotelId,
      name, type: document.getElementById('f-type').value,
      floor: document.getElementById('f-floor').value,
      price, capacity: parseInt(document.getElementById('f-cap').value)||2,
      area: parseFloat(document.getElementById('f-area').value)||0,
      status: document.getElementById('f-status').value,
      amenities: document.getElementById('f-amen').value,
    };

    // Nếu không có quyền chỉnh giá, giữ giá cũ
    if (!isBoss && editId) {
      const existing = DB.getRoom(editId);
      if (existing) data.price = existing.price;
    }

    if(editId) {
      const ok = DB.updateRoom(editId, data);
      if(!ok) { toast('error','Không có quyền','Bạn chỉ có thể chỉnh sửa phòng thuộc chi nhánh của mình'); return; }
      toast('success','Cập nhật thành công',`Phòng ${name} đã được cập nhật`);
      try{ Notifications.notify('room_update', 'Phòng đã được chỉnh sửa', `${name} — ${data.type}`, {roomId: editId, hotelId}); }catch(e){}
    } else {
      if(DB.getRoom(id)) { toast('error','Trùng mã','Mã phòng đã tồn tại'); return; }
      // Ensure room name uniqueness within same hotel
      if(DB.rooms.some(rr=>rr.hotelId===hotelId && rr.name.toLowerCase()===name.toLowerCase())){ toast('error','Trùng tên','Tên phòng đã tồn tại trong khách sạn này'); return; }
      const ok = DB.addRoom(data);
      if(!ok) { toast('error','Không có quyền','Bạn chỉ có thể thêm phòng cho chi nhánh của mình'); return; }
      toast('success','Thêm thành công',`Phòng ${name} đã được thêm`);
      try{ Notifications.notify('room_add', 'Phòng mới', `${name} — ${data.type}`, {roomId: id, hotelId}); }catch(e){}
    }
    closeModalDirect(); render();
  };

  // Populate ID suggestions for new rooms based on existing IDs in hotel
  window.populateRoomIdSuggestions = function(hotelId) {
    try{
      // If a type is selected, prefer type-based codes: <TYPECODE>-<number>
      const type = document.getElementById('f-type')?.value || '';
      const code = getTypeCode(type);
      const existing = DB.rooms.filter(rr=>rr.hotelId===hotelId && rr.type===type).map(rr=>rr.id);
      // extract numeric suffix from existing ids that match the code (e.g. STDS-201 or STDS201)
      const nums = existing.map(id=>{ const m = id.match(new RegExp(code + "[-_]?([0-9]+)$")); return m?parseInt(m[1],10):0; });
      const max = nums.length?Math.max(...nums):0;
      const list = [];
      for(let i=1;i<=5;i++){ const n=(max+i).toString(); list.push(`${code}-${n}`); }
      const dl = document.getElementById('f-id-list');
      if(dl){ dl.innerHTML = list.map(v=>`<option value="${v}">`).join(''); const inp=document.getElementById('f-id'); if(inp && !inp.value) inp.value=list[0]; }
    }catch(e){console.warn('populateRoomIdSuggestions failed',e);}
  };

  window.changeRoomStatus = function(id) {
    const r = DB.getRoom(id); if(!r) return;
    if (!canChangeRoomStatus(r)) {
      toast('warning', 'Không có quyền', 'Bạn không được đổi trạng thái phòng này');
      return;
    }
    const statuses = ['available','occupied','maintenance','reserved'];
    const idx = statuses.indexOf(r.status);
    const nextStatus = statuses[(idx+1)%statuses.length];
    openModal('Đổi trạng thái phòng',
      `<p style="color:var(--text-secondary);margin-bottom:16px">Phòng: <strong>${r.name}</strong></p>
       <div style="display:flex;align-items:center;gap:12px;justify-content:center;padding:16px">
         ${badge(r.status)} <i class="fa-solid fa-arrow-right" style="color:var(--text-muted)"></i> ${badge(nextStatus)}
       </div>`,
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
       <button class="btn btn-primary" onclick="confirmChangeStatus('${id}','${nextStatus}')">Xác nhận</button>`, 'sm');
  };

  window.confirmChangeStatus = function(id, status) {
    const updated = DB.updateRoomStatus(id, status);
    if(!updated) { toast('error','Không có quyền','Bạn không được đổi trạng thái phòng này'); closeModalDirect(); return; }
    closeModalDirect(); toast('success','Cập nhật trạng thái', `Phòng đã chuyển sang "${statusLabel[status]}"`); render();
  };

  window.deleteRoom = function(id) {
    const r = DB.getRoom(id); if(!r) return;
    if (!canManageRoom(r)) {
      toast('warning', 'Không có quyền', 'Bạn không được xóa phòng này');
      return;
    }
    confirm_(`Xoá phòng ${r.name}`, 'Thao tác này không thể hoàn tác. Tiếp tục?', ()=>{
      const deleted = DB.deleteRoom(id);
      if(!deleted) { toast('error','Không có quyền','Bạn không được xóa phòng này'); render(); return; }
      toast('success','Đã xoá',`Phòng ${r.name} đã được xoá`);
      try{ Notifications.notify('room_delete','Phòng đã bị xóa', `${r.name} (${r.id})`, {roomId: id, hotelId: r.hotelId}); }catch(e){}
      render();
    });
  };

  window.exportRooms = function() { toast('info','Xuất dữ liệu','Tính năng đang phát triển'); };

  render();
};

// ── Bulk price by type (Boss-only helpers) ─────────────────
window.openBulkPriceModal = function() {
  if (App.currentUser?.role !== 'Boss') { toast('error','Không có quyền','Chỉ Boss mới được cập nhật giá theo loại'); return; }
  const groups = Object.keys(ROOM_TYPE_GROUPS);
  const groupOptions = groups.map(g=>`<option value="${g}">${g}</option>`).join('');
  const firstGroup = groups[0];
  const typeOptions = ROOM_TYPE_GROUPS[firstGroup].map(t=>`<option value="${t}">${t}</option>`).join('');

  openModal('Cập nhật giá theo loại', `
    <div class="form-grid">
      <div class="form-group-modal">
        <label class="form-label">Nhóm loại</label>
        <select class="form-select" id="bp-group" onchange="onBPGroupChange()">
          ${groupOptions}
        </select>
      </div>
      <div class="form-group-modal">
        <label class="form-label">Loại phòng</label>
        <select class="form-select" id="bp-type">
          ${typeOptions}
        </select>
      </div>
      <div class="form-group-modal">
        <label class="form-label">Giá mới (VNĐ)</label>
        <input class="form-input" id="bp-price" type="number" placeholder="VD: 1500000">
      </div>
      <div class="form-group-modal span-2">
        <label class="form-label">Tùy chọn</label>
        <div style="display:flex;gap:8px;align-items:center">
          <label style="font-size:0.9rem"><input type="checkbox" id="bp-apply-to-exact" checked> Áp dụng cho loại chính xác</label>
          <label style="font-size:0.9rem"><input type="checkbox" id="bp-apply-legacy"> Áp dụng cả cho loại kế thừa (Standard/Deluxe/Suite)</label>
        </div>
      </div>
    </div>
  `, `<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
       <button class="btn btn-primary" onclick="applyBulkPriceByType()">Áp dụng</button>`, 'sm');
};

window.onBPGroupChange = function() {
  const g = document.getElementById('bp-group').value;
  const sel = document.getElementById('bp-type');
  sel.innerHTML = ROOM_TYPE_GROUPS[g].map(t=>`<option value="${t}">${t}</option>`).join('');
};

window.applyBulkPriceByType = function() {
  const type = document.getElementById('bp-type').value;
  const price = parseFloat(document.getElementById('bp-price').value);
  if (!type || !price || price <= 0) { toast('error','Thiếu thông tin','Vui lòng nhập giá hợp lệ'); return; }
  const applyExact = document.getElementById('bp-apply-to-exact').checked;
  const applyLegacy = document.getElementById('bp-apply-legacy').checked;

  let updated = 0;
  DB.rooms.forEach(r => {
    if (applyExact && r.type === type) { r.price = price; updated++; }
    else if (!applyExact && r.type && r.type.toLowerCase().includes(type.split(' ')[0].toLowerCase())) { r.price = price; updated++; }
    // legacy handling: if chosen, also apply to simple type names
    if (applyLegacy) {
      const legacyMatches = LEGACY_TYPES.filter(lt => lt.toLowerCase() === type.split(' ')[0].toLowerCase() || type.toLowerCase().includes(lt.toLowerCase()));
      if (legacyMatches.length && legacyMatches.includes(r.type)) { r.price = price; updated++; }
    }
  });
  DB._saveRooms();
  closeModalDirect();
  toast('success','Cập nhật giá', `Đã cập nhật giá cho ${updated} phòng`);
  try{ Notifications.notify('price_update','Cập nhật giá phòng', `Đã cập nhật giá cho ${updated} phòng — ${type}`, {type,updated}); }catch(e){}
  // re-render rooms page if visible
  if (App.currentPage === 'rooms') navigate('rooms');
};
