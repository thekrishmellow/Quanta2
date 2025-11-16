const { initDatabase, listFiles, getStatistics } = require('../../../lib/database');

// Initialize database
let db = null;
if (!db) {
  try {
    db = initDatabase();
  } catch (error) {
    console.error('Database initialization error:', error);
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Ensure database is initialized
    if (!db) {
      db = initDatabase();
    }

    const { type, category, confidence, limit = 100 } = req.query;
    
    let query = 'SELECT * FROM files WHERE 1=1';
    const params = [];
    
    // Filter by structured/unstructured
    if (type === 'structured') {
      query += ' AND is_structured = 1';
    } else if (type === 'unstructured') {
      query += ' AND is_structured = 0';
    }
    
    // Filter by category
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    
    // Filter by confidence threshold
    if (confidence) {
      query += ' AND structure_confidence >= ?';
      params.push(parseFloat(confidence));
    }
    
    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(parseInt(limit));
    
    const files = db ? db.prepare(query).all(...params) : [];
    
    // Get structured vs unstructured statistics
    const structuredStats = {
      totalStructured: db ? db.prepare('SELECT COUNT(*) as count FROM files WHERE is_structured = 1').get().count : 0,
      totalUnstructured: db ? db.prepare('SELECT COUNT(*) as count FROM files WHERE is_structured = 0').get().count : 0,
      avgConfidence: db ? db.prepare('SELECT AVG(structure_confidence) as avg FROM files WHERE is_structured = 1').get().avg : 0,
      categoryBreakdown: {}
    };
    
    // Category breakdown for structured files
    if (db) {
      const categoryStats = db.prepare(`
        SELECT category, 
               COUNT(*) as total,
               SUM(CASE WHEN is_structured = 1 THEN 1 ELSE 0 END) as structured,
               AVG(CASE WHEN is_structured = 1 THEN structure_confidence ELSE NULL END) as avg_confidence
        FROM files 
        GROUP BY category
      `).all();
      
      structuredStats.categoryBreakdown = categoryStats.reduce((acc, cat) => ({
        ...acc,
        [cat.category]: {
          total: cat.total,
          structured: cat.structured,
          structuredPercent: Math.round((cat.structured / cat.total) * 100),
          avgConfidence: Math.round((cat.avg_confidence || 0) * 100) / 100
        }
      }), {});
    }
    
    res.status(200).json({
      success: true,
      files: files.map(f => ({
        ...f,
        tags: f.tags ? JSON.parse(f.tags) : [],
        semanticTags: f.semantic_tags ? JSON.parse(f.semantic_tags) : [],
        isStructured: f.is_structured === 1,
        isReference: f.is_reference === 1
      })),
      statistics: structuredStats,
      query: { type, category, confidence, limit }
    });
    
  } catch (error) {
    console.error('Query error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to query files', 
      details: error.message 
    });
  }
}