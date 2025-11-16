import { initDatabase } from '../../../lib/database.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const { tableName, query, limit = 100, offset = 0 } = req.body;

  if (!tableName) {
    return res.status(400).json({ success: false, error: 'Table name required' });
  }

  try {
    const db = initDatabase();
    
    // Verify table exists
    const tableExists = db.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name = ?
    `).get(tableName);

    if (!tableExists) {
      return res.status(404).json({ success: false, error: 'Table not found' });
    }

    let sql;
    let params = [];

    if (query && query.trim()) {
      // Custom query
      sql = query;
    } else {
      // Default: select all with pagination
      sql = `SELECT * FROM ${tableName} LIMIT ? OFFSET ?`;
      params = [limit, offset];
    }

    const data = db.prepare(sql).all(...params);
    
    // Get total count
    const totalCount = db.prepare(`SELECT COUNT(*) as count FROM ${tableName}`).get();

    return res.status(200).json({
      success: true,
      tableName,
      data,
      count: data.length,
      totalRows: totalCount.count,
      limit,
      offset
    });

  } catch (error) {
    console.error('Error querying table:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
