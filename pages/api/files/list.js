const { initDatabase, getAllFiles, getStatistics } = require('../../../lib/database');

// Initialize database
initDatabase();

export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    console.log('\n🔍 GET /api/files/list');
    
    // Get all files
    const files = getAllFiles();
    console.log(`📊 Retrieved ${files.length} files`);
    
    // Get statistics
    const stats = getStatistics();
    console.log(`📈 Stats: ${stats.totalFiles} files, ${stats.totalSize} bytes`);
    
    res.status(200).json({
      success: true,
      files: files || [],
      statistics: stats || {
        totalFiles: 0,
        totalSize: 0,
        structuredPercent: 0,
        categories: {}
      }
    });
  } catch (error) {
    console.error('❌ Error in /api/files/list:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch files',
      details: error.message,
      files: [],
      statistics: {
        totalFiles: 0,
        totalSize: 0,
        structuredPercent: 0,
        categories: {}
      }
    });
  }
}
