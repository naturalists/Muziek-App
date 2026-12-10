
-- ==========================================
-- OWN SONG PLATFORM DATABASE
-- MySQL 8.0+
-- ==========================================

CREATE DATABASE IF NOT EXISTS own_song_platform;

USE own_song_platform;

-- ==========================================
-- 1. USERS TABLE
-- US01: Create an account and log in
-- ==========================================

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 2. SONGS TABLE
-- Stores available songs
-- ==========================================

CREATE TABLE songs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    artist VARCHAR(100) NOT NULL,
    album VARCHAR(150),
    duration INT,
    audio_url VARCHAR(255),
    cover_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 3. PLAYLISTS TABLE
-- US03: Create a playlist
-- ==========================================

CREATE TABLE playlists (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

-- ==========================================
-- 4. PLAYLIST_SONGS TABLE
-- US02: Add songs to a playlist
-- ==========================================

CREATE TABLE playlist_songs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    playlist_id INT NOT NULL,
    song_id INT NOT NULL,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (playlist_id)
        REFERENCES playlists(id)
        ON DELETE CASCADE,

    FOREIGN KEY (song_id)
        REFERENCES songs(id)
        ON DELETE CASCADE,

    UNIQUE (playlist_id, song_id)
);

-- ==========================================
-- INDEXES
-- ==========================================

CREATE INDEX idx_playlist_user
ON playlists(user_id);

CREATE INDEX idx_playlist_songs_playlist
ON playlist_songs(playlist_id);

CREATE INDEX idx_playlist_songs_song
ON playlist_songs(song_id);

-- ==========================================
-- DATABASE CREATED SUCCESSFULLY
-- ==========================================

SELECT 'Own Song Platform database created!' AS message;
