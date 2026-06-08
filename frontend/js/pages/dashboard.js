// dashboard.js — Dashboard page renderer
'use strict';

Pages['dashboard'] = function(container) {
  const stats = DB.dashboardStats();
  const monthly = DB.monthlyRevenue();
  const recentBookings = DB.bookings.slice(-5).reverse();
  const u = App.currentUser;

  container.innerHTML = `
  <div class="stagger-children">
    <!-- Header -->
    <div class="page-header">
      <div>
        <div class="page-title">Dashboard</div>
        <div class="page-subtitle">${new Date().toLocaleDateString('vi-VN',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm" onclick="Pages['dashboard'](document.getElementById('page-area'))">
          <i class="fa-solid fa-rotate-right"></i> Làm mới
        </button>
        <button class="btn btn-primary btn-sm" onclick="navigate('booking')">
          <i class="fa-solid fa-plus"></i> Đặt phòng mới
        </button>
      </div>
    </div>

    <!-- KPI Stats Row -->
    <div class="grid-4">
      <div class="stat-card">
        <div class="stat-card-left">
          <div class="stat-label">Tổng phòng</div>
          <div class="stat-value">${stats.total}</div>
          <div class="stat-trend up"><i class="fa-solid fa-building"></i> ${DB.hotels.length} khách sạn</div>
        </div>
        <div class="stat-icon indigo"><i class="fa-solid fa-door-open"></i></div>
      </div>
      <div class="stat-card">
        <div class="stat-card-left">
          <div class="stat-label">Phòng trống</div>
          <div class="stat-value" style="color:var(--brand-success)">${stats.avail}</div>
          <div class="stat-trend up"><i class="fa-solid fa-arrow-up"></i> Sẵn sàng phục vụ</div>
        </div>
        <div class="stat-icon green"><i class="fa-solid fa-check-circle"></i></div>
      </div>
      <div class="stat-card">
        <div class="stat-card-left">
          <div class="stat-label">Đang lưu trú</div>
          <div class="stat-value" style="color:var(--brand-info)">${stats.checkedIn}</div>
          <div class="stat-trend"><i class="fa-solid fa-users"></i> Công suất ${stats.occupancyRate}%</div>
        </div>
        <div class="stat-icon blue"><i class="fa-solid fa-person-shelter"></i></div>
      </div>
      <div class="stat-card">
        <div class="stat-card-left">
          <div class="stat-label">Doanh thu tháng</div>
          <div class="stat-value" style="color:var(--brand-accent);font-size:1.3rem">${fmt.moneyShort(stats.monthRev)}</div>
          <div class="stat-trend up"><i class="fa-solid fa-arrow-trend-up"></i> Tháng này</div>
        </div>
        <div class="stat-icon amber"><i class="fa-solid fa-coins"></i></div>
      </div>
    </div>

    <!-- Second row stats -->
    <div class="grid-4">
      <div class="stat-card">
        <div class="stat-card-left">
          <div class="stat-label">Đặt phòng đang hoạt động</div>
          <div class="stat-value">${stats.active}</div>
          <div class="stat-trend"><i class="fa-solid fa-calendar-check"></i> Confirmed + Check-in</div>
        </div>
        <div class="stat-icon purple"><i class="fa-solid fa-calendar-check"></i></div>
      </div>
      <div class="stat-card">
        <div class="stat-card-left">
          <div class="stat-label">Check-out hôm nay</div>
          <div class="stat-value" style="color:var(--brand-warning)">${stats.todayOut}</div>
          <div class="stat-trend warning"><i class="fa-solid fa-arrow-right-from-bracket"></i> Cần xử lý</div>
        </div>
        <div class="stat-icon amber"><i class="fa-solid fa-right-from-bracket"></i></div>
      </div>
      <div class="stat-card">
        <div class="stat-card-left">
          <div class="stat-label">Hóa đơn chờ thanh toán</div>
          <div class="stat-value" style="color:var(--brand-danger)">${stats.pendInv}</div>
          <div class="stat-trend down"><i class="fa-solid fa-file-invoice-dollar"></i> Cần thu tiền</div>
        </div>
        <div class="stat-icon red"><i class="fa-solid fa-file-invoice-dollar"></i></div>
      </div>
      <div class="stat-card">
        <div class="stat-card-left">
          <div class="stat-label">Tổng doanh thu</div>
          <div class="stat-value" style="color:var(--brand-success);font-size:1.15rem">${fmt.moneyShort(stats.paidRev)}</div>
          <div class="stat-trend up"><i class="fa-solid fa-circle-check"></i> Đã thu</div>
        </div>
        <div class="stat-icon green"><i class="fa-solid fa-sack-dollar"></i></div>
      </div>
    </div>

    <!-- Charts row -->
    <div class="grid-2" style="grid-template-columns:2fr 1fr">
      <!-- Revenue Chart -->
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-chart-line"></i> Doanh thu theo tháng (${new Date().getFullYear()})</div>
          <div class="tabs">
            <button class="tab-btn active">Năm nay</button>
            <button class="tab-btn">Năm ngoái</button>
          </div>
        </div>
        <div class="card-body">
          <canvas id="revenueChart" height="200"></canvas>
        </div>
      </div>
      <!-- Occupancy Donut -->
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-chart-pie"></i> Trạng thái phòng</div>
        </div>
        <div class="card-body">
          <canvas id="occupancyChart" height="160"></canvas>
          <div style="margin-top:16px;display:flex;flex-direction:column;gap:8px" id="occ-legend"></div>
        </div>
      </div>
    </div>

    <!-- Hotel occupancy bars + Recent bookings -->
    <div class="grid-2">
      <!-- Hotel Occupancy -->
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-hotel"></i> Công suất theo chi nhánh</div>
        </div>
        <div class="card-body" id="hotel-occ-list"></div>
      </div>
      <!-- Recent Bookings -->
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-clock-rotate-left"></i> Đặt phòng gần đây</div>
          <button class="btn btn-ghost btn-sm" onclick="navigate('booking')">Xem tất cả</button>
        </div>
        <div class="card-body" style="padding:0" id="recent-bookings"></div>
      </div>
    </div>

    <!-- Activity Timeline + Top Guests -->
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-list-check"></i> Hoạt động hôm nay</div>
        </div>
        <div class="card-body" id="activity-timeline"></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-crown"></i> Khách VIP & Loyalty</div>
          <button class="btn btn-ghost btn-sm" onclick="navigate('guests')">Xem tất cả</button>
        </div>
        <div class="card-body" style="padding:0" id="vip-guests"></div>
      </div>
    </div>
  </div>`;

  // Render Hotel Occupancy Bars
  const occList = document.getElementById('hotel-occ-list');
  occList.innerHTML = DB.hotels.map(h=>{
    const rooms = DB.rooms.filter(r=>r.hotelId===h.id);
    const occ = rooms.filter(r=>r.status==='occupied').length;
    const total = rooms.length;
    const pct = total ? Math.round(occ/total*100) : 0;
    return `
    <div style="margin-bottom:16px">
      <div class="flex" style="justify-content:space-between;margin-bottom:6px">
        <div>
          <div style="font-weight:600;font-size:0.85rem">${h.name}</div>
          <div style="font-size:0.72rem;color:var(--text-muted)">${h.type} · ${total} phòng</div>
        </div>
        <div style="text-align:right">
          <div style="font-weight:700;font-size:1rem;color:${pct>=70?'var(--brand-success)':pct>=40?'var(--brand-warning)':'var(--text-muted)'}">${pct}%</div>
          <div style="font-size:0.72rem;color:var(--text-muted)">${occ}/${total}</div>
        </div>
      </div>
      <div class="occ-bar"><div class="occ-fill" style="width:${pct}%"></div></div>
    </div>`;
  }).join('');

  // Recent Bookings
  const rb = document.getElementById('recent-bookings');
  rb.innerHTML = DB.bookings.slice(-5).reverse().map(b=>{
    const g = DB.getGuest(b.guestId);
    const r = DB.getRoom(b.roomId);
    return `
    <div style="display:flex;align-items:center;gap:12px;padding:12px 20px;border-bottom:1px solid var(--border)">
      <div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,var(--brand-primary),#8b5cf6);display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;flex-shrink:0">${g?g.firstName[0]:'?'}</div>
      <div style="flex:1;min-width:0">
        <div style="font-weight:600;font-size:0.85rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${g?g.lastName+' '+g.firstName:'Unknown'}</div>
        <div style="font-size:0.72rem;color:var(--text-muted)">${r?r.name:b.roomId} · ${b.checkinDate} → ${b.checkoutDate}</div>
      </div>
      <div style="text-align:right;flex-shrink:0">
        ${badge(b.status)}
        <div style="font-size:0.72rem;color:var(--text-muted);margin-top:2px">${fmt.moneyShort(b.total)}</div>
      </div>
    </div>`;
  }).join('');

  // Activity Timeline
  const tl = document.getElementById('activity-timeline');
  const activities = [
    { icon:'fa-right-to-bracket', color:'var(--brand-success)', title:'Check-in BK003', desc:'James Wilson - Executive Suite', time:'08:30' },
    { icon:'fa-concierge-bell',   color:'var(--brand-info)',    title:'Spa booking', desc:'Room 305 yêu cầu Spa full body', time:'09:15' },
    { icon:'fa-file-invoice',     color:'var(--brand-warning)', title:'Hóa đơn INV003 chờ TT', desc:'64.3 triệu - Bank Transfer', time:'10:00' },
    { icon:'fa-right-from-bracket',color:'var(--brand-accent)', title:'Check-out sắp đến hạn', desc:'BK004 - 22/05 (ngày mai)', time:'12:00' },
    { icon:'fa-broom',            color:'var(--text-muted)',    title:'Dọn phòng R006 (Bảo trì)', desc:'Housekeeping cập nhật trạng thái', time:'14:30' },
  ];
  tl.innerHTML = `<div class="timeline">${activities.map(a=>`
    <div class="timeline-item">
      <div class="timeline-dot" style="background:${a.color}20;color:${a.color};border-color:${a.color}40">
        <i class="fa-solid ${a.icon}" style="font-size:0.7rem"></i>
      </div>
      <div class="timeline-content">
        <div class="timeline-title">${a.title}</div>
        <div class="timeline-desc">${a.desc}</div>
        <div class="timeline-time">${a.time}</div>
      </div>
    </div>`).join('')}</div>`;

  // VIP Guests
  const vip = document.getElementById('vip-guests');
  const topGuests = DB.guests.filter(g=>g.type==='VIP'||g.type==='Loyalty');
  vip.innerHTML = topGuests.map(g=>`
    <div style="display:flex;align-items:center;gap:12px;padding:12px 20px;border-bottom:1px solid var(--border)">
      <div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,var(--brand-accent),#ef4444);display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;flex-shrink:0">${g.firstName[0]}</div>
      <div style="flex:1;min-width:0">
        <div style="font-weight:600;font-size:0.85rem">${g.lastName} ${g.firstName} ${g.type==='VIP'?'<i class="fa-solid fa-crown" style="color:#f59e0b;font-size:0.7rem"></i>':''}</div>
        <div style="font-size:0.72rem;color:var(--text-muted)">${g.nationality} · ${g.phone}</div>
      </div>
      <div style="text-align:right;flex-shrink:0">
        ${tierBadge(g.loyaltyTier)}
        <div style="font-size:0.7rem;color:var(--text-muted);margin-top:2px">${fmt.number(g.loyaltyPoints)} pts</div>
      </div>
    </div>`).join('');

  // ── Charts (Canvas) ──────────────────────────────────────────
  drawRevenueChart(monthly);
  drawOccupancyChart(stats);
};

