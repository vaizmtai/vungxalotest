module.exports = require("./crud")(require("../models/Supplier"), { read: ["admin", "warehouse", "accountant"], write: ["admin", "warehouse"], search: ["name", "phone", "email"] });
