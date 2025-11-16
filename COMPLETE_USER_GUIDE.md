# 🎓 Complete System Guide: How Everything Works

*A beginner-friendly explanation of your intelligent file storage system*

---

## 🌐 System Overview

Your system has **two main parts** that work together:

```
┌─────────────────────────────────────────┐
│           FRONTEND (Next.js)            │
│         What users see & click          │
│        http://localhost:3000            │
└─────────────────┬───────────────────────┘
                  │ Talks to
                  ▼
┌─────────────────────────────────────────┐
│           BACKEND (Python)              │
│       Processes files intelligently     │
│        http://localhost:8000            │
└─────────────────────────────────────────┘
```

---

## 📁 File Structure Explained

```
/Users/krishnabhatia/Desktop/hack15/
├── 🌐 FRONTEND FILES (Next.js - What users see)
│   ├── pages/                    # Web pages (what you click)
│   │   ├── index.js             # 🏠 Home page
│   │   ├── dashboard.js         # 📊 Dashboard page  
│   │   ├── files.js             # 📁 File viewer page
│   │   ├── data.js              # 🗄️ Database viewer page
│   │   └── api/                 # 🔧 Server functions
│   │       └── files/
│   │           └── upload.js    # 📤 Handles file uploads
│   │
│   ├── components/              # 🧩 Reusable UI pieces
│   │   ├── FileUploader.js      # 📤 Upload button & drag-drop
│   │   ├── FileViewer.js        # 👁️ Shows file contents
│   │   ├── DatabaseTable.js     # 📋 Shows data in tables
│   │   └── Navigation.js        # 🧭 Top menu bar
│   │
│   ├── lib/                     # 🛠️ Helper functions
│   │   ├── database.js          # 💾 Database operations
│   │   └── utils.js             # 🔧 Utility functions
│   │
│   └── styles/                  # 🎨 How things look
│       └── globals.css          # 🎨 Main styles
│
├── 🤖 BACKEND FILES (Python - The brain)
│   ├── main.py                  # 🧠 Main server (FastAPI)
│   ├── core_extractor.py        # 📄 Extracts data from files
│   ├── advanced_analyzer.py     # 🔍 Analyzes extracted data
│   ├── ner_extractor.py         # 🤖 Finds people, companies, etc.
│   └── requirements.txt         # 📝 Python dependencies
│
└── 💾 DATABASE
    └── LocalSortStorage/        # 🗄️ Where files are stored
        └── .localsort/
            └── index.sqlite     # 📊 Database file
```

---

## 🔄 User Journey: What Happens When You Click

### **Step 1: You Open the Website**

```
🖱️ You type: http://localhost:3000
    ↓
📁 Browser loads: pages/index.js
    ↓
🏠 You see: Home page with upload area
```

**What happens behind the scenes:**
- Next.js server starts
- `pages/index.js` loads the home page
- `components/FileUploader.js` creates the upload area
- `components/Navigation.js` creates the top menu

---

### **Step 2: You Click "Upload File"**

```
🖱️ You click: Upload button or drag a file
    ↓
📁 Code runs: components/FileUploader.js
    ↓
📤 File sent to: pages/api/files/upload.js
    ↓
🤖 Processing: Python backend processes file
    ↓
💾 Storage: File saved to database
    ↓
✅ Success: You see confirmation message
```

**Detailed flow:**

1. **`components/FileUploader.js`** - Handles your click
   - Creates file input field
   - Shows drag-and-drop area
   - Validates file type/size

2. **`pages/api/files/upload.js`** - Receives your file
   - Gets file from browser
   - Sends to Python backend
   - Saves response to database
   - Returns success/error message

3. **Python `main.py`** - Processes your file
   - Receives file via `/process-v2` endpoint
   - Calls extraction functions
   - Returns processed data

---

### **Step 3: You Click "View Files"**

