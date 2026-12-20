const jwt = require("jsonwebtoken"), User = require("../models/User");
exports.auth = async (q, s, n) => {
  try {
    const t = (q.headers.authorization || "").replace("Bearer ", "");
    const pl = jwt.verify(t, process.env.JWT_SECRET), u = await User.findById(pl.id);
    if (!u || !u.active) throw 0;
    if (u.passwordChangedAt && pl.iat < Math.floor(u.passwordChangedAt.getTime() / 1000)) throw 0;
    q.user = u; n();
  } catch { s.status(401).json({ message: "Chưa đăng nhập" }); }
};
exports.role = (...r) => (q, s, n) => r.includes(q.user.role) ? n() : s.status(403).json({ message: "Bạn không có quyền thực hiện" });
