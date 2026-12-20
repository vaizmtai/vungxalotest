// Kiểm kê kho (phiếu nháp), điều chỉnh tồn kho theo phiếu, xuất kho
const r = require("express").Router(), { auth, role } = require("../middleware/auth");
const StockCheck = require("../models/StockCheck"), StockIssue = require("../models/StockIssue"), Product = require("../models/Product");
const fail = (s, e) => s.status(400).json({ message: e.message });
r.use(auth);
r.get("/checks", role("admin", "warehouse", "accountant"), async (q, s) => s.json(await StockCheck.find().sort("-createdAt")));
r.post("/checks", role("admin", "warehouse"), async (q, s) => {
  try {
    const { items, note } = q.body;
    if (!Array.isArray(items) || !items.length) throw Error("Phiếu kiểm kê chưa có sản phẩm");
    const seen = new Set(), lines = [];
    for (const i of items) {
      if (seen.has(String(i.product))) throw Error("Mỗi sản phẩm chỉ kiểm kê một lần trong một phiếu");
      seen.add(String(i.product));
      const a = Number(i.actual);
      if (!Number.isInteger(a) || a < 0) throw Error("Số lượng thực tế phải là số nguyên không âm");
      const p = await Product.findById(i.product);
      if (!p) throw Error("Sản phẩm không tồn tại");
      lines.push({ product: p._id, title: p.title, system: p.stock, actual: a, reason: String(i.reason || "").slice(0, 200) });
    }
    s.json(await StockCheck.create({ code: "KK" + Date.now().toString(36).toUpperCase(), note: String(note || "").slice(0, 300), items: lines, createdBy: q.user._id }));
  } catch (e) { fail(s, e); }
});
// Điều chỉnh: cộng/trừ chênh lệch vào tồn hiện tại (an toàn khi có giao dịch phát sinh), không cho tồn âm
r.post("/checks/:id/apply", role("admin", "warehouse"), async (q, s) => {
  const k = await StockCheck.findOneAndUpdate({ _id: q.params.id, status: "draft" }, { status: "applied", appliedBy: q.user._id, appliedAt: new Date() });
  if (!k) return s.status(400).json({ message: "Phiếu không tồn tại hoặc đã được điều chỉnh" });
  const done = [];
  try {
    for (const i of k.items) {
      const d = i.actual - i.system; if (!d) continue;
      const p = await Product.findOneAndUpdate({ _id: i.product, stock: { $gte: -d } }, { $inc: { stock: d } });
      if (!p) throw Error("Không điều chỉnh được \"" + i.title + "\": tồn hiện tại không đủ để giảm");
      done.push([i.product, d]);
    }
    s.json({ ok: 1 });
  } catch (e) {
    for (const [id, d] of done) await Product.updateOne({ _id: id }, { $inc: { stock: -d } });
    await StockCheck.updateOne({ _id: k._id }, { status: "draft", $unset: { appliedBy: 1, appliedAt: 1 } });
    fail(s, e);
  }
});
r.delete("/checks/:id", role("admin", "warehouse"), async (q, s) => {
  const k = await StockCheck.findOneAndDelete({ _id: q.params.id, status: "draft" });
  k ? s.json({ ok: 1 }) : s.status(400).json({ message: "Chỉ xóa được phiếu nháp" });
});
// Xuất kho ngoài bán hàng: hư hỏng, thất thoát, dùng nội bộ... (không cho xuất vượt tồn)
const REASONS = ["damaged", "lost", "internal", "other"];
r.get("/issues", role("admin", "warehouse", "accountant"), async (q, s) => s.json(await StockIssue.find().sort("-createdAt")));
r.post("/issues", role("admin", "warehouse"), async (q, s) => {
  const done = [];
  try {
    const { items, reason, note } = q.body;
    if (!REASONS.includes(reason)) throw Error("Chọn lý do xuất kho");
    if (!Array.isArray(items) || !items.length) throw Error("Phiếu xuất chưa có sản phẩm");
    if (reason == "other" && !String(note || "").trim()) throw Error("Vui lòng ghi chú lý do xuất kho");
    const seen = new Set(), lines = [];
    for (const i of items) {
      const n = Number(i.qty);
      if (!Number.isInteger(n) || n <= 0) throw Error("Số lượng xuất phải là số nguyên dương");
      if (seen.has(String(i.product))) throw Error("Mỗi sản phẩm chỉ xuất một lần trong một phiếu");
      seen.add(String(i.product));
      const p = await Product.findOneAndUpdate({ _id: i.product, stock: { $gte: n } }, { $inc: { stock: -n } });
      if (!p) { const x = await Product.findById(i.product).catch(() => null); throw Error("Không đủ tồn kho để xuất: " + (x ? x.title : "sản phẩm")); }
      done.push([p._id, n]); lines.push({ product: p._id, title: p.title, qty: n, cost: p.cost || 0 });
    }
    s.json(await StockIssue.create({ code: "PX" + Date.now().toString(36).toUpperCase(), reason, note: String(note || "").slice(0, 300), items: lines, createdBy: q.user._id }));
  } catch (e) {
    for (const [id, n] of done) await Product.updateOne({ _id: id }, { $inc: { stock: n } });
    fail(s, e);
  }
});
module.exports = r;
