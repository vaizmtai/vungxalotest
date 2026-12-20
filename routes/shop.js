// API cửa hàng: công khai (xem sách) + khách hàng (đặt hàng, xem đơn của mình)
const r = require("express").Router(), { auth, role } = require("../middleware/auth");
const Product = require("../models/Product"), Category = require("../models/Category"), Invoice = require("../models/Invoice");
const { createOrder, cancelOrder } = require("../lib/order");
const fail = (s, e) => s.status(400).json({ message: e.message });
r.get("/categories", async (q, s) => s.json(await Category.find().sort("name")));
r.get("/products", async (q, s) => {
  const { q: kw, category, sort, page = 1 } = q.query, f = {};
  if (kw) f.$or = ["title", "author", "code"].map(k => ({ [k]: new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }));
  if (category) f.category = category;
  const S = { sold: "-sold", new: "-createdAt", low: "price", high: "-price" }[sort] || "-createdAt", n = Math.min(+q.query.limit || 12, 60);
  const [items, total] = await Promise.all([
    Product.find(f).select("-cost").sort(S).skip((Math.max(+page, 1) - 1) * n).limit(n).populate("category"), Product.countDocuments(f)]);
  s.json({ items, total });
});
r.use(auth, role("customer"));
r.post("/orders", async (q, s) => {
  try {
    const { items, ship = {}, payMethod = "cod" } = q.body;
    if (!ship.name || !ship.address || !/^0\d{9}$/.test(ship.phone || "")) throw Error("Nhập đủ họ tên, số điện thoại (10 số) và địa chỉ nhận hàng");
    if (!["cod", "bank"].includes(payMethod)) throw Error("Phương thức thanh toán không hợp lệ");
    s.json(await createOrder({ items, source: "online", user: q.user._id, ship, payMethod }));
  } catch (e) { fail(s, e); }
});
r.get("/orders", async (q, s) => s.json(await Invoice.find({ user: q.user._id }).sort("-createdAt")));
r.get("/orders/:id", async (q, s) => {
  const o = await Invoice.findOne({ _id: q.params.id, user: q.user._id }).catch(() => null);
  o ? s.json(o) : s.status(404).json({ message: "Không tìm thấy đơn hàng" });
});
r.patch("/orders/:id/cancel", async (q, s) => {
  try {
    const o = await Invoice.findOne({ _id: q.params.id, user: q.user._id });
    if (!o || o.status != "pending") throw Error("Chỉ hủy được đơn đang chờ xác nhận");
    await cancelOrder(o._id); s.json({ ok: 1 });
  } catch (e) { fail(s, e); }
});
module.exports = r;
