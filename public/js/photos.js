// ẢNH CHỤP THẬT (nhiếp ảnh gia thật, giấy phép dùng tự do: Pexels License / Unsplash License).
// Thứ tự ưu tiên cho mỗi chỗ đặt ảnh:  1) ảnh bạn tự đặt: img/<tên>.jpg   2) ảnh thật trên mạng (bên dưới)   3) ảnh minh họa dự phòng: img/minhhoa/<tên>.jpg
// Muốn đổi ảnh: sửa số ID ở đây, hoặc đặt file img/banner1.jpg ... (không cần sửa code). "pos" là vị trí cắt ảnh (ví dụ "center 30%" = lấy phần trên hơn).
const PX = (id, w, h) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=${w}&h=${h}`;
const UN = (id, w, h) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80&w=${w}&h=${h}`;
const PHOTOS = {
  banner1: { url: PX(4855349, 1600, 770), pos: "center 35%", credit: "cottonbro studio / Pexels" },
  banner2: { url: PX(4861300, 1600, 770), pos: "center 35%", credit: "cottonbro studio / Pexels" },
  banner3: { url: UN("1732392334727-e78570f1d1bc", 1600, 770), pos: "center", credit: "Jana Belonina / Unsplash" },
  promo1: { url: PX(4855420, 1000, 480), pos: "center 30%", credit: "cottonbro studio / Pexels" },
  promo2: { url: UN("1763771234596-8f5b07a2ca8b", 1000, 480), pos: "center", credit: "Austin / Unsplash" },
  login: { url: PX(4855359, 900, 1400), pos: "center", credit: "cottonbro studio / Pexels" }
};
function usePhoto(img, slot) {
  const p = PHOTOS[slot], chain = ["img/" + slot + ".jpg", p && p.url, "img/minhhoa/" + slot + ".jpg"].filter(Boolean);
  if (p && p.pos) img.style.objectPosition = p.pos;
  let i = 0; img.onerror = () => { if (++i < chain.length) img.src = chain[i]; else img.remove(); };
  img.src = chain[0];
}
function photoInit() { document.querySelectorAll("img[data-photo]").forEach(i => { if (!i.dataset.done) { i.dataset.done = 1; usePhoto(i, i.dataset.photo); } }); }
document.addEventListener("DOMContentLoaded", photoInit);
