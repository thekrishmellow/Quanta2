"""
FastAPI Service for Intelligent File Processing
Handles PDF extraction, data cleaning, and schema generation
"""

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Dict, Any, Optional
import os
import json
from pathlib import Path
import tempfile
import shutil

# Import our modules
from pdf_extractor import extract_pdf_data
from data_cleaner import clean_data
from schema_generator import generate_schema
from ingest_pipeline import IngestPipeline
from pathlib import Path as _Path
from core_extractor import extract_file
from advanced_analyzer import analyze_data

app = FastAPI(
    title="Intelligent File Processor",
    description="Advanced PDF and file processing with NLP and intelligent schema generation",
    version="1.0.0"
)

# Initialize ingest pipeline storage root
INGEST_STORAGE_ROOT = _Path(os.getenv("INGEST_STORAGE_ROOT", "./python_storage"))
INGEST_STORAGE_ROOT.mkdir(parents=True, exist_ok=True)
pipeline = IngestPipeline(INGEST_STORAGE_ROOT)

# CORS middleware to allow Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "online",
        "service": "Intelligent File Processor",
        "version": "1.0.0",
        "capabilities": [
            "PDF text extraction",
            "Table detection",
            "Entity recognition",
            "Data cleaning",
            "Schema generation",
            "SQL/NoSQL recommendation"
        ]
    }

@app.post("/process-pdf")
async def process_pdf(file: UploadFile = File(...)):
    """
    Process a PDF file and return structured data
    """
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    # Save uploaded file temporarily
    with tempfile.NamedTemporaryFile(delete=False, suffix='.pdf') as temp_file:
        temp_path = temp_file.name
        shutil.copyfileobj(file.file, temp_file)
    
    try:
        print(f"\n📄 Processing PDF: {file.filename}")
        
        # Step 1: Extract data from PDF
        print("Step 1: Extracting data...")
        extracted_data = extract_pdf_data(temp_path)
        
        # Step 2: Clean the data
        print("Step 2: Cleaning data...")
        cleaned_data = clean_data(extracted_data)
        
        # Step 3: Generate schema
        print("Step 3: Generating schema...")
        schema = generate_schema(cleaned_data)
        
        # Prepare response
        response = {
            "success": True,
            "filename": file.filename,
            "extracted_data": extracted_data,
            "cleaned_data": cleaned_data,
            "schema": schema,
            "summary": {
                "extraction_methods": extracted_data.get("extraction_methods", []),
                "text_length": len(extracted_data.get("text_content", "")),
                "tables_found": len(extracted_data.get("tables", [])),
                "key_value_pairs": len(extracted_data.get("key_value_pairs", [])),
                "entities_found": sum(len(v) for v in extracted_data.get("entities", {}).values()),
                "storage_type": schema.get("storage_type"),
                "tables_generated": len(schema.get("tables", [])),
                "relationships_detected": len(schema.get("relationships", []))
            }
        }
        
        print(f"✅ Processing complete!")
        print(f"   - Extracted {response['summary']['text_length']} characters")
        print(f"   - Found {response['summary']['tables_found']} tables")
        print(f"   - Detected {response['summary']['entities_found']} entities")
        print(f"   - Recommended storage: {response['summary']['storage_type'].upper()}")
        
        return JSONResponse(content=response)
    
    except Exception as e:
        print(f"❌ Error processing PDF: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing PDF: {str(e)}")
    
    finally:
        # Clean up temp file
        if os.path.exists(temp_path):
            os.unlink(temp_path)

@app.post("/process-file")
async def process_file(file: UploadFile = File(...)):
    """
    Process any file type (currently supports PDF)
    """
    file_ext = Path(file.filename).suffix.lower()
    
    if file_ext == '.pdf':
        return await process_pdf(file)
    else:
        raise HTTPException(
            status_code=400,
            detail=f"File type {file_ext} not yet supported. Currently supporting: .pdf"
        )


