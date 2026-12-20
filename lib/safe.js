// Bắt mọi lỗi bất đồng bộ trong route Express 4 -> trả JSON lỗi thay vì làm sập server
const Layer = require("express/lib/router/layer");
Layer.prototype.handle_request = function (req, res, next) {
  const fn = this.handle;
  if (fn.length > 3) return next();
  try { const r = fn(req, res, next); if (r && typeof r.catch === "function") r.catch(next); } catch (e) { next(e); }
};
process.on("unhandledRejection", e => console.error("Lỗi chưa xử lý:", e && e.message));
process.on("uncaughtException", e => console.error("Lỗi nghiêm trọng:", e && e.message));
