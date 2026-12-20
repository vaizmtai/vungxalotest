// Các trang bổ sung: Phiếu thu/chi, Công nợ, Kiểm kê kho, Báo cáo, Xuất kho, Bảng phân quyền
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const fmtD = d => new Date(d).toLocaleString("vi-VN");
const kpi = (t, v, c) => `<div class="kpi"><div class="kpi-t">${t}</div><div class="kpi-v ${c || ""}">${v}</div></div>`;

async function vpage(type) {
  const thu = type == "thu", el = shell(thu ? "phieuthu.html" : "phieuchi.html", thu ? "Phiếu thu" : "Phiếu chi"); if (!el) return;
  const pt = thu ? "customer" : "supplier", [rows, ps] = await Promise.all([api("vouchers?type=" + type), api(thu ? "customers" : "suppliers")]);
  const debtors = ps.filter(p => p.debt > 0), sum = rows.filter(r => r.status == "active").reduce((a, r) => a + r.amount, 0);
  el.innerHTML = `<div class="tieu-de"><h3>${thu ? "Phiếu thu" : "Phiếu chi"} <small>(tổng hiệu lực: ${money(sum)})</small></h3><button class="btn-orange" id="add">+ Lập phiếu ${thu ? "thu" : "chi"}</button></div>
  <table><thead><tr><th>Mã phiếu</th><th>Ngày</th><th>Đối tượng</th><th>Lý do</th><th>Hình thức</th><th>Số tiền</th><th>Trạng thái</th><th></th></tr></thead><tbody>
  ${rows.map(r => `<tr><td><a href="phieu-ct.html?id=${r._id}">${r.code}</a></td><td>${fmtD(r.createdAt)}</td><td>${r.partyName || (thu ? "Thu khác" : "Chi khác")}</td><td>${r.reason}</td><td>${r.method == "bank" ? "Chuyển khoản" : "Tiền mặt"}</td><td>${money(r.amount)}</td><td>${r.status == "void" ? "Đã hủy" : "Hiệu lực"}</td><td>${r.status == "active" ? `<button onclick="vv('${r._id}')">Hủy phiếu</button>` : ""}</td></tr>`).join("") || "<tr><td colspan=8>Chưa có phiếu nào</td></tr>"}</tbody></table>
  <dialog id="dlg"><form id="fm"><h3>Lập phiếu ${thu ? "thu" : "chi"}</h3>
  <label>Đối tượng</label><select id="pp"><option value="">${thu ? "Thu khác (không liên quan công nợ)" : "Chi khác (không liên quan công nợ)"}</option>${debtors.map(p => `<option value="${p._id}" data-d="${p.debt}">${p.name} – nợ ${money(p.debt)}</option>`).join("")}</select>
  <label>Số tiền (đ) *</label><input id="am" type="number" min="1" step="1" required>
  <label>Lý do *</label><input id="rs" required maxlength="200">
  <label>Hình thức</label><select id="mt"><option value="cash">Tiền mặt</option><option value="bank">Chuyển khoản</option></select>
  <p><button class="btn-orange">Lưu phiếu</button> <button type="button" onclick="dlg.close()">Hủy</button></p></form></dialog>`;
  pp.onchange = () => { const o = pp.selectedOptions[0]; if (o.dataset.d) { am.value = o.dataset.d; rs.value = thu ? "Khách hàng trả nợ" : "Trả nợ nhà cung cấp"; } };
  add.onclick = () => { fm.reset(); dlg.showModal(); };
  fm.onsubmit = async e => {
    e.preventDefault(); const n = +am.value, o = pp.selectedOptions[0];
    if (!Number.isInteger(n) || n <= 0) return notify("Số tiền phải là số nguyên lớn hơn 0", 1);
    if (o.dataset.d && n > +o.dataset.d) return notify("Số tiền vượt quá công nợ hiện tại (" + money(+o.dataset.d) + ")", 1);
    if (!rs.value.trim()) return notify("Vui lòng nhập lý do", 1);
    const b = fm.querySelector(".btn-orange"); b.disabled = true;
    try { await api("vouchers", { method: "POST", body: { type, partyType: pp.value ? pt : "other", party: pp.value || undefined, amount: n, reason: rs.value, method: mt.value } }); notify("Đã lập phiếu"); setTimeout(() => location.href = location.pathname, 700); }
    catch (x) { notify(x.message, 1); b.disabled = false; }
  };
  window.vv = async id => { if (!confirm("Hủy phiếu này? Công nợ sẽ được hoàn lại.")) return; try { await api("vouchers/" + id + "/void", { method: "PATCH" }); location.reload(); } catch (x) { notify(x.message, 1); } };
  const pre = new URLSearchParams(location.search).get("party");
  if (pre && debtors.find(p => p._id == pre)) { pp.value = pre; pp.onchange(); dlg.showModal(); }
}

