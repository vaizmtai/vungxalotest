// Tự tải ảnh bìa sách (từ Google Books) vào public/img/<MÃ SÁCH>.jpg. Cần Node 18+ và kết nối mạng.
// Chạy: npm run covers   -- sách đã có file ảnh sẽ được bỏ qua. Hãy kiểm tra lại từng bìa sau khi tải.
require("dotenv").config();
const fs = require("fs"), path = require("path"), m = require("mongoose"), Product = require("../models/Product");
const dir = path.join(__dirname, "../public/img"), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await m.connect(process.env.MONGO_URI); fs.mkdirSync(dir, { recursive: true });
  for (const p of await Product.find()) {
    const file = path.join(dir, p.code + ".jpg");
    if (fs.existsSync(file)) { console.log("Bỏ qua (đã có ảnh):", p.code); continue; }
    try {
      const q = `intitle:"${p.title}"` + (p.author && p.author !== "Nhiều tác giả" ? ` inauthor:"${p.author}"` : "");
      const r = await (await fetch("https://www.googleapis.com/books/v1/volumes?maxResults=5&q=" + encodeURIComponent(q))).json();
      const it = (r.items || []).find(x => x.volumeInfo && x.volumeInfo.imageLinks && x.volumeInfo.imageLinks.thumbnail);
      if (!it) { console.log("Không tìm thấy bìa:", p.code, p.title); await sleep(500); continue; }
      const img = await fetch(it.volumeInfo.imageLinks.thumbnail.replace("http:", "https:").replace("zoom=1", "zoom=2"));
      if (!img.ok) throw Error("HTTP " + img.status);
      const buf = Buffer.from(await img.arrayBuffer()); if (buf.length < 3000) throw Error("ảnh quá nhỏ");
      fs.writeFileSync(file, buf); console.log("Đã tải:", p.code, "-", p.title);
    } catch (e) { console.log("Lỗi", p.code, e.message); }
    await sleep(700);
  }
  console.log("Xong. Hãy mở web kiểm tra từng bìa, xóa hoặc thay file nếu sai."); process.exit();
})();
