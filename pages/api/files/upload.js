const formidable = require('formidable');
const path = require('path');
const fs = require('fs').promises;
const { computeSHA256, atomicMove, createHardlinkOrReference } = require('../../../lib/fileUtils');
const { classifyFile, generateStoragePath } = require('../../../lib/classify');
const { initDatabase, insertFile, findByChecksum, logOperation, STORAGE_ROOT } = require('../../../lib/database');
const ParserFactory = require('../../../lib/parsers/parser-factory');
const { listFlags } = require('../../../lib/featureFlags');

export const config = {
  api: {
    bodyParser: false,
  },
};

// Initialize database
initDatabase();

console.log('📁 Upload API initialized. Storage:', STORAGE_ROOT);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const form = new formidable.IncomingForm({ multiples: true });
  form.parse(req, async (err, fields, files) => {
    if (err) {
      console.error('❌ Form parse error:', err);
      return res.status(500).json({ error: 'File upload failed', details: err.message });
    }
    const fileArray = Array.isArray(files.file) ? files.file : [files.file];
    const results = [];
    for (const file of fileArray) {
      try {
        console.log(`\n📤 Processing: ${file.originalFilename}`);

        // Step 1: Compute SHA256
        console.log('  1️⃣  Computing SHA256...');
        const checksum = await computeSHA256(file.filepath);
        console.log(`  ✓ Checksum: ${checksum.substring(0, 16)}...`);

        // Step 2: Check for duplicates
        console.log('  2️⃣  Checking for duplicates...');
        const existing = findByChecksum(checksum);

        if (existing) {
          // Duplicate found
          console.log(`  ⚡ Duplicate detected! Original: ${existing.original_path}`);
          
          const category = existing.category;
          const tags = JSON.parse(existing.tags);
          const destPath = generateStoragePath(STORAGE_ROOT, category, tags, checksum, file.originalFilename);
          
          // Create directory
          await fs.mkdir(path.dirname(destPath), { recursive: true });
          
          // Create hardlink or reference
          console.log('  3️⃣  Creating hardlink/reference...');
          const linkResult = await createHardlinkOrReference(existing.managed_path, destPath);
          
          // Insert reference record
          const fileId = insertFile({
            originalPath: file.originalFilename,
            managedPath: linkResult.type === 'hardlink' ? destPath : existing.managed_path,
            checksum,
            size: file.size,
            category,
            tags,
            isStructured: existing.is_structured === 1,
            previewable: existing.previewable === 1,
            isReference: linkResult.type === 'reference',
            canonicalId: existing.id
          });
          
          logOperation('duplicate_found', fileId, { linkType: linkResult.type });
          
          console.log(`  ✓ ${linkResult.type.toUpperCase()} created`);
          
          results.push({
            filename: file.originalFilename,
            status: 'deduplicated',
            checksum,
            linkType: linkResult.type,
            savedSpace: file.size,
            category,
            path: destPath
          });
        } else {
          // New file - classify and move
          console.log('  3️⃣  Classifying file...');
          const classification = classifyFile(file.originalFilename, checksum);
          console.log(`  ✓ Category: ${classification.category}, Tags: ${classification.tags.join(', ')}`);
          
          const destPath = generateStoragePath(
            STORAGE_ROOT,
            classification.category,
            classification.tags,
            checksum,
            file.originalFilename
          );
          
          // Get file extension for parser routing
          const ext = path.extname(file.originalFilename).toLowerCase();
          
          // Create directory structure
          console.log('  4️⃣  Creating directory structure...');
          await fs.mkdir(path.dirname(destPath), { recursive: true });
          console.log(`  ✓ Path: ${destPath}`);
          
          // Atomic move
          console.log('  5️⃣  Moving file atomically...');
          await atomicMove(file.filepath, destPath);
          console.log('  ✓ File moved successfully');
          
          // Parse file for structured data
          console.log('  6️⃣  Analyzing file for structured data...');
          let parsedData = null;
          try {
            const db = initDatabase();
            
            // For PDFs and other documents, use advanced Python processing (V2)
            if (ext === '.pdf' || ext === '.txt' || ext === '.log') {
              console.log('  � Using Advanced Python Processing (V2)...');
              try {
                const FormData = require('form-data');
                const axios = require('axios');
                const formData = new FormData();
                formData.append('file', await fs.readFile(destPath), path.basename(destPath));
                
                const pythonResponse = await axios.post('http://localhost:8000/process-v2', formData, {
                  headers: formData.getHeaders(),
                  timeout: 60000  // 60 second timeout for large files
                });
                
                if (pythonResponse.data.success && pythonResponse.data.analysis) {
                  console.log('  ✅ Python V2 extracted clean structured data!');
                  
                  const analysis = pythonResponse.data.analysis;
                  const extraction = pythonResponse.data.extraction;
                  const segregatedData = analysis.segregated_data;
                  const tables = [];
                  
                  // Process segregated tables (with binary filtering already applied)
                  if (segregatedData.tables && segregatedData.tables.length > 0) {
                    for (const table of segregatedData.tables) {
                      const tableName = `tbl_${new Date().toISOString().split('T')[0].replace(/-/g, '_')}_${checksum.substring(0, 8)}_${table.name || 'data'}_${Date.now()}`;
                      
                      // Create table in SQLite
                      const columns = table.headers || Object.keys(table.rows[0] || {});
                      const columnDefs = columns.map(col => `\`${col}\` TEXT`).join(', ');
                      db.exec(`CREATE TABLE IF NOT EXISTS \`${tableName}\` (id INTEGER PRIMARY KEY AUTOINCREMENT, ${columnDefs})`);
                      
                      // Insert data (rows are already cleaned)
                      const placeholders = columns.map(() => '?').join(', ');
                      const colNames = columns.map(c => `\`${c}\``).join(', ');
                      const stmt = db.prepare(`INSERT INTO \`${tableName}\` (${colNames}) VALUES (${placeholders})`);
                      
                      for (const row of table.rows) {
                        const values = columns.map(col => row[col] || '');
                        stmt.run(values);
                      }
                      
                      tables.push({
                        tableName,
                        rowCount: table.rows.length,
                        columns: columns
                      });
                      
                      console.log(`     📊 ${tableName}: ${table.rows.length} rows, ${columns.length} columns`);
                    }
                  }
                  
                  // Store key-value pairs (segregated from analysis)
                  if (segregatedData.key_values && segregatedData.key_values.length > 0) {
                    const tableName = `tbl_${new Date().toISOString().split('T')[0].replace(/-/g, '_')}_${checksum.substring(0, 8)}_keyvalue_${Date.now()}`;
                    db.exec(`CREATE TABLE IF NOT EXISTS \`${tableName}\` (id INTEGER PRIMARY KEY AUTOINCREMENT, \`key\` TEXT, value TEXT, type TEXT)`);
                    const stmt = db.prepare(`INSERT INTO \`${tableName}\` (\`key\`, value, type) VALUES (?, ?, ?)`);
                    
                    for (const kv of segregatedData.key_values) {
                      stmt.run(kv.key, kv.value, kv.type || 'text');
                    }
                    
                    tables.push({
                      tableName,
                      rowCount: segregatedData.key_values.length,
                      columns: ['key', 'value', 'type']
                    });
                    
                    console.log(`     🔑 ${tableName}: ${segregatedData.key_values.length} key-value pairs`);
                  }
                  
                  // Store text preview
                  if (extraction.text_preview) {
                    const tableName = `tbl_${new Date().toISOString().split('T')[0].replace(/-/g, '_')}_${checksum.substring(0, 8)}_text_${Date.now()}`;
                    db.exec(`CREATE TABLE IF NOT EXISTS \`${tableName}\` (id INTEGER PRIMARY KEY AUTOINCREMENT, content TEXT)`);
                    const stmt = db.prepare(`INSERT INTO \`${tableName}\` (content) VALUES (?)`);
                    stmt.run(extraction.text_preview);
                    
                    tables.push({
                      tableName,
                      rowCount: 1,
                      columns: ['content']
                    });
                  }
                  
                  parsedData = {
                    hasStructuredData: tables.length > 0,
                    tables: tables,
                    message: `Python V2 extracted ${tables.length} table(s) with clean data (binary-filtered)`,
                    method: 'python-v2',
                    schema_recommendation: analysis.schema_recommendation,
                    statistics: analysis.statistics
                  };
                } else {
                  throw new Error('Python service returned no data');
                }
              } catch (pythonError) {
                console.log(`  ⚠️  Python AI failed: ${pythonError.message}, falling back to Node.js parser`);
                // Fall through to Node.js parser
                const parseResult = await ParserFactory.parseAndSaveToDatabase(destPath, db);
                parsedData = convertParseResult(parseResult);
              }
            } else {
              // Non-PDF files use Node.js parser directly
              const parseResult = await ParserFactory.parseAndSaveToDatabase(destPath, db);
              parsedData = convertParseResult(parseResult);
            }
          } catch (parseError) {
            console.error('  ⚠️  Parse error:', parseError.message);
            parsedData = {
              hasStructuredData: false,
              error: parseError.message
            };
          }
          
          function convertParseResult(parseResult) {
            if (parseResult.success && parseResult.createdTables) {
              console.log(`  ✓ ${parseResult.message}`);
              for (const table of parseResult.createdTables) {
                console.log(`     📊 ${table.tableName}: ${table.rowCount} rows, ${table.columns.length} columns`);
              }
              return {
                hasStructuredData: true,
                tables: parseResult.createdTables,
                message: parseResult.message
              };
            } else {
              console.log(`  ℹ️  ${parseResult.message || 'No structured data detected'}`);
              return {
                hasStructuredData: false,
                message: parseResult.message || 'No structured data detected'
              };
            }
          }
          
          // Insert into database
          const fileId = insertFile({
            originalPath: file.originalFilename,
            managedPath: destPath,
            checksum,
            size: file.size,
            category: classification.category,
            tags: classification.tags,
            isStructured: classification.isStructured,
            previewable: classification.previewable,
            isReference: false
          });
          
          logOperation('file_indexed', fileId, { 
            classification,
            parsedData: parsedData
          });
          
          results.push({
            filename: file.originalFilename,
            status: 'indexed',
            checksum,
            category: classification.category,
            tags: classification.tags,
            path: destPath,
            size: file.size,
            parsed: parsedData
          });
          
          console.log('  ✅ File successfully indexed and stored!');
        }
      } catch (error) {
        console.error(`❌ Error processing ${file.originalFilename}:`, error);
        results.push({
          filename: file.originalFilename,
          status: 'failed',
          error: error.message
        });
      }
    }

    console.log(`\n📊 Upload complete: ${results.length} files processed`);
    res.status(200).json({ 
      success: true, 
      results,
      storagePath: STORAGE_ROOT,
      flags: listFlags(),
      message: `Files stored in ${STORAGE_ROOT}`
    });
  });
}
