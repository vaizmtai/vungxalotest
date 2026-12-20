const m = require("mongoose"), b = require("bcryptjs");
const s = new m.Schema({
  name: { type: String, required: [true, "Thiếu họ tên"], trim: true },
  email: { type: String, required: [true, "Thiếu email"], unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, "Email không hợp lệ"] },
  password: { type: String, required: [true, "Thiếu mật khẩu"], minlength: [6, "Mật khẩu tối thiểu 6 ký tự"] },
  role: { type: String, enum: ["admin", "staff", "accountant", "warehouse", "customer"], default: "customer" },
  phone: String, active: { type: Boolean, default: true },
  resetTokenHash: String, resetExpires: Date, passwordChangedAt: Date
}, { timestamps: true });
s.pre("save", async function () { if (this.isModified("password")) this.password = await b.hash(this.password, 10); });
s.methods.check = function (p) { return b.compare(p, this.password); };
s.set("toJSON", { transform: (d, o) => { delete o.password; delete o.resetTokenHash; delete o.resetExpires; return o; } });
module.exports = m.model("User", s);
