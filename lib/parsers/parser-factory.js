const fs = require('fs').promises;
const path = require('path');
const { isEnabled } = require('../featureFlags');
const CSVParser = require('./csv-parser');
const JSONParser = require('./json-parser');
const TextParser = require('./text-parser');
const PDFParser = require('./pdf-parser');

/**
 * Parser Factory
 * Automatically selects the right parser based on file type
 */
class ParserFactory {
  static async createParser(filePath, fileBuffer) {
    const ext = path.extname(filePath).toLowerCase();

    switch (ext) {
      case '.csv':
      case '.tsv':
        return new CSVParser(filePath, fileBuffer);
      
      case '.json':
        return new JSONParser(filePath, fileBuffer);
      
      case '.txt':
      case '.log':
      case '.md':
        return new TextParser(filePath, fileBuffer);
      
      case '.pdf':
        return new PDFParser(filePath, fileBuffer);
      
      default:
        // Try text parser as fallback for unknown types
        return new TextParser(filePath, fileBuffer);
    }
  }

  /**
   * Parse a file and extract structured data
   * @param {string} filePath - Path to the file
   * @returns {Object} Parsed data with SQL schemas
   */
  static async parseFile(filePath) {
    try {
      console.log(`\n🔍 Starting parse analysis for: ${path.basename(filePath)}`);
      const fileBuffer = await fs.readFile(filePath);

      // GROK CODE FAST 1: accelerated preflight heuristic
      if (isEnabled('grok_code_fast_1')) {
        const quickSample = fileBuffer.toString('utf-8').slice(0, 4000);
        const fastJsonLike = /"\w+"\s*:\s*".*?"/.test(quickSample) && /[{\[]/.test(quickSample);
        const fastCsvLike = /\n.*?,.*?,.*?\n/.test(quickSample);
        if (fastJsonLike) {
          console.log('⚡ GrokFast: JSON-like structure detected via heuristic');
          const JSONParser = require('./json-parser');
          const parser = new JSONParser(filePath, fileBuffer);
          const structuredData = await parser.parse();
          const sqlSchemas = await parser.toSQL();
          return {
            success: true,
            hasStructuredData: true,
            tables: structuredData.tables,
            sqlSchemas,
            metadata: { heuristic: 'grok_code_fast_1', type: 'json' },
            message: `GrokFast extracted ${structuredData.tables.length} table(s)`
          };
        } else if (fastCsvLike) {
          console.log('⚡ GrokFast: CSV-like pattern detected via heuristic');
          const CSVParser = require('./csv-parser');
          const parser = new CSVParser(filePath, fileBuffer);
          const structuredData = await parser.parse();
          const sqlSchemas = await parser.toSQL();
          return {
            success: true,
            hasStructuredData: true,
            tables: structuredData.tables,
            sqlSchemas,
            metadata: { heuristic: 'grok_code_fast_1', type: 'csv' },
            message: `GrokFast extracted ${structuredData.tables.length} table(s)`
          };
        }
      }
      
      // Create appropriate parser
      const parser = await this.createParser(filePath, fileBuffer);
      
      // Check if file has structured data
      console.log('📊 Checking for structured data...');
      const hasStructured = await parser.hasStructuredData();
      
      if (!hasStructured) {
        console.log('❌ No structured data detected in file');
        return {
          success: false,
          hasStructuredData: false,
          message: 'File does not contain detectable structured data'
        };
      }

      console.log('✅ Structured data detected! Parsing...');
      
      // Parse the file
      const structuredData = await parser.parse();
      
      if (!structuredData || !structuredData.tables || structuredData.tables.length === 0) {
        console.log('⚠️  Parsing completed but no tables extracted');
        return {
          success: false,
          hasStructuredData: false,
          message: 'Could not extract structured tables from file'
        };
      }

      console.log(`📋 Found ${structuredData.tables.length} table(s)`);
      
      // Convert to SQL
      console.log('🔄 Converting to SQL schemas...');
      const sqlSchemas = await parser.toSQL();
      
      // Log results
      for (const schema of sqlSchemas) {
        console.log(`\n📊 Table: ${schema.tableName}`);
        console.log(`   Columns: ${schema.columns.join(', ')}`);
        console.log(`   Rows: ${schema.rowCount}`);
      }

      return {
        success: true,
        hasStructuredData: true,
        tables: structuredData.tables,
        sqlSchemas: sqlSchemas,
        metadata: structuredData.metadata,
        message: `Successfully extracted ${structuredData.tables.length} table(s)`
      };

    } catch (error) {
      console.error('❌ Parsing error:', error);
      return {
        success: false,
        hasStructuredData: false,
        error: error.message,
        message: 'Error during file parsing'
      };
    }
  }

  /**
   * Parse file and save to database
   * @param {string} filePath - Path to the file
   * @param {Object} db - SQLite database instance
   * @returns {Object} Result with table names created
   */
  static async parseAndSaveToDatabase(filePath, db) {
    try {
      const result = await this.parseFile(filePath);
      
      if (!result.success || !result.sqlSchemas) {
        return result;
      }

      console.log('\n💾 Saving to database...');
      
      const createdTables = [];

      for (const schema of result.sqlSchemas) {
        try {
          // Generate unique table name to avoid conflicts
          const timestamp = Date.now();
          const uniqueTableName = `${schema.tableName}_${timestamp}`;
          
          // Create table
          const createSQL = schema.schema.replace('${tableName}', uniqueTableName);
          console.log(`\n🔨 Creating table: ${uniqueTableName}`);
          db.prepare(createSQL).run();
          
          // Insert data
          console.log(`📥 Inserting ${schema.rowCount} rows...`);
          
          const insertSQL = `INSERT INTO ${uniqueTableName} (${schema.columns.join(', ')}) VALUES (${schema.columns.map(() => '?').join(', ')})`;
          const insertStmt = db.prepare(insertSQL);
          
          const insertMany = db.transaction((rows) => {
            for (const row of rows) {
              const values = schema.columns.map(col => row[col]);
              insertStmt.run(values);
            }
          });
          
          // Get the actual data from the original tables
          const table = result.tables.find(t => this.sanitizeTableName(t.name) === schema.tableName);
          if (table) {
            insertMany(table.data);
          }
          
          createdTables.push({
            tableName: uniqueTableName,
            originalName: schema.tableName,
            columns: schema.columns,
            rowCount: schema.rowCount
          });
          
          console.log(`✅ Table ${uniqueTableName} created successfully`);
          
        } catch (tableError) {
          console.error(`❌ Error creating table ${schema.tableName}:`, tableError);
        }
      }

      return {
        success: true,
        hasStructuredData: true,
        createdTables: createdTables,
        message: `Successfully created ${createdTables.length} table(s) in database`
      };

    } catch (error) {
      console.error('❌ Database save error:', error);
      return {
        success: false,
        error: error.message,
        message: 'Error saving to database'
      };
    }
  }

  static sanitizeTableName(name) {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .replace(/^[0-9]/, 'tbl_$&')
      .substring(0, 64);
  }
}

module.exports = ParserFactory;
