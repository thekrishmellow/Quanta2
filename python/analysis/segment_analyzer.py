import re
from typing import List, Dict, Any

KV_RE = re.compile(r'^([A-Za-z0-9_][A-Za-z0-9_ \-/]{1,50})\s*[:=]\s*(.+)$')
CSV_LINE_RE = re.compile(r'^(?:[^,]+,){2,}[^,]+$')
NUM_LIST_RE = re.compile(r'^(?:\d+[.)\-]\s+.+)$')
BULLET_RE = re.compile(r'^[*\-\u2022]\s+.+$')

class SegmentAnalyzer:
    def analyze(self, lines: List[str]) -> Dict[str, Any]:
        key_values = []
        tables = []
        lists = []
        potential_table_block = []
        for ln in lines:
            s = ln.strip()
            kv = KV_RE.match(s)
            if kv:
                key_values.append({'key': kv.group(1).strip(), 'value': kv.group(2).strip()})
                continue
            if CSV_LINE_RE.match(s):
                potential_table_block.append(s)
                continue
            if NUM_LIST_RE.match(s) or BULLET_RE.match(s):
                lists.append(s)
        if potential_table_block:
            headers = [h.strip() for h in potential_table_block[0].split(',')]
            data_rows = []
            for row in potential_table_block[1:]:
                cols = [c.strip() for c in row.split(',')]
                if len(cols) == len(headers):
                    data_rows.append(dict(zip(headers, cols)))
            if data_rows:
                tables.append({'name': 'detected_csv_table', 'headers': headers, 'rows': data_rows})
        list_struct = []
        if len(lists) >= 3:
            for idx, item in enumerate(lists, start=1):
                list_struct.append({'index': idx, 'item': item})
        return {
            'key_values': key_values,
            'tables': tables,
            'lists': list_struct
        }
