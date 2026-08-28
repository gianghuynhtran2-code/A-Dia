// Shared client-side logic: auth, navbar update, cart, product actions

// Auth
function loadUsers(){
  return JSON.parse(localStorage.getItem('adia_users')||'[]');
}
function saveUsers(users){ localStorage.setItem('adia_users', JSON.stringify(users)); }
function registerUser(email, password, name){
  const users = loadUsers();
  const normalizedEmail = String(email||'').trim().toLowerCase();
  if(users.find(u=>u.email===normalizedEmail)) return {ok:false, msg:'Email đã được đăng ký'};
  users.push({email:normalizedEmail,password,name:String(name||'').trim()||normalizedEmail}); saveUsers(users); return {ok:true};
}
function loginUser(email,password,remember){
  const users = loadUsers();
  const normalizedEmail = String(email||'').trim().toLowerCase();
  let u = users.find(x=>x.email===normalizedEmail);
  if(!u && normalizedEmail==='demo@example.com' && String(password||'')==='123456'){
    u = {email: normalizedEmail, password: '123456', name: 'Demo User'};
    users.push(u);
    saveUsers(users);
  }
  if(!u) return {ok:false, msg:'Tài khoản không tồn tại'};
  if(u.password!==String(password||'')) return {ok:false, msg:'Sai mật khẩu'};
  localStorage.setItem('adia_current', JSON.stringify({email:u.email,name:nameOrEmail(u,normalizedEmail)}));
  if(remember) localStorage.setItem('adia_remember','1'); else localStorage.removeItem('adia_remember');
  return {ok:true};
}
function nameOrEmail(u,email){ return u.name || email.split('@')[0]; }
function logout(){ localStorage.removeItem('adia_current'); localStorage.removeItem('adia_remember'); renderNav(); }
function getCurrent(){ return JSON.parse(localStorage.getItem('adia_current')||'null'); }

// Cart
function loadCart(){ return JSON.parse(localStorage.getItem('adia_cart')||'[]'); }
function saveCart(c){ localStorage.setItem('adia_cart', JSON.stringify(c)); }
function addToCart(id,qty=1){
  const cart = loadCart();
  const item = cart.find(it=>it.id===id);
  if(item) item.qty += qty; else cart.push({id,qty});
  saveCart(cart); renderCartCount();
}
function removeFromCart(id){ const cart=loadCart().filter(i=>i.id!==id); saveCart(cart); renderCartCount(); }
function updateCartQty(id,qty){ const cart=loadCart(); const it=cart.find(i=>i.id===id); if(it) it.qty=qty; saveCart(cart); }
function clearCart(){ localStorage.removeItem('adia_cart'); renderCartCount(); }
function loadOrders(){ return JSON.parse(localStorage.getItem('adia_orders')||'[]'); }
function saveOrders(orders){ localStorage.setItem('adia_orders', JSON.stringify(orders)); }
function getUserOrders(email){ return loadOrders().filter(o=>o.user===email).sort((a,b)=>b.created-a.created); }
function addOrder(order){ const orders = loadOrders(); orders.push(order); saveOrders(orders); }
function generateOrderId(){ return 'ADIA' + Date.now().toString().slice(-6) + Math.floor(Math.random()*90 + 10); }

