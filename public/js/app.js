const T = () => localStorage.getItem("token"), U = () => JSON.parse(localStorage.getItem("user") || "null");
const money = n => (n || 0).toLocaleString("vi-VN") + "đ";
const ROLE = { admin: "Quản trị", staff: "Nhân viên bán hàng", accountant: "Kế toán", warehouse: "Nhân viên kho", customer: "Khách hàng" };
async function api(p, o = {}) {
  const r = await fetch("/api/" + p, { method: o.method || "GET", headers: { "Content-Type": "application/json", Authorization: "Bearer " + T() }, body: o.body ? JSON.stringify(o.body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { localStorage.clear(); location = "dangnhap.html"; }
  if (!r.ok) throw new Error(d.message || "Có lỗi xảy ra");
  return d;
}
// [trang, icon, tên menu, các vai trò được vào, nhóm menu]
const MENU = [
  ["trangchu.html", "fa-store", "Xem cửa hàng", "admin staff accountant warehouse", "CHUNG"],
  ["taodonhang.html", "fa-cash-register", "Lập hóa đơn / POS", "admin staff", "BÁN HÀNG"],
  ["hoadon.html", "fa-file-invoice-dollar", "Quản lý hóa đơn", "admin staff accountant", "BÁN HÀNG"],
  ["sach.html", "fa-list", "Danh mục sách", "admin staff accountant warehouse", "KHO & HÀNG HÓA"],
  ["loaihang.html", "fa-tags", "Loại hàng", "admin warehouse", "KHO & HÀNG HÓA"],
  ["kho.html", "fa-warehouse", "Tồn kho", "admin accountant warehouse", "KHO & HÀNG HÓA"],
  ["muahang.html", "fa-truck-ramp-box", "Phiếu nhập", "admin warehouse accountant", "KHO & HÀNG HÓA"],
  ["taophieunhap.html", "fa-plus-circle", "Tạo phiếu nhập", "admin warehouse", "KHO & HÀNG HÓA"],
  ["xuatkho.html", "fa-dolly", "Xuất kho", "admin warehouse", "KHO & HÀNG HÓA"],
  ["kiemke.html", "fa-clipboard-check", "Kiểm kê kho", "admin warehouse", "KHO & HÀNG HÓA"],
  ["phieuthu.html", "fa-money-bill-trend-up", "Phiếu thu", "admin accountant", "KẾ TOÁN"],
  ["phieuchi.html", "fa-money-bill-transfer", "Phiếu chi", "admin accountant", "KẾ TOÁN"],
  ["congno.html", "fa-scale-balanced", "Công nợ", "admin accountant", "KẾ TOÁN"],
  ["baocao.html", "fa-chart-pie", "Báo cáo", "admin accountant", "KẾ TOÁN"],
  ["tongquan.html", "fa-users", "Khách hàng", "admin staff accountant", "ĐỐI TÁC"],
  ["nhacungcap.html", "fa-building", "Nhà cung cấp", "admin warehouse accountant", "ĐỐI TÁC"],
  ["nguoidung.html", "fa-user-shield", "Nhân viên & Phân quyền", "admin", "HỆ THỐNG"],
  ["phanquyen.html", "fa-id-badge", "Bảng phân quyền", "admin", "HỆ THỐNG"]
];
function shell(page, title) {
  const u = U(); if (!u) { location = "dangnhap.html"; return null; }
  const m = MENU.find(x => x[0] == page);
  if (m && !m[3].includes(u.role)) { alert("Bạn không có quyền vào trang này"); location = "trangchu.html"; return null; }
  document.title = title + " - Vùng Xa Lộ BookStore";
  document.body.innerHTML = `<div class="khung-chinh"><aside class="thanh-menu"><h2><img src="img/logo.png" alt="" style="height:32px;vertical-align:middle;margin-right:6px" onerror="this.remove()">Vùng Xa Lộ</h2>
  ${(() => { let g = "", h = ""; for (const x of MENU.filter(x => x[3].includes(u.role))) { if (x[4] != g) { g = x[4]; h += `<div class="mgrp">${g}</div>`; } h += `<a href="${x[0]}" class="${x[0] == page ? "active" : ""}"><i class="fas ${x[1]}"></i> ${x[2]}</a>`; } return h; })()}
  </aside><main class="noi-dung"><header class="dau-trang"><b>${title}</b><span><i class="fas fa-user-circle"></i> ${u.name} (${ROLE[u.role]}) · <a href="#" onclick="localStorage.clear();location='dangnhap.html'">Đăng xuất</a></span></header><section class="quan-ly" id="ct"></section></main></div>`;
  return document.getElementById("ct");
}
// Trang CRUD cấu hình sẵn: bảng + tìm kiếm + form thêm/sửa có kiểm tra dữ liệu + xóa
async function crud(c) {
  const el = shell(c.page, c.title); if (!el) return;
  const w = c.write.includes(U().role), refs = {};
  el.innerHTML = `<div class="tieu-de"><h3>${c.title}</h3>${w ? `<button class="btn-orange" id="add">+ Thêm mới</button>` : ""}</div>
  ${c.search ? `<input id="q" class="search" placeholder="Tìm kiếm...">` : ""}
  <table><thead><tr>${c.cols.map(x => `<th>${x[0]}</th>`).join("")}${w ? "<th></th>" : ""}</tr></thead><tbody id="tb"></tbody></table><dialog id="dlg"><form id="fm"></form></dialog>`;
  for (const f of c.fields || []) if (f.ref) refs[f.k] = await api(f.ref);
  let rows = [];
  const load = async () => {
    rows = await api(c.ep + (c.search ? "?q=" + encodeURIComponent(q.value) : ""));
    tb.innerHTML = rows.map((r, i) => `<tr>${c.cols.map(x => `<td>${x[1](r) ?? ""}</td>`).join("")}${w ? `<td><button onclick="E(${i})">Sửa</button> <button onclick="D(${i})">Xóa</button></td>` : ""}</tr>`).join("") || "<tr><td colspan=9>Không có dữ liệu</td></tr>";
  };
  const form = r => {
    const v = r || {};
    fm.innerHTML = `<h3>${r ? "Sửa" : "Thêm"} - ${c.title}</h3>` + c.fields.map(f => {
      const val = v[f.k] && v[f.k]._id ? v[f.k]._id : (v[f.k] ?? ""), rq = f.req || (f.reqNew && !r) ? "required" : "";
      const inp = f.opts || f.ref
        ? `<select name="${f.k}" ${rq}><option value="">-- Chọn --</option>${(f.opts || refs[f.k].map(x => [x._id, x.name || x.title])).map(o => `<option value="${o[0]}" ${o[0] == val ? "selected" : ""}>${o[1]}</option>`).join("")}</select>`
        : `<input name="${f.k}" type="${f.type || "text"}" value="${f.type == "password" ? "" : val}" ${rq} ${f.min != null ? `min="${f.min}"` : ""} ${f.pattern ? `pattern="${f.pattern}" title="Sai định dạng"` : ""}>`;
      return `<label>${f.t}${rq ? " *" : ""}</label>${inp}`;
    }).join("") + `<p><button class="btn-orange">Lưu</button> <button type="button" onclick="dlg.close()">Hủy</button></p>`;
    fm.onsubmit = async e => {
      e.preventDefault();
      const b = Object.fromEntries(new FormData(fm)); for (const k in b) if (b[k] === "") delete b[k];
      const sb = fm.querySelector(".btn-orange"); sb.disabled = true;
      try { await api(c.ep + (r ? "/" + r._id : ""), { method: r ? "PUT" : "POST", body: b }); dlg.close(); load(); notify("Đã lưu thành công"); } catch (x) { notify(x.message, 1); }
      sb.disabled = false;
    };
    dlg.showModal();
  };
  window.E = i => form(rows[i]);
  window.D = async i => { if (confirm("Xóa bản ghi này?")) try { await api(c.ep + "/" + rows[i]._id, { method: "DELETE" }); load(); notify("Đã xóa"); } catch (x) { notify(x.message, 1); } };
  if (w) add.onclick = () => form();
  if (c.search) q.oninput = load;
  load();
}
// Trang lập phiếu nhiều dòng (dùng cho Hóa đơn bán & Phiếu nhập)
async function phieu(c) {
  const el = shell(c.page, c.title); if (!el) return;
  const [parties, prods] = await Promise.all([api(c.party), api("products")]); let L = [];
  const isCost = c.pk == "supplier";
  el.innerHTML = `<div class="form-row"><select id="pt">${isCost ? "" : `<option value="">Khách lẻ</option>`}${parties.map(p => `<option value="${p._id}">${p.name}</option>`).join("")}</select>
  <select id="pr">${prods.map(p => `<option value="${p._id}">${p.title} (tồn ${p.stock})</option>`).join("")}</select>
  <input id="sl" type="number" min="1" value="1" style="width:80px">${isCost ? `<input id="gia" type="number" min="0" placeholder="Giá nhập" style="width:120px">` : ""}<button id="them">Thêm dòng</button></div>
  <table><thead><tr><th>Sách</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th><th></th></tr></thead><tbody id="tb"></tbody></table>
  <h3 id="tong"></h3>Đã thanh toán: <input id="paid" type="number" min="0" value="0"> <button class="btn-orange" id="luu">Lưu</button>`;
  const draw = () => {
    tb.innerHTML = L.map((l, i) => `<tr><td>${l.title}</td><td>${l.qty}</td><td>${money(l.price)}</td><td>${money(l.qty * l.price)}</td><td><button onclick="X(${i})">Xóa</button></td></tr>`).join("");
    tong.textContent = "Tổng tiền: " + money(L.reduce((a, l) => a + l.qty * l.price, 0));
  };
  window.X = i => { L.splice(i, 1); draw(); };
  them.onclick = () => {
    const p = prods.find(x => x._id == pr.value), n = +sl.value, g = isCost ? +gia.value : p.price;
    if (!p || !(n > 0) || !Number.isInteger(n)) return alert("Số lượng phải là số nguyên dương");
    if (isCost && !(g >= 0 && gia.value !== "")) return alert("Nhập giá nhập");
    if (!isCost && n > p.stock) return alert("Không đủ tồn kho (còn " + p.stock + ")");
    L.push({ product: p._id, title: p.title, qty: n, price: g }); draw();
  };
  luu.onclick = async () => {
    if (!L.length) return notify("Chưa có dòng hàng nào", 1);
    if (+paid.value < 0 || +paid.value > L.reduce((a, l) => a + l.qty * l.price, 0)) return notify("Số tiền đã thanh toán không hợp lệ (không âm, không vượt tổng tiền)", 1);
    luu.disabled = true;
    try {
      await api(c.ep, { method: "POST", body: { [c.pk]: pt.value || undefined, paid: +paid.value, items: L.map(l => ({ product: l.product, qty: l.qty, cost: l.price })) } });
      alert("Đã lưu thành công"); location = c.after;
    } catch (e) { notify(e.message, 1); luu.disabled = false; }
  };
  draw();
}
function notify(m, bad) { const t = document.createElement("div"); t.className = "ntf" + (bad ? " bad" : ""); t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2800); }
