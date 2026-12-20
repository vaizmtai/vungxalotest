const m = require("mongoose");
module.exports = m.model("Supplier", new m.Schema({
  name: { type: String, required: [true, "Thiếu tên nhà cung cấp"], trim: true },
  phone: { type: String, match: [/^0\d{9}$/, "Số điện thoại phải gồm 10 số, bắt đầu bằng 0"] },
  email: { type: String, lowercase: true, match: [/^\S+@\S+\.\S+$/, "Email không hợp lệ"] },
  address: String,
  debt: { type: Number, default: 0 }
}, { timestamps: true }));
