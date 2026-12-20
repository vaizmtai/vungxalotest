const r = require("express").Router(), jwt = require("jsonwebtoken"), User = require("../models/User"), Customer = require("../models/Customer");
const { newToken, hash, tooMany, hit, clear, TTL } = require("../lib/reset"), { sendReset } = require("../lib/mail");
const W = 15 * 60 * 1000;
const out = u => ({ token: jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: "7d" }), user: { name: u.name, email: u.email, role: u.role } });
r.post("/login", async (q, s) => {
  const email = String(q.body.email || "").toLowerCase().trim(), k = "login:" + q.ip + ":" + email;
  if (tooMany(k, 10, W)) return s.status(429).json({ message: "Bạn đăng nhập sai quá nhiều lần, vui lòng thử lại sau 15 phút" });
  const u = await User.findOne({ email });
  if (!u || !(await u.check(q.body.password || ""))) { hit(k, W); return s.status(400).json({ message: "Sai email hoặc mật khẩu" }); }
  if (!u.active) return s.status(403).json({ message: "Tài khoản đã bị khóa" });
  clear(k); s.json(out(u));
});
// Khách hàng tự đăng ký: luôn là role customer
r.post("/register", async (q, s) => {
  try {
    const { name, email, password, phone } = q.body;
    const u = await User.create({ name, email, password, phone, role: "customer" });
    await Customer.create({ name, email, phone }).catch(() => { });
    s.json(out(u));
  } catch (e) { s.status(400).json({ message: e.code === 11000 ? "Email đã được đăng ký" : e.message }); }
});
// Quên mật khẩu: luôn trả cùng một thông báo (không để lộ email nào đã đăng ký), giới hạn số lần yêu cầu
r.post("/forgot", async (q, s) => {
  const email = String(q.body.email || "").toLowerCase().trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return s.status(400).json({ message: "Email không hợp lệ" });
  const k1 = "fg:ip:" + q.ip, k2 = "fg:" + email;
  if (tooMany(k1, 10, W) || tooMany(k2, 3, W)) return s.status(429).json({ message: "Bạn yêu cầu quá nhiều lần, vui lòng thử lại sau ít phút" });
  hit(k1, W); hit(k2, W);
  const res = { message: "Nếu email đã được đăng ký, liên kết đặt lại mật khẩu đã được gửi. Liên kết có hiệu lực 15 phút." };
  const u = await User.findOne({ email });
  if (u && u.active) {
    const t = newToken();
    await User.updateOne({ _id: u._id }, { resetTokenHash: t.hash, resetExpires: new Date(Date.now() + TTL) });
    const base = (process.env.APP_URL || "http://localhost:" + (process.env.PORT || 3000)).replace(/\/$/, "");
    const link = base + "/datlaimatkhau.html?token=" + t.token;
    sendReset(u.email, u.name, link).catch(e => console.error("Không gửi được email:", e.message));
    if (process.env.DEV_SHOW_RESET_LINK === "true" && process.env.NODE_ENV !== "production") res.devLink = link;
  }
  s.json(res);
});
// Đặt lại mật khẩu bằng token: dùng một lần, hết hạn sau 15 phút; các phiên đăng nhập cũ bị vô hiệu
r.post("/reset", async (q, s) => {
  const { token, password } = q.body, bad = { message: "Liên kết không hợp lệ hoặc đã hết hạn" };
  if (tooMany("rs:" + q.ip, 10, W)) return s.status(429).json({ message: "Bạn thử quá nhiều lần, vui lòng thử lại sau ít phút" });
  hit("rs:" + q.ip, W);
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return s.status(400).json(bad);
  if (typeof password !== "string" || password.length < 6 || password.length > 100) return s.status(400).json({ message: "Mật khẩu phải từ 6 đến 100 ký tự" });
  const u = await User.findOne({ resetTokenHash: hash(token), resetExpires: { $gt: new Date() } });
  if (!u) return s.status(400).json(bad);
  u.password = password; u.resetTokenHash = undefined; u.resetExpires = undefined; u.passwordChangedAt = new Date();
  await u.save();
  s.json({ message: "Đã đặt lại mật khẩu. Bạn có thể đăng nhập bằng mật khẩu mới." });
});
module.exports = r;
