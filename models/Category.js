const m = require("mongoose");
module.exports = m.model("Category", new m.Schema({
  name: { type: String, required: [true, "Thiếu tên loại"], unique: true, trim: true }, description: String
}, { timestamps: true }));
