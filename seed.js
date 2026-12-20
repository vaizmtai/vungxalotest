require("dotenv").config();
const m = require("mongoose"), User = require("./models/User"), Category = require("./models/Category"), Product = require("./models/Product");
const C = ["Kỹ năng sống", "Văn học", "Thiếu nhi", "Kinh tế", "Khoa học", "Ngoại ngữ"];
// [tên, tác giả, thể loại, giá, đã bán, tồn]
const B = [
  ["Đắc Nhân Tâm", "Dale Carnegie", 0, 85000, 120, 50], ["Tuổi Trẻ Đáng Giá Bao Nhiêu", "Rosie Nguyễn", 0, 90000, 95, 40],
  ["Atomic Habits", "James Clear", 0, 139000, 80, 35], ["Dám Bị Ghét", "Kishimi Ichiro", 0, 89000, 40, 3],
  ["Nhà Giả Kim", "Paulo Coelho", 1, 79000, 110, 30], ["Mắt Biếc", "Nguyễn Nhật Ánh", 1, 95000, 70, 45],
  ["Cho Tôi Xin Một Vé Đi Tuổi Thơ", "Nguyễn Nhật Ánh", 1, 80000, 55, 28], ["Totto-chan Bên Cửa Sổ", "Kuroyanagi Tetsuko", 1, 85000, 30, 20],
  ["Rừng Na Uy", "Haruki Murakami", 1, 120000, 25, 15], ["Dế Mèn Phiêu Lưu Ký", "Tô Hoài", 2, 65000, 60, 25],
  ["Hoàng Tử Bé", "Antoine de Saint-Exupéry", 2, 55000, 75, 40], ["Doraemon Tập 1", "Fujiko F. Fujio", 2, 22000, 150, 100],
  ["Harry Potter và Hòn Đá Phù Thủy", "J.K. Rowling", 2, 125000, 90, 0], ["Những Tấm Lòng Cao Cả", "Edmondo De Amicis", 2, 60000, 15, 22],
  ["Cha Giàu Cha Nghèo", "Robert Kiyosaki", 3, 110000, 100, 33], ["Nghĩ Giàu Làm Giàu", "Napoleon Hill", 3, 98000, 65, 27],
  ["Từ Tốt Đến Vĩ Đại", "Jim Collins", 3, 135000, 35, 18], ["Khởi Nghiệp Tinh Gọn", "Eric Ries", 3, 119000, 22, 14],
  ["Marketing Căn Bản", "Philip Kotler", 3, 150000, 18, 12], ["Lược Sử Loài Người", "Yuval Noah Harari", 4, 189000, 85, 30],
  ["Lược Sử Thời Gian", "Stephen Hawking", 4, 130000, 28, 16], ["Giáo Trình Hán Ngữ 1", "Dương Ký Châu", 5, 99000, 45, 38],
  ["Từ Vựng IELTS Căn Bản", "Nhiều tác giả", 5, 115000, 38, 26], ["Tiếng Anh Giao Tiếp Cho Người Mới", "Nhiều tác giả", 5, 89000, 33, 31]];
(async () => {
  await m.connect(process.env.MONGO_URI);
  const acc = [["Quản trị viên", "admin@vxl.vn", "admin"], ["Nhân viên bán hàng", "nhanvien@vxl.vn", "staff"], ["Kế toán", "ketoan@vxl.vn", "accountant"], ["Nhân viên kho", "kho@vxl.vn", "warehouse"], ["Khách hàng mẫu", "khach@vxl.vn", "customer"]];
  for (const [name, email, role] of acc) if (!(await User.findOne({ email }))) await User.create({ name, email, role, password: "123456" });
  const cat = [];
  for (const n of C) cat.push(await Category.findOneAndUpdate({ name: n }, { name: n }, { upsert: true, new: true }));
  let i = 1;
  for (const [title, author, c, price, sold, stock] of B)
    await Product.updateOne({ code: "B" + String(i++).padStart(3, "0") }, { $setOnInsert: { title, author, category: cat[c]._id, price, cost: Math.round(price * 0.7), sold, stock, description: `"${title}" của ${author} – tựa sách thuộc thể loại ${C[c]} được nhiều bạn đọc yêu thích. Sách chính hãng, bìa đẹp, giao nhanh toàn quốc.` } }, { upsert: true });
  console.log("Đã tạo dữ liệu mẫu (24 sách). Mật khẩu tất cả tài khoản: 123456"); process.exit();
})();
