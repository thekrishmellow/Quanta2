const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const os = require('os');

let db = null;
const STORAGE_ROOT = path.join(os.homedir(), 'LocalSortStorage');

function initDatabase() {
  if (db) return db;
  
  const dbDir = path.join(STORAGE_ROOT, '.localsort');
  const dbPath = path.join(dbDir, 'index.sqlite');
  
  // Ensure directory exists
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  
  console.log('📁 Initializing database at:', dbPath);
  
  // Create database
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  
  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      original_path TEXT NOT NULL,
      managed_path TEXT NOT NULL,
      checksum TEXT NOT NULL,
      size INTEGER NOT NULL,
      category TEXT NOT NULL,
      tags TEXT,
      is_structured INTEGER DEFAULT 0,
      is_reference INTEGER DEFAULT 0,
      previewable INTEGER DEFAULT 0,
      moved_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS operations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      operation TEXT NOT NULL,
      file_id INTEGER,
      metadata TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE INDEX IF NOT EXISTS idx_checksum ON files(checksum);
    CREATE INDEX IF NOT EXISTS idx_category ON files(category);
    CREATE INDEX IF NOT EXISTS idx_moved_at ON files(moved_at);
  `);
  
  console.log('✅ Database initialized successfully');
  console.log('📊 Tables created: files, operations');
  
  return db;
}

function insertFile(fileData) {
  if (!db) initDatabase();
  
  console.log('💾 Inserting file into database:', fileData.originalPath);
  
  const stmt = db.prepare(`
    INSERT INTO files (
      original_path, managed_path, checksum, size, category, 
      tags, is_structured, is_reference, previewable
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  const result = stmt.run(
    fileData.originalPath,
    fileData.managedPath,
    fileData.checksum,
    fileData.size,
    fileData.category,
    JSON.stringify(fileData.tags || []),
    fileData.isStructured ? 1 : 0,
    fileData.isReference ? 1 : 0,
    fileData.previewable ? 1 : 0
  );
  
  console.log(`✅ File inserted into database with ID: ${result.lastInsertRowid}`);
  console.log(`   Category: ${fileData.category}, Size: ${fileData.size} bytes`);
  
  return result.lastInsertRowid;
}

function findByChecksum(checksum) {
  if (!db) initDatabase();
  
  try {
    return db.prepare('SELECT * FROM files WHERE checksum = ?').get(checksum);
  } catch (error) {
    console.error('Error finding by checksum:', error);
    return null;
  }
}

function getAllFiles() {
  if (!db) initDatabase();
  
  try {
    console.log('📂 Getting all files from database...');
    
    const files = db.prepare(`
      SELECT 
        id,
        original_path,
        managed_path,
        checksum,
        substr(checksum, 1, 8) as checksum_prefix,
        size,
        category,
        tags,
        is_structured,
        is_reference,
        previewable,
        moved_at,
        created_at
      FROM files
      ORDER BY moved_at DESC
    `).all();
    
    console.log(`✅ Found ${files.length} files in database`);
    
    if (files.length > 0) {
      console.log('📄 First file:', files[0].original_path);
    }
    
    // Parse tags and map fields
    return files.map(f => ({
      id: f.id,
      original_path: f.original_path,
      managed_path: f.managed_path,
      checksum: f.checksum,
      checksum_prefix: f.checksum_prefix,
      size: f.size,
      category: f.category,
      tags: JSON.parse(f.tags || '[]'),
      is_structured: f.is_structured,
      is_reference: f.is_reference,
      previewable: f.previewable,
      moved_at: f.moved_at,
      created_at: f.created_at,
      isStructured: f.is_structured === 1,
      isReference: f.is_reference === 1
    }));
  } catch (error) {
    console.error('❌ Error getting all files:', error);
    return [];
  }
}

function getStatistics() {
  if (!db) initDatabase();
  
  try {
    const result = db.prepare(`
      SELECT 
        COUNT(*) as totalFiles,
        COALESCE(SUM(CASE WHEN is_reference = 0 THEN size ELSE 0 END), 0) as totalSize,
        COALESCE(ROUND(COUNT(CASE WHEN is_structured = 1 THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0), 1), 0) as structuredPercent
      FROM files
    `).get();
    
    const categories = db.prepare(`
      SELECT category, COUNT(*) as count
      FROM files
      GROUP BY category
    `).all();
    
    const stats = {
      totalFiles: result.totalFiles || 0,
      totalSize: result.totalSize || 0,
      structuredPercent: result.structuredPercent || 0,
      categories: {}
    };
    
    categories.forEach(c => {
      stats.categories[c.category] = c.count;
    });
    
    return stats;
  } catch (error) {
    console.error('Error getting statistics:', error);
    return {
      totalFiles: 0,
      totalSize: 0,
      structuredPercent: 0,
      categories: {}
    };
  }
}

function logOperation(operation, fileId, metadata = {}) {
  if (!db) initDatabase();
  
  try {
    db.prepare(`
      INSERT INTO operations (operation, file_id, metadata)
      VALUES (?, ?, ?)
    `).run(operation, fileId, JSON.stringify(metadata));
  } catch (error) {
    console.error('Error logging operation:', error);
  }
}

module.exports = {
  initDatabase,
  insertFile,
  findByChecksum,
  getAllFiles,
  getStatistics,
  logOperation,
  STORAGE_ROOT
};