function drawRevenueChart(monthly) {
  const canvas = document.getElementById('revenueChart');
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.parentElement.clientWidth - 40;
  const H = 200;
  canvas.width = W; canvas.height = H;

  const maxRev = Math.max(...monthly.map(m=>m.revenue), 1);
  const pad = { top:20, right:10, bottom:30, left:60 };
  const iW = W - pad.left - pad.right;
  const iH = H - pad.top - pad.bottom;
  const barW = iW / 12 * 0.6;
  const gap   = iW / 12;

  ctx.clearRect(0,0,W,H);

  // Grid lines
  ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--border').trim() || 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for(let i=0;i<=4;i++) {
    const y = pad.top + iH - (iH*i/4);
    ctx.beginPath(); ctx.moveTo(pad.left,y); ctx.lineTo(W-pad.right,y); ctx.stroke();
    ctx.fillStyle = '#64748b'; ctx.font = '10px Inter'; ctx.textAlign = 'right';
    ctx.fillText(fmt.moneyShort(maxRev*i/4), pad.left-6, y+4);
  }

  // Bars + line
  const pts = [];
  monthly.forEach((m,i)=>{
    const x = pad.left + i*gap + gap/2 - barW/2;
    const barH = iH * (m.revenue/maxRev);
    const y = pad.top + iH - barH;
    pts.push({x:x+barW/2, y});

    // Bar gradient
    const grad = ctx.createLinearGradient(0,y,0,pad.top+iH);
    grad.addColorStop(0,'rgba(99,102,241,0.9)');
    grad.addColorStop(1,'rgba(99,102,241,0.2)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x,y,barW,barH,4);
    ctx.fill();

    // Month label
    ctx.fillStyle='#64748b'; ctx.font='10px Inter'; ctx.textAlign='center';
    ctx.fillText(m.label, x+barW/2, H-8);
  });

  // Line
  if(pts.length>1) {
    ctx.beginPath(); ctx.moveTo(pts[0].x,pts[0].y);
    pts.forEach(p=>ctx.lineTo(p.x,p.y));
    ctx.strokeStyle='rgba(245,158,11,0.8)'; ctx.lineWidth=2; ctx.stroke();
    pts.forEach(p=>{
      ctx.beginPath(); ctx.arc(p.x,p.y,3,0,Math.PI*2);
      ctx.fillStyle='#f59e0b'; ctx.fill();
    });
  }
}

