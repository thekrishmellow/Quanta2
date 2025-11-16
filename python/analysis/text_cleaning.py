import re
from typing import List

class TextCleaningPipeline:
    CONTROL_CHARS = ''.join(chr(i) for i in range(0,32) if i not in (9,10,13))
    CTRL_RE = re.compile(f'[{re.escape(CONTROL_CHARS)}]')
    MULTI_SPACE_RE = re.compile(r'[ \t]{2,}')
    MULTI_NEWLINE_RE = re.compile(r'\n{3,}')

    def clean(self, raw_text: str) -> str:
        if not raw_text:
            return ''
        t = raw_text
        t = self.CTRL_RE.sub(' ', t)
        t = self.MULTI_SPACE_RE.sub(' ', t)
        t = self.MULTI_NEWLINE_RE.sub('\n\n', t)
        t = t.strip()
        return t

    def segment_lines(self, cleaned: str) -> List[str]:
        return [ln for ln in cleaned.split('\n') if ln.strip()]