@app.post("/ingest")
async def ingest(file: UploadFile = File(...)):
    """Unified ingestion endpoint using modular pipeline (PDF/text)."""
    # Persist upload temporarily
    suffix = ''.join(file.filename.split('.')[-1:]) or 'dat'
    with tempfile.NamedTemporaryFile(delete=False, suffix='.' + suffix) as tmp:
        temp_path = tmp.name
        shutil.copyfileobj(file.file, tmp)

    try:
        result = pipeline.run(temp_path)
        return JSONResponse(content={
            'success': True,
            'ingest': result
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {str(e)}")
    finally:
        if os.path.exists(temp_path):
            os.unlink(temp_path)


@app.post("/process-v2")
async def process_v2(file: UploadFile = File(...)):
    """
    ADVANCED: Comprehensive multi-modal processing
    - PDFs: Extract text, tables with binary filtering
    - Images: Extract metadata
    - Text: Full analysis
    All files: Line-by-line analysis, schema inference, relationship extraction
    """
    suffix = Path(file.filename).suffix.lower()
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        temp_path = tmp.name
        shutil.copyfileobj(file.file, tmp)
    
    try:
        print(f"\n{'='*60}")
        print(f"🚀 ADVANCED PROCESSING: {file.filename}")
        print(f"{'='*60}")
        
        # Step 1: Core extraction (removes binary garbage)
        print("\n[STEP 1] Core Extraction")
        extracted = extract_file(temp_path)
        print(f"  ✓ Type: {extracted.get('type')}")
        print(f"  ✓ Text length: {len(extracted.get('text', ''))}")
        print(f"  ✓ Tables found: {len(extracted.get('tables', []))}")
        print(f"  ✓ Key-values found: {len(extracted.get('key_values', []))}")
        
        # Step 2: Advanced analysis & segregation
        print("\n[STEP 2] Advanced Analysis & Segregation")
        analyzed = analyze_data(extracted)
        print(f"  ✓ Segregated tables: {analyzed['statistics']['table_count']}")
        print(f"  ✓ Total rows: {analyzed['statistics']['total_rows']}")
        print(f"  ✓ Key-values: {analyzed['statistics']['key_value_count']}")
        print(f"  ✓ Relationships: {analyzed['statistics']['relationship_count']}")
        print(f"  ✓ Recommended storage: {analyzed['schema_recommendation']['storage_type'].upper()}")
        
        # Step 3: Prepare response
        response = {
            'success': True,
            'filename': file.filename,
            'extraction': {
                'type': extracted.get('type'),
                'text_length': len(extracted.get('text', '')),
                'text_preview': extracted.get('text', '')[:500],
                'tables': extracted.get('tables', []),
                'key_values': extracted.get('key_values', []),
                'entities': extracted.get('entities', {}),
                'metadata': extracted.get('metadata', {})
            },
            'analysis': {
                'segregated_data': analyzed['segregated_data'],
                'schema_recommendation': analyzed['schema_recommendation'],
                'statistics': analyzed['statistics']
            },
            'storage_ready': True
        }
        
        print(f"\n{'='*60}")
        print("✅ PROCESSING COMPLETE")
        print(f"{'='*60}\n")
        
        return JSONResponse(content=response)
    
    except Exception as e:
        import traceback
        print(f"\n❌ ERROR: {str(e)}")
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")
    finally:
        if os.path.exists(temp_path):
            os.unlink(temp_path)

@app.post("/extract-only")
async def extract_only(file: UploadFile = File(...)):
    """
    Only extract data without cleaning or schema generation
    """
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    with tempfile.NamedTemporaryFile(delete=False, suffix='.pdf') as temp_file:
        temp_path = temp_file.name
        shutil.copyfileobj(file.file, temp_file)
    
    try:
        extracted_data = extract_pdf_data(temp_path)
        return JSONResponse(content={
            "success": True,
            "filename": file.filename,
            "data": extracted_data
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error extracting data: {str(e)}")
    finally:
        if os.path.exists(temp_path):
            os.unlink(temp_path)

@app.post("/clean-data")
async def clean_data_endpoint(data: Dict[str, Any]):
    """
    Clean already extracted data
    """
    try:
        cleaned = clean_data(data)
        return JSONResponse(content={
            "success": True,
            "data": cleaned
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error cleaning data: {str(e)}")

@app.post("/generate-schema")
async def generate_schema_endpoint(data: Dict[str, Any]):
    """
    Generate schema from cleaned data
    """
    try:
        schema = generate_schema(data)
        return JSONResponse(content={
            "success": True,
            "schema": schema
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating schema: {str(e)}")

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    try:
        # Check if core libraries are available
        import PyPDF2
        import pdfplumber
        import pandas
        
        # Check if optional libraries are available
        optional_features = {}
        try:
            import spacy
            optional_features["entity_extraction"] = "available"
        except ImportError:
            optional_features["entity_extraction"] = "limited (spaCy not installed)"
        
        return {
            "status": "healthy",
            "service": "Intelligent File Processor API",
            "version": "2.0.0",
            "features": {
                "pdf_extraction": "available",
                "data_cleaning": "available",
                "schema_generation": "available",
                **optional_features
            }
        }
    except ImportError as e:
        return {
            "status": "degraded",
            "error": str(e)
        }

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting Intelligent File Processor API...")
    print("📖 Documentation: http://localhost:8000/docs")
    uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")