```
🖱️ You click: "Files" in navigation
    ↓
📁 Browser loads: pages/files.js
    ↓
📋 Data loaded: From database via lib/database.js
    ↓
👁️ You see: List of all uploaded files
```

**What shows up:**
- File names, upload dates, sizes
- Preview buttons for each file
- Delete/reprocess options

---

### **Step 4: You Click "View Database"**

```
🖱️ You click: "Data" in navigation
    ↓
📁 Browser loads: pages/data.js
    ↓
🗄️ Component loads: components/DatabaseTable.js
    ↓
📊 You see: Extracted data in tables
```

**What shows up:**
- Tables created from your files
- Key-value pairs extracted
- Entity information (names, emails, etc.)

---

## 🧠 How File Processing Works (The Magic!)

When you upload a file, here's the **intelligent processing pipeline**:

### **Stage 1: Extraction** (`core_extractor.py`)

```
📄 Your File (PDF/Text/Image)
    ↓
🔍 File Analysis:
   • What type is it? (PDF, text, image)
   • What encoding? (UTF-8, ASCII, etc.)
   • Any binary garbage? (�x����)
    ↓
📊 Content Extraction:
   • PDF: Tables + text (using pdfplumber, PyPDF2)
   • Text: Line-by-line reading
   • Images: Metadata (size, date, location)
    ↓
🧹 Cleaning:
   • Remove binary garbage
   • Fix encoding issues
   • Normalize text
```

### **Stage 2: Analysis** (`advanced_analyzer.py`)

```
📝 Clean Text from Stage 1
    ↓
🔍 Pattern Detection:
   • Tables: CSV-like data (Name,Email,Phone)
   • Key-Values: "Invoice: INV-001"
   • Lists: "• Item 1", "1. First item"
   • Sections: "BILLING INFO", "ITEMS"
    ↓
🔗 Relationship Finding:
   • Which tables reference each other?
   • Shared columns (customer_id in both tables)
   • Foreign key relationships
    ↓
🏗️ Schema Recommendation:
   • Should this be SQL or NoSQL?
   • What table structure is best?
```

### **Stage 3: Entity Recognition** (`ner_extractor.py`)

```
📝 Text Content
    ↓
🤖 AI Analysis (GLiNER):
   • People: "John Smith"
   • Companies: "Acme Corporation"  
   • Emails: "john@example.com"
   • Phones: "+1-555-123-4567"
   • Money: "$1,250.00"
   • Dates: "Nov 15, 2024"
    ↓
🔗 Relationship Detection:
   • John Smith + john@example.com = "has_email"
   • Acme Corp + John Smith = "works_at"
   • Invoice + $1,250.00 = "has_amount"
```

### **Stage 4: Storage Decision**

```
📊 All Analyzed Data
    ↓
🤔 Decision Making:
   • Lots of tables + relationships = SQL
   • Mostly key-values = NoSQL
   • Mixed content = SQL with JSON columns
    ↓
🏗️ Table Creation:
   • Create SQLite tables automatically
   • Set proper column types (TEXT, INTEGER, REAL)
   • Add indexes for searching
    ↓
💾 Data Storage:
   • Structured data → Tables
   • Key-values → Separate table
   • Entities → Entity tables
   • Relationships → Graph table
```

---

## 📱 Frontend Components Explained

### **`components/FileUploader.js`**
**What it does:** Creates the upload interface
**What you see:** Drag-and-drop area, upload button, progress bar
**When it runs:** When you visit the home page

### **`components/FileViewer.js`**
**What it does:** Shows file contents and previews
**What you see:** PDF viewer, text display, image preview
**When it runs:** When you click "Preview" on a file

### **`components/DatabaseTable.js`**  
**What it does:** Displays extracted data in table format
**What you see:** Sortable columns, searchable rows, pagination
**When it runs:** When you visit the "Data" page

