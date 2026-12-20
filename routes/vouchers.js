// Phiếu thu / phiếu chi; thu nợ khách hàng, trả nợ nhà cung cấp tự động trừ công nợ
const r = require("express").Router(), { auth, role } = require("../middleware/auth");
const V = require("../models/CashVoucher"), Customer = require("../models/Customer"), Supplier = require("../models/Supplier");
const fail = (s, e) => s.status(400).json({ message: e.message });
const code = t => (t == "thu" ? "PT" : "PC") + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 90 + 10);
r.use(auth, role("admin", "accountant"));
r.get("/", async (q, s) => s.json(await V.find(["thu", "chi"].includes(q.query.type) ? { type: q.query.type } : {}).sort("-createdAt")));
r.get("/:id", async (q, s) => {
  const v = await V.findById(q.params.id).populate("createdBy", "name").catch(() => null);
  if (!v) return s.status(404).json({ message: "Không tìm thấy phiếu" });
  const o = v.toObject();
  if (v.partyType !== "other" && v.party) {
    const p = await (v.partyType === "customer" ? Customer : Supplier).findById(v.party).select("name phone address debt").catch(() => null);
    if (p) o.partyInfo = p;
  }
  s.json(o);
});
r.post("/", async (q, s) => {
  const amount = Number(q.body.amount); let hit = null, M = null;
  try {
    const { type, partyType = "other", party, reason, method = "cash" } = q.body;
    if (!["thu", "chi"].includes(type)) throw Error("Loại phiếu không hợp lệ");
    if (!Number.isInteger(amount) || amount <= 0) throw Error("Số tiền phải là số nguyên lớn hơn 0");
    if (!String(reason || "").trim()) throw Error("Vui lòng nhập lý do");
    if (!["cash", "bank"].includes(method)) throw Error("Hình thức thanh toán không hợp lệ");
    let partyName;
    if (partyType != "other") {
      if (partyType != (type == "thu" ? "customer" : "supplier")) throw Error("Đối tượng không phù hợp với loại phiếu");
      M = partyType == "customer" ? Customer : Supplier;
      hit = await M.findOneAndUpdate({ _id: party, debt: { $gte: amount } }, { $inc: { debt: -amount } });
      if (!hit) throw Error("Số tiền vượt quá công nợ hiện tại hoặc đối tượng không tồn tại");
      partyName = hit.name;
    }
    s.json(await V.create({ code: code(type), type, amount, partyType, party: partyType == "other" ? undefined : party, partyName, reason: String(reason).trim(), method, createdBy: q.user._id }));
  } catch (e) {
    if (hit) await M.updateOne({ _id: hit._id }, { $inc: { debt: amount } });
    fail(s, e);
  }
});
r.patch("/:id/void", async (q, s) => {
  try {
    const v = await V.findOneAndUpdate({ _id: q.params.id, status: "active" }, { status: "void" });
    if (!v) throw Error("Phiếu không tồn tại hoặc đã hủy");
    if (v.partyType != "other") await (v.partyType == "customer" ? Customer : Supplier).updateOne({ _id: v.party }, { $inc: { debt: v.amount } });
    s.json({ ok: 1 });
  } catch (e) { fail(s, e); }
});
module.exports = r;
