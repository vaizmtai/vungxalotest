const m = require("mongoose"), R = m.Schema.Types.ObjectId;
module.exports = m.model("StockIssue", new m.Schema({
  code: String,
  reason: { type: String, enum: ["damaged", "lost", "internal", "other"], required: [true, "Chọn lý do xuất kho"] },
  note: String,
  items: [{ product: { type: R, ref: "Product" }, title: String, qty: { type: Number, min: 1 }, cost: Number }],
  createdBy: { type: R, ref: "User" }
}, { timestamps: true }));
