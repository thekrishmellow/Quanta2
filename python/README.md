# Intelligent File Processing Service

Advanced Python-based microservice for extracting, cleaning, and structuring data from PDFs and other file types using NLP and machine learning.

## 🌟 Features

- **Advanced PDF Processing**: Multi-method text extraction using PyPDF2 and pdfplumber
- **Table Detection**: Automatic table extraction with column/row detection
- **Entity Recognition**: Extract names, dates, money, locations using spaCy NER
- **Data Cleaning**: Unicode normalization, whitespace cleanup, encoding fixes
- **Intelligent Schema Generation**: Automatic database schema with type inference
- **Relationship Detection**: Identify foreign keys and table relationships
- **SQL vs NoSQL Decision**: Intelligent recommendation based on data structure
- **Pattern Recognition**: Detect key-value pairs, lists, emails, phones, URLs

## 🏗️ Architecture

```
┌─────────────────┐
│   Next.js App   │  (Frontend - Port 3000)
└────────┬────────┘
         │ HTTP POST
         ▼
┌─────────────────┐
│  FastAPI Service │  (Python - Port 8000)
└────────┬────────┘
         │
    ┌────┴────┬────────┬──────────┐
    │         │        │          │
    ▼         ▼        ▼          ▼
┌────────┐ ┌──────┐ ┌─────┐ ┌─────────┐
│  PDF   │ │ Data │ │ NLP │ │ Schema  │
│Extractor│ │Cleaner│ │spaCy│ │Generator│
└────────┘ └──────┘ └─────┘ └─────────┘
```

## 📦 Installation

### Prerequisites

- Python 3.8+ 
- pip
- Tesseract OCR (for scanned PDFs)

### Quick Setup

```bash
cd python/
chmod +x setup.sh
./setup.sh
```

### Manual Setup

```bash
# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Download spaCy model
python -m spacy download en_core_web_sm

# Install Tesseract (macOS)
brew install tesseract
```

## 🚀 Running the Service

### Option 1: Direct Python

```bash
source venv/bin/activate
python main.py
```

### Option 2: Uvicorn (Development)

```bash
source venv/bin/activate
uvicorn main:app --reload --port 8000
```

### Option 3: Production

```bash
source venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
```

## 📡 API Endpoints

### 1. Process PDF (Full Pipeline)

**POST** `/process-pdf`

Extracts, cleans, and generates schema from PDF.

```bash
curl -X POST "http://localhost:8000/process-pdf" \
  -H "Content-Type: multipart/form-data" \
  -F "file=@document.pdf"
```

**Response:**
```json
{
  "success": true,
  "filename": "document.pdf",
  "extracted_data": {
    "text_content": "...",
    "tables": [...],
    "entities": {...},
    "key_value_pairs": [...]
  },
  "cleaned_data": {...},
  "schema": {
    "storage_type": "sql",
    "tables": [...],
    "relationships": [...]
  },
  "summary": {
    "extraction_methods": ["pdfplumber", "PyPDF2"],
    "text_length": 5432,
    "tables_found": 2,
    "entities_found": 45,
    "storage_type": "sql"
  }
}
```

### 2. Extract Only

**POST** `/extract-only`

Only extracts data without cleaning or schema generation.

```bash
curl -X POST "http://localhost:8000/extract-only" \
  -F "file=@document.pdf"
```

### 3. Clean Data

**POST** `/clean-data`

Cleans already extracted data.

```bash
curl -X POST "http://localhost:8000/clean-data" \
  -H "Content-Type: application/json" \
  -d '{"text_content": "...", "tables": [...]}'
```

### 4. Generate Schema

**POST** `/generate-schema`

Generates database schema from cleaned data.

```bash
curl -X POST "http://localhost:8000/generate-schema" \
  -H "Content-Type: application/json" \
  -d '{"tables": [...], "key_value_pairs": [...]}'
```

### 5. Health Check

**GET** `/health`

```bash
curl http://localhost:8000/health
```

## 🧪 Testing

### Test with Sample PDF

```bash
# Activate environment
source venv/bin/activate

# Test extraction
python pdf_extractor.py path/to/document.pdf

# Test cleaning
python data_cleaner.py

# Test schema generation
python schema_generator.py
```

## 🔧 Modules

### `pdf_extractor.py`

- **Class**: `AdvancedPDFExtractor`
- **Methods**:
  - `extract_all_data()`: Main extraction method
  - `_extract_with_pdfplumber()`: Table extraction
  - `_extract_with_pypdf2()`: Text extraction
  - `_extract_entities()`: NER with spaCy
  - `_extract_key_value_pairs()`: Pattern matching
  - `_find_structured_patterns()`: Lists, emails, phones

### `data_cleaner.py`

- **Class**: `DataCleaner`
- **Methods**:
  - `clean_extracted_data()`: Main cleaning method
  - `_clean_text_content()`: Unicode normalization
  - `_clean_tables()`: Table data cleaning
  - `_infer_data_type()`: Type detection
  - `convert_to_dataframe()`: pandas conversion
  - `detect_outliers()`: Z-score outlier detection