async function congno() {
  const el = shell("congno.html", "Công nợ"); if (!el) return;
  const [c, s] = await Promise.all([api("customers"), api("suppliers")]);
  const cd = c.filter(x => x.debt > 0), sd = s.filter(x => x.debt > 0), sm = a => a.reduce((t, x) => t + x.debt, 0);
  const tb = (a, link, btn) => `<table><thead><tr><th>Tên</th><th>Điện thoại</th><th>Còn nợ</th><th></th></tr></thead><tbody>${a.map(x => `<tr><td>${x.name}</td><td>${x.phone || ""}</td><td>${money(x.debt)}</td><td><a href="${link}?party=${x._id}"><button class="btn-orange">${btn}</button></a></td></tr>`).join("") || "<tr><td colspan=4>Không có công nợ</td></tr>"}</tbody></table>`;
  el.innerHTML = `<div class="kpis">${kpi("Phải thu từ khách hàng", money(sm(cd)), "g")}${kpi("Phải trả nhà cung cấp", money(sm(sd)), "r")}</div>
  <h3 class="sec">Khách hàng còn nợ (${cd.length})</h3>${tb(cd, "phieuthu.html", "Lập phiếu thu")}<h3 class="sec">Nhà cung cấp còn nợ (${sd.length})</h3>${tb(sd, "phieuchi.html", "Lập phiếu chi")}`;
}

