import { initDatabase } from '../../../lib/database.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const db = initDatabase();
    
    // Get all tables in the database
    const tables = db.prepare(`
      SELECT name 
      FROM sqlite_master 
      WHERE type='table' 
      AND name NOT LIKE 'sqlite_%'
      AND name NOT IN ('files', 'operations')
      ORDER BY name
    `).all();

    const tableInfo = [];

    for (const table of tables) {
      // Get table schema
      const columns = db.prepare(`PRAGMA table_info(${table.name})`).all();
      
      // Get row count
      const count = db.prepare(`SELECT COUNT(*) as count FROM ${table.name}`).get();
      
      // Get sample data (first 5 rows)
      const sampleData = db.prepare(`SELECT * FROM ${table.name} LIMIT 5`).all();

      tableInfo.push({
        tableName: table.name,
        columns: columns.map(col => ({
          name: col.name,
          type: col.type,
          notNull: col.notnull === 1,
          primaryKey: col.pk === 1
        })),
        rowCount: count.count,
        sampleData: sampleData
      });
    }

    return res.status(200).json({
      success: true,
      tables: tableInfo,
      totalTables: tableInfo.length,
      message: `Found ${tableInfo.length} parsed data table(s)`
    });

  } catch (error) {
    console.error('Error fetching parsed tables:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
