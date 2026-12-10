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

    async addSong(title, artist, album = null, duration = null, audioUrl = null, coverUrl = null) {
        try {
            const [result] = await this.db.execute(
                "INSERT INTO songs (title, artist, album, duration, audio_url, cover_url) VALUES (?, ?, ?, ?, ?, ?)",
                [title, artist, album, duration, audioUrl, coverUrl]
            );
            return { success: true, id: result.insertId };
        } catch (err) {
            console.error(err);
            return { success: false, message: "Failed to add song" };
        }
    }

    async getSongs() {
        try {
            const [songs] = await this.db.execute("SELECT * FROM songs ORDER BY title");
            return { success: true, songs };
        } catch (err) {
            console.error(err);
            return { success: false, message: "Something went wrong!" };
        }
    }

    async getSong(id) {
        try {
            const [rows] = await this.db.execute("SELECT * FROM songs WHERE id = ?", [id]);
            if (!rows[0])
                return { success: false, message: "Song doesn't exist" };
            return { success: true, song: rows[0] };
        } catch (err) {
            console.error(err);
            return { success: false, message: "Something went wrong!" };
        }
    }

    async createPlaylist(userId, name, description = null) {
        try {
            const [result] = await this.db.execute(
                "INSERT INTO playlists (user_id, name, description) VALUES (?, ?, ?)",
                [userId, name, description]
            );
            return { success: true, id: result.insertId };
        } catch (err) {
            console.error(err);
            return { success: false, message: "Failed to create playlist" };
        }
    }

    async getUserPlaylists(userId) {
        try {
            const [playlists] = await this.db.execute(
                "SELECT * FROM playlists WHERE user_id = ? ORDER BY created_at DESC",
                [userId]
            );
            return { success: true, playlists };
        } catch (err) {
            console.error(err);
            return { success: false, message: "Something went wrong!" };
        }
    }

    async getPlaylistSongs(userId, playlistId) {
        try {
            const [playlists] = await this.db.execute(
                "SELECT * FROM playlists WHERE id = ? AND user_id = ?",
                [playlistId, userId]
            );
            if (!playlists[0])
                return { success: false, message: "Playlist doesn't exist" };
            const [songs] = await this.db.execute(
                "SELECT s.*, ps.added_at FROM playlist_songs ps JOIN songs s ON s.id = ps.song_id WHERE ps.playlist_id = ? ORDER BY ps.added_at, ps.id",
                [playlistId]
            );
            return { success: true, playlist: playlists[0], songs };
        } catch (err) {
            console.error(err);
            return { success: false, message: "Something went wrong!" };
        }
    }

    async addSongToPlaylist(userId, playlistId, songId) {
        try {
            const [result] = await this.db.execute(
                "INSERT INTO playlist_songs (playlist_id, song_id) SELECT id, ? FROM playlists WHERE id = ? AND user_id = ?",
                [songId, playlistId, userId]
            );
            if (!result.affectedRows)
                return { success: false, message: "Playlist doesn't exist" };
            return { success: true, id: result.insertId };
        } catch (err) {
            if (err.code === "ER_DUP_ENTRY")
                return { success: false, message: "Song is already in the playlist" };
            if (err.code === "ER_NO_REFERENCED_ROW_2")
                return { success: false, message: "Song doesn't exist" };
            console.error(err);
            return { success: false, message: "Failed to add song to playlist" };
        }
    }

    async removeSongFromPlaylist(userId, playlistId, songId) {
        try {
            const [result] = await this.db.execute(
                "DELETE ps FROM playlist_songs ps JOIN playlists p ON p.id = ps.playlist_id WHERE p.user_id = ? AND ps.playlist_id = ? AND ps.song_id = ?",
                [userId, playlistId, songId]
            );
            if (!result.affectedRows)
                return { success: false, message: "Song isn't in the playlist" };
            return { success: true };
        } catch (err) {
            console.error(err);
            return { success: false, message: "Something went wrong!" };
        }
    }

    async deletePlaylist(userId, playlistId) {
        try {
            const [result] = await this.db.execute(
                "DELETE FROM playlists WHERE id = ? AND user_id = ?",
                [playlistId, userId]
            );
            if (!result.affectedRows)
                return { success: false, message: "Playlist doesn't exist" };
            return { success: true };
        } catch (err) {
            console.error(err);
            return { success: false, message: "Something went wrong!" };
        }
    }
}

module.exports = new DatabaseService();
