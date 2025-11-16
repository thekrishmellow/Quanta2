const BaseParser = require('./base-parser');

/**
 * Text Parser
 * Analyzes text files (including PDF text content) and detects structured patterns
 */
class TextParser extends BaseParser {
  async hasStructuredData() {
    const content = this.fileBuffer.toString('utf-8');
    
    // Check for table-like patterns
    if (this.detectTablePattern(content)) return true;
    
    // Check for key-value pairs
    if (this.detectKeyValuePattern(content)) return true;
    
    // Check for list patterns
    if (this.detectListPattern(content)) return true;

    return false;
  }

  async parse() {
    try {
      const content = this.fileBuffer.toString('utf-8');
      const tables = [];

      // Try to detect and parse tables
      const tableData = this.parseTablePattern(content);
      if (tableData) {
        tables.push(tableData);
      }

      // Try to detect and parse key-value pairs
      const kvData = this.parseKeyValuePattern(content);
      if (kvData) {
        tables.push(kvData);
      }

      // Try to detect and parse lists
      const listData = this.parseListPattern(content);
      if (listData) {
        tables.push(listData);
      }

      this.structuredData = {
        tables: tables,
        metadata: {
          encoding: 'utf-8',
          format: 'text'
        }
      };

      return this.structuredData;
    } catch (error) {
      console.error('Text parsing error:', error);
      this.structuredData = { tables: [] };
      return this.structuredData;
    }
  }

  /**
   * Detect if text contains table-like structure
   */
  detectTablePattern(content) {
    const lines = content.split('\n').filter(l => l.trim());
    if (lines.length < 3) return false;

    // Look for lines with consistent delimiters (|, tab, multiple spaces)
    const delimiterPattern = /[\||\t]|  +/;
    const linesWithDelimiters = lines.filter(l => delimiterPattern.test(l));
    
    return linesWithDelimiters.length >= 3;
  }

  /**
   * Parse table pattern from text
   */
  parseTablePattern(content) {
    const lines = content.split('\n').filter(l => l.trim());
    
    // Detect delimiter
    let delimiter = null;
    if (lines[0].includes('|')) {
      delimiter = '|';
    } else if (lines[0].includes('\t')) {
      delimiter = '\t';
    } else if (/  +/.test(lines[0])) {
      delimiter = /  +/;
    }

    if (!delimiter) return null;

    // Parse header and data
    const rows = lines.map(line => {
      return line.split(delimiter)
        .map(cell => cell.trim())
        .filter(cell => cell && cell !== '|' && !cell.match(/^[-=]+$/));
    }).filter(row => row.length > 1);

    if (rows.length < 2) return null;

    const headers = rows[0];
    const data = rows.slice(1).map(row => {
      const obj = {};
      headers.forEach((header, idx) => {
        obj[header] = row[idx] || '';
      });
      return obj;
    });

    return {
      name: this.getTableName() + '_table',
      columns: headers,
      data: data,
      rowCount: data.length
    };
  }

  /**
   * Detect key-value pairs pattern
   */
  detectKeyValuePattern(content) {
    const lines = content.split('\n');
    const kvPattern = /^([A-Za-z\s]+):\s*(.+)$/;
    const matches = lines.filter(l => kvPattern.test(l.trim()));
    
    return matches.length >= 3;
  }

  /**
   * Parse key-value pairs
   */
  parseKeyValuePattern(content) {
    const lines = content.split('\n');
    const kvPattern = /^([A-Za-z\s]+):\s*(.+)$/;
    
    const pairs = [];
    for (const line of lines) {
      const match = line.trim().match(kvPattern);
      if (match) {
        pairs.push({
          key: match[1].trim(),
          value: match[2].trim()
        });
      }
    }

    if (pairs.length < 3) return null;

    return {
      name: this.getTableName() + '_keyvalue',
      columns: ['key', 'value'],
      data: pairs,
      rowCount: pairs.length
    };
  }

  /**
   * Detect list pattern
   */
  detectListPattern(content) {
    const lines = content.split('\n');
    const listPattern = /^[\-\*\•\d+\.)]\s+(.+)$/;
    const matches = lines.filter(l => listPattern.test(l.trim()));
    
    return matches.length >= 5;
  }

  /**
   * Parse list pattern
   */
  parseListPattern(content) {
    const lines = content.split('\n');
    const listPattern = /^[\-\*\•\d+\.)]\s+(.+)$/;
    
    const items = [];
    let index = 1;
    
    for (const line of lines) {
      const match = line.trim().match(listPattern);
      if (match) {
        items.push({
          index: index++,
          item: match[1].trim()
        });
      }
    }

    if (items.length < 5) return null;

    return {
      name: this.getTableName() + '_list',
      columns: ['index', 'item'],
      data: items,
      rowCount: items.length
    };
  }

  getTableName() {
    const path = require('path');
    const basename = path.basename(this.filePath, path.extname(this.filePath));
    return basename.replace(/[^a-z0-9_]/gi, '_').toLowerCase();
  }
}

module.exports = TextParser;
