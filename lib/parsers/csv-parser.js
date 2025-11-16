const BaseParser = require('./base-parser');

/**
 * CSV Parser
 * Parses CSV files and extracts structured data
 */
class CSVParser extends BaseParser {
  async hasStructuredData() {
    return true; // CSV is always structured
  }

  async parse() {
    try {
      const content = this.fileBuffer.toString('utf-8');
      const lines = content.split(/\r?\n/).filter(line => line.trim());

      if (lines.length < 2) {
        this.structuredData = { tables: [] };
        return this.structuredData;
      }

      // Detect delimiter
      const delimiter = this.detectDelimiter(lines[0]);
      
      // Parse header
      const headers = this.parseLine(lines[0], delimiter);
      
      // Parse data rows
      const data = [];
      for (let i = 1; i < lines.length; i++) {
        const values = this.parseLine(lines[i], delimiter);
        if (values.length === headers.length) {
          const row = {};
          headers.forEach((header, idx) => {
            row[header] = values[idx];
          });
          data.push(row);
        }
      }

      this.structuredData = {
        tables: [{
          name: this.getTableName(),
          columns: headers,
          data: data,
          rowCount: data.length
        }],
        metadata: {
          delimiter,
          encoding: 'utf-8',
          hasHeader: true
        }
      };

      return this.structuredData;
    } catch (error) {
      console.error('CSV parsing error:', error);
      this.structuredData = { tables: [] };
      return this.structuredData;
    }
  }

  detectDelimiter(line) {
    const delimiters = [',', ';', '\t', '|'];
    const counts = delimiters.map(d => ({
      delimiter: d,
      count: (line.match(new RegExp(`\\${d}`, 'g')) || []).length
    }));

    counts.sort((a, b) => b.count - a.count);
    return counts[0].delimiter;
  }

  parseLine(line, delimiter) {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === delimiter && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }

    result.push(current.trim());
    return result;
  }

  getTableName() {
    const path = require('path');
    const basename = path.basename(this.filePath, path.extname(this.filePath));
    return basename.replace(/[^a-z0-9_]/gi, '_').toLowerCase();
  }
}

module.exports = CSVParser;
