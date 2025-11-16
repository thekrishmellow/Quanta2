/**
 * Base Parser Class
 * All specific parsers inherit from this class
 */
class BaseParser {
  constructor(filePath, fileBuffer) {
    this.filePath = filePath;
    this.fileBuffer = fileBuffer;
    this.structuredData = null;
    this.metadata = {};
  }

  /**
   * Check if the file contains structured data
   * @returns {boolean}
   */
  async hasStructuredData() {
    throw new Error('hasStructuredData() must be implemented by subclass');
  }

  /**
   * Extract structured data from the file
   * @returns {Object} { tables: [], metadata: {} }
   */
  async parse() {
    throw new Error('parse() must be implemented by subclass');
  }

  /**
   * Convert extracted data to SQL schema
   * @returns {Object} { tableName, schema, data }
   */
  async toSQL() {
    if (!this.structuredData) {
      await this.parse();
    }

    if (!this.structuredData || this.structuredData.tables.length === 0) {
      return null;
    }

    const sqlSchemas = [];

    for (const table of this.structuredData.tables) {
      const tableName = this.sanitizeTableName(table.name);
      const schema = this.generateSchema(table.columns, table.data);
      const insertStatements = this.generateInserts(tableName, table.columns, table.data);

      sqlSchemas.push({
        tableName,
        schema,
        insertStatements,
        rowCount: table.data.length,
        columns: table.columns
      });
    }

    return sqlSchemas;
  }

  /**
   * Sanitize table name for SQL
   */
  sanitizeTableName(name) {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .replace(/^[0-9]/, 'tbl_$&')
      .substring(0, 64);
  }

  /**
   * Generate SQL schema from columns and data
   */
  generateSchema(columns, data) {
    const columnDefs = columns.map(col => {
      const type = this.inferColumnType(col, data);
      return `  ${col} ${type}`;
    });

    return `CREATE TABLE IF NOT EXISTS \${tableName} (\n  id INTEGER PRIMARY KEY AUTOINCREMENT,\n${columnDefs.join(',\n')}\n);`;
  }

  /**
   * Infer SQL data type from column data
   */
  inferColumnType(columnName, data) {
    const values = data.map(row => row[columnName]).filter(v => v != null && v !== '');

    if (values.length === 0) return 'TEXT';

    // Check if all values are numbers
    const allNumbers = values.every(v => !isNaN(parseFloat(v)) && isFinite(v));
    if (allNumbers) {
      const allIntegers = values.every(v => Number.isInteger(parseFloat(v)));
      return allIntegers ? 'INTEGER' : 'REAL';
    }

    // Check if values look like dates
    const datePattern = /^\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4}|\d{2}-\d{2}-\d{4}/;
    const allDates = values.every(v => datePattern.test(String(v)));
    if (allDates) return 'DATE';

    // Check if values are boolean-like
    const boolValues = ['true', 'false', 'yes', 'no', '1', '0', 't', 'f'];
    const allBools = values.every(v => boolValues.includes(String(v).toLowerCase()));
    if (allBools) return 'BOOLEAN';

    // Default to TEXT
    const maxLength = Math.max(...values.map(v => String(v).length));
    return maxLength > 255 ? 'TEXT' : 'VARCHAR(255)';
  }

  /**
   * Generate SQL INSERT statements
   */
  generateInserts(tableName, columns, data) {
    const statements = [];

    for (const row of data) {
      const values = columns.map(col => {
        const value = row[col];
        if (value == null || value === '') return 'NULL';
        
        // Escape single quotes and wrap in quotes
        if (typeof value === 'string') {
          return `'${value.replace(/'/g, "''")}'`;
        }
        
        return value;
      });

      statements.push(`INSERT INTO ${tableName} (${columns.join(', ')}) VALUES (${values.join(', ')});`);
    }

    return statements;
  }

  /**
   * Detect if data looks like a table (rows and columns)
   */
  isTabularData(data) {
    if (!Array.isArray(data) || data.length === 0) return false;
    
    // Check if all items are objects with consistent keys
    if (typeof data[0] === 'object' && data[0] !== null) {
      const firstKeys = Object.keys(data[0]);
      return data.every(item => {
        const keys = Object.keys(item);
        return keys.length === firstKeys.length;
      });
    }

    return false;
  }
}

module.exports = BaseParser;
