const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
require('dotenv').config();

class DatabaseBackup {
    constructor() {
        this.dbPath = path.resolve(__dirname, '..', process.env.DB_PATH || './database/lostfound.db');
        this.backupDir = path.resolve(__dirname, '..', './database/backups');
    }

    // Ensure backup directory exists
    ensureBackupDir() {
        if (!fs.existsSync(this.backupDir)) {
            fs.mkdirSync(this.backupDir, { recursive: true });
        }
    }

    // Create backup
    async createBackup() {
        this.ensureBackupDir();
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupPath = path.join(this.backupDir, `lostfound_backup_${timestamp}.db`);
        
        return new Promise((resolve, reject) => {
            const db = new sqlite3.Database(this.dbPath);
            const backupDb = new sqlite3.Database(backupPath);
            
            db.backup(backupDb, (err) => {
                if (err) {
                    reject(err);
                } else {
                    console.log(`Backup created successfully: ${backupPath}`);
                    resolve(backupPath);
                }
                
                db.close();
                backupDb.close();
            });
        });
    }

    // Restore from backup
    async restoreBackup(backupPath) {
        return new Promise((resolve, reject) => {
            const backupDb = new sqlite3.Database(backupPath);
            const db = new sqlite3.Database(this.dbPath);
            
            backupDb.backup(db, (err) => {
                if (err) {
                    reject(err);
                } else {
                    console.log(`Database restored from: ${backupPath}`);
                    resolve();
                }
                
                backupDb.close();
                db.close();
            });
        });
    }

    // List all backups
    listBackups() {
        this.ensureBackupDir();
        
        const files = fs.readdirSync(this.backupDir)
            .filter(file => file.endsWith('.db'))
            .map(file => ({
                name: file,
                path: path.join(this.backupDir, file),
                size: fs.statSync(path.join(this.backupDir, file)).size,
                created: fs.statSync(path.join(this.backupDir, file)).birthtime
            }))
            .sort((a, b) => b.created - a.created);
        
        return files;
    }
}

module.exports = DatabaseBackup;