const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Compute streaming SHA256 checksum for a file
 * @param {string} filePath - Path to file
 * @returns {Promise<string>} - Hex checksum
 */
async function computeSHA256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

/**
 * Get file stats
 */
async function getFileStats(filePath) {
  const stats = await fs.promises.stat(filePath);
  return {
    size: stats.size,
    created: stats.birthtime,
    modified: stats.mtime
  };
}

/**
 * Safe atomic file move with fallback
 */
async function atomicMove(sourcePath, destPath) {
  const tempPath = `${destPath}.tmp`;
  
  try {
    // Copy to temp location
    await fs.promises.copyFile(sourcePath, tempPath);
    
    // Sync to disk
    const fd = await fs.promises.open(tempPath, 'r');
    await fd.sync();
    await fd.close();
    
    // Atomic rename (same filesystem)
    try {
      await fs.promises.rename(tempPath, destPath);
    } catch (renameErr) {
      // Cross-volume or permission issue - use copy + verify
      await fs.promises.copyFile(tempPath, destPath);
      const sourceHash = await computeSHA256(sourcePath);
      const destHash = await computeSHA256(destPath);
      
      if (sourceHash !== destHash) {
        throw new Error('File verification failed after copy');
      }
      
      await fs.promises.unlink(tempPath);
    }
    
    // Delete original
    await fs.promises.unlink(sourcePath);
    
    return { success: true, path: destPath };
  } catch (error) {
    // Cleanup temp file
    try {
      await fs.promises.unlink(tempPath);
    } catch {}
    
    throw error;
  }
}

/**
 * Create hardlink or reference
 */
async function createHardlinkOrReference(sourcePath, destPath) {
  try {
    await fs.promises.link(sourcePath, destPath);
    return { type: 'hardlink', path: destPath };
  } catch (error) {
    // Hardlink failed (cross-volume, APFS limit, etc.)
    return { type: 'reference', canonicalPath: sourcePath };
  }
}

module.exports = {
  computeSHA256,
  getFileStats,
  atomicMove,
  createHardlinkOrReference
};
