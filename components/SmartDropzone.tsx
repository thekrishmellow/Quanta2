'use client';
import { useCallback, useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Check } from 'lucide-react';

const processingSteps = [
  'Extracting Context...',
  'Gemini analyzing...',
  'GPT-4 Verifying...',
  'Processing complete!'
];

export default function SmartDropzone() {
  const [processing, setProcessing] = useState(false);
  const [step, setStep] = useState(0);
  const [isDragActive, setIsDragActive] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [fileName, setFileName] = useState<string>('');

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    
    setFileName(acceptedFiles[0].name);
    setProcessing(true);
    setCompleted(false);
    setStep(0);
    
    // Animate through steps
    let currentStep = 0;
    const interval = setInterval(() => {
      currentStep++;
      setStep(currentStep);
      
      if (currentStep >= processingSteps.length - 2) {
        clearInterval(interval);
      }
    }, 600);
    
    try {
      // Upload files to API
      const formData = new FormData();
      acceptedFiles.forEach(file => {
        formData.append('file', file);
      });
      
      const response = await fetch('/api/files/upload', {
        method: 'POST',
        body: formData,
      });
      
      const result = await response.json();
      
      clearInterval(interval);
      setStep(processingSteps.length - 1);
      setCompleted(true);
      
      console.log('✅ Upload Result:', result);
      console.log('📁 Files stored in:', result.storagePath);
      console.log('📊 Details:', result.results);
      
      // Show success notification
      if (result.success) {
        const summary = result.results.map((r: any) => 
          `✓ ${r.filename} → ${r.category}/${r.tags?.join('/')}`
        ).join('\n');
        console.log('📝 Summary:\n' + summary);
      }
      
      setTimeout(() => {
        setProcessing(false);
        setStep(0);
        setCompleted(false);
      }, 1500);
    } catch (error) {
      console.error('❌ Upload failed:', error);
      clearInterval(interval);
      setProcessing(false);
      setCompleted(false);
    }
  }, []);

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    onDragEnter: () => setIsDragActive(true),
    onDragLeave: () => setIsDragActive(false),
    onDropAccepted: () => setIsDragActive(false),
    multiple: false
  });

  return (
    <div className="flex justify-center w-full">
      <motion.div
        {...getRootProps()}
        initial={false}
        animate={{
          width: processing ? 320 : 480,
          height: processing ? 56 : 220,
          borderRadius: processing ? 9999 : 32,
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className={`flex items-center justify-center select-none cursor-pointer transition-all duration-300 ${
          isDragActive 
            ? 'border-[#007AFF] border-solid bg-blue-50/50 shadow-[0_0_40px_rgba(0,122,255,0.4)]' 
            : 'border-dashed border-gray-300 bg-gradient-to-br from-white/50 to-white/30'
        } border-2 bg-white/60 backdrop-blur-xl`}
      >
        <input {...getInputProps()} />
        <AnimatePresence mode="wait">
          {completed ? (
            <motion.div
              key="complete"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.4, type: 'spring', stiffness: 400, damping: 30 }}
              className="flex flex-col items-center gap-2"
            >
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 0.6, type: 'spring' }}
              >
                <Check className="w-8 h-8 text-green-500" />
              </motion.div>
              <span className="text-sm font-semibold text-green-600">Ready to use!</span>
            </motion.div>
          ) : !processing ? (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, type: 'spring', stiffness: 100 }}
              className="flex flex-col items-center gap-3"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
              >
                <Upload className="w-12 h-12 text-[#007AFF]" />
              </motion.div>
              <div className="text-center">
                <span className="text-xl font-semibold text-[#1D1D1F] tracking-tight block">Drop to analyze</span>
                <span className="text-sm text-slate-500">or click to browse files</span>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="processing"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3, type: 'spring', stiffness: 400, damping: 30 }}
              className="flex flex-row items-center gap-4 w-full px-6"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1.5, linear: true }}
                className="w-5 h-5 rounded-full border-2 border-[#007AFF] border-t-transparent flex-shrink-0"
              />
              <div className="flex flex-col gap-1 overflow-hidden">
                {processingSteps.slice(0, step + 1).map((text, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: 20, height: 0 }}
                    animate={{ opacity: 1, x: 0, height: 'auto' }}
                    exit={{ opacity: 0, x: -20, height: 0 }}
                    transition={{ delay: idx * 0.05, duration: 0.3, type: 'spring', stiffness: 300, damping: 25 }}
                    className="whitespace-nowrap"
                  >
                    <span className="text-sm font-medium text-[#1D1D1F] tracking-tight">{text}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
