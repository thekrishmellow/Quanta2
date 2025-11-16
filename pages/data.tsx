import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import AppShell from '@/components/AppShell';
import { Database, Table, Search, Download, RefreshCw, Trash2, AlertTriangle } from 'lucide-react';

export default function DataPage() {
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [tableData, setTableData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [queryLoading, setQueryLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchTables();
  }, []);

  async function fetchTables() {
    setLoading(true);
    try {
      const response = await fetch('/api/data/tables');
      const data = await response.json();
      
      if (data.success) {
        setTables(data.tables);
        console.log('📊 Found', data.tables.length, 'parsed tables');
      }
    } catch (error) {
      console.error('Error fetching tables:', error);
    } finally {
      setLoading(false);
    }
  }

  async function queryTable(tableName) {
    setQueryLoading(true);
    setSelectedTable(tableName);
    
    try {
      const response = await fetch('/api/data/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableName, limit: 100 })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setTableData(data.data);
        console.log('✅ Loaded', data.count, 'rows from', tableName);
      }
    } catch (error) {
      console.error('Error querying table:', error);
    } finally {
      setQueryLoading(false);
    }
  }

  async function deleteTable(tableName) {
    setDeleting(true);
    
    try {
      const response = await fetch('/api/data/delete-table', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableName })
      });
      
      const data = await response.json();
      
      if (data.success) {
        console.log('✅ Table deleted successfully:', tableName);
        // Refresh tables list
        await fetchTables();
        // Clear selected table if it was deleted
        if (selectedTable === tableName) {
          setSelectedTable(null);
          setTableData([]);
        }
        setDeleteConfirm(null);
      } else {
        console.error('Failed to delete table:', data.error);
        alert('Failed to delete table: ' + data.error);
      }
    } catch (error) {
      console.error('Error deleting table:', error);
      alert('Error deleting table');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-[#1D1D1F] mb-2">
              Parsed Data
            </h1>
            <p className="text-slate-600">
              Automatically extracted structured data from your files
            </p>
          </div>
          <button
            onClick={fetchTables}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl hover:from-purple-600 hover:to-blue-600 transition-all"
          >
            <RefreshCw className="w-5 h-5" />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent"></div>
            <p className="mt-4 text-slate-600">Loading tables...</p>
          </div>
        ) : tables.length === 0 ? (
          <div className="text-center py-20 bg-gradient-to-br from-purple-50 to-blue-50 rounded-3xl border-2 border-dashed border-purple-200">
            <Database className="w-20 h-20 text-purple-300 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-[#1D1D1F] mb-2">No Parsed Data Yet</h3>
            <p className="text-slate-600 mb-6">
              Upload CSV, JSON, or text files to automatically extract structured data
            </p>
            <a
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl hover:from-purple-600 hover:to-blue-600 transition-all"
            >
              Upload Files
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Tables List */}
            <div className="lg:col-span-1 space-y-4">
              <h2 className="text-xl font-bold text-[#1D1D1F] flex items-center gap-2">
                <Table className="w-5 h-5" />
                Tables ({tables.length})
              </h2>
              {tables.map((table) => (
                <motion.div
                  key={table.tableName}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`p-4 rounded-xl transition-all relative ${
                    selectedTable === table.tableName
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg'
                      : 'bg-white border-2 border-slate-200 hover:border-purple-300'
                  }`}
                >
                  <div 
                    onClick={() => queryTable(table.tableName)}
                    className="cursor-pointer"
                  >
                    <h3 className="font-bold mb-2 truncate pr-8">{table.tableName}</h3>
                    <div className="text-sm opacity-90">
                      <p>{table.rowCount} rows</p>
                      <p>{table.columns.length} columns</p>
                    </div>
                  </div>
                  
                  {/* Delete Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteConfirm(table.tableName);
                    }}
                    className={`absolute top-3 right-3 p-1.5 rounded-lg transition-colors ${
                      selectedTable === table.tableName
                        ? 'hover:bg-white/20 text-white/80 hover:text-white'
                        : 'hover:bg-red-100 text-gray-400 hover:text-red-600'
                    }`}
                    title="Delete table"
                  >
                    <Trash2 size={16} />
                  </button>
                </motion.div>
              ))}
            </div>

            {/* Table Data */}
            <div className="lg:col-span-2">
              {selectedTable ? (
                queryLoading ? (
                  <div className="text-center py-20">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent"></div>
                    <p className="mt-4 text-slate-600">Loading data...</p>
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border-2 border-slate-200 overflow-hidden">
                    <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 border-b-2 border-slate-200">
                      <h2 className="text-xl font-bold text-[#1D1D1F]">{selectedTable}</h2>
                      <p className="text-sm text-slate-600">{tableData.length} rows</p>
                    </div>
                    
                    <div className="overflow-x-auto">
                      {tableData.length > 0 ? (
                        <table className="w-full">
                          <thead className="bg-slate-50">
                            <tr>
                              {Object.keys(tableData[0]).map((col) => (
                                <th key={col} className="px-4 py-3 text-left text-sm font-semibold text-slate-700 border-b-2 border-slate-200">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {tableData.map((row, idx) => (
                              <tr key={idx} className="hover:bg-purple-50 transition-colors">
                                {Object.values(row).map((value, i) => (
                                  <td key={i} className="px-4 py-3 text-sm text-slate-700 border-b border-slate-100">
                                    {value !== null ? String(value) : <span className="text-slate-400">NULL</span>}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <div className="p-8 text-center text-slate-500">
                          No data in this table
                        </div>
                      )}
                    </div>
                  </div>
                )
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400">
                  <div className="text-center">
                    <Search className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Select a table to view its data</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Stats */}
        {tables.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-xl p-6">
              <Database className="w-10 h-10 mb-3 opacity-80" />
              <h3 className="text-3xl font-bold mb-1">{tables.length}</h3>
              <p className="text-purple-100">Tables Created</p>
            </div>
            
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl p-6">
              <Table className="w-10 h-10 mb-3 opacity-80" />
              <h3 className="text-3xl font-bold mb-1">
                {tables.reduce((sum, t) => sum + t.rowCount, 0)}
              </h3>
              <p className="text-blue-100">Total Rows</p>
            </div>
            
            <div className="bg-gradient-to-br from-green-500 to-green-600 text-white rounded-xl p-6">
              <Download className="w-10 h-10 mb-3 opacity-80" />
              <h3 className="text-3xl font-bold mb-1">
                {tables.reduce((sum, t) => sum + t.columns.length, 0)}
              </h3>
              <p className="text-green-100">Total Columns</p>
            </div>
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Delete Table</h3>
                  <p className="text-sm text-gray-600">This action cannot be undone</p>
                </div>
              </div>
              
              <p className="text-gray-700 mb-6">
                Are you sure you want to delete the table <span className="font-semibold">"{deleteConfirm}"</span>? 
                All data in this table will be permanently removed.
              </p>
              
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
                  disabled={deleting}
                >
                  Cancel
                </button>
                <button
                  onClick={() => deleteTable(deleteConfirm)}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
                  disabled={deleting}
                >
                  {deleting ? (
                    <>
                      <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={16} />
                      Delete
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </AppShell>
  );
}
