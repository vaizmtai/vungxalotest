const m = require("mongoose"), R = m.Schema.Types.ObjectId;
module.exports = m.model("Invoice", new m.Schema({
  code: { type: String, default: () => "HD" + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 90 + 10) },
  customer: { type: R, ref: "Customer" }, user: { type: R, ref: "User" },
  source: { type: String, enum: ["pos", "online"], default: "pos" },
  items: [{ product: { type: R, ref: "Product" }, title: String, qty: Number, price: Number }],
  subtotal: Number, shipFee: { type: Number, default: 0 }, total: Number,
  paid: { type: Number, default: 0 }, debt: { type: Number, default: 0 },
  payMethod: { type: String, enum: ["cash", "cod", "bank"], default: "cash" },
  ship: { name: String, phone: String, address: String, note: String },
  status: { type: String, enum: ["pending", "confirmed", "shipping", "completed", "cancelled"], default: "completed" },
  createdBy: { type: R, ref: "User" }
}, { timestamps: true }));
