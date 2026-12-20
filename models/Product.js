const m = require("mongoose");
module.exports = m.model("Product", new m.Schema({
  code: { type: String, required: [true, "Thiếu mã sách"], unique: true, trim: true },
  title: { type: String, required: [true, "Thiếu tên sách"], trim: true },
  author: String, image: String, description: String,
  category: { type: m.Schema.Types.ObjectId, ref: "Category", required: [true, "Chọn thể loại"] },
  price: { type: Number, required: [true, "Thiếu giá bán"], min: [0, "Giá không âm"] },
  cost: { type: Number, default: 0, min: 0 },
  stock: { type: Number, default: 0, min: [0, "Tồn kho không âm"] },
  sold: { type: Number, default: 0 }
}, { timestamps: true }));
