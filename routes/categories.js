module.exports = require("./crud")(require("../models/Category"), { read: ["admin", "staff", "accountant", "warehouse", "customer"], write: ["admin", "warehouse"], search: ["name"] });
