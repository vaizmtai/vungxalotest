module.exports = require("./crud")(require("../models/Customer"), { read: ["admin", "staff", "accountant"], write: ["admin", "staff"], search: ["name", "phone", "email"] });
