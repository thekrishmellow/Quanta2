import { NextApiRequest, NextApiResponse } from 'next';
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import os from 'os';

function getDbPath() {
  const homeDir = os.homedir();
  const dbDir = path.join(homeDir, 'LocalSortStorage', '.localsort');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  return path.join(dbDir, 'index.sqlite');
}

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { tableName } = req.body;
    
    if (!tableName) {
      return res.status(400).json({ success: false, error: 'Table name is required' });
    }

    console.log(`🗑️ DELETE /api/data/delete-table`);
    console.log(`📊 Attempting to delete table: ${tableName}`);

    const dbPath = getDbPath();
    console.log(`📁 Database path: ${dbPath}`);

    if (!fs.existsSync(dbPath)) {
      console.log('❌ Database file does not exist');
      return res.status(404).json({ success: false, error: 'Database not found' });
    }

    const db = new Database(dbPath);
    
    try {
      // Check if table exists
      const tables = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name=?
      `).all(tableName);

      if (tables.length === 0) {
        console.log(`❌ Table ${tableName} not found`);
        db.close();
        return res.status(404).json({ success: false, error: 'Table not found' });
      }

      // Drop the table
      db.exec(`DROP TABLE IF EXISTS "${tableName}"`);
      
      console.log(`✅ Successfully deleted table: ${tableName}`);
      db.close();

      res.status(200).json({ 
        success: true, 
        message: `Table ${tableName} deleted successfully` 
      });
    } catch (dbError) {
      console.error('Database error:', dbError);
      db.close();
      res.status(500).json({ 
        success: false, 
        error: 'Failed to delete table from database' 
      });
    }
  } catch (error) {
    console.error('Delete table error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error during table deletion' 
    });
  }
}
