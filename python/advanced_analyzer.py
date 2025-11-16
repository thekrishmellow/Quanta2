"""
Advanced Data Analysis & Segregation Module
Performs line-by-line analysis, pattern detection, relationship extraction
"""

import re
import json
from typing import Dict, List, Any, Tuple, Optional
from collections import defaultdict, Counter
import unicodedata
import logging

# Import NER extractor
try:
    from ner_extractor import NERExtractor
    NER_AVAILABLE = True
except ImportError:
    NER_AVAILABLE = False
    logging.warning("NER extractor not available")

logger = logging.getLogger(__name__)


class AdvancedAnalyzer:
    """
    Advanced analysis including:
    - Line-by-line parsing
    - Pattern detection (tables, lists, key-values)
    - Relationship extraction
    - Schema inference
    - Data segregation
    """
    
    def __init__(self):
        self.patterns = {
            'table_row': re.compile(r'^[\s]*([^\t|,]+)[\t|,]([^\t|,]+)'),
            'key_value': re.compile(r'^[\s]*([A-Z][A-Za-z\s]{2,40})\s*[:=]\s*(.+)$'),
            'bullet': re.compile(r'^[\s]*[•\-\*]\s+(.+)$'),
            'numbered': re.compile(r'^[\s]*(\d+)[\.\)]\s+(.+)$'),
            'header': re.compile(r'^[\s]*([A-Z][A-Z\s]{3,})[\s]*$'),
            'date': re.compile(r'\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}/\d{1,2}/\d{4}\b'),
            'email': re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'),
            'phone': re.compile(r'\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b'),
            'money': re.compile(r'[\$€£¥]\s*[\d,]+(?:\.\d{2})?'),
            'url': re.compile(r'https?://[^\s]+'),
        }
        
        # Initialize NER extractor if available
        self.ner_extractor = None
        if NER_AVAILABLE:
            try:
                self.ner_extractor = NERExtractor()
                logger.info("✓ NER extractor initialized")
            except Exception as e:
                logger.warning(f"Failed to initialize NER: {e}")
                self.ner_extractor = None
    
    def analyze(self, extracted_data: Dict[str, Any]) -> Dict[str, Any]:
        """Main analysis workflow"""
        print("\n🔬 Starting advanced analysis...")
        
        result = {
            'segregated_data': {
                'tables': [],
                'key_values': [],
                'lists': [],
                'sections': [],
                'entities': {},
                'relationships': []
            },
            'schema_recommendation': {},
            'statistics': {}
        }
        
        # If we already have tables from extraction, refine them
        if extracted_data.get('tables'):
            print("  📊 Refining extracted tables...")
            for table in extracted_data['tables']:
                refined = self._refine_table(table)
                if refined:
                    result['segregated_data']['tables'].append(refined)
        
        # Line-by-line text analysis
        if extracted_data.get('text'):
            print("  📝 Performing line-by-line analysis...")
            text_analysis = self._analyze_text_linewise(extracted_data['text'])
            
            # Merge detected tables
            if text_analysis['tables']:
                result['segregated_data']['tables'].extend(text_analysis['tables'])
            
            # Add key-values
            if text_analysis['key_values']:
                result['segregated_data']['key_values'] = text_analysis['key_values']
            
            # Add lists
            if text_analysis['lists']:
                result['segregated_data']['lists'] = text_analysis['lists']
            
            # Add sections
            if text_analysis['sections']:
                result['segregated_data']['sections'] = text_analysis['sections']
        
        # Merge extracted key-values
        if extracted_data.get('key_values'):
            result['segregated_data']['key_values'].extend(extracted_data['key_values'])
        
        # Entity extraction with NER
        print("  🤖 Extracting named entities...")
        if self.ner_extractor and extracted_data.get('text'):
            try:
                # Extract entities using NER
                entities = self.ner_extractor.extract_entities(extracted_data['text'])
                
                # Organize entities by type
                entities_by_type = defaultdict(list)
                for ent in entities:
                    entities_by_type[ent['type']].append({
                        'text': ent['text'],
                        'score': ent.get('score', 0.0),
                        'method': ent.get('method', 'unknown')
                    })
                
                result['segregated_data']['entities'] = dict(entities_by_type)
                
                # Extract relationships between entities
                entity_relationships = self.ner_extractor.extract_relationships(
                    entities, 
                    extracted_data['text']
                )
                
                if entity_relationships:
                    result['segregated_data']['relationships'].extend(entity_relationships)
                
                print(f"    ✓ Found {len(entities)} entities, {len(entity_relationships)} relationships")
                
            except Exception as e:
                logger.warning(f"NER extraction failed: {e}")
                # Fallback to simple entity extraction
                if extracted_data.get('entities'):
                    result['segregated_data']['entities'] = extracted_data['entities']
        elif extracted_data.get('entities'):
            result['segregated_data']['entities'] = extracted_data['entities']
        
        # Extract relationships
        print("  🔗 Extracting relationships...")
        if result['segregated_data']['tables']:
            relationships = self._extract_relationships(result['segregated_data']['tables'])
            result['segregated_data']['relationships'] = relationships
        
        # Schema recommendation
        print("  🏗️  Generating schema recommendation...")
        result['schema_recommendation'] = self._recommend_schema(result['segregated_data'])
        
        # Statistics
        result['statistics'] = self._compute_statistics(result['segregated_data'])
        
        print("✅ Analysis complete!")
        return result
    
    def _analyze_text_linewise(self, text: str) -> Dict[str, Any]:
        """Analyze text line by line to detect structures"""
        lines = text.split('\n')
        
        result = {
            'tables': [],
            'key_values': [],
            'lists': {'bullet': [], 'numbered': []},
            'sections': []
        }
        
        current_section = None
        current_table_buffer = []
        current_list_buffer = []
        list_type = None
        
        for i, line in enumerate(lines):
            line = line.strip()
            if not line:
                # Empty line - flush buffers
                if current_table_buffer:
                    table = self._flush_table_buffer(current_table_buffer)
                    if table:
                        result['tables'].append(table)
                    current_table_buffer = []
                
                if current_list_buffer:
                    result['lists'][list_type] = current_list_buffer
                    current_list_buffer = []
                    list_type = None
                
                continue
            
            # Detect headers (sections)
            if self.patterns['header'].match(line):
                current_section = line
                result['sections'].append({'title': line, 'start_line': i})
                continue
            
            # Detect key-value pairs
            kv_match = self.patterns['key_value'].match(line)
            if kv_match:
                key = kv_match.group(1).strip()
                value = kv_match.group(2).strip()
                if len(key) > 2 and len(value) > 0:
                    result['key_values'].append({
                        'key': key,
                        'value': value,
                        'section': current_section,
                        'line': i
                    })
                continue
            
            # Detect bullet lists
            bullet_match = self.patterns['bullet'].match(line)
            if bullet_match:
                if list_type != 'bullet':
                    if current_list_buffer:
                        result['lists'][list_type] = current_list_buffer
                    current_list_buffer = []
                    list_type = 'bullet'
                current_list_buffer.append(bullet_match.group(1).strip())
                continue
            
            # Detect numbered lists
            num_match = self.patterns['numbered'].match(line)
            if num_match:
                if list_type != 'numbered':
                    if current_list_buffer:
                        result['lists'][list_type] = current_list_buffer
                    current_list_buffer = []
                    list_type = 'numbered'
                current_list_buffer.append({
                    'number': num_match.group(1),
                    'text': num_match.group(2).strip()
                })
                continue
            
            # Detect table rows (tab/pipe/comma separated)
            if '\t' in line or '|' in line or (line.count(',') >= 2):
                current_table_buffer.append(line)
                continue
        
        # Flush remaining buffers
        if current_table_buffer:
            table = self._flush_table_buffer(current_table_buffer)
            if table:
                result['tables'].append(table)
        
        if current_list_buffer and list_type:
            result['lists'][list_type] = current_list_buffer
        
        return result
    
    def _flush_table_buffer(self, buffer: List[str]) -> Optional[Dict]:
        """Convert buffered lines into a table structure"""
        if len(buffer) < 2:
            return None
        
        # Detect separator
        first_line = buffer[0]
        if '\t' in first_line:
            sep = '\t'
        elif '|' in first_line:
            sep = '|'
        elif ',' in first_line:
            sep = ','
        else:
            return None
        
        # Split lines
        rows = [line.split(sep) for line in buffer]
        
        # Check consistency (similar column counts)
        col_counts = [len(row) for row in rows]
        if len(set(col_counts)) > 2:  # Too inconsistent
            return None
        
        # First row as headers
        headers = [self._clean_column_name(h.strip()) for h in rows[0]]
        
        # Data rows
        data_rows = []
        for row in rows[1:]:
            if len(row) != len(headers):
                continue
            row_dict = {}
            has_data = False
            for h, cell in zip(headers, row):
                val = cell.strip()
                if val:
                    has_data = True
                row_dict[h] = val
            if has_data:
                data_rows.append(row_dict)
        
        if not data_rows:
            return None
        
        return {
            'name': f"detected_table_{id(buffer)}",
            'headers': headers,
            'rows': data_rows,
            'source': 'line_analysis'
        }
    
    def _refine_table(self, table: Dict) -> Optional[Dict]:
        """Refine extracted table with type inference and validation"""
        if not table.get('rows'):
            return None
        
        refined = {
            'name': table.get('name', f"table_{id(table)}"),
            'headers': table.get('headers', []),
            'rows': [],
            'column_types': {},
            'row_count': 0
        }
        
        # Infer column types
        for header in refined['headers']:
            refined['column_types'][header] = self._infer_column_type(
                [row.get(header, '') for row in table['rows']]
            )
        
        # Validate and add rows
        for row in table['rows']:
            valid_row = {}
            has_data = False
            for header in refined['headers']:
                val = row.get(header, '')
                if val and len(str(val).strip()) > 0:
                    has_data = True
                valid_row[header] = val
            if has_data:
                refined['rows'].append(valid_row)
        
        refined['row_count'] = len(refined['rows'])
        return refined if refined['row_count'] > 0 else None
    
    def _infer_column_type(self, values: List[str]) -> str:
        """Infer data type from column values"""
        if not values:
            return 'text'
        
        # Count type matches
        type_counts = Counter()
        
        for val in values:
            val = str(val).strip()
            if not val:
                continue
            
            if re.match(r'^\d+$', val):
                type_counts['integer'] += 1
            elif re.match(r'^\d+\.\d+$', val):
                type_counts['float'] += 1
            elif self.patterns['date'].search(val):
                type_counts['date'] += 1
            elif self.patterns['money'].search(val):
                type_counts['money'] += 1
            elif self.patterns['email'].search(val):
                type_counts['email'] += 1
            else:
                type_counts['text'] += 1
        
        if not type_counts:
            return 'text'
        
        # Return most common type
        return type_counts.most_common(1)[0][0]
    
    def _clean_column_name(self, name: str) -> str:
        """Clean column name"""
        name = re.sub(r'[^\w\s-]', '', name)
        name = re.sub(r'\s+', '_', name)
        name = name.lower().strip('_')
        return name if name else 'column'
    
    def _extract_relationships(self, tables: List[Dict]) -> List[Dict]:
        """Extract potential relationships between tables"""
        relationships = []
        
        if len(tables) < 2:
            return relationships
        
        # Check for foreign key candidates (shared column names)
        for i, table1 in enumerate(tables):
            for j, table2 in enumerate(tables[i+1:], start=i+1):
                shared_cols = set(table1['headers']) & set(table2['headers'])
                
                for col in shared_cols:
                    # Check if values overlap
                    vals1 = set(str(row.get(col, '')) for row in table1['rows'])
                    vals2 = set(str(row.get(col, '')) for row in table2['rows'])
                    
                    overlap = vals1 & vals2
                    if overlap and len(overlap) > 0:
                        relationships.append({
                            'type': 'foreign_key_candidate',
                            'table1': table1['name'],
                            'table2': table2['name'],
                            'column': col,
                            'overlap_count': len(overlap),
                            'confidence': len(overlap) / max(len(vals1), len(vals2))
                        })
        
        return relationships
    
    def _recommend_schema(self, segregated_data: Dict) -> Dict[str, Any]:
        """Recommend storage schema (SQL vs NoSQL)"""
        tables = segregated_data.get('tables', [])
        key_values = segregated_data.get('key_values', [])
        relationships = segregated_data.get('relationships', [])
        
        # Score SQL vs NoSQL
        sql_score = 0
        nosql_score = 0
        
        if tables and len(tables) > 0:
            sql_score += 50
            if len(tables) > 1:
                sql_score += 20
            if relationships:
                sql_score += 30
        
        if key_values and len(key_values) > 0:
            nosql_score += 30
            if len(key_values) > 20:
                nosql_score += 20
        
        # Recommendation
        storage_type = 'sql' if sql_score > nosql_score else 'nosql'
        
        schema = {
            'storage_type': storage_type,
            'sql_score': sql_score,
            'nosql_score': nosql_score,
            'recommendations': []
        }
        
        if storage_type == 'sql':
            schema['recommendations'].append(f"Create {len(tables)} SQL table(s)")
            if relationships:
                schema['recommendations'].append(f"Define {len(relationships)} foreign key(s)")
        else:
            schema['recommendations'].append("Use NoSQL document store")
            schema['recommendations'].append(f"Store {len(key_values)} key-value pair(s)")
        
        return schema
    
    def _compute_statistics(self, segregated_data: Dict) -> Dict[str, Any]:
        """Compute statistics about the data"""
        stats = {
            'table_count': len(segregated_data.get('tables', [])),
            'total_rows': sum(t.get('row_count', 0) for t in segregated_data.get('tables', [])),
            'key_value_count': len(segregated_data.get('key_values', [])),
            'list_count': len(segregated_data.get('lists', {}).get('bullet', [])) + len(segregated_data.get('lists', {}).get('numbered', [])),
            'section_count': len(segregated_data.get('sections', [])),
            'relationship_count': len(segregated_data.get('relationships', [])),
            'entity_types': len(segregated_data.get('entities', {}))
        }
        
        return stats


def analyze_data(extracted_data: Dict[str, Any]) -> Dict[str, Any]:
    """Main analysis function"""
    analyzer = AdvancedAnalyzer()
    return analyzer.analyze(extracted_data)


if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:
        with open(sys.argv[1], 'r') as f:
            data = json.load(f)
        result = analyze_data(data)
        print(json.dumps(result, indent=2))
