/**
 * Cleanup Garbled Data API
 * Finds and cleans garbled database entries using Python AI service
 */

const { initDatabase } = require('../../../lib/database.js');
const axios = require('axios');
const fs = require('fs').promises;
const FormData = require('form-data');
const path = require('path');

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const db = initDatabase();
    const { tablePattern, fileId } = req.body;
    
    console.log('\n🧹 Starting garbled data cleanup...');
    
    // Get all tables
    const tables = db.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name LIKE 'tbl_%'
      ${tablePattern ? `AND name LIKE '%${tablePattern}%'` : ''}
    `).all();
    
    console.log(`📊 Found ${tables.length} data tables`);
    
    const cleanupResults = {
      tablesProcessed: 0,
      tablesWithGarbledData: 0,
      rowsCleaned: 0,
      errors: []
    };
    
    for (const { name: tableName } of tables) {
      try {
        cleanupResults.tablesProcessed++;
        
        // Sample first few rows to detect garbled data
        const sampleRows = db.prepare(`SELECT * FROM ${tableName} LIMIT 10`).all();
        
        if (sampleRows.length === 0) continue;
        
        // Check if data looks garbled (contains lots of Unicode replacement chars or binary-looking data)
        const hasGarbledData = sampleRows.some(row => {
          const rowStr = JSON.stringify(row);
          // Look for patterns of garbled data:
          // - Multiple consecutive special characters
          // - High density of Unicode replacement characters
          // - Pattern like �x������
          const garbledPatterns = [
            /�{3,}/,  // Multiple replacement chars
            /\\x[0-9a-f]{2}/gi,  // Hex escape sequences
            /[\x00-\x08\x0B\x0C\x0E-\x1F]{5,}/,  // Control characters
            /�x�+/,  // Specific garbled pattern
          ];
          
          return garbledPatterns.some(pattern => pattern.test(rowStr));
        });
        
        if (hasGarbledData) {
          console.log(`⚠️  Garbled data detected in table: ${tableName}`);
          cleanupResults.tablesWithGarbledData++;
          
          // Try to find the original file and reprocess it
          // Extract checksum from table name
          const checksumMatch = tableName.match(/_([0-9a-f]{8})_/);
          if (checksumMatch) {
            const checksumPrefix = checksumMatch[1];
            const file = db.prepare('SELECT * FROM files WHERE substr(checksum, 1, 8) = ?').get(checksumPrefix);
            
            if (file && file.managed_path) {
              console.log(`  📁 Found original file: ${file.original_path}`);
              
              const ext = path.extname(file.managed_path).toLowerCase();
              
              // If it's a PDF, reprocess with Python AI
              if (ext === '.pdf') {
                try {
                  console.log('  🐍 Reprocessing with Python AI...');
                  
                  const fileBuffer = await fs.readFile(file.managed_path);
                  const formData = new FormData();
                  formData.append('file', fileBuffer, path.basename(file.managed_path));
                  
                  const response = await axios.post('http://localhost:8000/process-pdf', formData, {
                    headers: formData.getHeaders(),
                    timeout: 30000
                  });
                  
                  if (response.data.success && response.data.cleaned_data) {
                    console.log('  ✅ Got clean data from Python AI!');
                    
                    // Drop old garbled table
                    db.exec(`DROP TABLE IF EXISTS ${tableName}`);
                    
                    // Create new clean table
                    const cleanedData = response.data.cleaned_data;
                    let rowsCleaned = 0;
                    
                    if (cleanedData.tables && cleanedData.tables.length > 0) {
                      for (const table of cleanedData.tables) {
                        const newTableName = `${tableName}_clean`;
                        const columns = table.headers || Object.keys(table.data[0] || {});
                        const columnDefs = columns.map(col => `"${col}" TEXT`).join(', ');
                        
                        db.exec(`CREATE TABLE IF NOT EXISTS ${newTableName} (id INTEGER PRIMARY KEY AUTOINCREMENT, ${columnDefs})`);
                        
                        const placeholders = columns.map(() => '?').join(', ');
                        const stmt = db.prepare(`INSERT INTO ${newTableName} (${columns.map(c => `"${c}"`).join(', ')}) VALUES (${placeholders})`);
                        
                        for (const row of table.data) {
                          const values = columns.map(col => row[col] || '');
                          stmt.run(values);
                          rowsCleaned++;
                        }
                      }
                    }
                    
                    // Also create a key-value table
                    if (cleanedData.key_value_pairs || cleanedData.text) {
                      const kvTableName = `${tableName}_keyvalue_clean`;
                      db.exec(`CREATE TABLE IF NOT EXISTS ${kvTableName} (id INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT, value TEXT)`);
                      const stmt = db.prepare(`INSERT INTO ${kvTableName} (key, value) VALUES (?, ?)`);
                      
                      if (cleanedData.key_value_pairs) {
                        for (const [key, value] of Object.entries(cleanedData.key_value_pairs)) {
                          stmt.run(key, String(value));
                          rowsCleaned++;
                        }
                      }
                      
                      if (cleanedData.text) {
                        stmt.run('full_text', cleanedData.text);
                        rowsCleaned++;
                      }
                    }
                    
                    cleanupResults.rowsCleaned += rowsCleaned;
                    console.log(`  ✨ Cleaned ${rowsCleaned} rows`);
                  }
                } catch (pythonError) {
                  console.error(`  ❌ Python reprocessing failed: ${pythonError.message}`);
                  cleanupResults.errors.push({
                    table: tableName,
                    error: pythonError.message
                  });
                }
              }
            }
          }
        }
      } catch (tableError) {
        console.error(`❌ Error processing table ${tableName}:`, tableError);
        cleanupResults.errors.push({
          table: tableName,
          error: tableError.message
        });
      }
    }
    
    console.log('\n✅ Cleanup complete!');
    console.log(`  📊 Processed: ${cleanupResults.tablesProcessed} tables`);
    console.log(`  ⚠️  Garbled: ${cleanupResults.tablesWithGarbledData} tables`);
    console.log(`  ✨ Cleaned: ${cleanupResults.rowsCleaned} rows`);
    
    res.json({
      success: true,
      results: cleanupResults
    });
    
  } catch (error) {
    console.error('❌ Cleanup failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
