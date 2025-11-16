"""
Data Cleaning and Normalization Module
Cleans extracted data and prepares it for database storage
"""

import re
import unicodedata
from typing import Dict, List, Any, Optional
from datetime import datetime
import json

try:
    import pandas as pd
    import numpy as np
except ImportError:
    print("⚠️  pandas/numpy not installed. Some features will be limited.")

class DataCleaner:
    """
    Advanced data cleaning and normalization
    """
    
    def __init__(self):
        self.date_patterns = [
            r'\d{4}-\d{2}-\d{2}',  # 2024-01-15
            r'\d{2}/\d{2}/\d{4}',  # 01/15/2024
            r'\d{2}-\d{2}-\d{4}',  # 01-15-2024
            r'\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},? \d{4}\b',  # January 15, 2024
        ]
        
        self.money_pattern = r'[\$€£¥]\s*[\d,]+(?:\.\d{2})?'
        self.email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
        self.phone_pattern = r'\b(?:\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})\b'
    
    def clean_extracted_data(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Clean all extracted data
        """
        print("\n🧹 Starting data cleaning...")
        
        cleaned = {
            "text_content": self._clean_text_content(data.get("text_content", "")),
            "tables": self._clean_tables(data.get("tables", [])),
            "key_value_pairs": self._clean_key_value_pairs(data.get("key_value_pairs", [])),
            "entities": data.get("entities", {}),
            "structured_data": data.get("structured_data", []),
            "metadata": data.get("metadata", {})
        }
        
        print("✅ Data cleaning complete!")
        return cleaned
    
    def _clean_text_content(self, text: str) -> str:
        """Clean and normalize text content"""
        if not text:
            return ""
        
        # Unicode normalization
        text = unicodedata.normalize('NFKD', text)
        
        # Remove control characters
        text = re.sub(r'[\x00-\x08\x0b-\x0c\x0e-\x1f\x7f-\x9f]', '', text)
        
        # Fix multiple spaces
        text = re.sub(r' +', ' ', text)
        
        # Fix multiple newlines (keep max 2)
        text = re.sub(r'\n{3,}', '\n\n', text)
        
        # Remove leading/trailing whitespace
        text = text.strip()
        
        return text
    
    def _clean_tables(self, tables: List[Dict]) -> List[Dict]:
        """Clean table data"""
        cleaned_tables = []
        
        for table in tables:
            cleaned_table = {
                "page": table.get("page"),
                "table_index": table.get("table_index"),
                "headers": [],
                "rows": []
            }
            
            # Clean headers
            for header in table.get("headers", []):
                clean_header = self._clean_column_name(str(header))
                cleaned_table["headers"].append(clean_header)
            
            # Clean rows
            for row in table.get("rows", []):
                cleaned_row = {}
                for key, value in row.items():
                    clean_key = self._clean_column_name(str(key))
                    clean_value = self._clean_cell_value(str(value))
                    cleaned_row[clean_key] = clean_value
                
                # Only add row if it has data
                if any(cleaned_row.values()):
                    cleaned_table["rows"].append(cleaned_row)
            
            if cleaned_table["rows"]:
                cleaned_table["row_count"] = len(cleaned_table["rows"])
                cleaned_tables.append(cleaned_table)
        
        return cleaned_tables
    
    def _clean_key_value_pairs(self, pairs: List[Dict]) -> List[Dict]:
        """Clean key-value pairs"""
        cleaned_pairs = []
        
        for pair in pairs:
            key = self._clean_column_name(str(pair.get("key", "")))
            value = self._clean_cell_value(str(pair.get("value", "")))
            
            if key and value:
                cleaned_pairs.append({
                    "key": key,
                    "value": value,
                    "data_type": self._infer_data_type(value)
                })
        
        return cleaned_pairs
    
    def _clean_column_name(self, name: str) -> str:
        """Clean column/key names for database compatibility"""
        # Remove special characters
        name = re.sub(r'[^\w\s-]', '', name)
        
        # Replace spaces with underscores
        name = re.sub(r'\s+', '_', name)
        
        # Lowercase
        name = name.lower()
        
        # Remove multiple underscores
        name = re.sub(r'_+', '_', name)
        
        # Remove leading/trailing underscores
        name = name.strip('_')
        
        # If empty, use default
        if not name:
            name = "column"
        
        return name
    
    def _clean_cell_value(self, value: str) -> str:
        """Clean cell values"""
        if not value:
            return ""
        
        # Unicode normalization
        value = unicodedata.normalize('NFKD', value)
        
        # Remove control characters but keep newlines
        value = re.sub(r'[\x00-\x09\x0b-\x0c\x0e-\x1f\x7f-\x9f]', '', value)
        
        # Fix excessive whitespace
        value = re.sub(r' +', ' ', value)
        value = re.sub(r'\n+', '\n', value)
        
        # Strip
        value = value.strip()
        
        return value
    
    def _infer_data_type(self, value: str) -> str:
        """Infer data type from string value"""
        if not value:
            return "null"
        
        # Check for null/empty
        if value.lower() in ["null", "none", "n/a", "na", ""]:
            return "null"
        
        # Check for boolean
        if value.lower() in ["true", "false", "yes", "no", "y", "n"]:
            return "boolean"
        
        # Check for integer
        if re.match(r'^-?\d+$', value):
            return "integer"
        
        # Check for float
        if re.match(r'^-?\d+\.\d+$', value):
            return "float"
        
        # Check for money
        if re.match(self.money_pattern, value):
            return "money"
        
        # Check for date
        for pattern in self.date_patterns:
            if re.search(pattern, value):
                return "date"
        
        # Check for email
        if re.match(self.email_pattern, value):
            return "email"
        
        # Check for phone
        if re.match(self.phone_pattern, value):
            return "phone"
        
        # Check for URL
        if re.match(r'^https?://', value):
            return "url"
        
        # Default to text
        return "text"
    
    def convert_to_dataframe(self, table_data: Dict) -> Optional[Any]:
        """Convert table data to pandas DataFrame"""
        try:
            if not table_data.get("rows"):
                return None
            
            df = pd.DataFrame(table_data["rows"])
            
            # Clean column names
            df.columns = [self._clean_column_name(col) for col in df.columns]
            
            # Infer and convert data types
            for col in df.columns:
                df[col] = self._convert_column_type(df[col])
            
            return df
        except Exception as e:
            print(f"⚠️  DataFrame conversion error: {e}")
            return None
    
    def _convert_column_type(self, series):
        """Convert pandas series to appropriate type"""
        try:
            # Try numeric first
            if series.dtype == object:
                # Try integer
                try:
                    return pd.to_numeric(series, downcast='integer')
                except:
                    pass
                
                # Try float
                try:
                    return pd.to_numeric(series, downcast='float')
                except:
                    pass
                
                # Try datetime
                try:
                    return pd.to_datetime(series)
                except:
                    pass
            
            return series
        except:
            return series
    
    def normalize_values(self, values: List[str]) -> List[str]:
        """Normalize a list of values"""
        normalized = []
        
        for value in values:
            # Clean
            value = self._clean_cell_value(value)
            
            # Unicode normalize
            value = unicodedata.normalize('NFKD', value)
            
            # Trim whitespace
            value = value.strip()
            
            if value:
                normalized.append(value)
        
        return normalized
    
    def remove_duplicates(self, data: List[Dict]) -> List[Dict]:
        """Remove duplicate rows from data"""
        seen = set()
        unique = []
        
        for item in data:
            # Create a hash of the item
            item_hash = json.dumps(item, sort_keys=True)
            
            if item_hash not in seen:
                seen.add(item_hash)
                unique.append(item)
        
        return unique
    
    def handle_missing_values(self, data: List[Dict], strategy: str = "keep") -> List[Dict]:
        """
        Handle missing values in data
        strategy: 'keep', 'remove', 'fill'
        """
        if strategy == "remove":
            # Remove rows with any missing values
            return [row for row in data if all(row.values())]
        
        elif strategy == "fill":
            # Fill missing values with defaults
            for row in data:
                for key in row:
                    if not row[key] or row[key] in ["", "null", "None"]:
                        row[key] = "N/A"
            return data
        
        else:  # keep
            return data
    
    def detect_outliers(self, values: List[float], threshold: float = 3.0) -> List[int]:
        """
        Detect outliers using z-score method
        Returns indices of outliers
        """
        try:
            if len(values) < 3:
                return []
            
            mean = np.mean(values)
            std = np.std(values)
            
            if std == 0:
                return []
            
            z_scores = [(x - mean) / std for x in values]
            outliers = [i for i, z in enumerate(z_scores) if abs(z) > threshold]
            
            return outliers
        except:
            return []


def clean_data(extracted_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Main function to clean extracted data
    """
    cleaner = DataCleaner()
    return cleaner.clean_extracted_data(extracted_data)


if __name__ == "__main__":
    # Test
    test_data = {
        "text_content": "Test   content\n\n\nwith    spaces",
        "tables": [{
            "headers": ["Name", "Age", "Email"],
            "rows": [
                {"Name": "John  Doe", "Age": "30", "Email": "john@example.com"},
                {"Name": "Jane   Smith", "Age": "25", "Email": "jane@example.com"}
            ]
        }],
        "key_value_pairs": [
            {"key": "Invoice Number", "value": "INV-12345"},
            {"key": "Total Amount", "value": "$1,500.00"}
        ]
    }
    
    cleaned = clean_data(test_data)
    print(json.dumps(cleaned, indent=2))