### **`components/Navigation.js`**
**What it does:** Top menu bar for navigating
**What you see:** Home, Dashboard, Files, Data links
**When it runs:** On every page (persistent navigation)

---

## 🔧 Backend Components Explained

### **`main.py` - The Main Server**
```python
# What it does:
- Starts FastAPI web server on port 8000
- Provides /process-v2 endpoint for file processing
- Coordinates all processing stages
- Returns JSON results to frontend

# Key endpoints:
/health - Check if server is running
/process-v2 - Process uploaded files
/docs - API documentation
```

### **`core_extractor.py` - File Processing**
```python
# What it does:
- Removes binary garbage (�x����)
- Extracts text from PDFs
- Reads image metadata
- Handles different file encodings

# Key functions:
_remove_binary_garbage() - Cleans corrupted data
_extract_pdf() - Gets tables and text from PDFs
_extract_image() - Gets EXIF data from images
```

### **`advanced_analyzer.py` - Smart Analysis**
```python
# What it does:
- Finds patterns in text (tables, lists, key-values)
- Detects relationships between data
- Recommends database structure
- Scores SQL vs NoSQL suitability

# Key functions:
_analyze_text_linewise() - Examines each line
_extract_relationships() - Finds data connections
_recommend_schema() - Suggests storage format
```

### **`ner_extractor.py` - AI Entity Recognition**
```python
# What it does:
- Uses GLiNER AI model to find entities
- Recognizes people, companies, dates, money, etc.
- Finds relationships between entities
- Falls back to simpler methods if AI unavailable

# Key functions:
extract_entities() - Find people, companies, etc.
extract_relationships() - Connect related entities
_extract_with_gliner() - Use AI model
```

---

## 🗄️ Database Structure

Your SQLite database automatically creates tables like this:

### **Core Tables (Always Present)**
```sql
-- File registry
files: id, original_path, category, upload_date, file_size

-- Activity log  
operations: id, file_id, operation, timestamp, details
```

### **Dynamic Tables (Created Per File)**
```sql
-- Extracted structured data
tbl_invoice_2024_001: customer, amount, date, items

-- Key-value pairs
kv_invoice_2024_001: key, value, data_type

-- Text content (searchable)
text_invoice_2024_001: content, line_number, section

-- Entities found by AI
entities_invoice_2024_001: entity_type, text, confidence, method

-- Relationships between entities
relationships_invoice_2024_001: source_entity, target_entity, relationship_type
```

---

## 🔄 Complete User Flow Examples

### **Example 1: Uploading an Invoice**

1. **You:** Drag `invoice.pdf` to upload area
2. **FileUploader.js:** Validates file, shows progress bar
3. **upload.js:** Receives file, sends to Python
4. **core_extractor.py:** Extracts tables and text from PDF
5. **advanced_analyzer.py:** Finds invoice number, items, totals
6. **ner_extractor.py:** Identifies company names, amounts, dates
7. **upload.js:** Creates tables in SQLite database
8. **You:** See success message with extracted data summary

### **Example 2: Viewing Extracted Data**

1. **You:** Click "Data" in navigation
2. **data.js:** Loads the database page
3. **DatabaseTable.js:** Queries SQLite for table list
4. **You:** See list of tables (tbl_invoice_001, kv_invoice_001, etc.)
5. **You:** Click on a table name
6. **DatabaseTable.js:** Loads table data with pagination
7. **You:** See extracted data in nice table format

### **Example 3: Searching Files**

1. **You:** Type "invoice" in search box
2. **FileViewer.js:** Searches file names and content
3. **database.js:** Queries SQLite LIKE operator
4. **You:** See filtered results matching "invoice"

---

## 🚀 Advanced Features

### **Smart Data Cleaning**
- **Problem:** Binary garbage like `�x����` corrupts data
- **Solution:** 3-layer filtering system removes junk
- **Result:** Clean, readable data in database

