// Gửi email đặt lại mật khẩu. Chưa cấu hình SMTP thì in liên kết ra cửa sổ terminal của server.
let nm; try { nm = require("nodemailer"); } catch { }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
exports.sendReset = async (to, name, link) => {
  if (!nm || !process.env.SMTP_HOST) {
    console.log("\n[ĐẶT LẠI MẬT KHẨU] Chưa cấu hình SMTP. Liên kết cho " + to + " (hiệu lực 15 phút):\n" + link + "\n");
    return "console";
  }
  const port = +(process.env.SMTP_PORT || 587);
  const t = nm.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined });
  await t.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject: "Đặt lại mật khẩu - Vùng Xa Lộ BookStore",
    text: `Xin chào ${name},\n\nBạn vừa yêu cầu đặt lại mật khẩu. Mở liên kết sau (hiệu lực 15 phút, dùng một lần):\n${link}\n\nNếu không phải bạn yêu cầu, hãy bỏ qua email này.`,
    html: `<p>Xin chào <b>${esc(name)}</b>,</p><p>Bạn vừa yêu cầu đặt lại mật khẩu. Nhấn nút bên dưới (hiệu lực 15 phút, dùng một lần):</p><p><a href="${link}" style="background:#f97316;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold">Đặt lại mật khẩu</a></p><p>Hoặc mở liên kết: <br>${link}</p><p style="color:#64748b">Nếu không phải bạn yêu cầu, hãy bỏ qua email này; mật khẩu của bạn không thay đổi.</p>`
  });
  return "mail";
};
