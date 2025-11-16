from typing import Dict, Any
import sqlite3
from pathlib import Path
import json

class StorageAdapter:
    def __init__(self, root: Path):
        self.root = root
        self.sql_path = root / 'structured.sqlite'
        self.nosql_path = root / 'documents.jsonl'
        self._ensure()

    def _ensure(self):
        self.root.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(self.sql_path)
        conn.execute("CREATE TABLE IF NOT EXISTS ingested_tables (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, rows INTEGER, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)")
        conn.commit()
        conn.close()
        if not self.nosql_path.exists():
            self.nosql_path.write_text('')

    def store_sql_tables(self, tables):
        conn = sqlite3.connect(self.sql_path)
        for t in tables:
            name = t.get('name')
            rows = t.get('rows', [])
            if not name or not rows:
                continue
            # Create table dynamically
            cols = list(rows[0].keys())
            col_defs = ', '.join(f'"{c}" TEXT' for c in cols)
            conn.execute(f'CREATE TABLE IF NOT EXISTS "{name}" (id INTEGER PRIMARY KEY AUTOINCREMENT, {col_defs})')
            insert_sql = f'INSERT INTO "{name}" ({', '.join(f'"{c}"' for c in cols)}) VALUES ({', '.join('?' for _ in cols)})'
            for r in rows:
                conn.execute(insert_sql, [r.get(c,'') for c in cols])
            conn.execute('INSERT INTO ingested_tables (name, rows) VALUES (?, ?)', (name, len(rows)))
        conn.commit()
        conn.close()

    def store_nosql_document(self, doc: Dict[str, Any]):
        with self.nosql_path.open('a') as f:
            f.write(json.dumps(doc) + '\n')
