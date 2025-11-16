import { NextApiRequest, NextApiResponse } from 'next';
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import os from 'os';

interface JsonAnalysisResult {
  success: boolean;
  schema?: {
    type: string;
    properties: Record<string, any>;
    required: string[];
    tables: Array<{
      name: string;
      columns: Array<{
        name: string;
        type: string;
        nullable: boolean;
        primaryKey?: boolean;
        foreignKey?: string;
      }>;
    }>;
    overview?: {
      totalFields: number;
      nestedObjects: number;
      arrays: number;
      uniqueTypes: number;
    };
    recommendation?: {
      type: string;
      confidence: number;
      reason: string;
    };
    sqlSchema?: string;
  };
  error?: string;
}

function getDbPath() {
  const homeDir = os.homedir();
  const dbDir = path.join(homeDir, 'LocalSortStorage', '.localsort');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  return path.join(dbDir, 'index.sqlite');
}

function initializeDatabase() {
  const dbPath = getDbPath();
  const db = new Database(dbPath);
  
  // Create json_analyses table if it doesn't exist
  db.exec(`
    CREATE TABLE IF NOT EXISTS json_analyses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      original_json TEXT NOT NULL,
      schema_analysis TEXT NOT NULL,
      sql_schema TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  return db;
}

function inferSqlType(value: any): string {
  if (typeof value === 'string') {
    if (value.match(/^\d{4}-\d{2}-\d{2}/)) return 'DATE';
    if (value.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)) return 'TIMESTAMP';
    if (value.length > 255) return 'TEXT';
    return 'VARCHAR(255)';
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'INTEGER' : 'DECIMAL(10,2)';
  }
  if (typeof value === 'boolean') return 'BOOLEAN';
  if (Array.isArray(value)) return 'JSON';
  if (typeof value === 'object') return 'JSON';
  return 'TEXT';
}

function analyzeJsonStructure(data: any, tableName: string = 'main_table'): any {
  if (Array.isArray(data)) {
    // If it's an array, analyze the first item as the schema
    if (data.length === 0) {
      return {
        type: 'array',
        items: { type: 'unknown' },
        tables: [{
          name: tableName,
          columns: [
            { name: 'id', type: 'INTEGER', nullable: false, primaryKey: true },
            { name: 'data', type: 'JSON', nullable: true, primaryKey: false }
          ]
        }]
      };
    }
    
    const firstItem = data[0];
    const itemSchema = analyzeJsonStructure(firstItem, tableName);
    return {
      type: 'array',
      items: itemSchema,
      tables: itemSchema.tables
    };
  }
  
  if (typeof data === 'object' && data !== null) {
    const properties: Record<string, any> = {};
    const required: string[] = [];
    const columns = [
      { name: 'id', type: 'INTEGER', nullable: false, primaryKey: true }
    ];
    
    for (const [key, value] of Object.entries(data)) {
      if (value !== null && value !== undefined) {
        required.push(key);
        
        if (Array.isArray(value)) {
          properties[key] = {
            type: 'array',
            items: value.length > 0 ? analyzeJsonStructure(value[0], `${key}_items`) : { type: 'unknown' }
          };
          // For arrays, create a separate table or use JSON column
          columns.push({ name: key, type: 'JSON', nullable: false, primaryKey: false });
        } else if (typeof value === 'object') {
          properties[key] = analyzeJsonStructure(value, `${key}_nested`);
          columns.push({ name: key, type: 'JSON', nullable: false, primaryKey: false });
        } else {
          properties[key] = { type: typeof value };
          columns.push({ 
            name: key, 
            type: inferSqlType(value), 
            nullable: false,
            primaryKey: false
          });
        }
      } else {
        properties[key] = { type: 'null' };
        columns.push({ name: key, type: 'TEXT', nullable: true, primaryKey: false });
      }
    }
    
    return {
      type: 'object',
      properties,
      required,
      tables: [{
        name: tableName,
        columns
      }]
    };
  }
  
  // Primitive type
  return {
    type: typeof data,
    tables: [{
      name: tableName,
      columns: [
        { name: 'id', type: 'INTEGER', nullable: false, primaryKey: true },
        { name: 'value', type: inferSqlType(data), nullable: false, primaryKey: false }
      ]
    }]
  };
}

function generateSqlSchema(tables: any[]): string {
  return tables.map(table => {
    const columns = table.columns.map((col: any) => {
      let columnDef = `  ${col.name} ${col.type}`;
      if (!col.nullable) columnDef += ' NOT NULL';
      if (col.primaryKey) columnDef += ' PRIMARY KEY';
      if (col.foreignKey) columnDef += ` REFERENCES ${col.foreignKey}`;
      return columnDef;
    }).join(',\n');
    
    return `CREATE TABLE ${table.name} (\n${columns}\n);`;
  }).join('\n\n');
}

function generateOverview(data: any): any {
  let totalFields = 0;
  let nestedObjects = 0;
  let arrays = 0;
  const uniqueTypes = new Set();

  function countFields(obj: any): void {
    if (Array.isArray(obj)) {
      arrays++;
      if (obj.length > 0) countFields(obj[0]);
    } else if (typeof obj === 'object' && obj !== null) {
      nestedObjects++;
      Object.values(obj).forEach(value => {
        totalFields++;
        uniqueTypes.add(typeof value);
        if (typeof value === 'object') {
          countFields(value);
        }
      });
    } else {
      uniqueTypes.add(typeof obj);
    }
  }

  countFields(data);
  
  return {
    totalFields,
    nestedObjects,
    arrays,
    uniqueTypes: uniqueTypes.size
  };
}

function generateRecommendation(data: any): any {
  const isArray = Array.isArray(data);
  const isObject = typeof data === 'object' && data !== null && !isArray;
  
  if (isArray) {
    return {
      type: 'relational',
      confidence: 85,
      reason: 'Array structure suggests relational database with normalized tables'
    };
  } else if (isObject) {
    const hasNestedObjects = Object.values(data).some(v => typeof v === 'object' && v !== null);
    if (hasNestedObjects) {
      return {
        type: 'document',
        confidence: 90,
        reason: 'Complex nested structure better suited for document database (MongoDB, PostgreSQL JSON)'
      };
    } else {
      return {
        type: 'relational',
        confidence: 95,
        reason: 'Flat structure perfect for traditional relational database'
      };
    }
  }
  
  return {
    type: 'key-value',
    confidence: 80,
    reason: 'Simple data structure suitable for key-value store'
  };
}

export default function handler(req: NextApiRequest, res: NextApiResponse<JsonAnalysisResult>) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { jsonData, analysisName = 'Untitled Analysis' } = req.body;
    
    if (!jsonData) {
      return res.status(400).json({ success: false, error: 'No JSON data provided' });
    }

    let parsedData;
    try {
      parsedData = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
    } catch (parseError) {
      return res.status(400).json({ success: false, error: 'Invalid JSON format' });
    }

    const baseSchema = analyzeJsonStructure(parsedData);
    const overview = generateOverview(parsedData);
    const recommendation = generateRecommendation(parsedData);
    const sqlSchema = generateSqlSchema(baseSchema.tables);
    
    const schema = {
      ...baseSchema,
      overview,
      recommendation,
      sqlSchema
    };

    // Store in database
    try {
      const db = initializeDatabase();
      const insertStmt = db.prepare(`
        INSERT INTO json_analyses (name, original_json, schema_analysis, sql_schema)
        VALUES (?, ?, ?, ?)
      `);
      
      const result = insertStmt.run(
        analysisName,
        JSON.stringify(parsedData),
        JSON.stringify(schema),
        sqlSchema
      );
      
      console.log(`📊 JSON analysis stored with ID: ${result.lastInsertRowid}`);
      db.close();
    } catch (dbError) {
      console.error('Database storage error:', dbError);
      // Continue without failing the request
    }
    
    res.status(200).json({ success: true, schema });
  } catch (error) {
    console.error('JSON analysis error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error during JSON analysis' 
    });
  }
}
