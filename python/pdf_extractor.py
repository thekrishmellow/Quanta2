"""
Advanced PDF Data Extractor
Extracts clean, readable, structured data from PDFs using multiple methods
"""

import re
import json
from typing import Dict, List, Any, Optional, Tuple
from pathlib import Path

try:
    import PyPDF2
    import pdfplumber
    import pandas as pd
    try:
        import spacy
    except ImportError:
        spacy = None
        print("ℹ️  spaCy not available - entity extraction will be limited")
    from datetime import datetime
except ImportError as e:
    print(f"⚠️  Missing library: {e}. Install with: pip install -r requirements.txt")

class AdvancedPDFExtractor:
    """
    Advanced PDF data extraction with multiple fallback methods
    """
    
    def __init__(self):
        self.nlp = None
        if spacy:
            try:
                self.nlp = spacy.load("en_core_web_sm")
            except:
                print("ℹ️  spaCy model not found. Entity extraction will be limited.")
        else:
            print("ℹ️  spaCy not installed. Entity extraction will be limited.")
    
    def extract_all_data(self, pdf_path: str) -> Dict[str, Any]:
        """
        Extract ALL data from PDF using multiple methods
        Returns cleaned, structured data
        """
        print(f"\n🔍 Starting comprehensive PDF extraction: {Path(pdf_path).name}")
        
        results = {
            "file_name": Path(pdf_path).name,
            "extraction_methods": [],
            "text_content": "",
            "tables": [],
            "entities": {},
            "key_value_pairs": [],
            "structured_data": [],
            "metadata": {}
        }
        
        # Method 1: pdfplumber (best for tables and structured data)
        try:
            tables = self._extract_with_pdfplumber(pdf_path)
            if tables:
                results["tables"].extend(tables)
                results["extraction_methods"].append("pdfplumber")
                print(f"✅ pdfplumber: Found {len(tables)} table(s)")
        except Exception as e:
            print(f"⚠️  pdfplumber failed: {e}")
        
        # Method 2: PyPDF2 (good for text extraction)
        try:
            text = self._extract_with_pypdf2(pdf_path)
            if text:
                results["text_content"] = text
                results["extraction_methods"].append("PyPDF2")
                print(f"✅ PyPDF2: Extracted {len(text)} characters")
        except Exception as e:
            print(f"⚠️  PyPDF2 failed: {e}")
        
        # If we have text, process it
        if results["text_content"]:
            # Extract key-value pairs
            kv_pairs = self._extract_key_value_pairs(results["text_content"])
            results["key_value_pairs"] = kv_pairs
            print(f"✅ Found {len(kv_pairs)} key-value pairs")
            
            # Extract entities (names, dates, money, etc.)
            if self.nlp:
                entities = self._extract_entities(results["text_content"])
                results["entities"] = entities
                print(f"✅ Extracted entities: {', '.join(entities.keys())}")
            
            # Find structured patterns
            structured = self._find_structured_patterns(results["text_content"])
            results["structured_data"] = structured
            if structured:
                print(f"✅ Found {len(structured)} structured pattern(s)")
        
        # Extract metadata
        try:
            metadata = self._extract_metadata(pdf_path)
            results["metadata"] = metadata
        except Exception as e:
            print(f"⚠️  Metadata extraction failed: {e}")
        
        # Clean and normalize all data
        results = self._clean_and_normalize(results)
        
        print(f"✅ Extraction complete!")
        return results
    
    def _extract_with_pdfplumber(self, pdf_path: str) -> List[Dict]:
        """Extract tables using pdfplumber - best for structured data"""
        tables = []
        
        with pdfplumber.open(pdf_path) as pdf:
            for page_num, page in enumerate(pdf.pages, 1):
                # Extract tables from this page
                page_tables = page.extract_tables()
                
                for table_idx, table in enumerate(page_tables):
                    if not table or len(table) < 2:
                        continue
                    
                    # First row is headers
                    headers = [str(h).strip() if h else f"col_{i}" for i, h in enumerate(table[0])]
                    
                    # Rest are data rows
                    rows = []
                    for row in table[1:]:
                        if not any(row):  # Skip empty rows
                            continue
                        row_dict = {}
                        for header, cell in zip(headers, row):
                            value = str(cell).strip() if cell else ""
                            # Clean the value
                            value = self._clean_text(value)
                            row_dict[header] = value
                        if any(row_dict.values()):  # Only add if has data
                            rows.append(row_dict)
                    
                    if rows:
                        tables.append({
                            "page": page_num,
                            "table_index": table_idx,
                            "headers": headers,
                            "rows": rows,
                            "row_count": len(rows)
                        })
        
        return tables
    
    def _extract_with_pypdf2(self, pdf_path: str) -> str:
        """Extract text using PyPDF2"""
        text = ""
        
        with open(pdf_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            
            for page in pdf_reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        
        return self._clean_text(text)
    
    def _extract_key_value_pairs(self, text: str) -> List[Dict[str, str]]:
        """Extract key-value pairs from text (Invoice Number: 123, etc.)"""
        pairs = []
        
        # Pattern: "Key: Value" or "Key = Value"
        patterns = [
            r'([A-Z][A-Za-z\s]+?):\s*([^\n]+)',
            r'([A-Z][A-Za-z\s]+?)\s*=\s*([^\n]+)',
            r'([A-Z][A-Za-z\s]+?)\s*:\s*([^\n]+)',
        ]
        
        for pattern in patterns:
            matches = re.finditer(pattern, text)
            for match in matches:
                key = match.group(1).strip()
                value = match.group(2).strip()
                
                # Clean and validate
                key = self._clean_text(key)
                value = self._clean_text(value)
                
                if len(key) > 2 and len(value) > 0 and len(value) < 200:
                    pairs.append({
                        "key": key,
                        "value": value
                    })
        
        # Deduplicate
        seen = set()
        unique_pairs = []
        for pair in pairs:
            key = pair["key"].lower()
            if key not in seen:
                seen.add(key)
                unique_pairs.append(pair)
        
        return unique_pairs
    
    def _extract_entities(self, text: str) -> Dict[str, List[str]]:
        """Extract named entities using spaCy"""
        if not self.nlp:
            return {}
        
        doc = self.nlp(text[:1000000])  # Limit to 1M chars for performance
        
        entities = {
            "persons": [],
            "organizations": [],
            "locations": [],
            "dates": [],
            "money": [],
            "percentages": [],
            "quantities": []
        }
        
        for ent in doc.ents:
            text_clean = self._clean_text(ent.text)
            if not text_clean:
                continue
                
            if ent.label_ == "PERSON":
                entities["persons"].append(text_clean)
            elif ent.label_ in ["ORG", "PRODUCT"]:
                entities["organizations"].append(text_clean)
            elif ent.label_ in ["GPE", "LOC"]:
                entities["locations"].append(text_clean)
            elif ent.label_ == "DATE":
                entities["dates"].append(text_clean)
            elif ent.label_ == "MONEY":
                entities["money"].append(text_clean)
            elif ent.label_ == "PERCENT":
                entities["percentages"].append(text_clean)
            elif ent.label_ == "QUANTITY":
                entities["quantities"].append(text_clean)
        
        # Deduplicate and limit
        for key in entities:
            entities[key] = list(set(entities[key]))[:50]  # Max 50 per category
        
        return entities
    
    def _find_structured_patterns(self, text: str) -> List[Dict]:
        """Find structured data patterns (lists, numbered items, etc.)"""
        patterns = []
        
        # Find bullet lists
        bullet_pattern = r'^[\s]*[•\-\*]\s+(.+)$'
        bullets = re.findall(bullet_pattern, text, re.MULTILINE)
        if len(bullets) >= 3:
            patterns.append({
                "type": "bullet_list",
                "items": [self._clean_text(item) for item in bullets]
            })
        
        # Find numbered lists
        numbered_pattern = r'^[\s]*(\d+)[\.\)]\s+(.+)$'
        numbered = re.findall(numbered_pattern, text, re.MULTILINE)
        if len(numbered) >= 3:
            patterns.append({
                "type": "numbered_list",
                "items": [{"number": num, "text": self._clean_text(txt)} for num, txt in numbered]
            })
        
        # Find email addresses
        emails = re.findall(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', text)
        if emails:
            patterns.append({
                "type": "emails",
                "items": list(set(emails))
            })
        
        # Find phone numbers
        phones = re.findall(r'\b(?:\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})\b', text)
        if phones:
            patterns.append({
                "type": "phone_numbers",
                "items": [f"({p[0]}) {p[1]}-{p[2]}" for p in phones]
            })
        
        # Find URLs
        urls = re.findall(r'https?://[^\s]+', text)
        if urls:
            patterns.append({
                "type": "urls",
                "items": list(set(urls))
            })
        
        return patterns
    
    def _extract_metadata(self, pdf_path: str) -> Dict:
        """Extract PDF metadata"""
        metadata = {}
        
        try:
            with open(pdf_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                info = pdf_reader.metadata
                
                if info:
                    metadata = {
                        "title": str(info.get("/Title", "")) if info.get("/Title") else "",
                        "author": str(info.get("/Author", "")) if info.get("/Author") else "",
                        "subject": str(info.get("/Subject", "")) if info.get("/Subject") else "",
                        "creator": str(info.get("/Creator", "")) if info.get("/Creator") else "",
                        "producer": str(info.get("/Producer", "")) if info.get("/Producer") else "",
                        "creation_date": str(info.get("/CreationDate", "")) if info.get("/CreationDate") else "",
                    }
                
                metadata["pages"] = len(pdf_reader.pages)
        except Exception as e:
            print(f"Metadata extraction error: {e}")
        
        return metadata
    
    def _clean_text(self, text: str) -> str:
        """Clean text - remove garbage, normalize whitespace"""
        if not text:
            return ""
        
        # Remove null bytes and control characters
        text = re.sub(r'[\x00-\x08\x0b-\x0c\x0e-\x1f\x7f-\x9f]', '', text)
        
        # Remove excessive whitespace
        text = re.sub(r'\s+', ' ', text)
        
        # Remove non-printable characters but keep common ones
        text = ''.join(char for char in text if char.isprintable() or char in '\n\t')
        
        # Strip
        text = text.strip()
        
        return text
    
    def _clean_and_normalize(self, results: Dict) -> Dict:
        """Clean and normalize all extracted data"""
        # Clean text content
        if results.get("text_content"):
            results["text_content"] = self._clean_text(results["text_content"])
        
        # Clean tables
        for table in results.get("tables", []):
            for row in table.get("rows", []):
                for key in row:
                    row[key] = self._clean_text(str(row[key]))
        
        # Clean key-value pairs
        for pair in results.get("key_value_pairs", []):
            pair["key"] = self._clean_text(pair["key"])
            pair["value"] = self._clean_text(pair["value"])
        
        return results

def extract_pdf_data(pdf_path: str) -> Dict[str, Any]:
    """
    Main function to extract all data from PDF
    """
    extractor = AdvancedPDFExtractor()
    return extractor.extract_all_data(pdf_path)


if __name__ == "__main__":
    # Test
    import sys
    if len(sys.argv) > 1:
        result = extract_pdf_data(sys.argv[1])
        print(json.dumps(result, indent=2))
