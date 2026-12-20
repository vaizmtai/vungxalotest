const m = require("mongoose"), R = m.Schema.Types.ObjectId;
module.exports = m.model("StockCheck", new m.Schema({
  code: String, note: String,
  status: { type: String, enum: ["draft", "applied"], default: "draft" },
  items: [{ product: { type: R, ref: "Product" }, title: String, system: Number, actual: { type: Number, min: 0 }, reason: String }],
  createdBy: { type: R, ref: "User" }, appliedBy: { type: R, ref: "User" }, appliedAt: Date
}, { timestamps: true }));
