"""Build a portable directory using a snapshot of the existing loan database."""
import json, sqlite3
from pathlib import Path

root = Path(__file__).resolve().parent
source = root.parent / 'loans.db'
db = sqlite3.connect(root / 'directory.db')
if source.exists() and not db.execute("SELECT 1 FROM sqlite_master WHERE name='schemes'").fetchone():
    with sqlite3.connect(source.as_uri()+'?mode=ro', uri=True) as original:
        original.backup(db)
db.executescript("""
CREATE TABLE IF NOT EXISTS schemes(id INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE,source_url TEXT);
CREATE TABLE IF NOT EXISTS listings(scheme_id INTEGER PRIMARY KEY REFERENCES schemes(id), slug TEXT UNIQUE, payload TEXT);
""")
records = json.loads((root/'catalog.json').read_text(encoding='utf8'))
with db:
    db.execute('DELETE FROM listings')
    for row in records:
        if not row['url'].startswith('https://') or len(row['en'])!=5 or len(row['te'])!=5:
            raise ValueError(row['id'])
        db.execute('INSERT OR IGNORE INTO schemes(name,source_url) VALUES(?,?)',(row['name'],row['url']))
        db.execute('INSERT INTO listings SELECT id,?,? FROM schemes WHERE name=?',(row['id'],json.dumps(row,ensure_ascii=False),row['name']))
data=[json.loads(r[0]) for r in db.execute('SELECT payload FROM listings ORDER BY scheme_id')]
db.close()
print(len(data),'schemes published locally')
