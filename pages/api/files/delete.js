import fs from 'fs/promises';
import { initDatabase } from '../../../lib/database.js';

export default async function handler(req, res) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { id } = req.query;

  if (!id) {
    return res.status(400).json({ error: 'File ID is required' });
  }

  try {
    const db = initDatabase();

    // Get file info
    const file = db.prepare('SELECT * FROM files WHERE id = ?').get(id);

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    console.log(`🗑️  Deleting file: ${file.original_path}`);

    // Delete physical file (only if not a reference)
    if (!file.is_reference) {
      try {
        await fs.unlink(file.managed_path);
        console.log(`✅ Physical file deleted: ${file.managed_path}`);
      } catch (error) {
        console.warn(`⚠️  Could not delete physical file: ${error.message}`);
      }
    } else {
      console.log(`ℹ️  Skipping physical deletion (file is a reference)`);
    }

    // Delete from database
    const deleteResult = db.prepare('DELETE FROM files WHERE id = ?').run(id);
    console.log(`✅ Database record deleted for ID: ${id}`);

    // Log operation
    try {
      db.prepare(`
        INSERT INTO operations (operation, file_id, metadata)
        VALUES (?, ?, ?)
      `).run('file_deleted', id, JSON.stringify({ 
        original_path: file.original_path,
        managed_path: file.managed_path 
      }));
    } catch (opError) {
      console.warn('Failed to log operation:', opError.message);
    }

    return res.status(200).json({
      success: true,
      message: 'File deleted successfully',
      file: {
        id: file.id,
        original_path: file.original_path
      }
    });
  } catch (error) {
    console.error('❌ Error deleting file:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to delete file',
      details: error.message
    });
  }
}
