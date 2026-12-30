from pathlib import Path
import sqlite3,zipfile,json
root=Path(__file__).resolve().parent
db=sqlite3.connect(root/'directory.db')
rows=[json.loads(r[0]) for r in db.execute('select payload from listings order by scheme_id')]
html=(root/'index.html').read_text('utf8').replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text('utf8')+'</style>').replace('<script src="/bundle.js"></script>','<script>window.localSchemes='+json.dumps(rows).replace('<',r'\u003c')+';</script><script>'+(root/'bundle.js').read_text('utf8').replace('</script',r'<\/script')+'</script>')
with zipfile.ZipFile(root.parent/'SchemeFinder.zip','w',zipfile.ZIP_DEFLATED) as z:
 for name in 'App.jsx index.html style.css bundle.js package.json package-lock.json README.md server.cjs directory.db directory.spec.cjs playwright.config.cjs catalog.json build.py export.py'.split():
  z.write(root/name,'SchemeFinder/'+name)
 for name,lang in [('index.html','te'),('english.html','en')]:
  out=root.parent/name
  out.write_text(html.replace('lang="en"',f'lang="{lang}"'),'utf8')
  z.write(out,name)
print(len(rows),zipfile.ZipFile(root.parent/'SchemeFinder.zip').testzip())
