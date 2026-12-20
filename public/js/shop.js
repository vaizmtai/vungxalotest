// Địa chỉ hiển thị trên bản đồ chân trang - đổi thành địa chỉ thật của cửa hàng
const MAP_Q = "Xa Lộ Hà Nội, Thủ Đức, Thành phố Hồ Chí Minh";
const CK = "cart", PM = {}, cart = () => JSON.parse(localStorage.getItem(CK) || "[]");
const reg = a => (a.forEach(p => PM[p._id] = p), a);
const homeOf = u => ({ staff: "taodonhang.html", warehouse: "kho.html", accountant: "baocao.html", admin: "baocao.html" }[u.role] || "trangchu.html");
const ST = { pending: "Chờ xác nhận", confirmed: "Đã xác nhận", shipping: "Đang giao hàng", completed: "Hoàn tất", cancelled: "Đã hủy" };
function toast(m) { const t = document.createElement("div"); t.className = "toast"; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
const badge = () => { const n = cart().reduce((a, i) => a + i.qty, 0); document.querySelectorAll(".cart-n").forEach(e => e.textContent = n); };
const setCart = c => { localStorage.setItem(CK, JSON.stringify(c)); badge(); drawCart(); };
function addCart(id, n = 1) {
  const p = PM[id]; if (!p) return; if (p.stock < 1) return toast("Sách đã hết hàng");
  const c = cart(), i = c.find(x => x.id == id);
  if (i) { if (i.qty + n > p.stock) return toast("Chỉ còn " + p.stock + " cuốn trong kho"); i.qty += n; }
  else { if (n > p.stock) return toast("Chỉ còn " + p.stock + " cuốn trong kho"); c.push({ id, title: p.title, price: p.price, qty: n, stock: p.stock }); }
  setCart(c); toast("Đã thêm vào giỏ hàng 🛒");
}
function cover(p) {
  let h = 0; for (const ch of p.title) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const src = p.image || ("img/" + p.code + ".jpg");
  return `<div class="cv" style="background:linear-gradient(135deg,hsl(${h} 70% 55%),hsl(${(h + 50) % 360} 70% 38%))"><em>${p.title}</em><img src="${src}" alt="" loading="lazy" onerror="this.remove()"></div>`;
}
const tag = p => p.stock < 1 ? "Hết hàng" : p.stock <= 5 ? "Sắp hết" : p.sold >= 80 ? "Bán chạy" : "";
function card(p, k = 0) {
  const t = tag(p);
  return `<div class="pc" style="animation-delay:${k * 40}ms" onclick="openP('${p._id}')"><div style="position:relative">${t ? `<span class="bd">${t}</span>` : ""}${cover(p)}<span class="qv">Xem nhanh</span></div>
  <div class="pi"><small>${p.category ? p.category.name : ""}</small><h4>${p.title}</h4><div class="au">${p.author || ""}</div><div class="sd">Đã bán ${p.sold || 0}</div>
  <div class="pr"><b>${money(p.price)}</b><button title="Thêm vào giỏ" onclick="event.stopPropagation();addCart('${p._id}')"><i class="fas fa-cart-plus"></i></button></div></div></div>`;
}
function openP(id) {
  const p = PM[id], o = document.createElement("div"); o.className = "ov"; o.onclick = e => e.target == o && o.remove();
  o.innerHTML = `<div class="md">${cover(p)}<div class="bo"><small style="color:var(--o);font-weight:600">${p.category ? p.category.name : ""}</small><h2 style="margin:4px 0">${p.title}</h2>
  <div class="au">Tác giả: ${p.author || "Đang cập nhật"} · Đã bán ${p.sold || 0}</div><h2 style="color:#dc2626">${money(p.price)}</h2>
  <p>${p.description || "Sách chính hãng, giao nhanh toàn quốc."}</p><p>${p.stock > 0 ? "Còn " + p.stock + " cuốn" : "<b style=color:red>Hết hàng</b>"}</p>
  <div class="qb"><input type="number" id="mq" min="1" max="${p.stock}" value="1"><button onclick="addCart('${id}',+mq.value||1)">Thêm vào giỏ</button><button class="bn" onclick="addCart('${id}',+mq.value||1);location='checkout.html'" ${p.stock < 1 ? "disabled" : ""}>Mua ngay</button></div></div></div>`;
  document.body.appendChild(o);
}
function drawCart() {
  const d = document.getElementById("dr"); if (!d) return;
  const c = cart(), t = c.reduce((a, i) => a + i.qty * i.price, 0);
  d.innerHTML = `<div class="dr-b" onclick="openCart(0)"></div><aside><div class="dr-h"><h3>Giỏ hàng (${c.length})</h3><button onclick="openCart(0)">✕</button></div>
  <div class="dr-l">${c.map((i, k) => `<div class="ci"><div><b>${i.title}</b><div>${money(i.price)}</div></div><div class="qt"><button onclick="qty(${k},-1)">−</button><span>${i.qty}</span><button onclick="qty(${k},1)">+</button><button onclick="rm(${k})">🗑</button></div></div>`).join("") || `<p class="emp">Giỏ hàng trống</p>`}</div>
  <div class="dr-f"><div>Tạm tính: <b>${money(t)}</b></div><small>Miễn phí ship cho đơn từ 150.000đ</small><button class="go" ${c.length ? "" : "disabled"} onclick="location='checkout.html'">Thanh toán</button></div></aside>`;
}
const openCart = (o = 1) => document.getElementById("dr").classList.toggle("open", !!o);
function qty(k, d) { const c = cart(), i = c[k]; if (i.qty + d < 1) return; if (d > 0 && i.qty + d > i.stock) return toast("Vượt quá tồn kho"); i.qty += d; setCart(c); }
function rm(k) { const c = cart(); c.splice(k, 1); setCart(c); }
function shopInit() {
  const u = U(), kw = new URLSearchParams(location.search).get("q") || "";
  document.body.classList.add("shop");
  document.body.insertAdjacentHTML("afterbegin", `<header class="sh"><a class="lg" href="trangchu.html"><img class="lgi" src="img/logo.png" alt="" onerror="this.remove()">Vùng Xa Lộ</a>
  <form class="sq" onsubmit="event.preventDefault();location='trangchu.html?q='+encodeURIComponent(this.q.value)"><input name="q" placeholder="Tìm sách, tác giả..." value="${kw}"><button><i class="fas fa-search"></i></button></form>
  <nav>${u ? `<span class="um"><i class="fas fa-user-circle"></i> ${u.name}</span>${u.role == "customer" ? `<a href="donhang.html"><i class="fas fa-receipt"></i> Đơn hàng</a>` : `<a href="${homeOf(u)}"><i class="fas fa-gauge"></i> Quản trị</a>`}<a href="#" onclick="localStorage.removeItem('token');localStorage.removeItem('user');location='trangchu.html'">Thoát</a>` : `<a href="dangnhap.html"><i class="fas fa-right-to-bracket"></i> Đăng nhập</a>`}
  <button class="cb" onclick="openCart()"><i class="fas fa-cart-shopping"></i><b class="cart-n">0</b></button></nav></header><div id="dr" class="dr"></div>`);
  document.body.insertAdjacentHTML("beforeend", `<footer class="sf noprint"><div><h4>Vùng Xa Lộ BookStore</h4><p>Hệ thống phân phối sách trực tuyến chính hãng.</p></div>
  <div><h4>Tài khoản</h4><a href="donhang.html">Đơn hàng của tôi</a><a href="dangnhap.html">Đăng nhập / Đăng ký</a></div>
  <div><h4>Liên hệ</h4><p><i class="fas fa-location-dot"></i> Số 1 Đường Vùng Xa Lộ, TP.HCM</p><p><i class="fas fa-phone-volume"></i> 1900 8686</p></div>
  <div class="mapc"><h4>Bản đồ cửa hàng</h4><iframe title="Bản đồ cửa hàng" src="https://www.google.com/maps?q=${encodeURIComponent(MAP_Q)}&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>
  <div style="grid-column:1/-1;text-align:center">© 2026 Nhà Sách Vùng Xa Lộ<div style="font-size:12px;opacity:.6;margin-top:6px">Ảnh: cottonbro studio (Pexels), Jana Belonina và Austin (Unsplash)</div></div></footer>`);
  drawCart(); badge();
}