function drawOccupancyChart(stats) {
  const canvas = document.getElementById('occupancyChart');
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.parentElement.clientWidth - 40;
  canvas.height = 160;
  const W=canvas.width, H=canvas.height;
  const cx=W/2, cy=H/2, r=Math.min(W,H)/2-10, ir=r*0.55;

  const slices = [
    { label:'Còn trống',  value:stats.avail, color:'#10b981' },
    { label:'Đang thuê',  value:stats.occup, color:'#3b82f6' },
    { label:'Bảo trì',    value:stats.maint, color:'#f59e0b' },
  ].filter(s=>s.value>0);
  const total = slices.reduce((s,x)=>s+x.value,0)||1;

  let angle = -Math.PI/2;
  ctx.clearRect(0,0,W,H);
  slices.forEach(s=>{
    const sweep = (s.value/total)*Math.PI*2;
    ctx.beginPath(); ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,r,angle,angle+sweep);
    ctx.closePath(); ctx.fillStyle=s.color; ctx.fill();
    angle+=sweep;
  });
  // Donut hole
  ctx.beginPath(); ctx.arc(cx,cy,ir,0,Math.PI*2);
  ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--bg-surface').trim()||'#1a1d27';
  ctx.fill();
  // Center text
  ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--text-primary').trim()||'#f1f5f9';
  ctx.font='bold 20px Inter'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(stats.occupancyRate+'%',cx,cy-7);
  ctx.font='10px Inter'; ctx.fillStyle='#64748b';
  ctx.fillText('công suất',cx,cy+10);

  // Legend
  const leg = document.getElementById('occ-legend');
  if(leg) leg.innerHTML = slices.map(s=>`
    <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.78rem">
      <div style="display:flex;align-items:center;gap:6px">
        <div style="width:10px;height:10px;border-radius:2px;background:${s.color}"></div>
        <span style="color:var(--text-secondary)">${s.label}</span>
      </div>
      <span style="font-weight:700">${s.value} phòng</span>
    </div>`).join('');
}
