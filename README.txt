VUNG XA LO BOOKSTORE - Node.js + Express + MongoDB

Chay (can Node.js 18+ va MongoDB dang chay, hoac sua MONGO_URI trong .env sang MongoDB Atlas):
  npm install
  npm run seed     (tao tai khoan va 24 sach mau - chay mot lan)
  npm start        -> http://localhost:3000

Tai khoan mau (mat khau 123456): admin@vxl.vn, nhanvien@vxl.vn, ketoan@vxl.vn, kho@vxl.vn, khach@vxl.vn
Anh: bo vao public/img (xem public/img/HUONG-DAN.txt). Tai bia sach tu dong: npm run covers
Doi dia chi ban do chan trang: bien MAP_Q dau file public/js/shop.js

QUEN MAT KHAU
  - Trang dang nhap -> "Quen mat khau?" -> nhap email -> he thong gui lien ket dat lai mat khau (hieu luc 15 phut, dung mot lan).
  - Can chay lai "npm install" (them thu vien nodemailer).
  - Gui email that: dien SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM trong .env
    (Gmail: SMTP_HOST=smtp.gmail.com, SMTP_PORT=587, SMTP_USER=email cua ban, SMTP_PASS=Mat khau ung dung 16 ky tu).
  - Chua dien SMTP: lien ket duoc IN RA cua so terminal dang chay "npm start" - mo lien ket do de dat mat khau moi.
  - Demo khong co email: dat DEV_SHOW_RESET_LINK=true (lien ket hien ngay tren man hinh). KHONG bat khi chay that.
  - Khi dua len may chu that: doi APP_URL sang ten mien that. Tai khoan mau (admin@vxl.vn...) la email gia; muon thu gui email that,
    doi email cua tai khoan trong trang "Nhan vien & Phan quyen" sang email that cua ban.
  - Ngoai ra: dang nhap sai 10 lan se bi khoa 15 phut; doi mat khau xong cac phien dang nhap cu bi dang xuat.
