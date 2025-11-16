from pathlib import Path
from typing import Dict, Any
from extractors.pdf_extractor import PdfExtractor
from extractors.text_extractor import TextExtractor
from analysis.text_cleaning import TextCleaningPipeline
from analysis.segment_analyzer import SegmentAnalyzer
from schema_inference.semantic_analyzer import SemanticAnalyzer
from storage.storage_adapter import StorageAdapter

class IngestPipeline:
    def __init__(self, storage_root: Path):
        self.storage = StorageAdapter(storage_root)
        self.cleaner = TextCleaningPipeline()
        self.segmenter = SegmentAnalyzer()
        self.semantic = SemanticAnalyzer()

    def detect_type(self, file_path: Path) -> str:
        ext = file_path.suffix.lower()
        if ext == '.pdf':
            return 'pdf'
        elif ext in ('.txt', '.log', '.md'):
            return 'text'
        else:
            return 'text'  # fallback

    def run(self, file_path: str) -> Dict[str, Any]:
        p = Path(file_path)
        ftype = self.detect_type(p)
        if ftype == 'pdf':
            extractor = PdfExtractor()
        else:
            extractor = TextExtractor()
        raw = extractor.extract(str(p))
        cleaned = self.cleaner.clean(raw.get('text',''))
        lines = self.cleaner.segment_lines(cleaned)
        segments = self.segmenter.analyze(lines)
        schema = self.semantic.infer_schema(cleaned, segments)

        result = {
            'file': str(p.name),
            'type': ftype,
            'schema_storage_type': schema.storage_type,
            'tables': segments.get('tables', []),
            'key_values': segments.get('key_values', []),
            'lists': segments.get('lists', []),
            'metadata': raw.get('metadata', {})
        }

        if schema.storage_type == 'sql' and result['tables']:
            self.storage.store_sql_tables(result['tables'])
        else:
            self.storage.store_nosql_document({
                'file': result['file'],
                'key_values': result['key_values'],
                'lists': result['lists'],
                'text_excerpt': cleaned[:2000]
            })
        return result
