import { useState } from 'react';
import { motion } from 'framer-motion';
import { FileJson, Play, Database, CheckCircle, AlertCircle, Info } from 'lucide-react';
import AppShell from '../components/AppShell';

export default function JsonEditor() {
  const [jsonInput, setJsonInput] = useState('{\n  "name": "John Doe",\n  "email": "john@example.com",\n  "age": 30,\n  "company": "Tech Corp",\n  "salary": 75000,\n  "address": {\n    "street": "123 Main St",\n    "city": "San Francisco",\n    "state": "CA",\n    "zip": "94102"\n  },\n  "projects": [\n    {\n      "name": "Project Alpha",\n      "status": "completed",\n      "budget": 50000\n    },\n    {\n      "name": "Project Beta", \n      "status": "in-progress",\n      "budget": 75000\n    }\n  ]\n}');
  const [schemaAnalysis, setSchemaAnalysis] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const analyzeJsonSchema = async () => {
    if (!jsonInput.trim()) {
      setError("Please enter JSON data to analyze");
      return;
    }

    setProcessing(true);
    setSchemaAnalysis(null);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/json/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          jsonData: jsonInput,
          analysisName: `Analysis_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`
        }),
      });

      const result = await response.json();

      if (result.success && result.schema) {
        setSchemaAnalysis({
          schema: result.schema,
          recommendedTables: result.schema.tables
        });
        setSuccess('JSON schema analyzed and stored in database successfully!');
      } else {
        setError(result.error || "Failed to analyze JSON schema");
      }
    } catch (error) {
      setError("Failed to analyze JSON schema");
    } finally {
      setProcessing(false);
    }
  };  const formatJsonInput = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      setJsonInput(JSON.stringify(parsed, null, 2));
      setError('');
    } catch (err) {
      setError('Invalid JSON format. Cannot format.');
    }
  };

  return (
    <AppShell>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="max-w-7xl mx-auto p-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl text-white">
                <FileJson size={32} />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
                  JSON Schema Analyzer
                </h1>
                <p className="text-gray-600 text-lg">
                  Paste your JSON data to automatically extract and analyze its schema
                </p>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* JSON Input Panel */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-3xl shadow-xl border border-gray-200/50 overflow-hidden"
            >
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 border-b border-gray-200/50">
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                  <FileJson className="text-blue-600" size={24} />
                  JSON Input
                </h2>
                <p className="text-gray-600 mt-1">Enter your JSON data below</p>
              </div>

              <div className="p-6">
                <div className="relative">
                  <textarea
                    value={jsonInput}
                    onChange={(e) => setJsonInput(e.target.value)}
                    className="w-full h-96 p-4 font-mono text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none bg-gray-50"
                    placeholder="Enter your JSON data here..."
                  />
                </div>

                <div className="flex gap-3 mt-4">
                  <button
                    onClick={formatJsonInput}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors"
                  >
                    Format JSON
                  </button>
                  <button
                    onClick={analyzeJsonSchema}
                    disabled={processing || !jsonInput.trim()}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-400 text-white rounded-xl font-semibold transition-all transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed"
                  >
                    {processing ? (
                      <>
                        <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Play size={20} />
                        Analyze Schema
                      </>
                    )}
                  </button>
                </div>

                {/* Status Messages */}
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3"
                  >
                    <AlertCircle className="text-red-500" size={16} />
                    <span className="text-red-700 text-sm">{error}</span>
                  </motion.div>
                )}

                {success && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 p-4 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3"
                  >
                    <CheckCircle className="text-green-500" size={16} />
                    <span className="text-green-700 text-sm">{success}</span>
                  </motion.div>
                )}
              </div>
            </motion.div>

            {/* Schema Analysis Panel */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-3xl shadow-xl border border-gray-200/50 overflow-hidden"
            >
              <div className="bg-gradient-to-r from-green-50 to-blue-50 p-6 border-b border-gray-200/50">
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                  <Database className="text-green-600" size={24} />
                  Schema Analysis
                </h2>
                <p className="text-gray-600 mt-1">Extracted schema and recommendations</p>
              </div>

              <div className="p-6 h-96 overflow-y-auto">
                {!schemaAnalysis ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500">
                    <Database size={48} className="mb-4 opacity-50" />
                    <p className="text-lg font-medium mb-2">No analysis yet</p>
                    <p className="text-sm text-center">
                      Enter JSON data and click "Analyze Schema" to see the extracted schema and storage recommendations.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Schema Overview */}
                    {(schemaAnalysis as any)?.schema?.overview && (
                      <div className="bg-blue-50 rounded-xl p-4">
                        <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                          <Info size={16} />
                          Schema Overview
                        </h3>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-blue-700">Fields:</span>
                            <span className="ml-2 font-medium">{(schemaAnalysis as any).schema.overview.totalFields}</span>
                          </div>
                          <div>
                            <span className="text-blue-700">Nested Objects:</span>
                            <span className="ml-2 font-medium">{(schemaAnalysis as any).schema.overview.nestedObjects}</span>
                          </div>
                          <div>
                            <span className="text-blue-700">Arrays:</span>
                            <span className="ml-2 font-medium">{(schemaAnalysis as any).schema.overview.arrays}</span>
                          </div>
                          <div>
                            <span className="text-blue-700">Data Types:</span>
                            <span className="ml-2 font-medium">{(schemaAnalysis as any).schema.overview.uniqueTypes}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Storage Recommendation */}
                    {(schemaAnalysis as any)?.schema?.recommendation && (
                      <div className="bg-green-50 rounded-xl p-4">
                        <h3 className="font-semibold text-green-900 mb-3">Storage Recommendation</h3>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="px-3 py-1 bg-green-200 text-green-800 rounded-full text-sm font-medium">
                              {(schemaAnalysis as any).schema.recommendation.type.toUpperCase()}
                            </span>
                            <span className="text-sm text-green-700">
                              Confidence: {(schemaAnalysis as any).schema.recommendation.confidence}%
                            </span>
                          </div>
                          <p className="text-green-700 text-sm">{(schemaAnalysis as any).schema.recommendation.reason}</p>
                        </div>
                      </div>
                    )}

                    {/* Database Tables */}
                    {(schemaAnalysis as any)?.recommendedTables && (schemaAnalysis as any).recommendedTables.length > 0 && (
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-3">Recommended Database Tables</h3>
                        <div className="space-y-4">
                          {(schemaAnalysis as any).recommendedTables.map((table: any, index: number) => (
                            <div key={index} className="bg-gray-50 rounded-xl p-4">
                              <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                                <Database size={16} />
                                {table.name}
                              </h4>
                              <div className="space-y-1">
                                {table.columns.map((column: any, colIndex: number) => (
                                  <div key={colIndex} className="flex items-center gap-2 text-sm">
                                    <span className="font-mono text-blue-600">{column.name}</span>
                                    <span className="text-gray-500">→</span>
                                    <span className="text-gray-700">{column.type}</span>
                                    {column.primaryKey && (
                                      <span className="px-2 py-0.5 bg-yellow-200 text-yellow-800 rounded text-xs">PK</span>
                                    )}
                                    {!column.nullable && (
                                      <span className="px-2 py-0.5 bg-red-200 text-red-800 rounded text-xs">NOT NULL</span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* SQL Schema */}
                    {(schemaAnalysis as any)?.schema?.sqlSchema && (
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-3">Generated SQL Schema</h3>
                        <pre className="bg-gray-900 text-green-400 p-4 rounded-xl text-xs overflow-x-auto font-mono">
                          {(schemaAnalysis as any).schema.sqlSchema}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* How it works section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8 bg-white rounded-3xl shadow-lg border border-gray-200/50 p-6"
          >
            <h3 className="text-xl font-bold text-gray-900 mb-4">How it works</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <FileJson className="text-blue-600" size={24} />
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">1. Input JSON</h4>
                <p className="text-gray-600 text-sm">Paste or type your JSON data in the editor</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Play className="text-purple-600" size={24} />
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">2. Analyze Schema</h4>
                <p className="text-gray-600 text-sm">AI analyzes structure and relationships</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Database className="text-green-600" size={24} />
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">3. Get Schema</h4>
                <p className="text-gray-600 text-sm">Receive optimized database schema and queries</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </AppShell>
  );
}
