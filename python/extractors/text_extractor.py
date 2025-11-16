from typing import Dict, Any
from .base_extractor import DocumentExtractor
import chardet

class TextExtractor(DocumentExtractor):
    PREFERRED_ENCODINGS = ['utf-8', 'latin-1']

    def extract(self, file_path: str) -> Dict[str, Any]:
        raw = None
        encoding_used = None
        for enc in self.PREFERRED_ENCODINGS:
            try:
                with open(file_path, 'r', encoding=enc) as f:
                    raw = f.read()
                encoding_used = enc
                break
            except Exception:
                continue
        if raw is None:
            # fallback detect
            with open(file_path, 'rb') as f:
                b = f.read()
            guess = chardet.detect(b)
            try:
                raw = b.decode(guess.get('encoding') or 'utf-8', errors='ignore')
                encoding_used = guess.get('encoding') or 'utf-8'
            except Exception:
                raw = ''
                encoding_used = 'unknown'
        return {
            'text': raw,
            'metadata': {
                'encoding': encoding_used,
                'bytes': len(raw.encode(encoding_used, errors='ignore'))
            },
            'tables': []
        }
