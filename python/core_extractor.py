"""
Core Extraction Engine - Unified Multi-Modal Data Processor
Handles PDF, Text, Images with intelligent extraction and cleaning
"""

import re
import json
import hashlib
from pathlib import Path
from typing import Dict, List, Any, Optional, Tuple
from datetime import datetime
import unicodedata

try:
    import PyPDF2
    import pdfplumber
    import pandas as pd
    from PIL import Image
    from PIL.ExifTags import TAGS
    HAS_PIL = True
except ImportError:
    HAS_PIL = False
    print("⚠️  PIL not available - image metadata extraction limited")

try:
    import chardet
    HAS_CHARDET = True
except ImportError:
    HAS_CHARDET = False

try:
    import spacy
    HAS_SPACY = True
except ImportError:
    HAS_SPACY = False
    print("ℹ️  spaCy not available - entity extraction will use regex fallback")


class CoreExtractor:
    """Unified extraction engine for all file types"""
    
    def __init__(self):
        self.nlp = None
        if HAS_SPACY:
            try:
                self.nlp = spacy.load("en_core_web_sm")
            except:
                print("ℹ️  spaCy model not loaded - using regex fallback")
    
    def extract(self, file_path: str, file_type: Optional[str] = None) -> Dict[str, Any]:
        """Main extraction dispatcher"""
        p = Path(file_path)
        
        if not file_type:
            file_type = self._detect_type(p)
        
        print(f"\n🔍 Extracting: {p.name} (type: {file_type})")
        
        if file_type == 'pdf':
            return self._extract_pdf(file_path)
        elif file_type == 'image':
            return self._extract_image(file_path)
        elif file_type == 'text':
            return self._extract_text(file_path)
        else:
            return self._extract_generic(file_path)
    
    def _detect_type(self, path: Path) -> str:
        """Detect file type from extension"""
        ext = path.suffix.lower()
        if ext == '.pdf':
            return 'pdf'
        elif ext in ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.tiff', '.webp']:
            return 'image'
        elif ext in ['.txt', '.log', '.md', '.csv', '.json', '.xml']:
            return 'text'
        else:
            return 'generic'
    
    def _extract_pdf(self, file_path: str) -> Dict[str, Any]:
        """Advanced PDF extraction with binary filtering"""
        result = {
            'type': 'pdf',
            'text': '',
            'tables': [],
            'key_values': [],
            'entities': {},
            'metadata': {},
            'has_structured_data': False
        }
        
        # Method 1: pdfplumber for tables
        print("  📊 Extracting tables with pdfplumber...")
        try:
            with pdfplumber.open(file_path) as pdf:
                all_text = []
                for page_num, page in enumerate(pdf.pages, 1):
                    # Extract text
                    page_text = page.extract_text()
                    if page_text:
                        # CRITICAL: Remove binary garbage
                        page_text = self._remove_binary_garbage(page_text)
                        all_text.append(page_text)
                    
                    # Extract tables
                    page_tables = page.extract_tables()
                    if page_tables:
                        for tidx, table in enumerate(page_tables):
                            cleaned_table = self._clean_table(table, page_num, tidx)
                            if cleaned_table and cleaned_table['rows']:
                                result['tables'].append(cleaned_table)
                                print(f"    ✓ Page {page_num} table {tidx}: {len(cleaned_table['rows'])} rows")
                
                result['text'] = '\n'.join(all_text)
        except Exception as e:
            print(f"    ⚠️  pdfplumber error: {e}")
        
        # Method 2: PyPDF2 fallback
        if not result['text']:
            print("  📄 Fallback: PyPDF2 text extraction...")
            try:
                with open(file_path, 'rb') as f:
                    reader = PyPDF2.PdfReader(f)
                    text_parts = []
                    for page in reader.pages:
                        page_text = page.extract_text()
                        if page_text:
                            page_text = self._remove_binary_garbage(page_text)
                            text_parts.append(page_text)
                    result['text'] = '\n'.join(text_parts)
                    
                    # Extract metadata
                    if reader.metadata:
                        result['metadata'] = {
                            'title': str(reader.metadata.get('/Title', '')),
                            'author': str(reader.metadata.get('/Author', '')),
                            'pages': len(reader.pages)
                        }
            except Exception as e:
                print(f"    ⚠️  PyPDF2 error: {e}")
        
        # Clean and analyze text
        if result['text']:
            result['text'] = self._deep_clean_text(result['text'])
            
            # Extract key-value pairs
            result['key_values'] = self._extract_key_values(result['text'])
            
            # Extract entities
            if self.nlp:
                result['entities'] = self._extract_entities_spacy(result['text'])
            else:
                result['entities'] = self._extract_entities_regex(result['text'])
        
        result['has_structured_data'] = bool(result['tables'] or result['key_values'])
        return result
    
    def _remove_binary_garbage(self, text: str) -> str:
        """CRITICAL: Remove binary/compressed data artifacts"""
        if not text:
            return ""
        
        # Remove null bytes and non-printable control chars (except newline, tab, carriage return)
        text = ''.join(char for char in text if char.isprintable() or char in '\n\t\r')
        
        # Remove suspicious binary patterns (compressed data markers)
        text = re.sub(r'[\x00-\x08\x0b-\x0c\x0e-\x1f\x7f-\xff]+', '', text)
        
        # Remove base64-like garbage (long sequences of random chars)
        text = re.sub(r'[A-Za-z0-9+/=]{100,}', '', text)
        
        # Remove hex dump patterns
        text = re.sub(r'(?:[0-9A-Fa-f]{2}\s*){20,}', '', text)
        
        return text
    
    def _deep_clean_text(self, text: str) -> str:
        """Deep cleaning including Unicode normalization"""
        if not text:
            return ""
        
        # Unicode normalization (decompose then compose)
        text = unicodedata.normalize('NFKD', text)
        text = unicodedata.normalize('NFKC', text)
        
        # Remove zero-width characters
        text = text.replace('\u200b', '').replace('\ufeff', '')
        
        # Normalize whitespace
        text = re.sub(r' +', ' ', text)  # Multiple spaces
        text = re.sub(r'\n{3,}', '\n\n', text)  # Excessive newlines
        text = re.sub(r'\t+', '\t', text)  # Multiple tabs
        
        # Remove orphaned punctuation
        text = re.sub(r'([^\w\s])\1{3,}', r'\1', text)
        
        return text.strip()
    
    def _clean_table(self, raw_table: List[List], page_num: int, table_idx: int) -> Optional[Dict]:
        """Clean and validate table data"""
        if not raw_table or len(raw_table) < 2:
            return None
        
        # First row as headers
        headers = []
        for i, h in enumerate(raw_table[0]):
            if h:
                clean_h = self._remove_binary_garbage(str(h).strip())
                clean_h = self._clean_column_name(clean_h)
            else:
                clean_h = f"col_{i}"
            headers.append(clean_h)
        
        # Data rows
        rows = []
        for raw_row in raw_table[1:]:
            if not any(raw_row):  # Skip empty rows
                continue
            
            row_dict = {}
            has_valid_data = False
            
            for header, cell in zip(headers, raw_row):
                if cell:
                    value = self._remove_binary_garbage(str(cell).strip())
                    value = self._deep_clean_text(value)
                    
                    # Check if value is actual data (not garbage)
                    if value and len(value) > 0 and self._is_valid_data(value):
                        row_dict[header] = value
                        has_valid_data = True
                    else:
                        row_dict[header] = ''
                else:
                    row_dict[header] = ''
            
            if has_valid_data:
                rows.append(row_dict)
        
        if not rows:
            return None
        
        return {
            'page': page_num,
            'index': table_idx,
            'headers': headers,
            'rows': rows,
            'name': f"table_p{page_num}_{table_idx}"
        }
    
    def _is_valid_data(self, value: str) -> bool:
        """Check if string contains actual data (not binary garbage)"""
        if not value or len(value) < 1:
            return False
        
        # If more than 50% non-ASCII, likely garbage
        non_ascii_count = sum(1 for c in value if ord(c) > 127)
        if non_ascii_count / len(value) > 0.5:
            return False
        
        # If contains too many special chars, likely garbage
        special_count = sum(1 for c in value if not c.isalnum() and c not in ' .,:-_@#$%')
        if special_count / len(value) > 0.7:
            return False
        
        return True
    
    def _clean_column_name(self, name: str) -> str:
        """Clean column name for database compatibility"""
        name = re.sub(r'[^\w\s-]', '', name)
        name = re.sub(r'\s+', '_', name)
        name = name.lower().strip('_')
        return name if name else 'column'
    
    def _extract_key_values(self, text: str) -> List[Dict]:
        """Extract key-value pairs from text"""
        pairs = []
        
        # Patterns for key: value or key = value
        patterns = [
            r'([A-Z][A-Za-z\s]{2,30}):\s*([^\n]{1,200})',
            r'([A-Z][A-Za-z\s]{2,30})\s*=\s*([^\n]{1,200})',
        ]
        
        seen = set()
        for pattern in patterns:
            for match in re.finditer(pattern, text):
                key = match.group(1).strip()
                value = match.group(2).strip()
                
                # Validate
                if len(key) > 2 and len(value) > 0 and self._is_valid_data(key) and self._is_valid_data(value):
                    key_lower = key.lower()
                    if key_lower not in seen:
                        seen.add(key_lower)
                        pairs.append({
                            'key': key,
                            'value': value,
                            'type': self._infer_type(value)
                        })
        
        return pairs[:50]  # Limit to 50
    
    def _infer_type(self, value: str) -> str:
        """Infer data type"""
        if re.match(r'^\d+$', value):
            return 'integer'
        if re.match(r'^\d+\.\d+$', value):
            return 'float'
        if re.match(r'^\d{4}-\d{2}-\d{2}', value):
            return 'date'
        if re.match(r'[\$€£]\s*[\d,.]+', value):
            return 'money'
        if '@' in value and '.' in value:
            return 'email'
        return 'text'
    
    def _extract_entities_spacy(self, text: str) -> Dict[str, List]:
        """Extract entities using spaCy"""
        doc = self.nlp(text[:100000])  # Limit for performance
        entities = {}
        for ent in doc.ents:
            label = ent.label_
            if label not in entities:
                entities[label] = []
            clean_text = self._deep_clean_text(ent.text)
            if clean_text and self._is_valid_data(clean_text):
                entities[label].append(clean_text)
        
        # Deduplicate
        for key in entities:
            entities[key] = list(set(entities[key]))[:30]
        
        return entities
    
    def _extract_entities_regex(self, text: str) -> Dict[str, List]:
        """Regex-based entity extraction (fallback)"""
        entities = {}
        
        # Dates
        dates = re.findall(r'\b\d{4}-\d{2}-\d{2}\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},? \d{4}\b', text)
        if dates:
            entities['DATE'] = list(set(dates))[:20]
        
        # Money
        money = re.findall(r'[\$€£¥]\s*[\d,]+(?:\.\d{2})?', text)
        if money:
            entities['MONEY'] = list(set(money))[:20]
        
        # Emails
        emails = re.findall(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', text)
        if emails:
            entities['EMAIL'] = list(set(emails))[:20]
        
        return entities
    
    def _extract_text(self, file_path: str) -> Dict[str, Any]:
        """Extract from text files"""
        result = {
            'type': 'text',
            'text': '',
            'encoding': 'utf-8',
            'key_values': [],
            'entities': {}
        }
        
        # Detect encoding
        if HAS_CHARDET:
            with open(file_path, 'rb') as f:
                raw = f.read()
                detected = chardet.detect(raw)
                result['encoding'] = detected['encoding'] or 'utf-8'
        
        # Read with detected encoding
        try:
            with open(file_path, 'r', encoding=result['encoding']) as f:
                result['text'] = f.read()
        except:
            with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                result['text'] = f.read()
        
        # Clean
        result['text'] = self._deep_clean_text(result['text'])
        result['key_values'] = self._extract_key_values(result['text'])
        
        return result
    
    def _extract_image(self, file_path: str) -> Dict[str, Any]:
        """Extract metadata from images"""
        result = {
            'type': 'image',
            'metadata': {},
            'has_structured_data': False
        }
        
        if not HAS_PIL:
            return result
        
        try:
            img = Image.open(file_path)
            result['metadata'] = {
                'format': img.format,
                'mode': img.mode,
                'size': img.size,
                'width': img.width,
                'height': img.height
            }
            
            # EXIF data
            exif = img.getexif()
            if exif:
                exif_data = {}
                for tag_id, value in exif.items():
                    tag = TAGS.get(tag_id, tag_id)
                    exif_data[tag] = str(value)
                result['metadata']['exif'] = exif_data
        
        except Exception as e:
            print(f"  ⚠️  Image extraction error: {e}")
        
        return result
    
    def _extract_generic(self, file_path: str) -> Dict[str, Any]:
        """Generic file handler"""
        return {
            'type': 'generic',
            'metadata': {
                'size': Path(file_path).stat().st_size,
                'name': Path(file_path).name
            },
            'has_structured_data': False
        }


def extract_file(file_path: str, file_type: Optional[str] = None) -> Dict[str, Any]:
    """Main extraction function"""
    extractor = CoreExtractor()
    return extractor.extract(file_path, file_type)


if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:
        result = extract_file(sys.argv[1])
        print(json.dumps(result, indent=2))
