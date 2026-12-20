const m = require("mongoose"), R = m.Schema.Types.ObjectId;
module.exports = m.model("CashVoucher", new m.Schema({
  code: String,
  type: { type: String, enum: ["thu", "chi"], required: [true, "Thiếu loại phiếu"] },
  amount: { type: Number, required: [true, "Thiếu số tiền"], min: [1, "Số tiền phải lớn hơn 0"] },
  partyType: { type: String, enum: ["customer", "supplier", "other"], default: "other" },
  party: R, partyName: String,
  reason: { type: String, required: [true, "Vui lòng nhập lý do"], trim: true, maxlength: 200 },
  method: { type: String, enum: ["cash", "bank"], default: "cash" },
  status: { type: String, enum: ["active", "void"], default: "active" },
  createdBy: { type: R, ref: "User" }
}, { timestamps: true }));