### **AI Entity Recognition**
- **Technology:** GLiNER transformer model
- **Capability:** Recognizes ANY entity type (zero-shot learning)
- **Fallback:** spaCy → Regex if AI unavailable
- **Output:** People, companies, dates, money with confidence scores

### **Automatic Schema Design**
- **Analysis:** Examines data patterns
- **Decision:** SQL for structured, NoSQL for flexible
- **Implementation:** Creates optimal table structure
- **Benefit:** No manual database design needed

### **Relationship Discovery**
- **Method:** Analyzes shared values between tables
- **Detection:** Foreign keys, entity connections
- **Visualization:** Can build knowledge graphs
- **Use case:** Understanding data connections

---

## 🛠️ Technical Stack Summary

### **Frontend (What You See)**
- **Next.js**: React framework for web pages
- **Tailwind CSS**: Styling and appearance
- **Better-SQLite3**: Database operations in Node.js

### **Backend (The Brain)**  
- **FastAPI**: Python web framework
- **GLiNER**: AI for entity recognition
- **PyPDF2/pdfplumber**: PDF processing
- **Pillow**: Image processing
- **pandas**: Data manipulation

### **Database**
- **SQLite**: Local database storage
- **Dynamic schema**: Tables created automatically
- **Full-text search**: Find content across files

---

## 🎯 Key Benefits for Users

### **For Beginners:**
- ✅ **Drag and drop**: Easy file upload
- ✅ **Visual interface**: See your data clearly  
- ✅ **No setup**: Works immediately
- ✅ **Smart processing**: AI does the heavy lifting

### **For Intermediate Users:**
- ✅ **SQL access**: Direct database queries
- ✅ **API endpoints**: Programmable access
- ✅ **Batch processing**: Handle multiple files
- ✅ **Relationship mapping**: Understand data connections

### **For Advanced Users:**
- ✅ **Custom entity types**: Configure AI recognition
- ✅ **Schema control**: Override automatic decisions
- ✅ **Plugin architecture**: Extend functionality
- ✅ **Export capabilities**: Get data in various formats

---

## 🔧 Troubleshooting Guide

### **"Site can't be reached"**
- **Problem:** Next.js server not running
- **Solution:** Run `npm run dev` in project folder
- **Check:** Look for "Ready" message

### **"500 Internal Server Error"**
- **Problem:** Code compilation error
- **Solution:** Check terminal for error messages
- **Fix:** Usually syntax errors in JavaScript files

### **"No entities extracted"**
- **Problem:** Python AI server not running
- **Solution:** Run `python main.py` in python folder
- **Fallback:** System uses regex patterns instead

### **"File processing failed"**
- **Problem:** Unsupported file format or corruption
- **Solution:** Check file format (PDF, TXT, JPG, PNG supported)
- **Debug:** Look at Python server logs

---

## 📚 Learning Path

### **Beginner → Intermediate**
1. ✅ Use the web interface comfortably
2. ✅ Understand file upload → processing → storage
3. ✅ Learn to read the extracted data tables
4. ✅ Experiment with different file types

### **Intermediate → Advanced**
1. ✅ Read and modify the JavaScript components
2. ✅ Understand the Python processing pipeline
3. ✅ Learn SQL to query the database directly
4. ✅ Customize entity recognition for your needs

### **Advanced → Expert**
1. ✅ Add new file format support
2. ✅ Integrate with external APIs
3. ✅ Build custom visualizations
4. ✅ Deploy to production servers

---

## 🎉 Summary

Your intelligent file storage system is like having an **AI assistant that:**

1. **Takes any file** you give it
2. **Understands the content** using advanced AI
3. **Organizes the data** intelligently  
4. **Stores it searchably** in a database
5. **Shows it beautifully** in a web interface

**Every click triggers a chain of smart processing that turns messy files into organized, searchable, and useful data!**

---

**🚀 Ready to explore? Start by uploading a file at http://localhost:3000!**
