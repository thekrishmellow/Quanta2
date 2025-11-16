import fs from 'fs';
import path from 'path';
import { initDatabase } from '../../../lib/database.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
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

    const filePath = file.managed_path;

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Physical file not found' });
    }

    console.log(`📥 Downloading file: ${file.original_path}`);

    // Get original filename
    const originalFilename = file.original_path.split('/').pop();

    // Set headers for download
    res.setHeader('Content-Disposition', `attachment; filename="${originalFilename}"`);
    res.setHeader('Content-Type', 'application/octet-stream');

    // Stream file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

    // Log operation
    db.prepare(`
      INSERT INTO operations (operation, file_id, metadata)
      VALUES (?, ?, ?)
    `).run('file_downloaded', id, JSON.stringify({ 
      original_path: file.original_path 
    }));

    console.log(`✅ File download initiated: ${originalFilename}`);
  } catch (error) {
    console.error('❌ Error downloading file:', error);
    res.status(500).json({
      error: 'Failed to download file',
      details: error.message
    });
  }
}
