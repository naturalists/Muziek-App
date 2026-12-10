require("dotenv").config(); // .env

const app = require("express")();
const database = require("./database/DatabaseServices");
const axios = require("axios");
const session = require("express-session");
const Database = require("better-sqlite3");
const cors = require("cors");

const SqliteStore = require("better-sqlite3-session-store")(session);

const sessionDb = new Database(process.env.SESSION_DB);

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}));

app.use(session({
	store: new SqliteStore({
		client: sessionDb,
		expired: {
			clear: true,
			intervalMs: 900000
		}
	}),
	secret: process.env.SESSION_SECRET,
	resave: false,
	saveUninitialized: false,
	cookie: {
		httpOnly: true,
		secure: false, // due to site being http if its https set it to true
		maxAge: 365 * 24 * 60 * 60 * 1000
	}
}));

app.use(require('express').json());

app.get("/api/user", async (req, res) => {
	if(!req.session.userId)
		return res.status(401).json({ success: false, message: "User isn't logged in" })
	let account = await database.getAccount(req.session.userId)
	if(account.success == false)
		return res.status(400).send(account)
	res.json(await database.getAccount(req.session.userId))
})

app.post("/api/register", async (req, res) => {
	const { email, username, password, first_name, last_name } = req.body;
	if (!email || !username || !password || !first_name || !last_name)
		return res.status(400).json({ success: false, message: "Invalid form" });
	let request = await database.createAccount(email, username, password, first_name, last_name)
	if(!request.success)
		return res.status(400).send(request);
	req.session.userId = request.id
	res.status(201).json({success: true, message: "Account created"})
});

app.post("/api/login", async (req, res) => {
	const { email, password } = req.body;
	if (!email || !password)
		return res.status(400).json({ success: false, message: "Invalid form" });
	let request = await database.validateLogin(email, password)
	if(!request.success)
		return res.status(401).send(request);
	req.session.userId = request.account.id
	res.status(201).json({success: true, message: "Logged in"})
});

app.post("/api/logout", (req, res) => {
	req.session.destroy((err) => {
		if (err)
			return res.status(500).json({ success: false, message: "Logout failed" });
		res.clearCookie("connect.sid");
		res.json({ success: true, message: "Logged out" });
	});
})

database.start().then(() => app.listen(8000, () => {}));
