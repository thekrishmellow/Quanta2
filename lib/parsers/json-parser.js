const BaseParser = require('./base-parser');

/**
 * JSON Parser
 * Parses JSON files and extracts structured data
 */
class JSONParser extends BaseParser {
  async hasStructuredData() {
    try {
      const content = this.fileBuffer.toString('utf-8');
      const json = JSON.parse(content);
      
      // Check if it's an array of objects (tabular data)
      if (Array.isArray(json) && json.length > 0 && typeof json[0] === 'object') {
        return true;
      }

      // Check if it's an object containing arrays of objects
      if (typeof json === 'object' && json !== null) {
        for (const key in json) {
          if (Array.isArray(json[key]) && json[key].length > 0 && typeof json[key][0] === 'object') {
            return true;
          }
        }
      }

      return false;
    } catch (error) {
      return false;
    }
  }

  async parse() {
    try {
      const content = this.fileBuffer.toString('utf-8');
      const json = JSON.parse(content);
      
      const tables = [];

      // Case 1: Array of objects at root level
      if (Array.isArray(json) && this.isTabularData(json)) {
        const columns = Object.keys(json[0]);
        tables.push({
          name: this.getTableName(),
          columns: columns,
          data: json,
          rowCount: json.length
        });
      }
      
      // Case 2: Object containing multiple arrays (multiple tables)
      else if (typeof json === 'object' && json !== null) {
        for (const [key, value] of Object.entries(json)) {
          if (Array.isArray(value) && this.isTabularData(value)) {
            const columns = Object.keys(value[0]);
            tables.push({
              name: this.sanitizeTableName(key),
              columns: columns,
              data: value,
              rowCount: value.length
            });
          }
        }
      }

      this.structuredData = {
        tables: tables,
        metadata: {
          encoding: 'utf-8',
          format: 'json'
        }
      };

      return this.structuredData;
    } catch (error) {
      console.error('JSON parsing error:', error);
      this.structuredData = { tables: [] };
      return this.structuredData;
    }
  }

  getTableName() {
    const path = require('path');
    const basename = path.basename(this.filePath, path.extname(this.filePath));
    return basename.replace(/[^a-z0-9_]/gi, '_').toLowerCase();
  }
}

module.exports = JSONParser;
