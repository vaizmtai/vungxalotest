// Logic đặt hàng dùng chung cho POS (tại quầy) và đơn online
const Invoice = require("../models/Invoice"), Product = require("../models/Product"), Customer = require("../models/Customer");
exports.createOrder = async ({ items, customer, user, source = "pos", ship, payMethod, paid = 0, by }) => {
  const done = [];
  try {
    if (!Array.isArray(items) || !items.length) throw Error("Chưa có sản phẩm nào");
    let sub = 0; const lines = [];
    for (const i of items) {
      const n = Math.floor(+i.qty); if (!(n > 0)) throw Error("Số lượng không hợp lệ");
      const p = await Product.findOneAndUpdate({ _id: i.product, stock: { $gte: n } }, { $inc: { stock: -n, sold: n } });
      if (!p) { const x = await Product.findById(i.product).catch(() => null); throw Error("Không đủ tồn kho: " + (x ? x.title : "sản phẩm")); }
      done.push([p._id, n]); sub += p.price * n;
      lines.push({ product: p._id, title: p.title, qty: n, price: p.price });
    }
    const online = source == "online", fee = online && sub < 150000 ? 20000 : 0;
    const pd = online ? 0 : Math.min(Math.max(+paid || 0, 0), sub);
    if (!online && sub - pd > 0 && !customer) throw Error("Còn nợ thì phải chọn khách hàng");
    const inv = await Invoice.create({
      customer: customer || undefined, user, items: lines, subtotal: sub, shipFee: fee, total: sub + fee, paid: pd, debt: sub + fee - pd,
      source, status: online ? "pending" : "completed", ship, payMethod: online ? payMethod : undefined, createdBy: by
    });
    if (!online && sub - pd > 0) await Customer.updateOne({ _id: customer }, { $inc: { debt: sub - pd } });
    return inv;
  } catch (e) {
    for (const [id, n] of done) await Product.updateOne({ _id: id }, { $inc: { stock: n, sold: -n } });
    throw e;
  }
};
exports.cancelOrder = async id => {
  const v = await Invoice.findOneAndUpdate({ _id: id, status: { $ne: "cancelled" } }, { status: "cancelled" });
  if (!v) throw Error("Đơn không thể hủy");
  for (const i of v.items) await Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty, sold: -i.qty } });
  if (v.source == "pos" && v.debt > 0 && v.customer) await Customer.updateOne({ _id: v.customer }, { $inc: { debt: -v.debt } });
};
