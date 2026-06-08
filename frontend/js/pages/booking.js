// booking.js — Booking Portal với State Machine
'use strict';

Pages['booking'] = function(container) {
  let filterStatus = 'all', filterHotel = 'all', searchQ = '';
  let _bkSearchDebounce = null;

  function getBookings() {
    return DB.bookings.filter(b => {
      if (filterStatus !== 'all' && b.status !== filterStatus) return false;
      if (filterHotel !== 'all' && b.hotelId !== filterHotel) return false;
      if (searchQ) {
        const q = normalizeText(searchQ);
        const g = DB.getGuest(b.guestId);
        const name = g ? normalizeText(g.lastName+' '+g.firstName) : '';
        if (!normalizeText(b.id).includes(q) && !name.includes(q) && !normalizeText(b.roomId).includes(q)) return false;
      }
      return true;
    }).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
  }

  const stateActions = {
    pending:     [{label:'Xác nhận',action:'confirm',cls:'btn-success',icon:'fa-check'},{label:'Huỷ',action:'cancel',cls:'btn-danger',icon:'fa-xmark'}],
    confirmed:   [{label:'Check-in',action:'checkin',cls:'btn-primary',icon:'fa-right-to-bracket'},{label:'Huỷ',action:'cancel',cls:'btn-danger',icon:'fa-xmark'}],
    checked_in:  [{label:'Check-out',action:'checkout',cls:'btn-warning',icon:'fa-right-from-bracket'}],
    checked_out: [],
    cancelled:   [],
  };

  function render() {
    const bookings = getBookings();
    const counts = ['pending','confirmed','checked_in','checked_out','cancelled'].reduce((o,s)=>{o[s]=DB.bookings.filter(b=>b.status===s).length;return o},{});

    container.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title"><i class="fa-solid fa-calendar-check" style="color:var(--brand-primary);margin-right:8px"></i>Đặt phòng</div>
        <div class="page-subtitle">${DB.bookings.length} booking · ${counts.checked_in} đang lưu trú · ${counts.confirmed} đã xác nhận</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm"><i class="fa-solid fa-file-export"></i> Xuất</button>
        <button class="btn btn-primary" onclick="openNewBooking()"><i class="fa-solid fa-plus"></i> Tạo đặt phòng</button>
      </div>
    </div>

    <!-- Status Tabs -->
    <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap">
      ${[['all','Tất cả',DB.bookings.length,''],['pending','Chờ xác nhận',counts.pending,'badge-pending'],['confirmed','Đã xác nhận',counts.confirmed,'badge-confirmed'],['checked_in','Đang lưu trú',counts.checked_in,'badge-checked_in'],['checked_out','Đã trả phòng',counts.checked_out,'badge-checked_out'],['cancelled','Đã huỷ',counts.cancelled,'badge-cancelled']].map(([s,l,n,cls])=>`
      <button onclick="setBkFilter('${s}')" style="display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:var(--r-md);font-size:0.8rem;font-weight:600;border:1px solid ${filterStatus===s?'var(--brand-primary)':'var(--border)'};background:${filterStatus===s?'rgba(99,102,241,0.12)':'var(--bg-surface)'};color:${filterStatus===s?'var(--brand-primary-light)':'var(--text-secondary)'};cursor:pointer;transition:var(--t-fast)">
        ${l} <span class="badge ${cls}" style="min-width:20px;justify-content:center">${n}</span>
      </button>`).join('')}
    </div>

    <!-- Toolbar -->
    <div class="card" style="margin-bottom:20px">
      <div class="card-body" style="padding:12px 16px">
        <div class="toolbar">
          <div class="search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" id="bk-search" placeholder="Tìm mã, tên khách, phòng..." value="${searchQ}">
          </div>
          <select class="filter-select" id="bk-hotel">
            <option value="all">Tất cả khách sạn</option>
            ${DB.hotels.map(h=>`<option value="${h.id}" ${filterHotel===h.id?'selected':''}>${h.name}</option>`).join('')}
          </select>
        </div>
      </div>
    </div>

    ${bookings.length===0
      ? `<div class="empty-state"><i class="fa-solid fa-calendar-xmark"></i><h4>Không có đặt phòng nào</h4><p>Thử thay đổi bộ lọc</p></div>`
      : `<div style="display:flex;flex-direction:column;gap:10px">
          ${bookings.map(b => {
            const g = DB.getGuest(b.guestId);
            const r = DB.getRoom(b.roomId);
            const h = DB.getHotel(b.hotelId);
            const actions = stateActions[b.status]||[];
            const nights = b.nights;
            return `
            <div class="card" style="transition:var(--t-base);cursor:pointer" onclick="openBookingDetail('${b.id}')">
              <div style="display:grid;grid-template-columns:auto 1fr auto auto;gap:16px;align-items:center;padding:16px 20px">
                <!-- Status indicator -->
                <div style="width:4px;height:48px;border-radius:4px;background:${b.status==='checked_in'?'var(--brand-info)':b.status==='confirmed'?'var(--brand-success)':b.status==='pending'?'var(--brand-warning)':b.status==='cancelled'?'var(--brand-danger)':'var(--text-muted)'}"></div>
                <!-- Guest & Room Info -->
                <div style="min-width:0">
                  <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px">
                    <div style="font-weight:700;font-size:0.9rem">${b.id}</div>
                    ${badge(b.status)}
                    ${g&&g.type==='VIP'?'<span class="badge badge-vip"><i class="fa-solid fa-crown"></i> VIP</span>':''}
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:16px;font-size:0.8rem;color:var(--text-secondary)">
                    <span><i class="fa-solid fa-user" style="width:14px;color:var(--brand-primary)"></i> ${g?g.lastName+' '+g.firstName:'Unknown'}</span>
                    <span><i class="fa-solid fa-door-open" style="width:14px;color:var(--brand-primary)"></i> ${r?r.name:b.roomId}</span>
                    <span><i class="fa-solid fa-hotel" style="width:14px;color:var(--brand-primary)"></i> ${h?h.name:b.hotelId}</span>
                    <span><i class="fa-solid fa-calendar-days" style="width:14px;color:var(--brand-primary)"></i> ${b.checkinDate} → ${b.checkoutDate} <strong>(${nights} đêm)</strong></span>
                  </div>
                </div>
                <!-- Financials -->
                <div style="text-align:right;flex-shrink:0">
                  <div style="font-size:1.1rem;font-weight:800;color:var(--brand-primary-light)">${fmt.moneyShort(b.total)}</div>
                  <div style="font-size:0.72rem;color:var(--text-muted)">Phòng: ${fmt.moneyShort(b.roomRate*nights)}</div>
                  <div style="font-size:0.72rem;color:var(--text-muted)">DV: ${fmt.moneyShort(b.serviceTotal)}</div>
                  ${b.discount?`<div style="font-size:0.72rem;color:var(--brand-success)">Giảm: -${fmt.moneyShort(b.discount)}</div>`:''}
                </div>
                <!-- Actions -->
                <div style="display:flex;flex-direction:column;gap:4px;flex-shrink:0" onclick="event.stopPropagation()">
                  ${actions.map(a=>`<button class="btn ${a.cls} btn-sm" onclick="doBookingAction('${b.id}','${a.action}')"><i class="fa-solid ${a.icon}"></i> ${a.label}</button>`).join('')}
                  <button class="btn btn-ghost btn-sm" onclick="openBookingDetail('${b.id}')"><i class="fa-solid fa-eye"></i> Chi tiết</button>
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>`
    }`;

    const bkSearchEl = document.getElementById('bk-search');
    if (bkSearchEl) {
      let composingBk = false;
      bkSearchEl.addEventListener('compositionstart', ()=>{ composingBk = true; });
      bkSearchEl.addEventListener('compositionend', (e)=>{ composingBk = false; searchQ = e.target.value; clearTimeout(_bkSearchDebounce); render(); });
      bkSearchEl.addEventListener('input', e=>{ searchQ = e.target.value; if (composingBk) return; clearTimeout(_bkSearchDebounce); _bkSearchDebounce = setTimeout(()=>{ render(); }, 160); });
    }
    document.getElementById('bk-hotel').addEventListener('change', e=>{filterHotel=e.target.value;render();});
  }

  window.setBkFilter = function(s) { filterStatus=s; render(); };

  // ── State machine action + tạo invoice khi checkout ──────────
  window.doBookingAction = function(id, action) {
    const b = DB.getBooking(id); if(!b) return;
    const prevStatus = b.status;
    // Managers may not act on bookings from other hotels
    try { const actor = window?.App?.currentUser; if(actor && actor.role === 'Manager' && b.hotelId !== actor.hotelId) { toast('error','Không có quyền','Manager chỉ có thể thao tác booking tại chi nhánh mình'); return; } } catch(e){}
    const actionMsg = {confirm:'Xác nhận đặt phòng',checkin:'Thực hiện Check-in',checkout:'Thực hiện Check-out',cancel:'Huỷ đặt phòng'};
    const isDanger = action==='cancel';

    // Checkout: hiện modal xác nhận kèm preview hóa đơn
    if (action === 'checkout') {
      openCheckoutModal(b);
      return;
    }

    confirm_(actionMsg[action]||action, `Booking ${id} — Bạn có chắc chắn?`, ()=>{
      const transitions = {
        confirm:{from:'pending',to:'confirmed'},
        checkin:{from:'confirmed',to:'checked_in'},
        cancel:{from:['pending','confirmed'],to:'cancelled'},
      };
      const t = transitions[action];
      if(!t) return;
      const validFrom = Array.isArray(t.from) ? t.from.includes(b.status) : b.status===t.from;
      if(!validFrom){toast('error','Không thể thực hiện','Trạng thái hiện tại không cho phép');return;}
      // Before confirming, ensure no overlapping confirmed/checked_in bookings exist
      if (action === 'confirm') {
        const chk = DB.canCreateBooking({ roomId: b.roomId, guestId: b.guestId, checkinDate: b.checkinDate, checkoutDate: b.checkoutDate, excludeBookingId: b.id });
        if (!chk.ok) {
          if (chk.reason === 'same_guest_overlap') {
            toast('error','Trùng đặt phòng','Khách đã có booking trùng lặp cho phòng này trong khoảng ngày đã chọn');
          } else if (chk.reason === 'room_unavailable') {
            toast('error','Phòng không khả dụng','Phòng đã được đặt xác nhận hoặc đang lưu trú trong khoảng ngày này');
          } else {
            toast('error','Không thể xác nhận','Xung đột đặt phòng');
          }
          return;
        }
      }

      DB.updateBooking(id,{status:t.to});
      if(action==='confirm') {
        // Mark room as reserved when booking is confirmed
        const ok = DB.updateRoomStatus(b.roomId,'reserved');
        if(!ok) toast('warning','Cảnh báo','Không thể cập nhật trạng thái phòng (quyền hạn) — vui lòng kiểm tra quyền');
      }
      if(action==='checkin') DB.updateRoomStatus(b.roomId,'occupied');
      if(action==='cancel') {
        // If cancelling a previously confirmed or checked-in booking, free the room
        if(prevStatus==='confirmed' || prevStatus==='checked_in') {
          DB.updateRoomStatus(b.roomId,'available');
        }
      }
      const msgMap = {confirm:'Đã xác nhận đặt phòng',checkin:'Check-in thành công',cancel:'Đã huỷ đặt phòng'};
      toast(isDanger?'warning':'success', msgMap[action]||'Thành công', `Booking ${id}`);
      try{
        const nmap = {confirm:'booking_confirm',checkin:'booking_checkin',cancel:'booking_cancel'};
        Notifications.notify(nmap[action]||'booking', msgMap[action]||'Booking', `Booking ${id} — ${b.roomId} — ${b.guestId}`, {bookingId:id,action});
      }catch(e){}
      render();
    }, isDanger);
  };

  // ── Modal checkout + tạo invoice ─────────────────────────────
  function openCheckoutModal(b) {
    const g = DB.getGuest(b.guestId);
    const r = DB.getRoom(b.roomId);
    const roomTotal = b.roomRate * b.nights;
    const serviceTotal = b.serviceTotal || 0;
    const discount = b.discount || 0;
    const afterDiscount = Math.max(0, roomTotal + serviceTotal - discount);
    const tax = Math.round(afterDiscount * 0.1);
    const grandTotal = afterDiscount + tax;
    const today = new Date().toISOString().slice(0,10);
    const payMethods = ['Credit Card','Cash','Bank Transfer','QR Code','Other'];

    // Kiểm tra đã có invoice chưa (tránh tạo trùng)
    const existingInv = DB.invoices.find(i => i.bookingId === b.id && i.type !== 'service_addon');

    openModal(`Check-out — ${b.id}`, `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
        <!-- Thông tin -->
        <div>
          <div style="font-size:0.72rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:10px">Thông tin lưu trú</div>
          ${[
            ['Khách hàng', g ? `<strong>${g.lastName} ${g.firstName}</strong>` : b.guestId],
            ['Phòng', r ? r.name : b.roomId],
            ['Check-in', b.checkinDate],
            ['Check-out', today],
            ['Số đêm', `<strong>${b.nights} đêm</strong>`],
          ].map(([k,v])=>`
          <div style="display:flex;justify-content:space-between;font-size:0.82rem;padding:5px 0;border-bottom:1px solid var(--border)">
            <span style="color:var(--text-muted)">${k}</span><span>${v}</span>
          </div>`).join('')}
        </div>
        <!-- Tài chính -->
        <div>
          <div style="font-size:0.72rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:10px">Tóm tắt hóa đơn</div>
          <div style="background:var(--bg-surface-2);border-radius:var(--r-md);padding:14px;border:1px solid var(--border)">
            ${[
              ['Tiền phòng', fmt.money(roomTotal), ''],
              ['Tiền dịch vụ', fmt.money(serviceTotal), ''],
              ...(discount > 0 ? [['Giảm giá', `-${fmt.money(discount)}`, 'color:var(--brand-success)']] : []),
              ['Thuế VAT 10%', fmt.money(tax), 'color:var(--text-muted)'],
            ].map(([k,v,s])=>`
            <div style="display:flex;justify-content:space-between;font-size:0.82rem;padding:4px 0;border-bottom:1px solid var(--border)">
              <span style="color:var(--text-muted)">${k}</span>
              <span ${s?`style="${s}"`:''}>${v}</span>
            </div>`).join('')}
            <div style="display:flex;justify-content:space-between;font-size:1rem;font-weight:800;padding:10px 0 0;color:var(--brand-primary-light)">
              <span>TỔNG CỘNG</span><span>${fmt.money(grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>
      <div style="margin-top:16px">
        <label class="form-label">Phương thức thanh toán</label>
        <select class="form-select" id="co-pm">
          ${payMethods.map(p=>`<option>${p}</option>`).join('')}
        </select>
      </div>
      ${existingInv ? `<div style="margin-top:12px;padding:10px 14px;background:rgba(99,241,99,0.06);border:1px solid var(--brand-success);border-radius:var(--r-sm);font-size:0.8rem;color:var(--brand-success)"><i class="fa-solid fa-circle-info"></i> Hóa đơn phòng <strong>${existingInv.id}</strong> đã tồn tại. Chỉ cập nhật trạng thái booking.</div>` : ''}
    `,
    `<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
     <button class="btn btn-warning" onclick="confirmCheckout('${b.id}',${grandTotal},${roomTotal},${serviceTotal},${discount},${tax},${!!existingInv})">
       <i class="fa-solid fa-right-from-bracket"></i> Xác nhận Check-out
     </button>`, 'lg');
  }

  window.confirmCheckout = function(bookingId, grandTotal, roomTotal, serviceTotal, discount, tax, hasInvoice) {
    const b = DB.getBooking(bookingId); if(!b) return;
    const pm = document.getElementById('co-pm').value;
    const today = new Date().toISOString().slice(0,10);

    // Cập nhật booking
    DB.updateBooking(bookingId, { status: 'checked_out' });
    DB.updateRoomStatus(b.roomId, 'available');

    // Tạo invoice phòng nếu chưa có
    if (!hasInvoice) {
      const newId = DB.nextId('INV', DB.invoices);
      DB.addInvoice({
        id: newId,
        bookingId,
        guestId: b.guestId,
        staffId: App.currentUser.id,
        issueDate: today,
        dueDate: today,
        roomTotal,
        serviceTotal,
        discount,
        tax,
        grandTotal,
        status: 'paid',
        paymentMethod: pm,
        type: 'checkout',
      });
      closeModalDirect();
      toast('success', 'Check-out thành công', `Booking ${bookingId} · Hóa đơn ${newId} đã tạo`);
      try{ Notifications.notify('booking_checkout','Khách đã trả phòng', `Booking ${bookingId} — HĐ ${newId}`, {bookingId,invoiceId:newId}); }catch(e){}
    } else {
      closeModalDirect();
      toast('success', 'Check-out thành công', `Booking ${bookingId} đã trả phòng`);
      try{ Notifications.notify('booking_checkout','Khách đã trả phòng', `Booking ${bookingId} đã trả phòng`, {bookingId}); }catch(e){}
    }
    render();
  };

  // ── Chi tiết booking ─────────────────────────────────────────
  window.openBookingDetail = function(id) {
    const b = DB.getBooking(id); if(!b) return;
    const g = DB.getGuest(b.guestId);
    const r = DB.getRoom(b.roomId);
    const h = DB.getHotel(b.hotelId);
    const actions = stateActions[b.status]||[];
    // Lấy các hóa đơn liên quan
    const relatedInvs = DB.invoices.filter(i => i.bookingId === id);

    openModal(`Chi tiết Booking — ${id}`, `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
        <div>
          <div style="margin-bottom:14px">
            <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px">Trạng thái</div>
            <div style="font-size:1.1rem;font-weight:700">${b.id} &nbsp; ${badge(b.status)}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px">
            ${[['Khách hàng',g?`<strong>${g.lastName} ${g.firstName}</strong> (${g.type})`:b.guestId],['Khách sạn',h?h.name:b.hotelId],['Phòng',r?r.name:b.roomId],['Check-in',`<strong>${b.checkinDate}</strong>`],['Check-out',`<strong>${b.checkoutDate}</strong>`],['Số đêm',`<strong>${b.nights} đêm</strong>`],['Nhân viên',b.staffId],['Tạo lúc',b.createdAt],['Ghi chú',b.notes||'—']].map(([k,v])=>`
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.82rem;padding:5px 0;border-bottom:1px solid var(--border)">
              <span style="color:var(--text-muted)">${k}</span><span>${v}</span></div>`).join('')}
          </div>
          ${relatedInvs.length > 0 ? `
          <div style="margin-top:14px">
            <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px">Hóa đơn liên quan</div>
            ${relatedInvs.map(i=>`
            <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:var(--bg-glass);border-radius:var(--r-sm);margin-bottom:4px;font-size:0.8rem">
              <span style="font-weight:700">${i.id}</span>
              <span style="color:var(--text-muted)">${i.type==='service_addon'?'DV phát sinh':'Phòng'}</span>
              <span style="font-weight:700;color:var(--brand-primary-light)">${fmt.money(i.grandTotal)}</span>
              ${badge(i.status)}
            </div>`).join('')}
          </div>` : ''}
        </div>
        <div>
          <div style="font-size:0.72rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:10px">Tài chính</div>
          <div style="background:var(--bg-surface-2);border-radius:var(--r-lg);padding:16px;border:1px solid var(--border)">
            ${[['Tiền phòng',fmt.money(b.roomRate*b.nights),''],['Tiền dịch vụ',fmt.money(b.serviceTotal),''],['Giảm giá',b.discount?`-${fmt.money(b.discount)}`:'-','color:var(--brand-success)']].map(([k,v,style])=>`
            <div style="display:flex;justify-content:space-between;font-size:0.83rem;padding:5px 0;border-bottom:1px solid var(--border)"><span style="color:var(--text-muted)">${k}</span><span ${style?`style="${style}"`:''}>${v}</span></div>`).join('')}
            <div style="display:flex;justify-content:space-between;font-size:1rem;font-weight:800;padding:10px 0 0;margin-top:4px;color:var(--brand-primary-light)">
              <span>TỔNG CỘNG</span><span>${fmt.money(b.total)}</span>
            </div>
          </div>
          ${actions.length?`<div style="margin-top:16px;display:flex;flex-direction:column;gap:6px">
            ${actions.map(a=>`<button class="btn ${a.cls}" onclick="closeModalDirect();doBookingAction('${id}','${a.action}')"><i class="fa-solid ${a.icon}"></i> ${a.label}</button>`).join('')}
          </div>`:''}
        </div>
      </div>`,
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Đóng</button>`, 'lg');
  };

  // ── Tạo đặt phòng mới ────────────────────────────────────────
  function normalizeBookingPhone(phone) {
    return String(phone || '').replace(/\s+/g, '').trim();
  }

  function findGuestByPhone(phone) {
    const normalized = normalizeBookingPhone(phone);
    if (!normalized) return null;
    return DB.guests.find(g => normalizeBookingPhone(g.phone) === normalized) || null;
  }

  window.lookupNewBookingGuest = function() {
    const phoneEl = document.getElementById('nb-guest-phone');
    const guestIdEl = document.getElementById('nb-guest-id');
    const resultEl = document.getElementById('nb-guest-result');
    const newBox = document.getElementById('nb-new-guest-box');
    if (!phoneEl || !guestIdEl || !resultEl) return;

    const phone = normalizeBookingPhone(phoneEl.value);
    guestIdEl.value = '';

    if (!phone) {
      resultEl.innerHTML = `<div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px">Nhập số điện thoại để tra cứu khách hàng.</div>`;
      if (newBox) newBox.style.display = 'none';
      return;
    }

    const guest = findGuestByPhone(phone);
    if (guest) {
      guestIdEl.value = guest.id;
      if (newBox) newBox.style.display = 'none';
      resultEl.innerHTML = `
        <div style="margin-top:8px;padding:10px 12px;border:1px solid rgba(16,185,129,.26);background:rgba(16,185,129,.08);border-radius:var(--r-sm);font-size:0.82rem">
          <div style="font-weight:700;color:var(--brand-success)"><i class="fa-solid fa-circle-check"></i> Đã tìm thấy khách hàng</div>
          <div style="margin-top:4px;color:var(--text-secondary)">
            <strong>${guest.lastName} ${guest.firstName}</strong> · ${guest.id} · ${guest.phone}<br>
            ${guest.type || 'Regular'} · ${guest.loyaltyTier || 'Standard'} · ${fmt.number(guest.loyaltyPoints || 0)} điểm
          </div>
        </div>`;
    } else {
      if (newBox) newBox.style.display = 'none';
      resultEl.innerHTML = `
        <div style="margin-top:8px;padding:10px 12px;border:1px solid rgba(245,158,11,.28);background:rgba(245,158,11,.08);border-radius:var(--r-sm);font-size:0.82rem">
          <div style="font-weight:700;color:var(--brand-warning)"><i class="fa-solid fa-circle-info"></i> Chưa có khách hàng với số điện thoại này</div>
          <button type="button" class="btn btn-ghost btn-sm" style="margin-top:8px" onclick="showNewBookingGuestForm()">
            <i class="fa-solid fa-user-plus"></i> Nhập khách hàng mới
          </button>
        </div>`;
    }

    try { updateNewBookingPreview(); } catch(e) {}
  };

  window.showNewBookingGuestForm = function() {
    const phone = normalizeBookingPhone(document.getElementById('nb-guest-phone')?.value);
    if (!phone) {
      toast('error', 'Thiếu số điện thoại', 'Vui lòng nhập số điện thoại khách hàng trước');
      return;
    }
    const newBox = document.getElementById('nb-new-guest-box');
    if (newBox) newBox.style.display = '';
    setTimeout(()=>document.getElementById('nb-new-fn')?.focus(), 50);
  };

  window.updateNewBookingPreview = function() {
    const preview = document.getElementById('nb-preview');
    if (!preview) return;

    const roomId = document.getElementById('nb-room')?.value;
    const ci = document.getElementById('nb-ci')?.value;
    const co = document.getElementById('nb-co')?.value;
    if (!roomId || !ci || !co) {
      preview.innerHTML = '';
      return;
    }

    const r = DB.getRoom(roomId);
    if (!r) return;

    const guestId = document.getElementById('nb-guest-id')?.value;
    const existingGuest = guestId ? DB.getGuest(guestId) : null;
    const newFn = document.getElementById('nb-new-fn')?.value?.trim() || '';
    const newLn = document.getElementById('nb-new-ln')?.value?.trim() || '';
    const phone = normalizeBookingPhone(document.getElementById('nb-guest-phone')?.value);
    const guestLabel = existingGuest
      ? `${existingGuest.lastName} ${existingGuest.firstName} (${existingGuest.id})`
      : (newFn || newLn ? `${newLn} ${newFn} (khách mới)` : (phone ? `SĐT: ${phone}` : 'Chưa chọn khách'));

    const nights = Math.max(1, Math.round((new Date(co) - new Date(ci)) / (864e5)));
    const svcTotal = [...document.querySelectorAll('.svc-cb:checked')].reduce((sum, el) => sum + parseFloat(el.dataset.price), 0);
    const total = r.price * nights + svcTotal;

    preview.innerHTML = `
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
        <span>👤 ${guestLabel}</span>
        <span>🛏 ${r.name} × ${nights} đêm</span>
        <span style="color:var(--text-muted)">Phòng: ${fmt.money(r.price * nights)}</span>
        <span style="color:var(--text-muted)">Dịch vụ: ${fmt.money(svcTotal)}</span>
        <span style="font-weight:800;color:var(--brand-primary-light)">Tổng: ${fmt.money(total)}</span>
      </div>`;
  };

  window.openNewBooking = function() {
    // Managers only see rooms in their hotel
    const availRooms = DB.rooms.filter(r=>{
      if(r.status!=='available') return false;
      try { const actor = window?.App?.currentUser; if(actor && actor.role === 'Manager' && r.hotelId !== actor.hotelId) return false; } catch(e){}
      return true;
    });
    openModal('Tạo đặt phòng mới', `
      <div class="form-grid">
        <div class="form-group-modal">
          <label class="form-label">Số điện thoại khách hàng <span class="required">*</span></label>
          <input class="form-input" id="nb-guest-phone" placeholder="Nhập SĐT để tra cứu khách hàng" oninput="lookupNewBookingGuest()">
          <input type="hidden" id="nb-guest-id" value="">
          <div id="nb-guest-result">
            <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px">Nhập số điện thoại để tra cứu khách hàng.</div>
          </div>
        </div>
        <div class="form-group-modal"><label class="form-label">Phòng <span class="required">*</span></label>
          <select class="form-select" id="nb-room" onchange="updateNewBookingPreview()">
            <option value="">-- Chọn phòng trống --</option>
            ${availRooms.map(r=>`<option value="${r.id}">${r.name} — ${fmt.money(r.price)}/đêm</option>`).join('')}
          </select></div>

        <div class="form-group-modal span-2" id="nb-new-guest-box" style="display:none;padding:14px;border:1px solid rgba(99,102,241,.28);background:rgba(99,102,241,.06);border-radius:var(--r-md)">
          <div style="font-size:0.82rem;font-weight:700;margin-bottom:10px;color:var(--brand-primary-light)"><i class="fa-solid fa-user-plus"></i> Nhập khách hàng mới</div>
          <div class="form-grid" style="margin:0">
            <div class="form-group-modal"><label class="form-label">Họ & đệm <span class="required">*</span></label><input class="form-input" id="nb-new-ln" placeholder="Nguyễn Văn" oninput="updateNewBookingPreview()"></div>
            <div class="form-group-modal"><label class="form-label">Tên <span class="required">*</span></label><input class="form-input" id="nb-new-fn" placeholder="An" oninput="updateNewBookingPreview()"></div>
            <div class="form-group-modal"><label class="form-label">CCCD / Hộ chiếu <span class="required">*</span></label><input class="form-input" id="nb-new-cccd" placeholder="012345678901"></div>
            <div class="form-group-modal"><label class="form-label">Ngày sinh</label><input class="form-input" id="nb-new-dob" placeholder="dd/mm/yyyy"></div>
            <div class="form-group-modal"><label class="form-label">Giới tính</label><select class="form-select" id="nb-new-gender"><option value="Nam">Nam</option><option value="Nữ">Nữ</option><option value="Khác">Khác</option></select></div>
            <div class="form-group-modal"><label class="form-label">Email</label><input class="form-input" id="nb-new-email" type="email" placeholder="email@example.com"></div>
            <div class="form-group-modal span-2"><label class="form-label">Địa chỉ</label><input class="form-input" id="nb-new-address" placeholder="Địa chỉ khách hàng"></div>
          </div>
        </div>

        <div class="form-group-modal"><label class="form-label">Ngày Check-in <span class="required">*</span></label>
          <input class="form-input" id="nb-ci" type="date" value="${new Date().toISOString().slice(0,10)}" onchange="updateNewBookingPreview()"></div>
        <div class="form-group-modal"><label class="form-label">Ngày Check-out <span class="required">*</span></label>
          <input class="form-input" id="nb-co" type="date" value="${new Date(Date.now()+2*864e5).toISOString().slice(0,10)}" onchange="updateNewBookingPreview()"></div>
        <div class="form-group-modal span-2">
          <label class="form-label">Dịch vụ thêm</label>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px">
            ${DB.services.filter(s=>s.available&&s.category!=='VIP').map(s=>`
            <label style="display:flex;align-items:center;gap:6px;font-size:0.8rem;cursor:pointer;padding:5px 10px;background:var(--bg-glass);border-radius:var(--r-sm);border:1px solid var(--border)">
              <input type="checkbox" class="svc-cb" data-id="${s.id}" data-price="${s.price}" onchange="updateNewBookingPreview()"> ${s.name} (+${fmt.moneyShort(s.price)})
            </label>`).join('')}
          </div>
        </div>
        <div class="form-group-modal span-2"><label class="form-label">Ghi chú</label>
          <textarea class="form-textarea" id="nb-notes" placeholder="Yêu cầu đặc biệt..."></textarea></div>
      </div>
      <div id="nb-preview" style="margin-top:16px;padding:14px;background:var(--bg-surface-2);border-radius:var(--r-md);border:1px solid var(--border);font-size:0.83rem"></div>`,
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
       <button class="btn btn-primary" onclick="submitNewBooking()"><i class="fa-solid fa-calendar-plus"></i> Tạo đặt phòng</button>`, 'lg');

    setTimeout(()=>{
      ['nb-guest-phone','nb-room','nb-ci','nb-co','nb-new-ln','nb-new-fn'].forEach(id=>document.getElementById(id)?.addEventListener('input', updateNewBookingPreview));
      ['nb-room','nb-ci','nb-co'].forEach(id=>document.getElementById(id)?.addEventListener('change', updateNewBookingPreview));
      document.querySelectorAll('.svc-cb').forEach(el=>el.addEventListener('change', updateNewBookingPreview));
      updateNewBookingPreview();
    },100);
  };

  window.submitNewBooking = function() {
    let guestId = document.getElementById('nb-guest-id')?.value || '';
    const phone = normalizeBookingPhone(document.getElementById('nb-guest-phone')?.value);
    const roomId = document.getElementById('nb-room').value;
    const ci = document.getElementById('nb-ci').value;
    const co = document.getElementById('nb-co').value;

    // Re-check existing guest by phone at submit time
    if (!guestId && phone) {
      const existingGuest = findGuestByPhone(phone);
      if (existingGuest) guestId = existingGuest.id;
    }

    // If guest does not exist, create a new guest from the inline form
    if (!guestId) {
      const newBox = document.getElementById('nb-new-guest-box');
      const isNewGuestFormOpen = newBox && newBox.style.display !== 'none';
      if (!phone) { toast('error','Thiếu khách hàng','Vui lòng nhập số điện thoại khách hàng'); return; }
      if (!isNewGuestFormOpen) { toast('error','Chưa có khách hàng','Vui lòng chọn khách hàng hoặc nhập khách hàng mới'); return; }

      const fn = document.getElementById('nb-new-fn')?.value.trim();
      const ln = document.getElementById('nb-new-ln')?.value.trim();
      const cccd = document.getElementById('nb-new-cccd')?.value.trim();
      if (!fn || !ln || !cccd) {
        toast('error','Thiếu thông tin khách mới','Vui lòng nhập họ tên và CCCD/Hộ chiếu');
        return;
      }

      const newGuest = {
        id: DB.nextId('G', DB.guests),
        type: 'Regular',
        firstName: fn,
        lastName: ln,
        cccd,
        dob: document.getElementById('nb-new-dob')?.value.trim() || '',
        gender: document.getElementById('nb-new-gender')?.value || 'Nam',
        phone,
        email: document.getElementById('nb-new-email')?.value.trim() || '',
        address: document.getElementById('nb-new-address')?.value.trim() || 'Chưa cập nhật',
        nationality: 'Vietnamese',
        loyaltyPoints: 0,
        loyaltyTier: 'Standard',
        vipButler: '',
        createdAt: new Date().toISOString().slice(0,10)
      };
      DB.addGuest(newGuest);
      guestId = newGuest.id;
      try { Notifications.notify('guest_add','Khách mới', `${ln} ${fn}`, {guestId}); } catch(e) {}
    }

    if(!guestId || !roomId || !ci || !co){toast('error','Thiếu thông tin','Vui lòng chọn đủ thông tin');return;}
    const r=DB.getRoom(roomId); if(!r) return;
    // Manager scope check
    try { const actor = window?.App?.currentUser; if(actor && actor.role === 'Manager' && r.hotelId !== actor.hotelId) { toast('error','Không có quyền','Manager chỉ có thể tạo booking cho chi nhánh mình'); return; } } catch(e){}
    const nights=Math.max(1,Math.round((new Date(co)-new Date(ci))/(864e5)));
    const svcTotal=[...document.querySelectorAll('.svc-cb:checked')].reduce((s,el)=>s+parseFloat(el.dataset.price),0);
    const total=r.price*nights+svcTotal;
    // Validate overlap rules before creating booking
    const chk = DB.canCreateBooking({ roomId, guestId, checkinDate: ci, checkoutDate: co });
    if (!chk.ok) {
      if (chk.reason === 'same_guest_overlap') {
        toast('error','Trùng đặt phòng','Bạn đã có một booking trùng lặp cho cùng phòng trong khoảng ngày này');
      } else if (chk.reason === 'room_unavailable') {
        toast('error','Phòng đã được đặt','Phòng đã được xác nhận hoặc đang lưu trú trong khoảng ngày này');
      } else {
        toast('error','Không thể tạo booking','Xung đột với booking hiện có');
      }
      return;
    }
    const id=DB.nextId('BK',DB.bookings);
    DB.addBooking({id,guestId,roomId,hotelId:r.hotelId,staffId:App.currentUser.id,
      checkinDate:ci,checkoutDate:co,nights,roomRate:r.price,serviceTotal:svcTotal,
      discount:0,total,status:'pending',createdAt:new Date().toISOString().slice(0,10),
      notes:document.getElementById('nb-notes').value});
    closeModalDirect();
    toast('success','Tạo đặt phòng thành công',`Booking ${id} đã được tạo với trạng thái Chờ xác nhận`);
    try{ Notifications.notify('booking_create','Đã tạo booking mới', `Booking ${id} — ${roomId}`, {bookingId:id}); }catch(e){}
    render();
  };

  render();
};