### `schema_generator.py`

- **Class**: `SchemaGenerator`
- **Methods**:
  - `generate_schema()`: Main schema generation
  - `_generate_table_schema()`: Table schema
  - `_detect_relationships()`: Foreign key detection
  - `_suggest_indexes()`: Index recommendations
  - `_decide_storage_type()`: SQL vs NoSQL decision
  - `generate_sql_create_statements()`: SQL DDL generation

### `main.py`

- **Framework**: FastAPI
- **Port**: 8000
- **CORS**: Enabled for localhost:3000
- **Endpoints**: 6 endpoints for processing

## 🔍 Data Extraction Methods

### 1. pdfplumber (Primary)

- Best for structured data and tables
- Extracts tables with headers and rows
- Handles complex table layouts
- Returns clean structured data

### 2. PyPDF2 (Fallback)

- Good for text extraction
- Handles basic PDF text layers
- Works with most PDF types
- Reliable for simple documents

### 3. spaCy NER (Entities)

- Detects: PERSON, ORG, GPE, DATE, MONEY, PERCENT
- Pre-trained English model
- High accuracy for common entities
- Customizable with training

### 4. Regex Patterns (Structured)

- Email addresses
- Phone numbers
- URLs
- Bullet/numbered lists
- Key-value pairs

## 📊 Schema Generation Logic

### Type Inference

```python
Value       → Detected Type
"123"       → INTEGER
"123.45"    → REAL
"$1,500"    → REAL (money)
"2024-01-15"→ DATE
"true"      → BOOLEAN
"john@ex.com"→ VARCHAR(255) (email)
"text"      → TEXT
```

### Relationship Detection

- Foreign keys: `user_id` → `users.id`
- Naming patterns: `customer_id` → `customers.id`
- Type matching: Both INTEGER and unique

### SQL vs NoSQL Decision

**SQL recommended when:**
- Multiple tables with relationships
- Well-defined schemas (>3 columns)
- Structured data types (numbers, dates)
- Need for JOINs

**NoSQL recommended when:**
- Key-value pairs only
- Unstructured or semi-structured data
- Flexible schema needed
- Document-oriented data

## 🎯 Integration with Next.js

### Modify Upload API

```javascript
// pages/api/files/upload.js

// After file upload, send to Python service
const formData = new FormData();
formData.append('file', fs.createReadStream(filePath));

const response = await fetch('http://localhost:8000/process-pdf', {
  method: 'POST',
  body: formData
});

const result = await response.json();

// Use result.cleaned_data and result.schema
// to create database tables
```

### Example Integration Flow

```
1. User uploads PDF to Next.js (Port 3000)
2. Next.js saves file locally
3. Next.js POSTs file to Python service (Port 8000)
4. Python extracts, cleans, generates schema
5. Python returns structured data + schema
6. Next.js creates SQLite tables based on schema
7. Next.js inserts cleaned data into tables
8. User sees data in /data page
```

## 🐛 Troubleshooting

### Import Errors

```bash
# Make sure virtual environment is activated
source venv/bin/activate

# Reinstall dependencies
pip install -r requirements.txt
```

### spaCy Model Not Found

```bash
# Download the model
python -m spacy download en_core_web_sm

# Verify installation
python -c "import spacy; spacy.load('en_core_web_sm')"
```

### Tesseract Not Found

```bash
# macOS
brew install tesseract

# Ubuntu/Debian
sudo apt-get install tesseract-ocr

# Verify
tesseract --version
```

### Port Already in Use

```bash
# Change port in main.py or use different port
uvicorn main:app --port 8001
```

## 📈 Performance

- **Small PDFs (<10 pages)**: ~2-5 seconds
- **Medium PDFs (10-50 pages)**: ~5-15 seconds
- **Large PDFs (50+ pages)**: ~15-60 seconds

Performance depends on:
- PDF complexity (text vs scanned)
- Number of tables
- Text volume
- Entity density

## 🔐 Security Considerations

- Upload size limits (configure in FastAPI)
- File type validation
- Temporary file cleanup
- Input sanitization
- CORS restrictions

## 🚀 Production Deployment

```bash
# Use gunicorn with uvicorn workers
pip install gunicorn

gunicorn main:app \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:8000 \
  --timeout 120
```

## 📝 Future Enhancements

- [ ] OCR support for scanned PDFs (pytesseract)
- [ ] Image extraction and classification
- [ ] Excel/CSV file support
- [ ] Word document support
- [ ] Batch processing queue
- [ ] Caching for repeated files
- [ ] Custom NER model training
- [ ] Multi-language support
- [ ] PDF form field extraction
- [ ] Signature detection

## 🤝 Contributing

This is part of the LocalSort project's intelligent file processing system.

## 📄 License

Part of LocalSort - Intelligent File Management System

---

**Service Status**: http://localhost:8000  
**API Docs**: http://localhost:8000/docs  
**Health**: http://localhost:8000/health
