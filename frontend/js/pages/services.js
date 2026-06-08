// services.js — Quản lý dịch vụ
'use strict';
Pages['services'] = function(container) {
  let filterCat = 'all', searchQ = '';
  let _svcSearchDebounce = null;
  const cats = [...new Set(DB.services.map(s=>s.category))];

  function render() {
    const svcs = DB.services.filter(s => {
      if(filterCat !== 'all' && s.category !== filterCat) return false;
      if(searchQ) {
        const q = normalizeText(searchQ);
        const full = normalizeText(s.name+' '+s.category+' '+s.id);
        if(!full.includes(q)) return false;
      }
      return true;
    });
    const totalVal = DB.services.reduce((s,x)=>s+x.price,0);
    const canManageServices = App.currentUser?.role === 'Boss';

    container.innerHTML = `
    <div class="page-header">
      <div><div class="page-title"><i class="fa-solid fa-concierge-bell" style="color:var(--brand-primary);margin-right:8px"></i>Dịch vụ</div>
      <div class="page-subtitle">${DB.services.length} dịch vụ · ${cats.length} danh mục</div></div>
      <div class="page-actions">
        ${canManageServices ? `<button class="btn btn-primary" onclick="openAddService()"><i class="fa-solid fa-plus"></i> Thêm dịch vụ</button>` : ''}
      </div>
    </div>
    <div class="grid-4" style="margin-bottom:20px">
      ${cats.map(c=>{
        const items=DB.services.filter(s=>s.category===c);
        const icons={Restaurant:'🍽',Spa:'💆',Transport:'🚗',RoomService:'🛎',Laundry:'👕',Minibar:'🍾',Recreation:'🏊',VIP:'👑',Reception:'📋'};
        return `<div class="stat-card" style="cursor:pointer" onclick="setCatFilter('${c}')">
          <div class="stat-card-left"><div class="stat-label">${c}</div><div class="stat-value">${items.length}</div><div class="stat-trend">dịch vụ</div></div>
          <div class="stat-icon amber" style="font-size:1.4rem">${icons[c]||'📦'}</div></div>`;
      }).join('')}
    </div>
    <div class="card" style="margin-bottom:16px"><div class="card-body" style="padding:12px 16px">
      <div class="toolbar">
        <div class="search-box"><i class="fa-solid fa-magnifying-glass"></i><input type="text" id="svc-search" placeholder="Tìm dịch vụ..." value="${searchQ}"></div>
        <select class="filter-select" id="svc-cat">
          <option value="all">Tất cả danh mục</option>
          ${cats.map(c=>`<option value="${c}" ${filterCat===c?'selected':''}>${c}</option>`).join('')}
        </select>
      </div>
    </div></div>
    <div class="table-wrap"><table class="table">
      <thead><tr><th>Mã</th><th>Tên dịch vụ</th><th>Danh mục</th><th>Giá</th><th>Đơn vị</th><th>Mô tả</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
      <tbody>${svcs.map(s=>`
        <tr>
          <td><code style="background:var(--bg-glass);padding:2px 6px;border-radius:4px;font-size:0.75rem">${s.id}</code></td>
          <td><span style="font-weight:600">${s.name}</span></td>
          <td><span class="badge" style="background:var(--bg-glass);color:var(--text-secondary)">${s.category}</span></td>
          <td><span style="font-weight:700;color:var(--brand-primary-light)">${s.price?fmt.money(s.price):'Miễn phí'}</span></td>
          <td style="color:var(--text-muted);font-size:0.78rem">${s.unit}</td>
          <td style="color:var(--text-muted);font-size:0.8rem;max-width:200px">${s.description}</td>
          <td><span class="badge ${s.available?'badge-available':'badge-cancelled'}">${s.available?'Hoạt động':'Tạm ngừng'}</span></td>
          <td><div class="table-actions">
            ${canManageServices ? `
            <button class="btn btn-icon-sm btn-ghost" onclick="openEditService('${s.id}')"><i class="fa-solid fa-pen"></i></button>
            <button class="btn btn-icon-sm btn-ghost" onclick="toggleService('${s.id}')"><i class="fa-solid fa-toggle-${s.available?'on':'off'}"></i></button>
            <button class="btn btn-icon-sm btn-ghost" style="color:var(--brand-danger)" onclick="deleteService('${s.id}')"><i class="fa-solid fa-trash"></i></button>
            ` : `<span style="color:var(--text-muted);font-size:0.82rem">Chỉ Boss mới chỉnh dịch vụ</span>`}
          </div></td>
        </tr>`).join('')}
      </tbody>
    </table></div>`;

    const svcSearchEl = document.getElementById('svc-search');
    if (svcSearchEl) {
      let composingSvc = false;
      svcSearchEl.addEventListener('compositionstart', ()=>{ composingSvc = true; });
      svcSearchEl.addEventListener('compositionend', (e)=>{
        composingSvc = false;
        searchQ = e.target.value;
        const start = e.target.selectionStart ?? searchQ.length;
        const end = e.target.selectionEnd ?? start;
        clearTimeout(_svcSearchDebounce);
        render();
        requestAnimationFrame(()=>{
          const nextInput = document.getElementById('svc-search');
          if (nextInput) {
            nextInput.focus({ preventScroll: true });
            try { nextInput.setSelectionRange(start, end); } catch(_) {}
          }
        });
      });
      svcSearchEl.addEventListener('input', e=>{
        searchQ = e.target.value;
        if (composingSvc) return;
        const start = e.target.selectionStart ?? searchQ.length;
        const end = e.target.selectionEnd ?? start;
        clearTimeout(_svcSearchDebounce);
        _svcSearchDebounce = setTimeout(()=>{
          render();
          requestAnimationFrame(()=>{
            const nextInput = document.getElementById('svc-search');
            if (nextInput) {
              nextInput.focus({ preventScroll: true });
              try { nextInput.setSelectionRange(start, end); } catch(_) {}
            }
          });
        }, 450);
      });
    }
    document.getElementById('svc-cat').addEventListener('change',e=>{filterCat=e.target.value;render();});
  }

  window.setCatFilter = s=>{filterCat=s;render();};
  function svcForm(s={}) {
    return `<div class="form-grid">
      <div class="form-group-modal"><label class="form-label">Mã DV <span class="required">*</span></label><input class="form-input" id="sv-id" value="${s.id||''}" placeholder="SV001" ${s.id?'readonly':''}></div>
      <div class="form-group-modal"><label class="form-label">Danh mục</label><select class="form-select" id="sv-cat">${['Restaurant','Spa','Transport','RoomService','Laundry','Minibar','Recreation','VIP','Reception'].map(c=>`<option value="${c}" ${s.category===c?'selected':''}>${c}</option>`).join('')}</select></div>
      <div class="form-group-modal span-2"><label class="form-label">Tên dịch vụ <span class="required">*</span></label><input class="form-input" id="sv-name" value="${s.name||''}" placeholder="Tên dịch vụ"></div>
      <div class="form-group-modal"><label class="form-label">Giá (VNĐ)</label><input class="form-input" id="sv-price" type="number" value="${s.price||0}"></div>
      <div class="form-group-modal"><label class="form-label">Đơn vị</label><input class="form-input" id="sv-unit" value="${s.unit||'per_use'}" placeholder="per_person"></div>
      <div class="form-group-modal span-2"><label class="form-label">Mô tả</label><textarea class="form-textarea" id="sv-desc">${s.description||''}</textarea></div>
    </div>`;
  }
  function requireBoss() {
    if (App.currentUser?.role !== 'Boss') {
      toast('error','Không có quyền','Chỉ Boss mới được chỉnh dịch vụ');
      return false;
    }
    return true;
  }

  window.openAddService = () => {
    if (!requireBoss()) return;
    openModal('Thêm dịch vụ',svcForm(),`<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button><button class="btn btn-primary" onclick="submitService()">Lưu</button>`);
  };
  window.openEditService = id => {
    if (!requireBoss()) return;
    const s=DB.getService(id); if(!s) return;
    openModal(`Sửa — ${s.name}`,svcForm(s),`<button class="btn btn-ghost" onclick="closeModalDirect()">Huỷ</button><button class="btn btn-primary" onclick="submitService('${id}')">Cập nhật</button>`);
  };
  window.submitService = editId => {
    if (!requireBoss()) return;
    const id=document.getElementById('sv-id').value.trim(),name=document.getElementById('sv-name').value.trim();
    if(!id||!name){toast('error','Thiếu thông tin');return;}
    const fields={name,category:document.getElementById('sv-cat').value,price:parseFloat(document.getElementById('sv-price').value)||0,unit:document.getElementById('sv-unit').value,description:document.getElementById('sv-desc').value};
    const d={id,...fields,available:true};
    if(editId){
      const ok = DB.updateService(editId, fields);
      if(!ok){toast('error','Lỗi','Không thể cập nhật dịch vụ');return;}
      toast('success','Cập nhật thành công');
    }
    else{if(DB.getService(id)){toast('error','Trùng mã');return;}DB.addService(d);toast('success','Thêm thành công');}
    try{ Notifications.notify(editId? 'service_update':'service_add', editId? 'Dịch vụ đã được chỉnh sửa':'Dịch vụ mới', `${name}`, {serviceId: id}); }catch(e){}
    closeModalDirect();render();
  };
  window.toggleService = id => {
    if (!requireBoss()) return;
    const s=DB.getService(id);if(s){const next=!s.available;const ok=DB.updateService(id,{available:next});if(!ok){toast('error','Lỗi','Không thể cập nhật dịch vụ');return;}toast('info',next?'Đã bật':'Đã tắt',s.name);render();}
  };
  window.deleteService = id => {
    if (!requireBoss()) return;
    const s=DB.getService(id);if(!s)return;confirm_('Xoá dịch vụ',`Xoá "${s.name}"?`,()=>{const ok=DB.deleteService(id);if(!ok){toast('error','Lỗi','Không thể xoá dịch vụ');return;}toast('success','Đã xoá');try{ Notifications.notify('service_delete','Dịch vụ xóa', `${s.name}`, {serviceId:id}); }catch(e){};render();});
  };
  render();
};