async function kiemke() {
  const el = shell("kiemke.html", "Kiểm kê kho"); if (!el) return;
  const can = ["admin", "warehouse"].includes(U().role);
  const [prods, checks] = await Promise.all([api("products"), api("stock/checks")]); let L = [];
  el.innerHTML = `${can ? `<div class="box"><h3>Lập phiếu kiểm kê</h3><div class="form-row"><select id="kp">${prods.map(p => `<option value="${p._id}">${p.code} – ${p.title} (hệ thống: ${p.stock})</option>`).join("")}</select>
  <input id="ka" type="number" min="0" step="1" placeholder="Số lượng thực tế" style="width:170px"><input id="kr" placeholder="Lý do chênh lệch (nếu có)" style="flex:1;min-width:200px" maxlength="200"><button id="kadd">Thêm dòng</button></div>
  <table><thead><tr><th>Sách</th><th>Hệ thống</th><th>Thực tế</th><th>Chênh lệch</th><th>Lý do</th><th></th></tr></thead><tbody id="kb"></tbody></table>
  <p><input id="kn" placeholder="Ghi chú phiếu" style="width:60%" maxlength="300"> <button class="btn-orange" id="ksave">Lưu phiếu kiểm kê</button></p></div>` : ""}
  <h3 class="sec">Lịch sử kiểm kê và điều chỉnh tồn kho</h3>
  <table><thead><tr><th>Mã phiếu</th><th>Ngày</th><th>Chi tiết chênh lệch</th><th>Trạng thái</th><th></th></tr></thead><tbody>
  ${checks.map(k => `<tr><td>${k.code}</td><td>${fmtD(k.createdAt)}</td><td>${k.items.map(i => `${i.title}: ${i.system} → ${i.actual} (${i.actual - i.system >= 0 ? "+" : ""}${i.actual - i.system})${i.reason ? " – " + i.reason : ""}`).join("<br>")}${k.note ? `<br><i>${k.note}</i>` : ""}</td>
  <td>${k.status == "applied" ? `<span class="b-ok">Đã điều chỉnh</span>` : `<span class="b-low">Nháp</span>`}</td><td>${can && k.status == "draft" ? `<button class="btn-orange" onclick="ap('${k._id}')">Điều chỉnh tồn kho</button> <button onclick="dk('${k._id}')">Xóa</button>` : ""}</td></tr>`).join("") || "<tr><td colspan=5>Chưa có phiếu kiểm kê</td></tr>"}</tbody></table>`;
  if (can) {
    const draw = () => { kb.innerHTML = L.map((l, i) => `<tr><td>${l.title}</td><td>${l.system}</td><td>${l.actual}</td><td>${l.actual - l.system >= 0 ? "+" : ""}${l.actual - l.system}</td><td>${l.reason}</td><td><button onclick="kx(${i})">Xóa</button></td></tr>`).join(""); };
    window.kx = i => { L.splice(i, 1); draw(); };
    kadd.onclick = () => {
      const p = prods.find(x => x._id == kp.value), a = Number(ka.value);
      if (ka.value === "" || !Number.isInteger(a) || a < 0) return notify("Số lượng thực tế phải là số nguyên không âm", 1);
      if (L.find(l => l.product == p._id)) return notify("Sản phẩm này đã có trong phiếu", 1);
      L.push({ product: p._id, title: p.title, system: p.stock, actual: a, reason: kr.value.trim() }); ka.value = ""; kr.value = ""; draw();
    };
    ksave.onclick = async () => {
      if (!L.length) return notify("Chưa có dòng kiểm kê nào", 1); ksave.disabled = true;
      try { await api("stock/checks", { method: "POST", body: { items: L.map(l => ({ product: l.product, actual: l.actual, reason: l.reason })), note: kn.value } }); notify("Đã lưu phiếu kiểm kê"); setTimeout(() => location.reload(), 700); }
      catch (e) { notify(e.message, 1); ksave.disabled = false; }
    };
    window.ap = async id => { if (!confirm("Điều chỉnh tồn kho theo phiếu này? Thao tác không thể hoàn tác.")) return; try { await api("stock/checks/" + id + "/apply", { method: "POST" }); notify("Đã điều chỉnh tồn kho"); setTimeout(() => location.reload(), 700); } catch (e) { notify(e.message, 1); } };
    window.dk = async id => { if (!confirm("Xóa phiếu nháp này?")) return; try { await api("stock/checks/" + id, { method: "DELETE" }); location.reload(); } catch (e) { notify(e.message, 1); } };
  }
}

