module.exports = require("./crud")(require("../models/User"), { read: ["admin"], write: ["admin"], search: ["name", "email"] });
