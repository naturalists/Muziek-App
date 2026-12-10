const fs = require("fs");
const Database = require("better-sqlite3");
const { hashPassword } = require("../utils/Auth");

class DatabaseService {
    constructor() {
        this.dbFile = process.env.DATABASE_FILE;
        this.db = null;
    }

    start() {
        const dbExists = fs.existsSync(this.dbFile);

        try {
            this.db = new Database(this.dbFile);

            console.log(dbExists ? "Database opened." : "Database created.");

            this.db.exec(`
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT NOT NULL UNIQUE,
                    email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);
        } catch (err) {
            console.error("Failed to open database:", err);
            throw err;
        }
    }
	
    createAccount(email, username, password) {
		try {
			const stmt = this.db.prepare(`INSERT INTO users(email, username, password_hash) VALUES (?, ?, ?)`);
			const result = stmt.run(email, username, hashPassword(password));
			return {success: true, id: result.lastInsertRowid };
		} catch (err) {
			if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
				return {success: false, message: "Email is already registered" };
			}
			return {success: false, message: "Failed to create account"};
		}
	}
	
	validateLogin(email, password) {
		try {
			const account = this.db.prepare(`SELECT * FROM users WHERE email = ?`).get(email);
			if(!account)
				return {success: false, message: "Invalid Email / Password"}
			if(hashPassword(password) != account.password_hash)
				return {success: false, message: "Invalid Email / Password"}
			return {success: true, account: account}
		} catch(err) {
			console.error(err)
			return {success: false, message: "Something went wrong!"}
		}
	}
	
	getAccount(id) {
		const account = this.db.prepare(`SELECT * FROM users WHERE id = ?`).get(id);
		if(!account)
			return {success: false, message: "Account doesn't exist"}
		delete account.password_hash;
		return account 
	}

	getAccountFromUser(username) {
		const account = this.db.prepare(`SELECT * FROM users WHERE username = ?`).get(username);
		if(!account)
			return {success: false, message: "Account doesn't exist"}
		delete account.password_hash;
		return account
	}
}

module.exports = new DatabaseService();