async function baocao() {
  const el = shell("baocao.html", "Báo cáo"); if (!el) return;
  const t = today(), f = t.slice(0, 8) + "01";
  el.innerHTML = `<div class="form-row noprint"><label>Từ ngày <input type="date" id="bf" value="${f}"></label> <label>Đến ngày <input type="date" id="bt" value="${t}"></label> <button class="btn-orange" id="bgo">Xem báo cáo</button> <button onclick="print()">In báo cáo</button></div><div id="bout"></div>`;
  const run = async () => {
    if (bf.value && bt.value && bf.value > bt.value) return notify("Từ ngày phải trước hoặc bằng đến ngày", 1);
    try {
      const [r, s] = await Promise.all([api(`reports/revenue?from=${bf.value}&to=${bt.value}`), api("reports/stock")]), mx = Math.max(1, ...r.byDay.map(d => d.revenue));
      const SRC = { pos: "Bán tại quầy (POS)", online: "Bán online" };
      bout.innerHTML = `<h3 class="sec">1. Báo cáo doanh thu (${bf.value} đến ${bt.value})</h3><p><small>Doanh thu tính trên hóa đơn đã hoàn tất, không tính hóa đơn đã hủy.</small></p>
      <div class="kpis">${kpi("Doanh thu", money(r.total.revenue), "g")}${kpi("Số hóa đơn", r.total.count)}${kpi("Đã thu trên hóa đơn", money(r.total.paid))}${kpi("Còn nợ", money(r.total.debt), "r")}${kpi("Tổng phiếu thu", money(r.thu))}${kpi("Tổng phiếu chi", money(r.chi))}</div>
      <table><thead><tr><th>Ngày</th><th>Số hóa đơn</th><th>Doanh thu</th><th style="width:35%"></th></tr></thead><tbody>${r.byDay.map(d => `<tr><td>${d._id}</td><td>${d.count}</td><td>${money(d.revenue)}</td><td><div class="bar" style="width:${Math.round(d.revenue / mx * 100)}%"></div></td></tr>`).join("") || "<tr><td colspan=4>Không có doanh thu trong khoảng thời gian này</td></tr>"}</tbody></table>
      <h3 class="sec">Theo kênh bán</h3><table><thead><tr><th>Kênh</th><th>Số hóa đơn</th><th>Doanh thu</th></tr></thead><tbody>${r.bySource.map(x => `<tr><td>${SRC[x._id] || x._id}</td><td>${x.count}</td><td>${money(x.revenue)}</td></tr>`).join("") || "<tr><td colspan=3>Không có dữ liệu</td></tr>"}</tbody></table>
      <h3 class="sec">Top 5 sách bán chạy</h3><table><thead><tr><th>Sách</th><th>Số lượng</th><th>Thành tiền</th></tr></thead><tbody>${r.top.map(x => `<tr><td>${x._id}</td><td>${x.qty}</td><td>${money(x.amount)}</td></tr>`).join("") || "<tr><td colspan=3>Không có dữ liệu</td></tr>"}</tbody></table>
      <h3 class="sec">2. Báo cáo tồn kho (hiện tại)</h3><div class="kpis">${kpi("Số đầu sách", s.items)}${kpi("Tổng số lượng tồn", s.qty)}${kpi("Giá trị tồn (theo giá nhập)", money(s.value), "g")}${kpi("Hết hàng / Sắp hết", s.out.length + " / " + s.low.length, "r")}</div>
      <table><thead><tr><th>Thể loại</th><th>Số đầu sách</th><th>Số lượng tồn</th><th>Giá trị tồn</th></tr></thead><tbody>${s.byCategory.map(x => `<tr><td>${x.name}</td><td>${x.items}</td><td>${x.qty}</td><td>${money(x.value)}</td></tr>`).join("")}</tbody></table>
      <h3 class="sec">Sách hết hàng và sắp hết (tồn từ 5 trở xuống)</h3><table><thead><tr><th>Mã</th><th>Tên sách</th><th>Tồn</th><th>Tình trạng</th></tr></thead><tbody>${[...s.out, ...s.low].map(x => `<tr><td>${x.code}</td><td>${x.title}</td><td>${x.stock}</td><td>${x.stock ? `<span class="b-low">Sắp hết</span>` : `<span class="b-out">Hết hàng</span>`}</td></tr>`).join("") || "<tr><td colspan=4>Tồn kho đều ổn</td></tr>"}</tbody></table>`;
    } catch (e) { notify(e.message, 1); }
  };
  bgo.onclick = run; run();
}

