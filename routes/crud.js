// Nhà máy tạo router CRUD + tìm kiếm + phân quyền
const express = require("express"), { auth, role } = require("../middleware/auth");
module.exports = (Model, o) => {
  const r = express.Router(); r.use(auth);
  const err = (s, e) => s.status(400).json({ message: e.code === 11000 ? "Dữ liệu bị trùng (mã/email/tên đã tồn tại)" : e.message });
  r.get("/", role(...o.read), async (q, s) => {
    const f = q.query.q && o.search ? { $or: o.search.map(k => ({ [k]: new RegExp(q.query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") })) } : {};
    let c = Model.find(f).sort("-createdAt"); if (o.populate) c = c.populate(o.populate);
    if (o.strip && o.strip[q.user.role]) c = c.select(o.strip[q.user.role]);
    s.json(await c);
  });
  r.post("/", role(...o.write), async (q, s) => { try { s.json(await Model.create(q.body)); } catch (e) { err(s, e); } });
  r.put("/:id", role(...o.write), async (q, s) => {
    try {
      const d = await Model.findById(q.params.id); if (!d) return s.status(404).json({ message: "Không tìm thấy" });
      if (!q.body.password) delete q.body.password; delete q.body.debt;
      d.set(q.body); await d.save(); s.json(d);
    } catch (e) { err(s, e); }
  });
  r.delete("/:id", role(...o.write), async (q, s) => {
    try {
      if (String(q.params.id) === String(q.user._id)) throw Error("Không thể xóa chính mình");
      await Model.findByIdAndDelete(q.params.id); s.json({ ok: 1 });
    } catch (e) { err(s, e); }
  });
  return r;
};
