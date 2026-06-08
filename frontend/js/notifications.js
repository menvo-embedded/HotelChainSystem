// notifications.js — simple in-app notification center
'use strict';

(function(){
  const LS_KEY = 'ls_notifications_v1';
  const MAX = 300;

  function _load(){
    try{ return JSON.parse(localStorage.getItem(LS_KEY)||'[]'); }catch(e){return[];}
  }
  function _save(arr){ localStorage.setItem(LS_KEY, JSON.stringify(arr.slice(0,MAX))); updateDot(); }

  function makeId(){ return 'n_'+Date.now()+'_'+Math.random().toString(36).slice(2,8); }

  function notify(type, title, message, meta){
    const arr = _load();
    const n = { id: makeId(), type: type||'info', title: title||'', message: message||'', meta: meta||{}, ts: new Date().toISOString(), read:false };
    arr.unshift(n);
    _save(arr);
    renderPanel();
    // also show a toast for quick feedback
    try{ toast('info', title, message); }catch(e){}
    return n;
  }

  function all(){ return _load(); }
  function unreadCount(){ return _load().filter(x=>!x.read).length; }
  function markRead(id){ const arr=_load(); const it=arr.find(x=>x.id===id); if(it){it.read=true; _save(arr);} renderPanel(); }
  function markAllRead(){ const arr=_load(); arr.forEach(x=>x.read=true); _save(arr); renderPanel(); }
  function clearAll(){ localStorage.removeItem(LS_KEY); renderPanel(); updateDot(); }

  // Render UI panel (creates DOM if missing)
  function renderPanel(){
    try{
      let panel = document.getElementById('notif-panel');
      if(!panel){ panel = document.createElement('div'); panel.id='notif-panel'; panel.className='notif-panel hidden'; document.body.appendChild(panel); }
      const items = _load();
      const list = items.map(it=>{
        const t = new Date(it.ts).toLocaleString();
        return `<div class="notif-item ${it.read? 'read':''}" data-id="${it.id}">
          <div class="notif-left"><div class="notif-type">${iconFor(it.type)}</div></div>
          <div class="notif-body">
            <div class="notif-title">${escapeHtml(it.title)}</div>
            <div class="notif-msg">${escapeHtml(it.message)}</div>
            <div class="notif-meta">${t}</div>
          </div>
          <div class="notif-actions"><button class="btn btn-ghost btn-sm" data-action="mark" title="Đánh dấu đã đọc">Đã đọc</button></div>
        </div>`;
      }).join('') || '<div class="notif-empty">Không có thông báo</div>';
      panel.innerHTML = `
        <div class="notif-panel-header">
          <div class="notif-panel-title">Thông báo</div>
          <div style="margin-left:auto;display:flex;gap:8px;align-items:center">
            <button class="btn btn-ghost btn-sm" id="notif-markall">Đánh dấu tất cả</button>
            <button class="btn btn-ghost btn-sm" id="notif-clear">Xóa tất cả</button>
            <button class="btn btn-ghost btn-sm" onclick="document.getElementById('notif-panel').classList.add('hidden')">Đóng</button>
          </div>
        </div>
        <div class="notif-list">${list}</div>
      `;
      // attach handlers
      panel.querySelectorAll('.notif-item').forEach(el=>{
        el.addEventListener('click', (ev)=>{ const id=el.dataset.id; markRead(id); });
      });
      panel.querySelectorAll('[data-action="mark"]').forEach(btn=>{ btn.addEventListener('click', (ev)=>{ ev.stopPropagation(); const id = btn.closest('.notif-item').dataset.id; markRead(id); }); });
      const ma = panel.querySelector('#notif-markall'); if(ma) ma.onclick = ()=>{ markAllRead(); };
      const cl = panel.querySelector('#notif-clear'); if(cl) cl.onclick = ()=>{ if(confirm('Xóa tất cả thông báo?')){ clearAll(); } };
      updateDot();
    }catch(e){ console.warn('renderPanel fail',e); }
  }

  function iconFor(type){ if(!type) return '<i class="fa-solid fa-bell"></i>'; if(type.startsWith('booking')) return '<i class="fa-solid fa-calendar-check"></i>'; if(type.startsWith('room')) return '<i class="fa-solid fa-door-open"></i>'; if(type.startsWith('guest')) return '<i class="fa-solid fa-users"></i>'; if(type.startsWith('price')) return '<i class="fa-solid fa-tag"></i>'; return '<i class="fa-solid fa-bell"></i>'; }

  function escapeHtml(s){ if(!s) return ''; return (''+s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;'); }

  function updateDot(){ const d = document.getElementById('notif-dot'); if(!d) return; const n = unreadCount(); d.style.display = n? 'inline-block':'none'; d.textContent = n>9? '9+':n; }

  function togglePanel(){ const p = document.getElementById('notif-panel'); if(!p) renderPanel(); const panel = document.getElementById('notif-panel'); if(panel.classList.contains('hidden')){ panel.classList.remove('hidden'); panel.style.right = '20px'; panel.style.top = (document.querySelector('.topbar')?.getBoundingClientRect().bottom + 8)+'px'; } else panel.classList.add('hidden'); }

  // add minimal styles
  const style = document.createElement('style'); style.innerHTML = `
    .notif-panel{position:fixed;right:20px;top:64px;width:360px;max-height:60vh;background:var(--bg-surface);border:1px solid var(--border);box-shadow:var(--shadow-md);border-radius:8px;overflow:auto;z-index:1200}
    .notif-panel.hidden{display:none}
    .notif-panel-header{display:flex;align-items:center;padding:10px 12px;border-bottom:1px solid var(--border)}
    .notif-panel-title{font-weight:700}
    .notif-list{padding:8px}
    .notif-item{display:flex;gap:10px;padding:8px;border-radius:6px;cursor:pointer;border:1px solid transparent}
    .notif-item:hover{background:var(--bg-glass)}
    .notif-item.read{opacity:0.6}
    .notif-left{width:36px;display:flex;align-items:flex-start}
    .notif-body{flex:1}
    .notif-title{font-weight:700;font-size:0.92rem}
    .notif-msg{font-size:0.85rem;color:var(--text-muted);margin-top:4px}
    .notif-meta{font-size:0.72rem;color:var(--text-muted);margin-top:6px}
    .notif-actions{display:flex;align-items:center}
    .notif-dot{position:absolute;top:8px;right:8px;background:var(--brand-danger);color:#fff;border-radius:999px;padding:2px 6px;font-size:0.72rem}
  `; document.head.appendChild(style);

  // Expose
  window.Notifications = { notify, all, markRead, markAllRead, clearAll, unreadCount, renderPanel, togglePanel, updateDot };
  window.openNotifications = function(){ Notifications.togglePanel(); };

  // initial render
  document.addEventListener('DOMContentLoaded', ()=>{ renderPanel(); });
})();