// UI
function highlightActiveNav(){
  const links = document.querySelectorAll('.nav-list a[href]');
  if(!links.length) return;
  const currentPath = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  links.forEach(link=>{
    const href = (link.getAttribute('href') || '').split('?')[0].split('#')[0].toLowerCase();
    const target = href.replace(/^\.\//, '');
    const isActive = target === currentPath || (currentPath === '' && target === 'index.html') || (currentPath === 'index.html' && target === 'index.html');
    link.classList.toggle('active', isActive);
  });
}

function renderNav(){
  const user = getCurrent();
  const userArea = document.getElementById('nav-user-area');
  if(!userArea) return;
  if(user){
    userArea.innerHTML = `<span class="user-badge">Xin chào, ${escapeHtml(user.name||user.email.split('@')[0])}</span> <a href="order-history.html" class="button-small">Lịch sử đơn hàng</a> <a href="cart.html" class="button-small">Giỏ (<span id="cart-count">0</span>)</a> <a href="#" id="logout-link" class="button-small">Logout</a>`;
    document.getElementById('logout-link').addEventListener('click',(e)=>{ e.preventDefault(); logout(); window.location.href='index.html'; });
  } else {
    userArea.innerHTML = `<a href="login.html" class="nav-link">Đăng nhập</a> <a href="register.html" class="nav-link">Đăng ký</a> <a href="cart.html" class="button-small">Giỏ (<span id="cart-count">0</span>)</a>`;
  }
  renderCartCount();
}
function renderBrandLogo(){
  document.querySelectorAll('.site-logo').forEach(logo=>{
    const image = new Image();
    image.src = 'assets/Ảnh/Logo.png';
    image.alt = 'A Día';
    image.onerror = ()=>{
      // fallback to a product image if logo missing
      image.src = 'assets/products/p1.jpg';
    };
    image.onload = ()=>{
      logo.textContent = '';
      logo.appendChild(image);
    };
  });
}
function renderCartCount(){ const el=document.getElementById('cart-count'); if(!el) return; const cart=loadCart(); const total = cart.reduce((s,i)=>s+i.qty,0); el.textContent = total; }

function getProductDataApi(){
  const productData = window.ADiaProducts || {};
  return {
    formatPrice: productData.formatPrice || ((v)=>`${v}đ`),
    getProductById: productData.getProductById || (()=>null)
  };
}

function renderCartPage(){
  const area = document.getElementById('cart-area');
  if(!area) return;
  const summary = document.getElementById('order-summary');
  const countText = document.getElementById('cart-count-text');
  const cart = loadCart();
  const { formatPrice, getProductById } = getProductDataApi();
  if(cart.length===0){
    area.innerHTML = '<div class="empty-card"><p style="color:var(--muted)">Giỏ hàng trống.</p></div>';
    summary.innerHTML = '<p style="color:var(--muted)">Không có sản phẩm nào để hiển thị.</p>';
    countText.textContent = '';
    return;
  }
  let total = 0;
  let itemCount = 0;
  const rows = cart.map(it=>{
    const p = getProductById(it.id);
    if(!p) return '';
    const line = p.price * it.qty;
    itemCount += it.qty;
    total += line;
    return `<tr>
      <td class="product-cell">
        <img src="${p.img}" alt="${p.name}" />
        <div>
          <strong>${p.name}</strong>
          <p class="muted-text">${p.desc}</p>
        </div>
      </td>
      <td>${formatPrice(p.price)}</td>
      <td>
        <div class="qty-control">
          <button type="button" data-decrease="${p.id}">-</button>
          <input type="number" min="1" value="${it.qty}" data-cart-qty="${p.id}" />
          <button type="button" data-increase="${p.id}">+</button>
        </div>
      </td>
      <td>${formatPrice(line)}</td>
      <td><button data-remove="${p.id}" class="button-small">×</button></td>
    </tr>`;
  }).filter(Boolean).join('');

  area.innerHTML = `
    <div class="cart-table-wrap">
      <table class="cart-table">
        <thead>
          <tr><th>Sản phẩm</th><th>Giá</th><th>Số lượng</th><th>Subtotal</th><th></th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div class="cart-actions">
      <div class="coupon-box">
        <input id="coupon-code" type="text" placeholder="Mã khuyến mãi" />
        <button id="apply-coupon" class="button-alt">Áp dụng mã</button>
      </div>
      <button id="clear-cart" class="button-alt">Xóa giỏ hàng</button>
    </div>
  `;

  summary.innerHTML = `
    <div class="summary-row"><span>Số lượng</span><span>${itemCount}</span></div>
    <div class="summary-row"><span>Tạm tính</span><span>${formatPrice(total)}</span></div>
    <div class="summary-row"><span>Phí vận chuyển</span><span>Miễn phí</span></div>
    <div class="summary-row total-row"><span>Tổng cộng</span><span>${formatPrice(total)}</span></div>
    <a class="button" href="checkout.html">Tiến hành thanh toán</a>
  `;
  countText.textContent = `${itemCount} sản phẩm trong giỏ`;

  document.querySelectorAll('[data-remove]').forEach(b=> b.addEventListener('click', ()=>{ window.ADia.removeFromCart(b.getAttribute('data-remove')); renderCartPage(); }));
  document.querySelectorAll('[data-cart-qty]').forEach(inp=> inp.addEventListener('change', ()=>{ const q = Number(inp.value) || 1; window.ADia.updateCartQty(inp.getAttribute('data-cart-qty'), q); renderCartPage(); }));
  document.querySelectorAll('[data-increase]').forEach(b=> b.addEventListener('click', ()=>{ const id = b.getAttribute('data-increase'); const cart = window.ADia.loadCart(); const item = cart.find(i=>i.id===id); if(item){ window.ADia.updateCartQty(id, item.qty + 1); renderCartPage(); }}));
  document.querySelectorAll('[data-decrease]').forEach(b=> b.addEventListener('click', ()=>{ const id = b.getAttribute('data-decrease'); const cart = window.ADia.loadCart(); const item = cart.find(i=>i.id===id); if(item && item.qty > 1){ window.ADia.updateCartQty(id, item.qty - 1); renderCartPage(); }}));
  document.getElementById('clear-cart').addEventListener('click', ()=>{ window.ADia.clearCart(); renderCartPage(); });
  document.getElementById('apply-coupon').addEventListener('click', ()=>{ alert('Coupon demo: chức năng tạm thời chưa có.'); });
}

function escapeHtml(s){ return String(s).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[ch])); }

// Hooks for pages
document.addEventListener('DOMContentLoaded', ()=>{
  renderBrandLogo();
  highlightActiveNav();
  renderNav();
  if(document.getElementById('cart-area')) renderCartPage();
  // attach add-to-cart buttons
  document.querySelectorAll('[data-add-to-cart]').forEach(btn=>{
    btn.addEventListener('click', e=>{
      e.stopPropagation();
      const id = btn.getAttribute('data-add-to-cart'); addToCart(id,1); btn.textContent='Đã thêm'; setTimeout(()=>btn.textContent='Thêm vào giỏ',900);
    });
  });
  // attach clickable cards for items with data-href
  document.querySelectorAll('[data-href]').forEach(card=>{
    card.addEventListener('click', e=>{
      if (e.target.closest('button, a, input, select')) return;
      const href = card.getAttribute('data-href');
      if (href) window.location.href = href;
    });
  });
});

// Expose functions for pages
window.ADia = {
  registerUser, loginUser, addToCart, loadCart, saveCart, getCurrent, logout, updateCartQty, removeFromCart, clearCart, loadOrders, saveOrders, getUserOrders, addOrder, generateOrderId
};
