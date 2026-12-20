const r = require("express").Router(), { auth, role } = require("../middleware/auth");
const Purchase = require("../models/Purchase"), Product = require("../models/Product"), Supplier = require("../models/Supplier");
r.use(auth);
r.get("/", role("admin", "warehouse", "accountant"), async (q, s) =>
  s.json(await Purchase.find().sort("-createdAt").populate("supplier").populate("items.product")));
// Lập phiếu nhập: nhiều dòng, tính tổng, tăng tồn kho, ghi công nợ NCC
r.post("/", role("admin", "warehouse"), async (q, s) => {
  try {
    const { supplier, items, paid = 0 } = q.body;
    if (!supplier) throw Error("Chọn nhà cung cấp");
    if (!(await Supplier.exists({ _id: supplier }))) throw Error("Nhà cung cấp không tồn tại");
    if (!Array.isArray(items) || !items.length) throw Error("Phiếu chưa có sản phẩm");
    let total = 0;
    for (const i of items) {
      if (!Number.isInteger(+i.qty) || !(+i.qty > 0) || !(+i.cost >= 0)) throw Error("Số lượng (số nguyên dương) hoặc giá nhập không hợp lệ");
      if (!(await Product.exists({ _id: i.product }))) throw Error("Sản phẩm trong phiếu không tồn tại");
      i.qty = +i.qty; i.cost = +i.cost; total += i.qty * i.cost;
    }
    const pd = Math.min(Math.max(+paid || 0, 0), total);
    const po = await Purchase.create({ supplier, items, total, paid: pd, createdBy: q.user._id });
    for (const i of items) await Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty }, cost: i.cost });
    await Supplier.updateOne({ _id: supplier }, { $inc: { debt: total - pd } });
    s.json(po);
  } catch (e) { s.status(400).json({ message: e.message }); }
});
r.get("/:id", role("admin", "warehouse", "accountant"), async (q, s) => {
  const o = await Purchase.findById(q.params.id).populate("supplier").populate("items.product").catch(() => null);
  o ? s.json(o) : s.status(404).json({ message: "Không tìm thấy phiếu nhập" });
});
module.exports = r;