// ===== Xuất kho (nhân viên kho) =====
async function xuatkho() {
  const el = shell("xuatkho.html", "Xuất kho"); if (!el) return;
  const [prods, list] = await Promise.all([api("products"), api("stock/issues")]); let L = [];
  const RS = { damaged: "Hư hỏng / hủy", lost: "Thất thoát", internal: "Xuất dùng nội bộ", other: "Lý do khác" };
  el.innerHTML = `<div class="box"><h3>Lập phiếu xuất kho</h3><p><small>Dùng cho xuất hàng ngoài bán hàng (hư hỏng, thất thoát, dùng nội bộ...). Bán hàng tự trừ tồn khi lập hóa đơn.</small></p>
  <div class="form-row"><select id="xp">${prods.map(p => `<option value="${p._id}">${p.code} – ${p.title} (tồn: ${p.stock})</option>`).join("")}</select><input id="xq" type="number" min="1" step="1" placeholder="Số lượng" style="width:120px"><button id="xadd">Thêm dòng</button></div>
  <table><thead><tr><th>Sách</th><th>Số lượng xuất</th><th></th></tr></thead><tbody id="xb"></tbody></table>
  <div class="form-row" style="margin-top:12px"><select id="xr"><option value="">-- Lý do xuất kho * --</option>${Object.entries(RS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select><input id="xn" placeholder="Ghi chú (bắt buộc nếu lý do khác)" style="flex:1;min-width:200px" maxlength="300"><button class="btn-orange" id="xsave">Lưu phiếu xuất</button></div></div>
  <h3 class="sec">Lịch sử xuất kho</h3><table><thead><tr><th>Mã phiếu</th><th>Ngày</th><th>Lý do</th><th>Chi tiết</th><th>Ghi chú</th></tr></thead><tbody>
  ${list.map(k => `<tr><td>${k.code}</td><td>${fmtD(k.createdAt)}</td><td>${RS[k.reason] || k.reason}</td><td>${k.items.map(i => i.title + " ×" + i.qty).join("<br>")}</td><td>${k.note || ""}</td></tr>`).join("") || "<tr><td colspan=5>Chưa có phiếu xuất kho</td></tr>"}</tbody></table>`;
  const draw = () => { xb.innerHTML = L.map((l, i) => `<tr><td>${l.title}</td><td>${l.qty}</td><td><button onclick="xx(${i})">Xóa</button></td></tr>`).join(""); };
  window.xx = i => { L.splice(i, 1); draw(); };
  xadd.onclick = () => {
    const p = prods.find(x => x._id == xp.value), n = Number(xq.value);
    if (xq.value === "" || !Number.isInteger(n) || n <= 0) return notify("Số lượng xuất phải là số nguyên dương", 1);
    if (L.find(l => l.product == p._id)) return notify("Sản phẩm này đã có trong phiếu", 1);
    if (n > p.stock) return notify("Không đủ tồn kho (còn " + p.stock + ")", 1);
    L.push({ product: p._id, title: p.title, qty: n }); xq.value = ""; draw();
  };
  xsave.onclick = async () => {
    if (!L.length) return notify("Chưa có dòng hàng nào", 1);
    if (!xr.value) return notify("Chọn lý do xuất kho", 1);
    if (xr.value == "other" && !xn.value.trim()) return notify("Vui lòng ghi chú lý do xuất kho", 1);
    xsave.disabled = true;
    try { await api("stock/issues", { method: "POST", body: { items: L.map(l => ({ product: l.product, qty: l.qty })), reason: xr.value, note: xn.value } }); notify("Đã lưu phiếu xuất kho"); setTimeout(() => location.reload(), 700); }
    catch (e) { notify(e.message, 1); xsave.disabled = false; }
  };
}

