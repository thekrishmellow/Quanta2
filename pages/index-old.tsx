import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/router';
import AppShell from '@/components/AppShell';
import SmartDropzone from '@/components/SmartDropzone';

import ConflictResolutionModal from '@/components/ConflictResolutionModal';
import { ArrowRight, Zap, Shield, Database, Layers, FolderOpen, Upload as UploadIcon, Download } from 'lucide-react';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 100, damping: 20 },
  },
};

export default function Home() {
  const [showConflict, setShowConflict] = useState(false);
  const [stats, setStats] = useState({
    totalFiles: 0,
    totalSize: 0,
    structuredPercent: 0,
    categories: {}
  });
  const [recentFiles, setRecentFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch('/api/files/list');
        const data = await response.json();
        
        if (data.success) {
          setStats(data.statistics);
          setRecentFiles(data.files.slice(0, 5));
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
        // Set empty data if API fails
        setStats({
          totalFiles: 0,
          totalSize: 0,
          structuredPercent: 0,
          categories: {}
        });
        setRecentFiles([]);
      } finally {
        setLoading(false);
      }
    }
    
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <AppShell>
      <motion.div 
        className="space-y-16"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Hero Section */}
        <motion.section className="text-center mb-12 pt-8" variants={itemVariants}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, type: 'spring' }}
            className="mb-8"
          >
            <h1 className="text-6xl md:text-7xl font-bold tracking-tighter bg-gradient-to-r from-[#007AFF] via-[#1D1D1F] to-[#007AFF] bg-clip-text text-transparent mb-4">
              Quantum LocalSort
            </h1>
            <div className="h-1 w-24 mx-auto bg-gradient-to-r from-[#007AFF] to-transparent rounded-full mb-6" />
          </motion.div>
          
          <motion.div 
            className="max-w-4xl mx-auto mb-12"
            variants={itemVariants}
          >
            <p className="text-xl md:text-2xl text-slate-600 leading-relaxed mb-6">
              A cognitive storage engine with intelligent deduplication, classification, and organization.
            </p>
            <div className="flex flex-wrap justify-center gap-4 mb-8">
              <span className="px-4 py-2 bg-blue-100 text-blue-700 rounded-full font-semibold text-sm">
                🔒 Offline-first
              </span>
              <span className="px-4 py-2 bg-green-100 text-green-700 rounded-full font-semibold text-sm">
                ⚡ Lightning fast
              </span>
              <span className="px-4 py-2 bg-purple-100 text-purple-700 rounded-full font-semibold text-sm">
                🧠 AI-powered
              </span>
              <span className="px-4 py-2 bg-orange-100 text-orange-700 rounded-full font-semibold text-sm">
                🔗 Zero duplicates
              </span>
            </div>
          </motion.div>

          {/* SMART DROPBOX SECTION */}
          <motion.div 
            variants={itemVariants}
            className="relative max-w-6xl mx-auto"
          >
            {/* Header */}
            <div className="text-center mb-8">
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-full font-bold text-lg mb-4 shadow-lg"
              >
                <UploadIcon className="w-6 h-6" />
                SMART DROPBOX - AI POWERED
              </motion.div>
              <h3 className="text-2xl font-bold text-[#1D1D1F] mb-2">Intelligent File Processing</h3>
              <p className="text-slate-600 max-w-2xl mx-auto">
                Drop any file type and watch our AI engine automatically categorize, structure, and optimize your data
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Main Dropzone */}
              <div className="lg:col-span-2">
                <div className="relative">
                  <div className="absolute -inset-4 bg-gradient-to-r from-blue-500 via-purple-500 to-green-500 rounded-3xl blur-xl opacity-20 animate-pulse" />
                  <div className="relative bg-white/80 backdrop-blur-sm rounded-3xl p-8 border-2 border-dashed border-blue-300">
                    <SmartDropzone />
                    
                    {/* Processing Pipeline */}
                    <div className="mt-6 grid grid-cols-5 gap-4 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                          <Zap className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xs font-medium text-slate-600">SHA256 Hash</span>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
                          <Layers className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xs font-medium text-slate-600">Deduplicate</span>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
                          <Database className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xs font-medium text-slate-600">AI Classify</span>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
                          <Shield className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xs font-medium text-slate-600">Atomic Store</span>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl flex items-center justify-center">
                          <Database className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xs font-medium text-slate-600">SQL Index</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Classification Preview */}
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                  <h4 className="font-bold text-lg text-[#1D1D1F] mb-4 flex items-center gap-2">
                    <Database className="w-5 h-5 text-[#007AFF]" />
                    Auto-Classification
                  </h4>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                          <span className="text-white text-xs font-bold">📊</span>
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-[#1D1D1F]">Structured Data</p>
                          <p className="text-xs text-slate-500">CSV, JSON, Excel, XML</p>
                        </div>
                      </div>
                      <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded">
                        {stats.structuredPercent}%
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gray-500 rounded-lg flex items-center justify-center">
                          <span className="text-white text-xs font-bold">📄</span>
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-[#1D1D1F]">Unstructured Data</p>
                          <p className="text-xs text-slate-500">Docs, Images, Videos</p>
                        </div>
                      </div>
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                        {100 - stats.structuredPercent}%
                      </span>
                    </div>

                    <div className="p-3 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-200">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 bg-purple-500 rounded-md flex items-center justify-center">
                          <span className="text-white text-xs">🧠</span>
                        </div>
                        <p className="font-semibold text-sm text-purple-800">AI Categories</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {Object.entries(stats.categories || {}).slice(0, 4).map(([cat, count]: [string, any]) => (
                          <span key={cat} className="px-2 py-1 bg-white/70 text-purple-700 text-xs font-medium rounded capitalize">
                            {cat}: {count}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* SQL Database Schema */}
                <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 text-white shadow-xl">
                  <h4 className="font-bold text-lg mb-4 flex items-center gap-2">
                    <Database className="w-5 h-5 text-green-400" />
                    SQL Schema
                  </h4>
                  <div className="bg-black/30 rounded-lg p-4 font-mono text-xs">
                    <div className="text-green-400">CREATE TABLE files (</div>
                    <div className="ml-2 text-blue-300">id INTEGER PRIMARY KEY,</div>
                    <div className="ml-2 text-blue-300">checksum TEXT UNIQUE,</div>
                    <div className="ml-2 text-blue-300">category TEXT,</div>
                    <div className="ml-2 text-yellow-300">is_structured INTEGER,</div>
                    <div className="ml-2 text-purple-300">tags TEXT,</div>
                    <div className="ml-2 text-pink-300">size INTEGER,</div>
                    <div className="ml-2 text-blue-300">created_at TEXT</div>
                    <div className="text-green-400">);</div>
                    
                    <div className="mt-3 text-gray-400">-- Indexes for fast queries</div>
                    <div className="text-orange-300">CREATE INDEX idx_category;</div>
                    <div className="text-orange-300">CREATE INDEX idx_structured;</div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.section>

        {/* LocalSort Features Grid */}
        <motion.section variants={itemVariants} className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-50 via-purple-50 to-green-50 rounded-3xl -m-8" />
          <div className="relative z-10 p-8">
            <div className="text-center mb-12">
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 20, repeat: Infinity, linear: true }}
                className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4"
              >
                <Zap className="w-8 h-8 text-white" />
              </motion.div>
              <h2 className="text-4xl font-bold tracking-tight text-[#1D1D1F] mb-4">LocalSort Engine</h2>
              <p className="text-xl text-slate-600 max-w-3xl mx-auto">
                Every file is processed through our secure, offline-first pipeline with military-grade security
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl mx-auto">
              <motion.div 
                whileHover={{ y: -8, scale: 1.05, rotateY: 5 }}
                className="bg-white rounded-3xl border-2 border-blue-100 p-8 shadow-xl hover:shadow-2xl transition-all group"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Zap className="w-8 h-8 text-white" />
                </div>
                <h3 className="font-bold text-xl text-[#1D1D1F] mb-3">SHA256 Hashing</h3>
                <p className="text-slate-600 leading-relaxed">Streaming checksums compute file integrity in real-time for bulletproof deduplication</p>
                <div className="mt-4 p-3 bg-blue-50 rounded-xl">
                  <p className="text-xs text-blue-700 font-medium">✓ Memory efficient • ✓ Cryptographically secure</p>
                </div>
              </motion.div>

              <motion.div 
                whileHover={{ y: -8, scale: 1.05, rotateY: 5 }}
                className="bg-white rounded-3xl border-2 border-green-100 p-8 shadow-xl hover:shadow-2xl transition-all group"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Layers className="w-8 h-8 text-white" />
                </div>
                <h3 className="font-bold text-xl text-[#1D1D1F] mb-3">Smart Deduplication</h3>
                <p className="text-slate-600 leading-relaxed">Hardlinks eliminate duplicate files automatically, saving storage while maintaining access</p>
                <div className="mt-4 p-3 bg-green-50 rounded-xl">
                  <p className="text-xs text-green-700 font-medium">✓ Instant space savings • ✓ Zero data loss</p>
                </div>
              </motion.div>

              <motion.div 
                whileHover={{ y: -8, scale: 1.05, rotateY: 5 }}
                className="bg-white rounded-3xl border-2 border-purple-100 p-8 shadow-xl hover:shadow-2xl transition-all group"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Database className="w-8 h-8 text-white" />
                </div>
                <h3 className="font-bold text-xl text-[#1D1D1F] mb-3">SQLite Index</h3>
                <p className="text-slate-600 leading-relaxed">Lightning-fast local database indexes every file with metadata for instant retrieval</p>
                <div className="mt-4 p-3 bg-purple-50 rounded-xl">
                  <p className="text-xs text-purple-700 font-medium">✓ Offline-first • ✓ Instant search</p>
                </div>
              </motion.div>

              <motion.div 
                whileHover={{ y: -8, scale: 1.05, rotateY: 5 }}
                className="bg-white rounded-3xl border-2 border-orange-100 p-8 shadow-xl hover:shadow-2xl transition-all group"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <Shield className="w-8 h-8 text-white" />
                </div>
                <h3 className="font-bold text-xl text-[#1D1D1F] mb-3">Atomic Operations</h3>
                <p className="text-slate-600 leading-relaxed">Every file operation is atomic with rollback support - no partial states, ever</p>
                <div className="mt-4 p-3 bg-orange-50 rounded-xl">
                  <p className="text-xs text-orange-700 font-medium">✓ Transaction log • ✓ Full rollback</p>
                </div>
              </motion.div>
            </div>
          </div>
        </motion.section>

        {/* Live Stats */}
        <motion.section variants={itemVariants}>
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-full font-semibold mb-4">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              Live Data
            </div>
            <h2 className="text-4xl font-bold tracking-tight text-[#1D1D1F] mb-4">Real-Time Statistics</h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Watch your file index grow in real-time as LocalSort processes and organizes your data
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto mb-8">
            <motion.div 
              whileHover={{ y: -8, scale: 1.02 }}
              className="relative bg-gradient-to-br from-blue-500 to-blue-600 rounded-3xl p-8 shadow-2xl text-center overflow-hidden group"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, linear: true }}
                className="w-16 h-16 border-4 border-white/30 border-t-white rounded-full mx-auto mb-4"
              />
              <h3 className="text-5xl font-bold text-white mb-2">
                {loading ? (
                  <motion.div 
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="w-20 h-12 bg-white/20 rounded mx-auto"
                  />
                ) : (
                  <motion.span
                    key={stats.totalFiles}
                    initial={{ scale: 1.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 200 }}
                  >
                    {stats.totalFiles.toLocaleString()}
                  </motion.span>
                )}
              </h3>
              <p className="text-blue-100 text-lg font-medium mb-2">Files Indexed</p>
              <p className="text-blue-200 text-sm">Updates every 5 seconds</p>
            </motion.div>

            <motion.div 
              whileHover={{ y: -8, scale: 1.02 }}
              className="relative bg-gradient-to-br from-green-500 to-green-600 rounded-3xl p-8 shadow-2xl text-center overflow-hidden group"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Database className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-5xl font-bold text-white mb-2">
                {loading ? (
                  <motion.div 
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="w-24 h-12 bg-white/20 rounded mx-auto"
                  />
                ) : (
                  <motion.span
                    key={stats.totalSize}
                    initial={{ scale: 1.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 200 }}
                  >
                    {formatBytes(stats.totalSize)}
                  </motion.span>
                )}
              </h3>
              <p className="text-green-100 text-lg font-medium mb-2">Total Storage</p>
              <p className="text-green-200 text-sm">Deduplicated & organized</p>
            </motion.div>

            <motion.div 
              whileHover={{ y: -8, scale: 1.02 }}
              className="relative bg-gradient-to-br from-purple-500 to-purple-600 rounded-3xl p-8 shadow-2xl text-center overflow-hidden group"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Layers className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-5xl font-bold text-white mb-2">
                {loading ? (
                  <motion.div 
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="w-16 h-12 bg-white/20 rounded mx-auto"
                  />
                ) : (
                  <motion.span
                    key={stats.structuredPercent}
                    initial={{ scale: 1.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 200 }}
                  >
                    {stats.structuredPercent}%
                  </motion.span>
                )}
              </h3>
              <p className="text-purple-100 text-lg font-medium mb-2">Structured Data</p>
              <p className="text-purple-200 text-sm">Auto-classified CSV, JSON, Excel</p>
            </motion.div>
          </div>
        </motion.section>



        {/* Quick Actions - Upload & Retrieve */}
        <motion.section variants={itemVariants}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Upload Card */}
            <motion.div 
              whileHover={{ y: -6, scale: 1.02 }}
              className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-3xl p-8 shadow-xl cursor-pointer text-white relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <div className="relative">
                <UploadIcon className="w-12 h-12 mb-4" />
                <h3 className="text-2xl font-bold mb-2">Upload Files</h3>
                <p className="text-blue-100 mb-4">
                  Drop files above or click to browse. Each file is:
                </p>
                <ul className="space-y-2 text-sm text-blue-100">
                  <li>✓ SHA256 hashed for integrity</li>
                  <li>✓ Auto-classified by type</li>
                  <li>✓ Deduplicated to save space</li>
                  <li>✓ Indexed in SQLite database</li>
                </ul>
                <div className="mt-6 inline-block px-4 py-2 bg-white/20 rounded-full text-sm font-semibold">
                  {stats.totalFiles} files indexed
                </div>
              </div>
            </motion.div>

            {/* Retrieve Card */}
            <motion.div 
              whileHover={{ y: -6, scale: 1.02 }}
              onClick={() => router.push('/files')}
              className="bg-gradient-to-br from-green-500 to-green-600 rounded-3xl p-8 shadow-xl cursor-pointer text-white relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
              <div className="relative">
                <FolderOpen className="w-12 h-12 mb-4" />
                <h3 className="text-2xl font-bold mb-2">Browse & Retrieve</h3>
                <p className="text-green-100 mb-4">
                  Access all your indexed files with powerful tools:
                </p>
                <ul className="space-y-2 text-sm text-green-100">
                  <li>✓ Search by name, category, or tag</li>
                  <li>✓ Filter by type (structured/unstructured)</li>
                  <li>✓ View file details & checksums</li>
                  <li>✓ Open files directly from browser</li>
                </ul>
                <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-white/20 rounded-full text-sm font-semibold">
                  Open File Browser
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
          </div>
        </motion.section>

        {/* Recent Files */}
        {recentFiles.length > 0 && (
          <motion.section variants={itemVariants}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold tracking-tight text-[#1D1D1F]">Recent Files</h2>
              <motion.button
                whileHover={{ scale: 1.05 }}
                onClick={() => router.push('/files')}
                className="px-4 py-2 bg-[#007AFF] text-white font-semibold rounded-xl hover:shadow-lg transition-all flex items-center gap-2"
              >
                View All Files
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </div>
            <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">
              <div className="space-y-3">
                {recentFiles.map((file: any, idx) => (
                  <motion.div
                    key={file.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    onClick={() => router.push('/files')}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-transparent rounded-lg hover:bg-blue-50/70 transition-colors cursor-pointer group"
                  >
                    <div className="flex-1">
                      <p className="font-semibold text-[#1D1D1F] group-hover:text-[#007AFF] transition-colors">
                        {file.original_path.split('/').pop()}
                      </p>
                      <p className="text-sm text-slate-500">
                        {file.category} • {file.tags ? JSON.parse(file.tags).join(', ') : 'general'} • {formatBytes(file.size)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        file.is_structured ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {file.is_structured ? 'Structured' : 'Unstructured'}
                      </span>
                      {file.is_reference && (
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700">
                          Deduplicated
                        </span>
                      )}
                      <Download className="w-4 h-4 text-slate-400 group-hover:text-[#007AFF] transition-colors" />
                    </div>
                  </motion.div>
                ))}
              </div>
              <div className="mt-6 pt-6 border-t border-gray-100 text-center">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  onClick={() => router.push('/files')}
                  className="inline-flex items-center gap-2 text-[#007AFF] font-semibold hover:underline"
                >
                  Browse all {stats.totalFiles} files in File Browser
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </div>
            </div>
          </motion.section>
        )}

        {/* Empty State - No Files Yet */}
        {recentFiles.length === 0 && !loading && (
          <motion.section variants={itemVariants}>
            <div className="max-w-2xl mx-auto bg-gradient-to-br from-blue-50 to-purple-50 rounded-3xl border border-gray-200 p-12 text-center">
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
                <UploadIcon className="w-8 h-8 text-[#007AFF]" />
              </div>
              <h3 className="text-2xl font-bold text-[#1D1D1F] mb-3">Ready to Start</h3>
              <p className="text-slate-600 mb-6">
                Upload your first file to see LocalSort in action!<br/>
                SHA256 hashing, deduplication, and smart classification await.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="px-6 py-3 bg-[#007AFF] text-white font-semibold rounded-xl hover:shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <UploadIcon className="w-5 h-5" />
                  Upload Files
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={() => router.push('/files')}
                  className="px-6 py-3 bg-white text-[#007AFF] font-semibold rounded-xl border-2 border-[#007AFF] hover:shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <FolderOpen className="w-5 h-5" />
                  Open File Browser
                </motion.button>
              </div>
            </div>
          </motion.section>
        )}



        {/* CTA Button */}
        <motion.section 
          className="text-center py-8"
          variants={itemVariants}
        >
          <motion.button
            onClick={() => setShowConflict(true)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="group inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-[#007AFF] to-[#0051D5] text-white font-bold rounded-full shadow-xl hover:shadow-2xl transition-all relative"
          >
            <motion.div
              className="absolute inset-0 rounded-full bg-[#007AFF] opacity-0"
              animate={{ opacity: [0, 0.1, 0] }}
              transition={{ repeat: Infinity, duration: 2 }}
            />
            <span className="relative">Explore AI Resolution</span>
            <motion.span
              className="relative"
              animate={{ x: [0, 4, 0] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              <ArrowRight className="w-5 h-5" />
            </motion.span>
          </motion.button>
        </motion.section>
      </motion.div>

      {/* Time Travel Control Bar */}


      {/* Conflict Resolution Modal */}
      <ConflictResolutionModal
        open={showConflict}
        onMerge={() => setShowConflict(false)}
        textA="The document discusses quantum computing applications in healthcare and finance sectors with significant potential."
        textB="The document discusses quantum computing applications in healthcare and energy sectors with major implications."
      />
    </AppShell>
  );
}
