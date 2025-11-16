import { initDatabase } from '../../../lib/database.js';
import ParserFactory from '../../../lib/parsers/parser-factory';

/**
 * Reparse an existing file
 * This allows re-parsing files that were uploaded before the parsing system existed
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const { fileId } = req.body;

  if (!fileId) {
    return res.status(400).json({ success: false, error: 'File ID required' });
  }

  try {
    const db = initDatabase();
    
    // Get file from database
    const file = db.prepare('SELECT * FROM files WHERE id = ?').get(fileId);

    if (!file) {
      return res.status(404).json({ success: false, error: 'File not found' });
    }

    console.log(`\n🔄 Reparsing file: ${file.original_path}`);
    console.log(`   Path: ${file.managed_path}`);

    // Parse the file
    const parseResult = await ParserFactory.parseAndSaveToDatabase(file.managed_path, db);

    if (parseResult.success && parseResult.createdTables) {
      console.log(`✅ Reparse successful: ${parseResult.createdTables.length} table(s) created`);
      
      return res.status(200).json({
        success: true,
        fileName: file.original_path,
        parsed: parseResult,
        message: `Successfully reparsed and created ${parseResult.createdTables.length} table(s)`
      });
    } else {
      console.log(`ℹ️  No structured data found in file`);
      
      return res.status(200).json({
        success: true,
        fileName: file.original_path,
        parsed: parseResult,
        message: parseResult.message || 'No structured data detected'
      });
    }

  } catch (error) {
    console.error('Reparse error:', error);
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
}