// ===== Bảng phân quyền (admin) =====
function phanquyen() {
  const el = shell("phanquyen.html", "Bảng phân quyền"); if (!el) return;
  const roles = [
    ["Quản trị viên", "Quản trị toàn hệ thống: tạo tài khoản và phân quyền, giám sát mọi nghiệp vụ, xem toàn bộ báo cáo.", ["Toàn quyền trên mọi chức năng"], []],
    ["Nhân viên bán hàng", "Chỉ làm nhiệm vụ bán hàng.", ["Lập hóa đơn tại quầy (POS)", "Xác nhận, giao hàng, hủy đơn online", "Thêm, sửa, xóa khách hàng", "Xem danh mục sách để tư vấn (không thấy giá nhập)"], ["Nhập, xuất, kiểm kê kho", "Sửa danh mục sách, loại hàng, nhà cung cấp", "Lập phiếu thu, phiếu chi, xem báo cáo"]],
    ["Nhân viên kho", "Chuyên về kho: nhập, xuất, kiểm kê.", ["Quản lý sách, loại hàng, nhà cung cấp", "Lập phiếu nhập hàng", "Lập phiếu xuất kho", "Kiểm kê và điều chỉnh tồn kho"], ["Lập hóa đơn bán, quản lý khách hàng", "Phiếu thu, phiếu chi, công nợ, báo cáo doanh thu", "Quản lý tài khoản"]],
    ["Kế toán", "Chuyên về kế toán: thu chi, công nợ, báo cáo.", ["Lập phiếu thu, phiếu chi", "Theo dõi công nợ khách hàng và nhà cung cấp", "Xác nhận đã thu tiền đơn online", "Xem báo cáo doanh thu, tồn kho", "Xem hóa đơn, phiếu nhập, tồn kho để đối chiếu"], ["Lập hoặc hủy hóa đơn", "Nhập, xuất, kiểm kê kho", "Sửa danh mục hàng hóa, khách hàng, nhà cung cấp"]]];
  const Y = t => `<span class="yes">${t}</span>`, N = `<span class="no0">—</span>`;
  const mx = [
    ["Tài khoản nhân viên và phân quyền", Y("Toàn quyền"), N, N, N], ["Khách hàng", Y("Toàn quyền"), Y("Thêm/Sửa/Xóa"), "Xem", N],
    ["Nhà cung cấp", Y("Toàn quyền"), N, "Xem", Y("Thêm/Sửa/Xóa")], ["Danh mục sách", Y("Toàn quyền"), "Xem (ẩn giá nhập)", "Xem", Y("Thêm/Sửa/Xóa")],
    ["Loại hàng", Y("Toàn quyền"), N, N, Y("Thêm/Sửa/Xóa")], ["Lập hóa đơn POS", Y("Có"), Y("Có"), N, N],
    ["Xử lý, hủy đơn online", Y("Có"), Y("Có"), N, N], ["Xem hóa đơn", Y("Có"), Y("Có"), "Xem", N],
    ["Xác nhận đã thu tiền đơn online", Y("Có"), N, Y("Có"), N], ["Lập phiếu nhập hàng", Y("Có"), N, N, Y("Có")],
    ["Xem phiếu nhập", Y("Có"), N, "Xem", Y("Có")], ["Lập phiếu xuất kho", Y("Có"), N, N, Y("Có")],
    ["Tồn kho", "Xem", N, "Xem", "Xem"], ["Kiểm kê, điều chỉnh tồn kho", Y("Có"), N, N, Y("Có")],
    ["Phiếu thu, phiếu chi, công nợ", Y("Có"), N, Y("Có"), N], ["Báo cáo doanh thu, tồn kho", Y("Có"), N, Y("Có"), N]];
  el.innerHTML = `<h3>Nhiệm vụ của từng vai trò</h3><div class="role-grid">${roles.map(r => `<div class="role-card"><h3>${r[0]}</h3><p>${r[1]}</p><b>Được làm</b><ul>${r[2].map(x => `<li>${x}</li>`).join("")}</ul>${r[3].length ? `<b class="no">Không được</b><ul class="no">${r[3].map(x => `<li>${x}</li>`).join("")}</ul>` : ""}</div>`).join("")}</div>
  <h3 class="sec">Bảng phân quyền chi tiết</h3><table><thead><tr><th>Chức năng</th><th>Admin</th><th>Nhân viên bán hàng</th><th>Kế toán</th><th>Nhân viên kho</th></tr></thead><tbody>${mx.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>
  <p><small>Khách hàng chỉ dùng cửa hàng: xem sách, giỏ hàng, đặt hàng, theo dõi đơn và hóa đơn của chính mình. Quyền được kiểm tra ở cả giao diện (menu) và máy chủ (API).</small></p>`;
}

