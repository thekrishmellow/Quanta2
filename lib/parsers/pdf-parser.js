const BaseParser = require('./base-parser');
const TextParser = require('./text-parser');
const JSONParser = require('./json-parser');

/**
 * Enhanced PDF Parser
 * Extracts text from PDF and intelligently detects JSON, tables, and structured data
 */
class PDFParser extends BaseParser {
  async hasStructuredData() {
    try {
      const text = await this.extractText();
      if (!text || text.trim().length === 0) {
        console.log('⚠️  PDF has no extractable text');
        return false;
      }

      console.log(`📄 Extracted ${text.length} characters from PDF`);
      
      // Check for JSON structures
      if (this.detectJSON(text)) {
        console.log('✅ JSON structure detected in PDF');
        return true;
      }

      // Check for CSV-like structures
      if (this.detectCSVPattern(text)) {
        console.log('✅ CSV pattern detected in PDF');
        return true;
      }

      // Use TextParser to detect other structured patterns
      const textParser = new TextParser(this.filePath, Buffer.from(text));
      const hasPattern = await textParser.hasStructuredData();
      
      if (hasPattern) {
        console.log('✅ Structured pattern detected in PDF text');
      } else {
        console.log('ℹ️  No structured data patterns found in PDF');
      }
      
      return hasPattern;
    } catch (error) {
      console.error('PDF structure detection error:', error);
      return false;
    }
  }

  async parse() {
    try {
      const text = await this.extractText();
      
      if (!text || text.trim().length === 0) {
        console.log('❌ No text extracted from PDF');
        this.structuredData = { tables: [] };
        return this.structuredData;
      }

      console.log(`🔍 Analyzing ${text.length} characters of PDF text...`);
      const tables = [];

      // Try to extract JSON first
      const jsonData = this.extractJSON(text);
      if (jsonData && jsonData.length > 0) {
        console.log(`📊 Found ${jsonData.length} JSON object(s) in PDF`);
        
        for (let i = 0; i < jsonData.length; i++) {
          try {
            const jsonParser = new JSONParser(this.filePath, Buffer.from(JSON.stringify(jsonData[i])));
            const parsed = await jsonParser.parse();
            
            if (parsed && parsed.tables) {
              parsed.tables.forEach(table => {
                table.name = `pdf_json_${i}_${table.name}`;
                tables.push(table);
              });
            }
          } catch (err) {
            console.error(`Error parsing JSON object ${i}:`, err);
          }
        }
      }

      // Try to extract CSV-like data
      const csvData = this.extractCSVPattern(text);
      if (csvData) {
        console.log('📊 CSV pattern extracted from PDF');
        tables.push(csvData);
      }

      // Use TextParser to extract other structured data
      const textParser = new TextParser(this.filePath, Buffer.from(text));
      const textParsed = await textParser.parse();
      
      if (textParsed && textParsed.tables) {
        console.log(`📊 TextParser found ${textParsed.tables.length} table(s)`);
        textParsed.tables.forEach(table => {
          table.name = `pdf_${table.name}`;
          tables.push(table);
        });
      }

      this.structuredData = {
        tables: tables,
        metadata: {
          originalFormat: 'pdf',
          extractedText: true,
          textLength: text.length,
          encoding: 'utf-8'
        }
      };

      console.log(`✅ PDF parsing complete: ${tables.length} table(s) extracted`);
      return this.structuredData;
    } catch (error) {
      console.error('PDF parsing error:', error);
      this.structuredData = { tables: [] };
      return this.structuredData;
    }
  }

  /**
   * Detect if text contains JSON structures
   */
  detectJSON(text) {
    // Look for JSON arrays or objects
    const jsonArrayPattern = /\[\s*\{[\s\S]*?\}\s*\]/;
    const jsonObjectPattern = /\{[\s\S]*?"[\w]+"[\s\S]*?:[\s\S]*?\}/;
    
    return jsonArrayPattern.test(text) || jsonObjectPattern.test(text);
  }

