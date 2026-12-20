// Báo cáo doanh thu (hóa đơn đã hoàn tất) và báo cáo tồn kho
const r = require("express").Router(), { auth, role } = require("../middleware/auth");
const Invoice = require("../models/Invoice"), Product = require("../models/Product"), V = require("../models/CashVoucher");
const day = (v, end) => { if (!v) return null; const d = new Date(v + (end ? "T23:59:59.999" : "T00:00:00") + "+07:00"); if (isNaN(d)) throw Error("Ngày không hợp lệ"); return d; };
r.use(auth);
r.get("/revenue", role("admin", "accountant"), async (q, s) => {
  try {
    const from = day(q.query.from), to = day(q.query.to, 1);
    if (from && to && from > to) throw Error("Từ ngày phải trước hoặc bằng đến ngày");
    const range = from || to ? { createdAt: { ...(from && { $gte: from }), ...(to && { $lte: to }) } } : {};
    const m = { status: "completed", ...range };
    const [tot, byDay, bySource, top, vch] = await Promise.all([
      Invoice.aggregate([{ $match: m }, { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: "$total" }, paid: { $sum: "$paid" }, debt: { $sum: "$debt" } } }]),
      Invoice.aggregate([{ $match: m }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "+07:00" } }, count: { $sum: 1 }, revenue: { $sum: "$total" } } }, { $sort: { _id: 1 } }]),
      Invoice.aggregate([{ $match: m }, { $group: { _id: "$source", count: { $sum: 1 }, revenue: { $sum: "$total" } } }]),
      Invoice.aggregate([{ $match: m }, { $unwind: "$items" }, { $group: { _id: "$items.title", qty: { $sum: "$items.qty" }, amount: { $sum: { $multiply: ["$items.qty", "$items.price"] } } } }, { $sort: { qty: -1 } }, { $limit: 5 }]),
      V.aggregate([{ $match: { status: "active", ...range } }, { $group: { _id: "$type", amount: { $sum: "$amount" } } }])
    ]);
    const v = Object.fromEntries(vch.map(x => [x._id, x.amount]));
    s.json({ total: tot[0] || { count: 0, revenue: 0, paid: 0, debt: 0 }, byDay, bySource, top, thu: v.thu || 0, chi: v.chi || 0 });
  } catch (e) { s.status(400).json({ message: e.message }); }
});
r.get("/stock", role("admin", "accountant", "warehouse"), async (q, s) => {
  const ps = await Product.find().populate("category"), cat = {}; let qty = 0, value = 0;
  for (const p of ps) {
    qty += p.stock; value += p.stock * (p.cost || 0);
    const n = p.category ? p.category.name : "Khác"; cat[n] = cat[n] || { name: n, items: 0, qty: 0, value: 0 };
    cat[n].items++; cat[n].qty += p.stock; cat[n].value += p.stock * (p.cost || 0);
  }
  const f = p => ({ code: p.code, title: p.title, stock: p.stock });
  s.json({ items: ps.length, qty, value, out: ps.filter(p => p.stock == 0).map(f), low: ps.filter(p => p.stock > 0 && p.stock <= 5).map(f), byCategory: Object.values(cat) });
});
module.exports = r;
