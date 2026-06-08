// ============================================================
//  reports.js — Báo cáo & Thống kê doanh thu
// ============================================================
'use strict';

Pages['reports'] = function(container) {
  let selectedYear  = new Date().getFullYear();
  let selectedMonth = new Date().getMonth() + 1;

  function render() {
    const monthly   = DB.monthlyRevenue(selectedYear);
    const allBk     = DB.bookings;
    const paidInv   = DB.invoices.filter(i=>i.status==='paid');
    const totalRev  = paidInv.reduce((s,i)=>s+i.grandTotal, 0);
    const roomRev   = paidInv.reduce((s,i)=>s+i.roomTotal,  0);
    const svcRev    = paidInv.reduce((s,i)=>s+i.serviceTotal,0);
    const discount  = paidInv.reduce((s,i)=>s+i.discount,   0);

    // By hotel
    const hotelRevs = DB.hotels.map(h=>{
      const bks = allBk.filter(b=>b.hotelId===h.id && ['checked_out','checked_in'].includes(b.status));
      return { name:h.name, type:h.type, rev:bks.reduce((s,b)=>s+b.total,0), nights:bks.reduce((s,b)=>s+b.nights,0), count:bks.length };
    }).sort((a,b)=>b.rev-a.rev);

    // By room type
    const typeRevs = ['Standard','Deluxe','Suite'].map(type=>{
      const rooms = DB.rooms.filter(r=>r.type===type);
      const bks   = allBk.filter(b=>rooms.some(r=>r.id===b.roomId) && ['checked_out','checked_in'].includes(b.status));
      return { type, count:rooms.length, bookings:bks.length, rev:bks.reduce((s,b)=>s+b.total,0) };
    });

    // By guest type
    const guestRevs = ['VIP','Loyalty','Regular'].map(type=>{
      const guests = DB.guests.filter(g=>g.type===type);
      const bks    = allBk.filter(b=>guests.some(g=>g.id===b.guestId) && ['checked_out','checked_in'].includes(b.status));
      return { type, count:guests.length, rev:bks.reduce((s,b)=>s+b.total,0), bookings:bks.length };
    });

    // Monthly for selected year
    const maxRev = Math.max(...monthly.map(m=>m.revenue), 1);

    container.innerHTML = `
    <div class="page-header">
      <div>
        <div class="page-title"><i class="fa-solid fa-chart-line" style="color:var(--brand-primary);margin-right:8px"></i>Báo cáo & Thống kê</div>
        <div class="page-subtitle">Phân tích doanh thu · Công suất · Khách hàng</div>
      </div>
      <div class="page-actions">
        <select class="filter-select" id="rpt-year" style="font-weight:700">
          ${[2023,2024,2025,2026].map(y=>`<option value="${y}" ${selectedYear===y?'selected':''}>${y}</option>`).join('')}
        </select>
        <button class="btn btn-ghost btn-sm" onclick="exportReport()"><i class="fa-solid fa-file-pdf"></i> Xuất PDF</button>
        <button class="btn btn-primary btn-sm" onclick="printReport()"><i class="fa-solid fa-print"></i> In báo cáo</button>
      </div>
    </div>

    <!-- KPI tổng quan -->
    <div class="grid-4" style="margin-bottom:24px">
      <div class="stat-card">
        <div class="stat-card-left">
          <div class="stat-label">Tổng doanh thu</div>
          <div class="stat-value" style="font-size:1.3rem;color:var(--brand-success)">${fmt.moneyShort(totalRev)}</div>
          <div class="stat-trend up"><i class="fa-solid fa-arrow-trend-up"></i> Đã thu thực tế</div>
        </div>
        <div class="stat-icon green"><i class="fa-solid fa-sack-dollar"></i></div>
      </div>
      <div class="stat-card">
        <div class="stat-card-left">
          <div class="stat-label">Doanh thu phòng</div>
          <div class="stat-value" style="font-size:1.3rem;color:var(--brand-info)">${fmt.moneyShort(roomRev)}</div>
          <div class="stat-trend">${fmt.pct(totalRev?roomRev/totalRev*100:0)} tổng DT</div>
        </div>
        <div class="stat-icon blue"><i class="fa-solid fa-bed"></i></div>
      </div>
      <div class="stat-card">
        <div class="stat-card-left">
          <div class="stat-label">Doanh thu dịch vụ</div>
          <div class="stat-value" style="font-size:1.3rem;color:var(--brand-accent)">${fmt.moneyShort(svcRev)}</div>
          <div class="stat-trend">${fmt.pct(totalRev?svcRev/totalRev*100:0)} tổng DT</div>
        </div>
        <div class="stat-icon amber"><i class="fa-solid fa-concierge-bell"></i></div>
      </div>
      <div class="stat-card">
        <div class="stat-card-left">
          <div class="stat-label">Tổng giảm giá</div>
          <div class="stat-value" style="font-size:1.3rem;color:var(--brand-danger)">-${fmt.moneyShort(discount)}</div>
          <div class="stat-trend down">${fmt.pct(totalRev?discount/totalRev*100:0)} tổng DT</div>
        </div>
        <div class="stat-icon red"><i class="fa-solid fa-tags"></i></div>
      </div>
    </div>

    <!-- Charts row 1 -->
    <div class="grid-2" style="grid-template-columns:3fr 2fr;margin-bottom:20px">
      <!-- Revenue Bar Chart -->
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-chart-bar"></i> Doanh thu theo tháng — ${selectedYear}</div>
        </div>
        <div class="card-body"><canvas id="rpt-monthly" height="220"></canvas></div>
      </div>
      <!-- Booking Status Donut -->
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-chart-pie"></i> Phân bổ booking</div>
        </div>
        <div class="card-body">
          <canvas id="rpt-bk-status" height="160"></canvas>
          <div id="rpt-bk-legend" style="margin-top:12px;display:flex;flex-direction:column;gap:6px"></div>
        </div>
      </div>
    </div>

    <!-- Hotel performance table -->
    <div class="card" style="margin-bottom:20px">
      <div class="card-header">
        <div class="card-title"><i class="fa-solid fa-hotel"></i> Hiệu suất theo chi nhánh</div>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Chi nhánh</th><th>Loại</th><th>Booking</th><th>Đêm lưu trú</th><th>Doanh thu</th><th>Tỷ lệ</th><th>Biểu đồ</th></tr></thead>
          <tbody>
            ${hotelRevs.map(h=>{
              const pct = totalRev ? h.rev/totalRev*100 : 0;
              return `<tr>
                <td><span style="font-weight:700">${h.name}</span></td>
                <td><span class="badge" style="background:var(--bg-glass);color:var(--text-secondary)">${h.type}</span></td>
                <td><span style="font-weight:600">${h.count}</span></td>
                <td>${fmt.number(h.nights)}</td>
                <td><span style="font-weight:800;color:var(--brand-primary-light)">${fmt.money(h.rev)}</span></td>
                <td><span style="font-weight:700;color:var(--brand-success)">${fmt.pct(pct)}</span></td>
                <td style="width:140px"><div class="occ-bar"><div class="occ-fill" style="width:${pct}%"></div></div></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Room type + Guest type -->
    <div class="grid-2" style="margin-bottom:20px">
      <!-- Room Type Stats -->
      <div class="card">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-door-open"></i> Doanh thu theo loại phòng</div></div>
        <div class="card-body">
          ${typeRevs.map(t=>{
            const pct = totalRev ? t.rev/totalRev*100 : 0;
            const colors = {Standard:'var(--brand-info)',Deluxe:'var(--brand-primary)',Suite:'var(--brand-accent)'};
            return `
            <div style="margin-bottom:14px">
              <div style="display:flex;justify-content:space-between;margin-bottom:5px">
                <div>
                  <span style="font-weight:700;font-size:0.85rem">${t.type}</span>
                  <span style="color:var(--text-muted);font-size:0.75rem;margin-left:6px">${t.count} phòng · ${t.bookings} booking</span>
                </div>
                <div style="text-align:right">
                  <div style="font-weight:800;font-size:0.85rem;color:${colors[t.type]||'var(--brand-primary)'}">${fmt.moneyShort(t.rev)}</div>
                  <div style="font-size:0.7rem;color:var(--text-muted)">${fmt.pct(pct)}</div>
                </div>
              </div>
              <div class="occ-bar"><div class="occ-fill" style="width:${pct}%;background:${colors[t.type]||'var(--brand-primary)'}"></div></div>
            </div>`;
          }).join('')}
        </div>
      </div>
      <!-- Guest Type Revenue -->
      <div class="card">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-crown"></i> Doanh thu theo loại khách</div></div>
        <div class="card-body">
          ${guestRevs.map(g=>{
            const pct = totalRev ? g.rev/totalRev*100 : 0;
            const colors  = {VIP:'#f59e0b',Loyalty:'#8b5cf6',Regular:'#64748b'};
            const icons   = {VIP:'fa-crown',Loyalty:'fa-star',Regular:'fa-user'};
            return `
            <div style="display:flex;align-items:center;gap:14px;padding:12px 0;border-bottom:1px solid var(--border)">
              <div style="width:42px;height:42px;border-radius:var(--r-md);background:${colors[g.type]}22;color:${colors[g.type]};display:flex;align-items:center;justify-content:center;flex-shrink:0"><i class="fa-solid ${icons[g.type]}"></i></div>
              <div style="flex:1;min-width:0">
                <div style="font-weight:700;font-size:0.85rem">${g.type} <span style="color:var(--text-muted);font-weight:400;font-size:0.75rem">${g.count} khách · ${g.bookings} lần</span></div>
                <div class="occ-bar" style="margin-top:5px"><div class="occ-fill" style="width:${pct}%;background:${colors[g.type]}"></div></div>
              </div>
              <div style="text-align:right;flex-shrink:0">
                <div style="font-weight:800;color:${colors[g.type]}">${fmt.moneyShort(g.rev)}</div>
                <div style="font-size:0.7rem;color:var(--text-muted)">${fmt.pct(pct)}</div>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>

    <!-- Monthly detail table -->
    <div class="card">
      <div class="card-header">
        <div class="card-title"><i class="fa-solid fa-table"></i> Bảng chi tiết theo tháng — ${selectedYear}</div>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Tháng</th><th>Số booking</th><th>Doanh thu</th><th>So với max</th></tr></thead>
          <tbody>
            ${monthly.map(m=>{
              const pct = maxRev ? m.revenue/maxRev*100 : 0;
              const isCurrent = m.month===new Date().getMonth()+1&&selectedYear===new Date().getFullYear();
              return `<tr style="${isCurrent?'background:rgba(99,102,241,0.05)':''}">
                <td><span style="font-weight:${isCurrent?'800':'600'};color:${isCurrent?'var(--brand-primary-light)':'inherit'}">${m.label} ${selectedYear} ${isCurrent?'<span style="font-size:0.65rem;color:var(--brand-primary);background:rgba(99,102,241,0.1);padding:1px 6px;border-radius:9px">Hiện tại</span>':''}</span></td>
                <td>${m.bookings}</td>
                <td><span style="font-weight:700;color:${m.revenue>0?'var(--brand-success)':'var(--text-muted)'}">${m.revenue>0?fmt.money(m.revenue):'—'}</span></td>
                <td style="width:200px">
                  <div style="display:flex;align-items:center;gap:8px">
                    <div class="occ-bar" style="flex:1"><div class="occ-fill" style="width:${pct}%"></div></div>
                    <span style="font-size:0.75rem;color:var(--text-muted);min-width:36px">${fmt.pct(pct)}</span>
                  </div>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>`;

    document.getElementById('rpt-year').addEventListener('change', e=>{ selectedYear=parseInt(e.target.value); render(); });

    // Draw charts after DOM ready
    requestAnimationFrame(()=>{
      drawMonthlyChart(monthly, maxRev);
      drawBookingStatusChart();
    });
  }

  function drawMonthlyChart(monthly, maxRev) {
    const canvas = document.getElementById('rpt-monthly'); if(!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.parentElement.clientWidth - 40, H = 220;
    canvas.width = W; canvas.height = H;
    const pad = { top:20, right:10, bottom:30, left:65 };
    const iW = W-pad.left-pad.right, iH = H-pad.top-pad.bottom;
    ctx.clearRect(0,0,W,H);

    // Grid
    ctx.strokeStyle='rgba(255,255,255,0.06)'; ctx.lineWidth=1;
    for(let i=0;i<=5;i++){
      const y=pad.top+iH*(1-i/5);
      ctx.beginPath();ctx.moveTo(pad.left,y);ctx.lineTo(W-pad.right,y);ctx.stroke();
      ctx.fillStyle='#64748b';ctx.font='10px Inter';ctx.textAlign='right';
      ctx.fillText(fmt.moneyShort(maxRev*i/5),pad.left-5,y+4);
    }

    const barW=iW/12*0.55, gap=iW/12;
    monthly.forEach((m,i)=>{
      const x=pad.left+i*gap+gap/2-barW/2;
      const bH=iH*(m.revenue/maxRev);
      const y=pad.top+iH-bH;
      const isCurrent=m.month===new Date().getMonth()+1&&selectedYear===new Date().getFullYear();

      if(m.revenue>0){
        const grad=ctx.createLinearGradient(0,y,0,pad.top+iH);
        grad.addColorStop(0,isCurrent?'rgba(245,158,11,0.95)':'rgba(99,102,241,0.9)');
        grad.addColorStop(1,isCurrent?'rgba(245,158,11,0.2)':'rgba(99,102,241,0.15)');
        ctx.fillStyle=grad;
        ctx.beginPath();ctx.roundRect(x,y,barW,bH,4);ctx.fill();
        if(isCurrent){ctx.strokeStyle='rgba(245,158,11,0.8)';ctx.lineWidth=2;ctx.stroke();}
      } else {
        ctx.fillStyle='rgba(255,255,255,0.04)';
        ctx.beginPath();ctx.roundRect(x,pad.top,barW,iH,4);ctx.fill();
      }
      ctx.fillStyle=isCurrent?'#f59e0b':'#64748b';
      ctx.font=isCurrent?'bold 10px Inter':'10px Inter';
      ctx.textAlign='center';ctx.fillText(m.label,x+barW/2,H-8);
    });
  }

  function drawBookingStatusChart() {
    const canvas = document.getElementById('rpt-bk-status'); if(!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = canvas.parentElement.clientWidth-40; canvas.height=160;
    const W=canvas.width, H=canvas.height;
    const cx=W/2, cy=H/2, r=Math.min(W,H)/2-8, ir=r*0.55;

    const slices=[
      {label:'Checked Out',value:DB.bookings.filter(b=>b.status==='checked_out').length,color:'#10b981'},
      {label:'Checked In', value:DB.bookings.filter(b=>b.status==='checked_in').length, color:'#3b82f6'},
      {label:'Confirmed',  value:DB.bookings.filter(b=>b.status==='confirmed').length,  color:'#6366f1'},
      {label:'Pending',    value:DB.bookings.filter(b=>b.status==='pending').length,    color:'#f59e0b'},
      {label:'Cancelled',  value:DB.bookings.filter(b=>b.status==='cancelled').length,  color:'#ef4444'},
    ].filter(s=>s.value>0);
    const total=slices.reduce((s,x)=>s+x.value,0)||1;

    let angle=-Math.PI/2;
    ctx.clearRect(0,0,W,H);
    slices.forEach(s=>{
      const sweep=s.value/total*Math.PI*2;
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,angle,angle+sweep);ctx.closePath();
      ctx.fillStyle=s.color;ctx.fill();
      angle+=sweep;
    });
    ctx.beginPath();ctx.arc(cx,cy,ir,0,Math.PI*2);
    ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--bg-surface').trim()||'#1a1d27';
    ctx.fill();
    ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--text-primary').trim()||'#f1f5f9';
    ctx.font='bold 18px Inter';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(DB.bookings.length,cx,cy-7);
    ctx.font='9px Inter';ctx.fillStyle='#64748b';ctx.fillText('bookings',cx,cy+8);

    const leg=document.getElementById('rpt-bk-legend');
    if(leg) leg.innerHTML=slices.map(s=>`
      <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.78rem">
        <div style="display:flex;align-items:center;gap:6px"><div style="width:10px;height:10px;border-radius:2px;background:${s.color}"></div><span style="color:var(--text-secondary)">${s.label}</span></div>
        <span style="font-weight:700">${s.value} <span style="color:var(--text-muted);font-weight:400">(${fmt.pct(s.value/total*100)})</span></span>
      </div>`).join('');
  }

  window.exportReport = ()=>toast('info','Xuất báo cáo','Đang tạo file PDF...');
  window.printReport  = ()=>toast('info','In báo cáo','Đang chuẩn bị bản in...');

  render();
};
