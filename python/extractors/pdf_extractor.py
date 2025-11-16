from typing import Dict, Any
from .base_extractor import DocumentExtractor
import PyPDF2
try:
    import pdfplumber
except ImportError:
    pdfplumber = None

class PdfExtractor(DocumentExtractor):
    def extract(self, file_path: str) -> Dict[str, Any]:
        text_chunks = []
        pages_meta = []
        tables = []
        method = 'PyPDF2'
        try:
            with open(file_path, 'rb') as f:
                reader = PyPDF2.PdfReader(f)
                for i, page in enumerate(reader.pages):
                    try:
                        page_text = page.extract_text() or ''
                    except Exception:
                        page_text = ''
                    text_chunks.append(page_text)
                    pages_meta.append({'index': i, 'chars': len(page_text)})
        except Exception as e:
            return {'text': '', 'metadata': {'error': str(e), 'method': method}, 'tables': []}

        if pdfplumber:
            try:
                with pdfplumber.open(file_path) as pdf:
                    method = 'pdfplumber+PyPDF2'
                    for p_idx, page in enumerate(pdf.pages):
                        try:
                            page_tables = page.extract_tables() or []
                            for t_idx, t in enumerate(page_tables):
                                if t and len(t) > 1:
                                    headers = [h.strip() if h else f'col_{i}' for i, h in enumerate(t[0])]
                                    data_rows = []
                                    for raw_row in t[1:]:
                                        if not any(raw_row):
                                            continue
                                        row_dict = {}
                                        for col_i, cell in enumerate(raw_row):
                                            header = headers[col_i] if col_i < len(headers) else f'col_{col_i}'
                                            row_dict[header] = (str(cell).strip() if cell else '')
                                        if any(v for v in row_dict.values()):
                                            data_rows.append(row_dict)
                                    if data_rows:
                                        tables.append({
                                            'page': p_idx,
                                            'name': f'page_{p_idx}_table_{t_idx}',
                                            'headers': headers,
                                            'rows': data_rows
                                        })
                        except Exception:
                            continue
            except Exception:
                pass

        full_text = '\n'.join(text_chunks)
        return {
            'text': full_text,
            'metadata': {
                'pages': len(pages_meta),
                'method': method,
                'page_stats': pages_meta
            },
            'tables': tables
        }