  /**
   * Extract JSON from text
   */
  extractJSON(text) {
    const jsonObjects = [];
    
    // Try to find JSON arrays
    const arrayPattern = /\[\s*\{[\s\S]*?\}\s*\]/g;
    let match;
    
    while ((match = arrayPattern.exec(text)) !== null) {
      try {
        const parsed = JSON.parse(match[0]);
        if (Array.isArray(parsed) && parsed.length > 0) {
          jsonObjects.push(parsed);
        }
      } catch (e) {
        // Invalid JSON, skip
      }
    }
    
    return jsonObjects;
  }

  /**
   * Detect CSV-like patterns
   */
  detectCSVPattern(text) {
    const lines = text.split('\n').filter(l => l.trim());
    if (lines.length < 3) return false;
    
    // Check for comma-separated values with consistent column count
    const firstLine = lines[0];
    const commaCount = (firstLine.match(/,/g) || []).length;
    
    if (commaCount < 2) return false;
    
    // Check if multiple lines have similar comma counts
    let matchingLines = 0;
    for (let i = 1; i < Math.min(5, lines.length); i++) {
      const count = (lines[i].match(/,/g) || []).length;
      if (Math.abs(count - commaCount) <= 1) {
        matchingLines++;
      }
    }
    
    return matchingLines >= 2;
  }

  /**
   * Extract CSV pattern from text
   */
  extractCSVPattern(text) {
    const lines = text.split('\n').filter(l => l.trim());
    if (lines.length < 3) return null;
    
    const firstLine = lines[0];
    const commaCount = (firstLine.match(/,/g) || []).length;
    
    if (commaCount < 2) return null;
    
    const headers = firstLine.split(',').map(h => h.trim());
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      if (values.length === headers.length) {
        const row = {};
        headers.forEach((header, idx) => {
          row[header] = values[idx]?.trim() || '';
        });
        data.push(row);
      }
    }
    
    if (data.length === 0) return null;
    
    return {
      name: this.getTableName() + '_csv',
      columns: headers,
      data: data,
      rowCount: data.length
    };
  }

  /**
   * Extract text from PDF
   * Uses pdf-parse if available, fallback to basic extraction
   */
  async extractText() {
    try {
      // Try using pdf-parse library if available
      try {
        const pdfParse = require('pdf-parse');
        const pdfData = await pdfParse(this.fileBuffer);
        console.log(`📄 pdf-parse extracted ${pdfData.text.length} chars, ${pdfData.numpages} pages`);
        return pdfData.text;
      } catch (libError) {
        console.log('ℹ️  pdf-parse not available, using basic extraction');
      }

      // Fallback to basic extraction
      const content = this.fileBuffer.toString('latin1');
      
      // Extract text between BT (Begin Text) and ET (End Text) markers
      const textBlocks = [];
      const btPattern = /BT\s+(.*?)\s+ET/gs;
      let match;

      while ((match = btPattern.exec(content)) !== null) {
        const block = match[1];
        
        // Extract text from Tj and TJ operators
        const tjPattern = /\((.*?)\)\s*Tj/g;
        let tjMatch;
        while ((tjMatch = tjPattern.exec(block)) !== null) {
          textBlocks.push(tjMatch[1]);
        }
        
        // Also extract text from TJ arrays
        const tjArrayPattern = /\[(.*?)\]\s*TJ/g;
        while ((tjMatch = tjArrayPattern.exec(block)) !== null) {
          const arrayContent = tjMatch[1];
          const textPattern = /\((.*?)\)/g;
          let textMatch;
          while ((textMatch = textPattern.exec(arrayContent)) !== null) {
            textBlocks.push(textMatch[1]);
          }
        }
      }

      const text = textBlocks
        .join('\n')
        .replace(/\\([0-9]{3})/g, (match, octal) => String.fromCharCode(parseInt(octal, 8)))
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '\r')
        .replace(/\\t/g, '\t')
        .replace(/\\\\/g, '\\')
        .replace(/\\([()])/g, '$1');

      console.log(`📄 Basic extraction got ${text.length} characters`);
      return text;
    } catch (error) {
      console.error('PDF text extraction error:', error);
      return '';
    }
  }

  getTableName() {
    const path = require('path');
    const basename = path.basename(this.filePath, path.extname(this.filePath));
    return basename.replace(/[^a-z0-9_]/gi, '_').toLowerCase();
  }
}

module.exports = PDFParser;
