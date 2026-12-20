const r = require("express").Router(), { auth, role } = require("../middleware/auth");
const Invoice = require("../models/Invoice"), { createOrder, cancelOrder } = require("../lib/order");
const NEXT = { pending: "confirmed", confirmed: "shipping", shipping: "completed" };
const fail = (s, e) => s.status(400).json({ message: e.message });
r.use(auth);
r.get("/", role("admin", "staff", "accountant"), async (q, s) => s.json(await Invoice.find().sort("-createdAt").populate("customer")));
r.get("/:id", role("admin", "staff", "accountant"), async (q, s) => {
  const o = await Invoice.findById(q.params.id).populate("customer").catch(() => null);
  o ? s.json(o) : s.status(404).json({ message: "Không tìm thấy hóa đơn" });
});
// Bán tại quầy (POS): trừ tồn nguyên tử, không cho xuất vượt tồn
r.post("/", role("admin", "staff"), async (q, s) => {
  try { s.json(await createOrder({ ...q.body, source: "pos", by: q.user._id })); } catch (e) { fail(s, e); }
});
// Xử lý đơn online: chờ xác nhận -> xác nhận -> giao hàng -> hoàn tất (hoàn tất = đã thu tiền)
r.patch("/:id/next", role("admin", "staff"), async (q, s) => {
  try {
    const o = await Invoice.findById(q.params.id);
    if (!o || o.source != "online" || !NEXT[o.status]) throw Error("Không thể chuyển trạng thái");
    const u = { status: NEXT[o.status] }; if (u.status == "completed") { u.paid = o.total; u.debt = 0; }
    await Invoice.updateOne({ _id: o._id, status: o.status }, u); s.json({ ok: 1 });
  } catch (e) { fail(s, e); }
});
// Ghi nhận đã thu tiền đơn online (công nợ POS thu bằng phiếu thu)
r.patch("/:id/paid", role("admin", "accountant"), async (q, s) => {
  const o = await Invoice.findOneAndUpdate({ _id: q.params.id, source: "online", status: { $ne: "cancelled" } }, [{ $set: { paid: "$total", debt: 0 } }]).catch(() => null);
  o ? s.json({ ok: 1 }) : s.status(400).json({ message: "Không ghi nhận được thanh toán" });
});
r.patch("/:id/cancel", role("admin", "staff"), async (q, s) => {
  try {
    const o = await Invoice.findById(q.params.id);
    if (o && o.source == "online" && o.status == "completed") throw Error("Đơn online đã hoàn tất không thể hủy");
    await cancelOrder(q.params.id); s.json({ ok: 1 });
  } catch (e) { fail(s, e); }
});
module.exports = r;
