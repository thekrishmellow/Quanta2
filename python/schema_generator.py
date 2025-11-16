"""
Intelligent Schema Generator
Analyzes cleaned data and generates optimal database schemas
"""

import re
from typing import Dict, List, Any, Optional, Tuple
from collections import defaultdict

class SchemaGenerator:
    """
    Generate database schemas from cleaned data
    """
    
    def __init__(self):
        self.sql_type_mapping = {
            "integer": "INTEGER",
            "float": "REAL",
            "money": "REAL",
            "boolean": "BOOLEAN",
            "date": "DATE",
            "email": "VARCHAR(255)",
            "phone": "VARCHAR(20)",
            "url": "TEXT",
            "text": "TEXT",
            "null": "TEXT"
        }
    
    def generate_schema(self, cleaned_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Generate complete schema from cleaned data
        """
        print("\n🏗️  Generating database schema...")
        
        schema = {
            "storage_type": "sql",  # Will be determined by analyzer
            "tables": [],
            "relationships": [],
            "indexes": [],
            "constraints": []
        }
        
        # Generate schemas for tables
        for table_data in cleaned_data.get("tables", []):
            table_schema = self._generate_table_schema(table_data)
            if table_schema:
                schema["tables"].append(table_schema)
        
        # Generate schema for key-value pairs
        kv_pairs = cleaned_data.get("key_value_pairs", [])
        if kv_pairs:
            kv_schema = self._generate_keyvalue_schema(kv_pairs)
            if kv_schema:
                schema["tables"].append(kv_schema)
        
        # Detect relationships between tables
        if len(schema["tables"]) > 1:
            relationships = self._detect_relationships(schema["tables"])
            schema["relationships"] = relationships
        
        # Suggest indexes
        for table in schema["tables"]:
            indexes = self._suggest_indexes(table)
            schema["indexes"].extend(indexes)
        
        # Decide SQL vs NoSQL
        schema["storage_type"] = self._decide_storage_type(schema)
        
        print(f"✅ Generated schema with {len(schema['tables'])} table(s)")
        return schema
    
    def _generate_table_schema(self, table_data: Dict) -> Optional[Dict]:
        """Generate schema for a single table"""
        if not table_data.get("rows"):
            return None
        
        headers = table_data.get("headers", [])
        rows = table_data.get("rows", [])
        
        # If no headers, extract from first row
        if not headers and rows:
            headers = list(rows[0].keys())
        
        if not headers:
            return None
        
        # Analyze columns
        columns = []
        for header in headers:
            col_schema = self._analyze_column(header, rows)
            columns.append(col_schema)
        
        # Generate table name
        table_name = self._generate_table_name(table_data, columns)
        
        return {
            "name": table_name,
            "type": "table",
            "columns": columns,
            "primary_key": self._detect_primary_key(columns),
            "row_count": len(rows),
            "page": table_data.get("page"),
            "sample_data": rows[:3]  # First 3 rows
        }
    
    def _generate_keyvalue_schema(self, kv_pairs: List[Dict]) -> Dict:
        """Generate schema for key-value pairs"""
        return {
            "name": "document_metadata",
            "type": "key_value",
            "columns": [
                {
                    "name": "key",
                    "type": "VARCHAR(255)",
                    "nullable": False,
                    "description": "Metadata key"
                },
                {
                    "name": "value",
                    "type": "TEXT",
                    "nullable": True,
                    "description": "Metadata value"
                },
                {
                    "name": "data_type",
                    "type": "VARCHAR(50)",
                    "nullable": True,
                    "description": "Inferred data type"
                }
            ],
            "primary_key": "key",
            "row_count": len(kv_pairs),
            "sample_data": kv_pairs[:3]
        }
    
    def _analyze_column(self, column_name: str, rows: List[Dict]) -> Dict:
        """Analyze a column to determine its schema"""
        values = [str(row.get(column_name, "")) for row in rows if row.get(column_name)]
        
        # Infer data type
        data_type = self._infer_column_type(values)
        
        # Check nullable
        total_rows = len(rows)
        non_null = len(values)
        nullable = non_null < total_rows
        
        # Check uniqueness
        unique = len(set(values)) == len(values)
        
        # Get constraints
        constraints = self._get_column_constraints(column_name, values, data_type)
        
        return {
            "name": column_name,
            "type": self.sql_type_mapping.get(data_type, "TEXT"),
            "nullable": nullable,
            "unique": unique,
            "constraints": constraints,
            "data_type_inferred": data_type,
            "sample_values": values[:3]
        }
    
    def _infer_column_type(self, values: List[str]) -> str:
        """Infer the most appropriate data type for a column"""
        if not values:
            return "text"
        
        type_counts = defaultdict(int)
        
        for value in values:
            detected_type = self._detect_value_type(value)
            type_counts[detected_type] += 1
        
        # Most common type wins
        most_common = max(type_counts.items(), key=lambda x: x[1])
        return most_common[0]
    
    def _detect_value_type(self, value: str) -> str:
        """Detect data type of a single value"""
        if not value or value.lower() in ["null", "none", "n/a", "na"]:
            return "null"
        
        # Boolean
        if value.lower() in ["true", "false", "yes", "no", "y", "n"]:
            return "boolean"
        
        # Integer
        if re.match(r'^-?\d+$', value):
            return "integer"
        
        # Float
        if re.match(r'^-?\d+\.\d+$', value):
            return "float"
        
        # Money
        if re.match(r'[\$€£¥]\s*[\d,]+(?:\.\d{2})?', value):
            return "money"
        
        # Date
        date_patterns = [
            r'\d{4}-\d{2}-\d{2}',
            r'\d{2}/\d{2}/\d{4}',
            r'\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},? \d{4}\b'
        ]
        for pattern in date_patterns:
            if re.search(pattern, value):
                return "date"
        
        # Email
        if re.match(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', value):
            return "email"
        
        # Phone
        if re.match(r'\b(?:\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})\b', value):
            return "phone"
        
        # URL
        if re.match(r'^https?://', value):
            return "url"
        
        return "text"
    
    def _get_column_constraints(self, column_name: str, values: List[str], data_type: str) -> List[str]:
        """Get column constraints"""
        constraints = []
        
        # Check for ID columns
        if "id" in column_name.lower() and data_type == "integer":
            constraints.append("PRIMARY KEY")
        
        # Check for email columns
        if "email" in column_name.lower():
            constraints.append("UNIQUE")
        
        # Check for required fields
        common_required = ["id", "name", "email", "username"]
        if any(req in column_name.lower() for req in common_required):
            constraints.append("NOT NULL")
        
        return constraints
    
    def _detect_primary_key(self, columns: List[Dict]) -> Optional[str]:
        """Detect primary key column"""
        # Look for ID column
        for col in columns:
            name_lower = col["name"].lower()
            if name_lower in ["id", "primary_id", "pk"]:
                return col["name"]
            if name_lower.endswith("_id") and col.get("unique"):
                return col["name"]
        
        # Look for unique integer columns
        for col in columns:
            if col.get("unique") and col.get("data_type_inferred") == "integer":
                return col["name"]
        
        return None
    
    def _generate_table_name(self, table_data: Dict, columns: List[Dict]) -> str:
        """Generate a meaningful table name"""
        # Try to infer from column names
        col_names = [col["name"] for col in columns]
        
        # Common patterns
        if "employee" in str(col_names).lower():
            return "employees"
        if "product" in str(col_names).lower():
            return "products"
        if "invoice" in str(col_names).lower():
            return "invoices"
        if "order" in str(col_names).lower():
            return "orders"
        if "customer" in str(col_names).lower():
            return "customers"
        
        # Use page number if available
        page = table_data.get("page")
        table_idx = table_data.get("table_index", 0)
        
        if page:
            return f"table_page_{page}_{table_idx}"
        
        return f"extracted_table_{table_idx}"
    
    def _detect_relationships(self, tables: List[Dict]) -> List[Dict]:
        """Detect foreign key relationships between tables"""
        relationships = []
        
        for i, table1 in enumerate(tables):
            for table2 in tables[i+1:]:
                # Look for potential foreign keys
                for col1 in table1["columns"]:
                    for col2 in table2["columns"]:
                        if self._is_potential_foreign_key(col1, col2, table2):
                            relationships.append({
                                "from_table": table1["name"],
                                "from_column": col1["name"],
                                "to_table": table2["name"],
                                "to_column": col2["name"],
                                "type": "foreign_key"
                            })
        
        return relationships
    
    def _is_potential_foreign_key(self, col1: Dict, col2: Dict, target_table: Dict) -> bool:
        """Check if col1 might be a foreign key to col2"""
        # Check naming pattern (user_id -> id in users table)
        if col1["name"].endswith("_id"):
            prefix = col1["name"][:-3]
            if prefix in target_table["name"] or target_table["name"] in prefix:
                if col2["name"] in ["id", "primary_id"]:
                    return True
        
        # Check if types match and target is primary key
        if col1["type"] == col2["type"]:
            if col2.get("unique") or col2["name"] == target_table.get("primary_key"):
                if col1["name"] == col2["name"]:
                    return True
        
        return False
    
    def _suggest_indexes(self, table: Dict) -> List[Dict]:
        """Suggest indexes for a table"""
        indexes = []
        
        for col in table["columns"]:
            # Index foreign keys
            if col["name"].endswith("_id"):
                indexes.append({
                    "table": table["name"],
                    "column": col["name"],
                    "type": "index",
                    "reason": "Foreign key"
                })
            
            # Index frequently searched columns
            searchable = ["email", "username", "name", "code"]
            if any(s in col["name"].lower() for s in searchable):
                indexes.append({
                    "table": table["name"],
                    "column": col["name"],
                    "type": "index",
                    "reason": "Searchable field"
                })
        
        return indexes
    
    def _decide_storage_type(self, schema: Dict) -> str:
        """
        Decide between SQL and NoSQL based on data structure
        """
        tables = schema["tables"]
        
        if not tables:
            return "nosql"
        
        # Score for SQL
        sql_score = 0
        
        # Many tables with relationships -> SQL
        if len(tables) > 1 and len(schema["relationships"]) > 0:
            sql_score += 3
        
        # Well-defined schemas with types -> SQL
        for table in tables:
            columns = table.get("columns", [])
            if len(columns) > 3:
                sql_score += 1
            
            # Check for structured types
            structured_types = ["integer", "float", "date", "boolean"]
            structured_count = sum(1 for col in columns if col.get("data_type_inferred") in structured_types)
            if structured_count > len(columns) / 2:
                sql_score += 2
        
        # Key-value pairs only -> NoSQL
        if all(t["type"] == "key_value" for t in tables):
            sql_score -= 5
        
        # Decision
        if sql_score >= 3:
            return "sql"
        else:
            return "nosql"
    
    def generate_sql_create_statements(self, schema: Dict) -> List[str]:
        """Generate SQL CREATE TABLE statements"""
        statements = []
        
        for table in schema["tables"]:
            sql = self._generate_create_table_sql(table)
            statements.append(sql)
        
        # Add foreign key constraints
        for rel in schema.get("relationships", []):
            sql = f"ALTER TABLE {rel['from_table']} ADD FOREIGN KEY ({rel['from_column']}) REFERENCES {rel['to_table']}({rel['to_column']});"
            statements.append(sql)
        
        # Add indexes
        for idx in schema.get("indexes", []):
            sql = f"CREATE INDEX idx_{idx['table']}_{idx['column']} ON {idx['table']}({idx['column']});"
            statements.append(sql)
        
        return statements
    
    def _generate_create_table_sql(self, table: Dict) -> str:
        """Generate CREATE TABLE SQL statement"""
        lines = [f"CREATE TABLE {table['name']} ("]
        
        column_defs = []
        for col in table["columns"]:
            col_def = f"  {col['name']} {col['type']}"
            
            if not col.get("nullable", True):
                col_def += " NOT NULL"
            
            if col.get("unique"):
                col_def += " UNIQUE"
            
            if "PRIMARY KEY" in col.get("constraints", []):
                col_def += " PRIMARY KEY"
            
            column_defs.append(col_def)
        
        lines.append(",\n".join(column_defs))
        lines.append(");")
        
        return "\n".join(lines)


def generate_schema(cleaned_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Main function to generate schema
    """
    generator = SchemaGenerator()
    return generator.generate_schema(cleaned_data)


if __name__ == "__main__":
    import json
    
    # Test
    test_data = {
        "tables": [{
            "headers": ["id", "name", "email", "age"],
            "rows": [
                {"id": "1", "name": "John Doe", "email": "john@example.com", "age": "30"},
                {"id": "2", "name": "Jane Smith", "email": "jane@example.com", "age": "25"}
            ]
        }],
        "key_value_pairs": [
            {"key": "invoice_number", "value": "INV-12345", "data_type": "text"},
            {"key": "total_amount", "value": "$1,500.00", "data_type": "money"}
        ]
    }
    
    schema = generate_schema(test_data)
    print(json.dumps(schema, indent=2))
    
    # Generate SQL
    generator = SchemaGenerator()
    sql_statements = generator.generate_sql_create_statements(schema)
    print("\n--- SQL Statements ---")
    for stmt in sql_statements:
        print(stmt)
        print()
