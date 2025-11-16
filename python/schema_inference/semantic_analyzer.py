from typing import List, Dict, Any

class SchemaDefinition:
    def __init__(self, tables: List[Dict[str, Any]], key_values: List[Dict[str,str]], lists: List[Dict[str,Any]]):
        self.tables = tables
        self.key_values = key_values
        self.lists = lists
        self.storage_type = None  # 'sql' or 'nosql'
        self.version = 1

class SemanticAnalyzer:
    def infer_schema(self, cleaned_text: str, segments: Dict[str, Any]) -> SchemaDefinition:
        tables = segments.get('tables', [])
        key_values = segments.get('key_values', [])
        lists = segments.get('lists', [])
        schema = SchemaDefinition(tables, key_values, lists)
        # Decide storage type
        if tables and any(len(t.get('rows', [])) > 0 for t in tables):
            schema.storage_type = 'sql'
        elif key_values or lists:
            schema.storage_type = 'nosql'
        else:
            schema.storage_type = 'nosql'
        return schema
