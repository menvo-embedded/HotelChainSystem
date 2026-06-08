// invoices.js — Quản lý hóa đơn
'use strict';
Pages['invoices'] = function(container) {
  let filterStatus = 'all', searchQ = '';
  let _invSearchDebounce = null;
  function getInvs() {
    return DB.invoices.filter(i=>{
      if(filterStatus!=='all'&&i.status!==filterStatus) return false;
      if(searchQ){
        const q = normalizeText(searchQ);
        const full = normalizeText(i.id+' '+i.bookingId+' '+i.guestId);
        if(!full.includes(q)) return false;
      }
      return true;
    }).sort((a,b)=>b.issueDate.localeCompare(a.issueDate));
  }
  function render() {
    const invs=getInvs();
    const paid=DB.invoices.filter(i=>i.status==='paid');
    const pending=DB.invoices.filter(i=>i.status==='pending');
    const paidRev=paid.reduce((s,i)=>s+i.grandTotal,0);
    const pendRev=pending.reduce((s,i)=>s+i.grandTotal,0);

    const canCreateInvoice = App.currentUser?.role !== 'Accountant';
    container.innerHTML=`
    <div class="page-header">
      <div><div class="page-title"><i class="fa-solid fa-file-invoice-dollar" style="color:var(--brand-primary);margin-right:8px"></i>Hóa đơn</div>
      <div class="page-subtitle">${DB.invoices.length} hóa đơn · ${paid.length} đã thanh toán · ${pending.length} chờ xử lý</div></div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm"><i class="fa-solid fa-print"></i> In hóa đơn</button>
        ${canCreateInvoice ? `<button class="btn btn-primary" onclick="openCreateServiceInvoice()"><i class="fa-solid fa-plus"></i> Tạo hóa đơn dịch vụ</button>` : ''}
      </div>
    </div>
    <div class="grid-4" style="margin-bottom:20px">
      <div class="stat-card"><div class="stat-card-left"><div class="stat-label">Tổng hóa đơn</div><div class="stat-value">${DB.invoices.length}</div></div><div class="stat-icon indigo"><i class="fa-solid fa-file-invoice"></i></div></div>
      <div class="stat-card"><div class="stat-card-left"><div class="stat-label">Đã thanh toán</div><div class="stat-value" style="color:var(--brand-success)">${paid.length}</div><div class="stat-trend up">${fmt.moneyShort(paidRev)}</div></div><div class="stat-icon green"><i class="fa-solid fa-circle-check"></i></div></div>
      <div class="stat-card"><div class="stat-card-left"><div class="stat-label">Chờ thanh toán</div><div class="stat-value" style="color:var(--brand-danger)">${pending.length}</div><div class="stat-trend down">${fmt.moneyShort(pendRev)}</div></div><div class="stat-icon red"><i class="fa-solid fa-clock"></i></div></div>
      <div class="stat-card"><div class="stat-card-left"><div class="stat-label">Tổng doanh thu</div><div class="stat-value" style="color:var(--brand-accent);font-size:1.2rem">${fmt.moneyShort(paidRev)}</div></div><div class="stat-icon amber"><i class="fa-solid fa-sack-dollar"></i></div></div>
    </div>
    <div class="card" style="margin-bottom:16px"><div class="card-body" style="padding:12px 16px"><div class="toolbar">
      <div class="search-box"><i class="fa-solid fa-magnifying-glass"></i><input type="text" id="inv-search" placeholder="Tìm mã HĐ, booking, khách..." value="${searchQ}"></div>
      <select class="filter-select" id="inv-status">
        <option value="all">Tất cả</option>
        <option value="paid" ${filterStatus==='paid'?'selected':''}>Đã thanh toán</option>
        <option value="pending" ${filterStatus==='pending'?'selected':''}>Chờ thanh toán</option>
      </select>
    </div></div></div>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>Mã HĐ</th><th>Booking</th><th>Khách hàng</th><th>Ngày xuất</th><th>Tiền phòng</th><th>DV</th><th>Giảm</th><th>Thuế</th><th>Tổng cộng</th><th>Trạng thái</th><th>TT thanh toán</th><th>Thao tác</th></tr></thead>
      <tbody>${invs.map(i=>{
        const g=DB.getGuest(i.guestId);
        return `<tr>
          <td><span style="font-weight:700">${i.id}</span></td>
          <td><code style="font-size:0.75rem;background:var(--bg-glass);padding:2px 6px;border-radius:4px">${i.bookingId}</code></td>
          <td><div style="font-weight:600;font-size:0.83rem">${g?g.lastName+' '+g.firstName:i.guestId}</div><div style="font-size:0.72rem;color:var(--text-muted)">${g?g.phone:''}</div></td>
          <td style="font-size:0.8rem">${fmt.date(i.issueDate)}</td>
          <td>${fmt.moneyShort(i.roomTotal)}</td>
          <td>${fmt.moneyShort(i.serviceTotal)}</td>
          <td style="color:var(--brand-success)">${i.discount?'-'+fmt.moneyShort(i.discount):'-'}</td>
          <td style="color:var(--text-muted)">${fmt.moneyShort(i.tax)}</td>
          <td><span style="font-weight:800;color:var(--brand-primary-light)">${fmt.money(i.grandTotal)}</span></td>
          <td>${badge(i.status)}</td>
          <td style="font-size:0.78rem">${i.paymentMethod}</td>
          <td><div class="table-actions">
            <button class="btn btn-icon-sm btn-ghost" onclick="openInvoiceDetail('${i.id}')" title="Chi tiết"><i class="fa-solid fa-eye"></i></button>
            ${i.status==='pending'?`<button class="btn btn-icon-sm btn-success" onclick="markPaid('${i.id}')" title="Đánh dấu đã TT"><i class="fa-solid fa-check"></i></button>`:''}
            <button class="btn btn-icon-sm btn-ghost" onclick="printInvoice('${i.id}')" title="In"><i class="fa-solid fa-print"></i></button>
          </div></td>
        </tr>`;}).join('')}
      </tbody>
    </table></div>`;

    const invSearchEl = document.getElementById('inv-search');
    if (invSearchEl) {
      let composingInv = false;
      invSearchEl.addEventListener('compositionstart', ()=>{ composingInv = true; });
      invSearchEl.addEventListener('compositionend', (e)=>{
        composingInv = false;
        searchQ = e.target.value;
        const start = e.target.selectionStart ?? searchQ.length;
        const end = e.target.selectionEnd ?? start;
        clearTimeout(_invSearchDebounce);
        render();
        requestAnimationFrame(()=>{
          const nextInput = document.getElementById('inv-search');
          if (nextInput) {
            nextInput.focus({ preventScroll: true });
            try { nextInput.setSelectionRange(start, end); } catch(_) {}
          }
        });
      });
      invSearchEl.addEventListener('input', e=>{
        searchQ = e.target.value;
        if (composingInv) return;
        const start = e.target.selectionStart ?? searchQ.length;
        const end = e.target.selectionEnd ?? start;
        clearTimeout(_invSearchDebounce);
        _invSearchDebounce = setTimeout(()=>{
          render();
          requestAnimationFrame(()=>{
            const nextInput = document.getElementById('inv-search');
            if (nextInput) {
              nextInput.focus({ preventScroll: true });
              try { nextInput.setSelectionRange(start, end); } catch(_) {}
            }
          });
        }, 450);
      });
    }
    document.getElementById('inv-status').addEventListener('change',e=>{filterStatus=e.target.value;render();});
  }

  // ── Tạo hóa đơn dịch vụ phát sinh ────────────────────────────
  window.openCreateServiceInvoice = function() {
    if (App.currentUser?.role === 'Accountant') { toast('error','Không có quyền','Kế toán chỉ được xem hóa đơn, không được tạo hóa đơn mới'); return; }
    // Lấy các booking đang checked_in hoặc checked_out chưa có invoice dịch vụ
    const eligibleBookings = DB.bookings.filter(b =>
      b.status === 'checked_in' || b.status === 'checked_out'
    );
    const activeSvcs = DB.services.filter(s => s.available);

    openModal('Tạo hóa đơn dịch vụ phát sinh',`
      <div class="form-grid">
        <div class="form-group-modal span-2">
          <label class="form-label">Booking <span class="required">*</span></label>
          <select class="form-select" id="ci-booking" onchange="onCIBookingChange()">
            <option value="">-- Chọn booking --</option>
            ${eligibleBookings.map(b=>{
              const g=DB.getGuest(b.guestId);
              return `<option value="${b.id}">${b.id} — ${g?g.lastName+' '+g.firstName:b.guestId} (${b.status==='checked_in'?'Đang lưu trú':'Đã trả phòng'})</option>`;
            }).join('')}
          </select>
        </div>
        <div class="form-group-modal" id="ci-guest-info" style="display:none">
          <label class="form-label">Khách hàng</label>
          <input class="form-input" id="ci-guest-name" readonly style="background:var(--bg-glass)">
        </div>
        <div class="form-group-modal" id="ci-room-info" style="display:none">
          <label class="form-label">Phòng / Khách sạn</label>
          <input class="form-input" id="ci-room-name" readonly style="background:var(--bg-glass)">
        </div>
      </div>

      <!-- Bảng chọn dịch vụ phát sinh -->
      <div style="margin-top:16px">
        <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--text-muted);margin-bottom:10px">
          <i class="fa-solid fa-concierge-bell" style="margin-right:6px;color:var(--brand-primary)"></i>Dịch vụ phát sinh
        </div>
        <div id="ci-svc-list" style="display:flex;flex-direction:column;gap:6px;max-height:260px;overflow-y:auto;padding-right:4px">
          ${activeSvcs.map(s=>`
          <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:var(--bg-glass);border-radius:var(--r-sm);border:1px solid var(--border)">
            <input type="checkbox" class="ci-svc-cb" data-id="${s.id}" data-price="${s.price}" data-name="${s.name}"
              style="width:16px;height:16px;cursor:pointer;accent-color:var(--brand-primary)"
              onchange="updateCIPreview()">
            <div style="flex:1;min-width:0">
              <div style="font-size:0.83rem;font-weight:600">${s.name}</div>
              <div style="font-size:0.72rem;color:var(--text-muted)">${s.category} · ${s.unit}</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
              <input type="number" class="ci-svc-qty form-input" data-id="${s.id}"
                value="1" min="1" max="99"
                style="width:54px;padding:4px 8px;font-size:0.82rem;text-align:center"
                onchange="updateCIPreview()" oninput="updateCIPreview()">
              <span style="font-size:0.82rem;font-weight:700;color:var(--brand-primary-light);min-width:80px;text-align:right">${fmt.money(s.price)}</span>
            </div>
          </div>`).join('')}
        </div>
      </div>

      <!-- Ghi chú + Giảm giá -->
      <div class="form-grid" style="margin-top:16px">
        <div class="form-group-modal">
          <label class="form-label">Giảm giá (VNĐ)</label>
          <input class="form-input" id="ci-discount" type="number" value="0" min="0" oninput="updateCIPreview()">
        </div>
        <div class="form-group-modal">
          <label class="form-label">Ghi chú</label>
          <input class="form-input" id="ci-notes" placeholder="Ghi chú hóa đơn...">
        </div>
      </div>

      <!-- Preview tổng tiền -->
      <div id="ci-preview" style="margin-top:16px;padding:14px 16px;background:var(--bg-surface-2);border-radius:var(--r-md);border:1px solid var(--border);display:none">
        <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:10px">Tóm tắt hóa đơn</div>
        <div id="ci-preview-body"></div>
      </div>`,

      `<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
       <button class="btn btn-primary" onclick="submitServiceInvoice()"><i class="fa-solid fa-file-invoice-dollar"></i> Tạo hóa đơn</button>`,
      'lg'
    );
  };

  window.onCIBookingChange = function() {
    const bookingId = document.getElementById('ci-booking').value;
    if (!bookingId) {
      document.getElementById('ci-guest-info').style.display = 'none';
      document.getElementById('ci-room-info').style.display = 'none';
      document.getElementById('ci-preview').style.display = 'none';
      return;
    }
    const b = DB.getBooking(bookingId);
    if (!b) return;
    const g = DB.getGuest(b.guestId);
    const r = DB.getRoom(b.roomId);
    const h = DB.getHotel(b.hotelId);
    document.getElementById('ci-guest-info').style.display = '';
    document.getElementById('ci-guest-name').value = g ? `${g.lastName} ${g.firstName} (${g.id})` : b.guestId;
    document.getElementById('ci-room-info').style.display = '';
    document.getElementById('ci-room-name').value = `${r ? r.name : b.roomId} — ${h ? h.name : b.hotelId}`;
    updateCIPreview();
  };

  window.updateCIPreview = function() {
    const bookingId = document.getElementById('ci-booking')?.value;
    const checked = [...document.querySelectorAll('.ci-svc-cb:checked')];
    const discount = parseFloat(document.getElementById('ci-discount')?.value) || 0;
    const preview = document.getElementById('ci-preview');
    const previewBody = document.getElementById('ci-preview-body');
    if (!preview || !previewBody) return;

    if (!bookingId || checked.length === 0) {
      preview.style.display = 'none';
      return;
    }

    let rows = '';
    let serviceTotal = 0;
    checked.forEach(cb => {
      const id = cb.dataset.id;
      const qtyEl = document.querySelector(`.ci-svc-qty[data-id="${id}"]`);
      const qty = parseInt(qtyEl?.value) || 1;
      const price = parseFloat(cb.dataset.price) || 0;
      const subtotal = price * qty;
      serviceTotal += subtotal;
      rows += `<div style="display:flex;justify-content:space-between;font-size:0.82rem;padding:4px 0;border-bottom:1px solid var(--border)">
        <span>${cb.dataset.name} × ${qty}</span>
        <span style="font-weight:600">${fmt.money(subtotal)}</span>
      </div>`;
    });

    const afterDiscount = Math.max(0, serviceTotal - discount);
    const tax = Math.round(afterDiscount * 0.1);
    const grandTotal = afterDiscount + tax;

    previewBody.innerHTML = `
      ${rows}
      ${discount > 0 ? `<div style="display:flex;justify-content:space-between;font-size:0.82rem;padding:4px 0;border-bottom:1px solid var(--border);color:var(--brand-success)"><span>Giảm giá</span><span>-${fmt.money(discount)}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;font-size:0.82rem;padding:4px 0;border-bottom:1px solid var(--border);color:var(--text-muted)">
        <span>Thuế VAT 10%</span><span>${fmt.money(tax)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:1rem;font-weight:800;padding:8px 0 0;color:var(--brand-primary-light)">
        <span>TỔNG CỘNG</span><span>${fmt.money(grandTotal)}</span>
      </div>`;
    preview.style.display = '';
  };

  window.submitServiceInvoice = function() {
    const bookingId = document.getElementById('ci-booking').value;
    if (!bookingId) { toast('error','Thiếu thông tin','Vui lòng chọn booking'); return; }
    const b = DB.getBooking(bookingId);
    if (!b) return;

    const checked = [...document.querySelectorAll('.ci-svc-cb:checked')];
    if (checked.length === 0) { toast('error','Chưa chọn dịch vụ','Vui lòng chọn ít nhất 1 dịch vụ phát sinh'); return; }

    let serviceTotal = 0;
    checked.forEach(cb => {
      const id = cb.dataset.id;
      const qtyEl = document.querySelector(`.ci-svc-qty[data-id="${id}"]`);
      const qty = parseInt(qtyEl?.value) || 1;
      const price = parseFloat(cb.dataset.price) || 0;
      serviceTotal += price * qty;
    });

    const discount = parseFloat(document.getElementById('ci-discount').value) || 0;
    const afterDiscount = Math.max(0, serviceTotal - discount);
    const tax = Math.round(afterDiscount * 0.1);
    const grandTotal = afterDiscount + tax;
    const today = new Date().toISOString().slice(0, 10);
    const dueDate = new Date(Date.now() + 7*864e5).toISOString().slice(0, 10);
    const newId = DB.nextId('INV', DB.invoices);

    DB.addInvoice({
      id: newId,
      bookingId,
      guestId: b.guestId,
      staffId: App.currentUser.id,
      issueDate: today,
      dueDate,
      roomTotal: 0,
      serviceTotal,
      discount,
      tax,
      grandTotal,
      status: 'pending',
      paymentMethod: 'Chưa thanh toán',
      notes: document.getElementById('ci-notes').value,
      type: 'service_addon',
    });

    closeModalDirect();
    toast('success', 'Tạo hóa đơn thành công', `${newId} — Dịch vụ phát sinh cho ${bookingId}`);
    render();
  };

  // ── Đánh dấu đã thanh toán ────────────────────────────────────
  window.markPaid = function(id) {
    const payMethods=['Credit Card','Cash','Bank Transfer','QR Code','Other'];
    openModal('Xác nhận thanh toán',
      `<p style="margin-bottom:14px;color:var(--text-secondary)">Hóa đơn <strong>${id}</strong></p>
       <div class="form-group-modal"><label class="form-label">Phương thức thanh toán</label>
       <select class="form-select" id="pm-select">${payMethods.map(p=>`<option>${p}</option>`).join('')}</select></div>`,
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button>
       <button class="btn btn-success" onclick="confirmPaid('${id}')"><i class="fa-solid fa-check"></i> Xác nhận đã thu</button>`,'sm');
  };
  window.confirmPaid = function(id) {
    const pm=document.getElementById('pm-select').value;
    DB.updateInvoice(id,{status:'paid',paymentMethod:pm});
    closeModalDirect();toast('success','Đã thanh toán',`Hóa đơn ${id} — ${pm}`);render();
  };

  // ── Chi tiết hóa đơn ─────────────────────────────────────────
  window.openInvoiceDetail = function(id) {
    const inv=DB.getInvoice(id); if(!inv) return;
    const g=DB.getGuest(inv.guestId);
    const isAddon = inv.type === 'service_addon';
    openModal(`Hóa đơn — ${id}`,`
      <div style="max-width:460px;margin:0 auto;font-family:'Courier New',monospace">
        <div style="text-align:center;margin-bottom:16px">
          <div style="font-size:1.4rem;font-weight:800;letter-spacing:2px">LUXESTAY</div>
          <div style="font-size:0.75rem;color:var(--text-muted)">HOTEL CHAIN SYSTEM</div>
          <div style="border-top:2px dashed var(--border-strong);margin:10px 0"></div>
          <div style="font-size:0.85rem">${isAddon ? 'HÓA ĐƠN DỊCH VỤ PHÁT SINH' : 'HÓA ĐƠN THANH TOÁN'}</div>
          <div style="font-size:0.75rem;color:var(--text-muted)">Số HĐ: ${id}</div>
          ${isAddon ? `<div style="margin-top:6px"><span class="badge badge-pending" style="font-size:0.72rem"><i class="fa-solid fa-concierge-bell"></i> Dịch vụ phát sinh</span></div>` : ''}
        </div>
        ${[['Khách hàng',g?g.lastName+' '+g.firstName:inv.guestId],['Booking',inv.bookingId],['Ngày xuất',fmt.date(inv.issueDate)],['Hạn thanh toán',fmt.date(inv.dueDate)],['Nhân viên',inv.staffId]].map(([k,v])=>`
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;padding:3px 0;border-bottom:1px dashed var(--border)"><span>${k}</span><span>${v}</span></div>`).join('')}
        <div style="border-top:2px dashed var(--border-strong);margin:12px 0"></div>
        ${[
          ...(inv.roomTotal > 0 ? [['Tiền phòng', fmt.money(inv.roomTotal), '']] : []),
          ['Tiền dịch vụ', fmt.money(inv.serviceTotal), ''],
          ['Giảm giá', inv.discount ? `- ${fmt.money(inv.discount)}` : '-', 'color:var(--brand-success)'],
          ['Thuế VAT 10%', fmt.money(inv.tax), 'color:var(--text-muted)']
        ].map(([k,v,s])=>`
        <div style="display:flex;justify-content:space-between;font-size:0.82rem;padding:4px 0"><span>${k}</span><span ${s?`style="${s}"`:''}>${v}</span></div>`).join('')}
        <div style="border-top:2px solid var(--text-primary);margin:10px 0"></div>
        <div style="display:flex;justify-content:space-between;font-size:1.05rem;font-weight:800;padding:6px 0"><span>TỔNG CỘNG</span><span style="color:var(--brand-primary-light)">${fmt.money(inv.grandTotal)}</span></div>
        <div style="border-top:2px dashed var(--border-strong);margin:10px 0"></div>
        <div style="text-align:center;font-size:0.8rem">
          <div style="margin-bottom:4px">${badge(inv.status)}</div>
          <div style="color:var(--text-muted)">Phương thức: ${inv.paymentMethod}</div>
          ${inv.notes ? `<div style="margin-top:6px;font-size:0.75rem;color:var(--text-muted);font-style:italic">${inv.notes}</div>` : ''}
          <div style="margin-top:12px;font-size:0.72rem;color:var(--text-muted)">Cảm ơn quý khách đã lưu trú tại LuxeStay!</div>
        </div>
      </div>`,
      `<button class="btn btn-ghost" onclick="closeModalDirect()">Đóng</button>
       ${inv.status==='pending'?`<button class="btn btn-success" onclick="closeModalDirect();markPaid('${id}')"><i class="fa-solid fa-check"></i> Thu tiền</button>`:''}
       <button class="btn btn-primary" onclick="printInvoice('${id}')"><i class="fa-solid fa-print"></i> In</button>`,'sm');
  };

  window.printInvoice = id=>toast('info','In hóa đơn',`Đang chuẩn bị in hóa đơn ${id}...`);
  render();
};