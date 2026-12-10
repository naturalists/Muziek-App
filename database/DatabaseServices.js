const mysql = require("mysql2/promise");
const { hashPassword } = require("../utils/Auth");

class DatabaseService {
    constructor() {
        this.db = null;
    }

	async start() {
    	try {
        	this.db = mysql.createPool({
            	host: process.env.DB_HOST,
            	port: Number(process.env.DB_PORT),
            	user: process.env.DB_USER,
            	password: process.env.DB_PASSWORD,
            	database: process.env.DB_NAME,
            	connectionLimit: 10
        	});
        	await this.db.query("SELECT 1");
        	console.log("Database connected.");
    	} catch (err) {
        	console.error("Failed to open database:", err);
        	throw err;
    	}
	}

    async createAccount(email, username, password) {
        try {
            const [result] = await this.db.execute(
                "INSERT INTO users (email, username, password_hash) VALUES (?, ?, ?)",
                [email, username, hashPassword(password)]
            );
            return { success: true, id: result.insertId };
        } catch (err) {
            if (err.code === "ER_DUP_ENTRY") {
                return { success: false, message: "Email is already registered" };
            }
            return { success: false, message: "Failed to create account" };
        }
    }

    async validateLogin(email, password) {
        try {
            const [rows] = await this.db.execute("SELECT * FROM users WHERE email = ?", [email]);
            const account = rows[0];
            if (!account)
                return { success: false, message: "Invalid Email / Password" };
            if (hashPassword(password) != account.password_hash)
                return { success: false, message: "Invalid Email / Password" };
            return { success: true, account };
        } catch (err) {
            console.error(err);
            return { success: false, message: "Something went wrong!" };
        }
    }

    async getAccount(id) {
        const [rows] = await this.db.execute("SELECT * FROM users WHERE id = ?", [id]);
        const account = rows[0];
        if (!account)
            return { success: false, message: "Account doesn't exist" };
        delete account.password_hash;
        return account;
    }

    async getAccountFromUser(username) {
        const [rows] = await this.db.execute("SELECT * FROM users WHERE username = ?", [username]);
        const account = rows[0];
        if (!account)
            return { success: false, message: "Account doesn't exist" };
        delete account.password_hash;
        return account;
    }
}

module.exports = new DatabaseService();