// ===== Chi tiết phiếu thu / phiếu chi (có số tiền bằng chữ, in được) =====
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function docTien(n) {
  n = Math.round(+n || 0); if (n === 0) return "Không đồng chẵn"; if (n >= 1e12) return money(n);
  const ch = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"], un = ["", "nghìn", "triệu", "tỷ"];
  const ba = (x, full) => {
    const t = Math.floor(x / 100), c = Math.floor(x % 100 / 10), d = x % 10; let s = "";
    if (full || t > 0) s += ch[t] + " trăm";
    if (c > 1) { s += " " + ch[c] + " mươi"; if (d === 1) s += " mốt"; else if (d === 5) s += " lăm"; else if (d > 0) s += " " + ch[d]; }
    else if (c === 1) { s += " mười"; if (d === 5) s += " lăm"; else if (d > 0) s += " " + ch[d]; }
    else if (d > 0) { if (full || t > 0) s += " lẻ"; s += " " + ch[d]; }
    return s.trim();
  };
  const g = []; while (n > 0) { g.push(n % 1000); n = Math.floor(n / 1000); }
  const out = []; for (let i = g.length - 1; i >= 0; i--) { if (g[i] === 0) continue; out.push(ba(g[i], i < g.length - 1) + (un[i] ? " " + un[i] : "")); }
  const t = out.join(" "); return t.charAt(0).toUpperCase() + t.slice(1) + " đồng chẵn";
}
async function phieuct() {
  const id = new URLSearchParams(location.search).get("id"); let v;
  try { v = await api("vouchers/" + id); }
  catch (e) { const el = shell("phieuthu.html", "Chi tiết phiếu"); if (el) el.innerHTML = `<div class="box"><p>${esc(e.message)}</p><a href="phieuthu.html"><button>Quay lại</button></a></div>`; return; }
  const thu = v.type == "thu", el = shell(thu ? "phieuthu.html" : "phieuchi.html", thu ? "Chi tiết phiếu thu" : "Chi tiết phiếu chi"); if (!el) return;
  const pi = v.partyInfo || {}, who = { customer: "Khách hàng", supplier: "Nhà cung cấp", other: "Đối tượng khác" }[v.partyType] || "Đối tượng khác";
  el.innerHTML = `<div class="box" style="max-width:820px"><h2 style="text-align:center;margin:0">PHIẾU ${thu ? "THU" : "CHI"}</h2>
  <p style="text-align:center">Số: <b>${esc(v.code)}</b> · Ngày lập: ${fmtD(v.createdAt)} · ${v.status == "void" ? `<span class="b-out">ĐÃ HỦY</span>` : `<span class="b-ok">HIỆU LỰC</span>`}</p>
  <table><tbody>
  <tr><th style="width:30%">${thu ? "Người nộp tiền" : "Người nhận tiền"}</th><td>${esc(v.partyName || "Không xác định")} <small>(${who})</small></td></tr>
  ${pi.phone ? `<tr><th>Điện thoại</th><td>${esc(pi.phone)}</td></tr>` : ""}${pi.address ? `<tr><th>Địa chỉ</th><td>${esc(pi.address)}</td></tr>` : ""}
  ${v.partyInfo ? `<tr><th>Công nợ hiện tại</th><td>${money(pi.debt)}</td></tr>` : ""}
  <tr><th>Lý do</th><td>${esc(v.reason)}</td></tr><tr><th>Số tiền</th><td><b style="font-size:20px">${money(v.amount)}</b></td></tr>
  <tr><th>Số tiền bằng chữ</th><td><i>${docTien(v.amount)}</i></td></tr>
  <tr><th>Hình thức</th><td>${v.method == "bank" ? "Chuyển khoản" : "Tiền mặt"}</td></tr><tr><th>Người lập phiếu</th><td>${esc(v.createdBy ? v.createdBy.name : "")}</td></tr></tbody></table>
  <div style="display:flex;justify-content:space-around;text-align:center;margin:26px 0 40px"><div><b>Người lập phiếu</b><br><small>(Ký, ghi rõ họ tên)</small></div><div><b>Kế toán</b><br><small>(Ký, ghi rõ họ tên)</small></div><div><b>${thu ? "Người nộp tiền" : "Người nhận tiền"}</b><br><small>(Ký, ghi rõ họ tên)</small></div></div>
  <p class="noprint"><button class="btn-orange" onclick="print()">In phiếu</button> ${v.status == "active" ? `<button onclick="hp()">Hủy phiếu</button> ` : ""}<a href="${thu ? "phieuthu.html" : "phieuchi.html"}"><button>Quay lại</button></a></p></div>`;
  window.hp = async () => { if (!confirm("Hủy phiếu này? Công nợ sẽ được hoàn lại.")) return; try { await api("vouchers/" + id + "/void", { method: "PATCH" }); location.reload(); } catch (x) { notify(x.message, 1); } };
}
