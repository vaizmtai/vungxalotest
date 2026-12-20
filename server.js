require("dotenv").config();
require("./lib/safe");
const path = require("path"), express = require("express"), cors = require("cors"), mongoose = require("mongoose");
const app = express();
app.use(cors()); app.use(express.json());
app.get("/", (q, s) => s.redirect("/trangchu.html"));
app.use(express.static(path.join(__dirname, "public")));
app.use("/api/auth", require("./routes/auth"));
for (const n of ["users", "customers", "suppliers", "categories", "products", "purchases", "invoices", "shop", "vouchers", "stock", "reports"])
  app.use("/api/" + n, require("./routes/" + n));
app.use("/api", (q, s) => s.status(404).json({ message: "Không tìm thấy API" }));
app.use((e, q, s, n) => {
  console.error(e.message);
  const bad = ["CastError", "ValidationError"].includes(e.name) || e.type == "entity.parse.failed";
  s.status(bad ? 400 : 500).json({ message: bad ? "Dữ liệu không hợp lệ" : "Lỗi máy chủ, vui lòng thử lại" });
});
mongoose.connect(process.env.MONGO_URI).then(() => {
  app.listen(process.env.PORT || 3000, () => console.log("Chạy tại http://localhost:" + (process.env.PORT || 3000)));
}).catch(e => console.error("Lỗi MongoDB:", e.message));
