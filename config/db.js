const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

class DatabaseManager {
    constructor() {
        this.db = null;
        this.statements = {};
    }

    initialize() {
        try {
            // Ensure database directory exists
            const dbDir = path.resolve(__dirname, '..', 'database');
            if (!fs.existsSync(dbDir)) {
                fs.mkdirSync(dbDir, { recursive: true });
            }

            const dbPath = path.join(dbDir, 'lostfound.db');

            // Initialize database with better-sqlite3
            this.db = new Database(dbPath, {
                verbose: process.env.NODE_ENV === 'development' ? console.log : null,
                fileMustExist: false,
                timeout: 5000
            });

            // Enable optimizations
            this.db.pragma('foreign_keys = ON');
            this.db.pragma('journal_mode = WAL');
            this.db.pragma('synchronous = NORMAL');
            this.db.pragma('cache_size = -2000'); // 2MB cache
            this.db.pragma('temp_store = MEMORY');

            // Create tables
            this.createTables();
            
            // Prepare statements
            this.prepareStatements();

            console.log('✅ Database connected successfully');
            return this.db;
        } catch (error) {
            console.error('❌ Database connection failed:', error.message);
            throw error;
        }
    }

    createTables() {
        // Create items table
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                category TEXT NOT NULL CHECK(category IN ('lost', 'found')),
                location TEXT NOT NULL,
                date TEXT NOT NULL,
                contact_info TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'claimed', 'resolved')),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create indexes for better performance
        this.db.exec(`CREATE INDEX IF NOT EXISTS idx_category ON items(category)`);
        this.db.exec(`CREATE INDEX IF NOT EXISTS idx_status ON items(status)`);
        this.db.exec(`CREATE INDEX IF NOT EXISTS idx_date ON items(date)`);
        this.db.exec(`CREATE INDEX IF NOT EXISTS idx_created_at ON items(created_at)`);

        // Create trigger for updated_at
        this.db.exec(`
            CREATE TRIGGER IF NOT EXISTS update_items_timestamp 
            AFTER UPDATE ON items
            BEGIN
                UPDATE items SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
            END;
        `);

        console.log('✅ Database tables created');
    }

    prepareStatements() {
        this.statements = {
            // Get all lost items
            getLostItems: this.db.prepare(`
                SELECT * FROM items 
                WHERE category = 'lost' AND status = 'active' 
                ORDER BY date DESC, created_at DESC
            `),

            // Get all found items
            getFoundItems: this.db.prepare(`
                SELECT * FROM items 
                WHERE category = 'found' AND status = 'active' 
                ORDER BY date DESC, created_at DESC
            `),

            // Get item by ID
            getItemById: this.db.prepare(`
                SELECT * FROM items WHERE id = ?
            `),

            // Insert new item
            insertItem: this.db.prepare(`
                INSERT INTO items (title, description, category, location, date, contact_info) 
                VALUES (?, ?, ?, ?, ?, ?)
            `),

            // Update item status
            updateStatus: this.db.prepare(`
                UPDATE items SET status = ? WHERE id = ?
            `),

            // Delete item
            deleteItem: this.db.prepare(`
                DELETE FROM items WHERE id = ?
            `),

            // Get items by status
            getItemsByStatus: this.db.prepare(`
                SELECT * FROM items WHERE status = ? ORDER BY date DESC
            `),

            // Get recent items
            getRecentItems: this.db.prepare(`
                SELECT * FROM items ORDER BY created_at DESC LIMIT ?
            `),

            // Search items
            searchItems: this.db.prepare(`
                SELECT * FROM items 
                WHERE (title LIKE ? OR description LIKE ? OR location LIKE ?)
                ORDER BY date DESC
            `),

            // Search with category filter
            searchItemsByCategory: this.db.prepare(`
                SELECT * FROM items 
                WHERE (title LIKE ? OR description LIKE ? OR location LIKE ?)
                AND category = ?
                ORDER BY date DESC
            `),

            // Count items by category
            countByCategory: this.db.prepare(`
                SELECT category, status, COUNT(*) as count 
                FROM items 
                GROUP BY category, status
            `)
        };

        console.log('✅ Database statements prepared');
    }

    // Transaction helper
    transaction(callback) {
        const transaction = this.db.transaction(callback);
        return transaction;
    }

    // Close database connection
    close() {
        if (this.db) {
            this.db.close();
            console.log('Database connection closed');
        }
    }
}

// Create singleton instance
const dbManager = new DatabaseManager();
const db = dbManager.initialize();
const statements = dbManager.statements;

module.exports = { db, statements, dbManager };