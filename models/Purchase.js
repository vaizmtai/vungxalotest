const m = require("mongoose"), R = m.Schema.Types.ObjectId;
module.exports = m.model("Purchase", new m.Schema({
  code: { type: String, default: () => "PN" + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 90 + 10) },
  supplier: { type: R, ref: "Supplier", required: true },
  items: [{ product: { type: R, ref: "Product", required: true }, qty: { type: Number, min: 1 }, cost: { type: Number, min: 0 } }],
  total: Number, paid: { type: Number, default: 0 }, createdBy: { type: R, ref: "User" }
}, { timestamps: true }));
