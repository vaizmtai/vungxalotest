// Tiện ích đặt lại mật khẩu: token ngẫu nhiên (chỉ lưu bản băm), giới hạn số lần thử
const crypto = require("crypto");
exports.TTL = 15 * 60 * 1000;
exports.hash = t => crypto.createHash("sha256").update(String(t)).digest("hex");
exports.newToken = () => { const token = crypto.randomBytes(32).toString("hex"); return { token, hash: exports.hash(token) }; };
const hits = new Map();
const recent = (k, win) => (hits.get(k) || []).filter(t => Date.now() - t < win);
exports.tooMany = (k, max, win) => recent(k, win).length >= max;
exports.hit = (k, win) => { if (hits.size > 5000) hits.clear(); const a = recent(k, win); a.push(Date.now()); hits.set(k, a); };
exports.clear = k => hits.delete(k);
