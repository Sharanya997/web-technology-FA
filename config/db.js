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
            const dbDir = path.resolve(__dirname, '..', 'database');
            if (!fs.existsSync(dbDir)) {
                fs.mkdirSync(dbDir, { recursive: true });
            }

            const dbPath = path.join(dbDir, 'lostfound.db');

            this.db = new Database(dbPath, {
                verbose: process.env.NODE_ENV === 'development' ? console.log : null,
                fileMustExist: false,
                timeout: 5000
            });

            this.db.pragma('foreign_keys = ON');
            this.db.pragma('journal_mode = WAL');
            this.db.pragma('synchronous = NORMAL');

            this.createTables();
            this.prepareStatements();

            console.log('✅ Database connected successfully');
            return this.db;
        } catch (error) {
            console.error('❌ Database connection failed:', error.message);
            throw error;
        }
    }

    createTables() {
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

        this.db.exec(`CREATE INDEX IF NOT EXISTS idx_category ON items(category)`);
        this.db.exec(`CREATE INDEX IF NOT EXISTS idx_status ON items(status)`);
        this.db.exec(`CREATE INDEX IF NOT EXISTS idx_date ON items(date)`);

        // Drop existing trigger if any and create new one
        this.db.exec(`DROP TRIGGER IF EXISTS update_items_timestamp`);
        this.db.exec(`
            CREATE TRIGGER update_items_timestamp 
            AFTER UPDATE ON items
            BEGIN
                UPDATE items SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
            END;
        `);

        console.log('✅ Database tables created');
    }

    prepareStatements() {
        this.statements = {
            // Get all lost items (active only)
            getLostItems: this.db.prepare(`
                SELECT * FROM items 
                WHERE category = 'lost' AND status = 'active' 
                ORDER BY date DESC, created_at DESC
            `),

            // Get all found items (active only)
            getFoundItems: this.db.prepare(`
                SELECT * FROM items 
                WHERE category = 'found' AND status = 'active' 
                ORDER BY date DESC, created_at DESC
            `),

            // Get all items regardless of status
            getAllItems: this.db.prepare(`
                SELECT * FROM items 
                ORDER BY 
                    CASE status 
                        WHEN 'active' THEN 1
                        WHEN 'claimed' THEN 2
                        WHEN 'resolved' THEN 3
                    END,
                    date DESC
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

            // Search with status filter
            searchItemsByStatus: this.db.prepare(`
                SELECT * FROM items 
                WHERE (title LIKE ? OR description LIKE ? OR location LIKE ?)
                AND status = ?
                ORDER BY date DESC
            `),

            // Search with both filters
            searchWithFilters: this.db.prepare(`
                SELECT * FROM items 
                WHERE (title LIKE ? OR description LIKE ? OR location LIKE ?)
                AND category = ? AND status = ?
                ORDER BY date DESC
            `),

            // Get statistics
            getStatistics: this.db.prepare(`
                SELECT category, status, COUNT(*) as count 
                FROM items 
                GROUP BY category, status
            `)
        };

        console.log('✅ Database statements prepared');
    }
}

const dbManager = new DatabaseManager();
const db = dbManager.initialize();
const statements = dbManager.statements;

module.exports = { 
    db, 
    statements,
    dbManager 
};