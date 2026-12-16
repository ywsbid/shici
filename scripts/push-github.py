import base64, json, subprocess, urllib.request, urllib.error, datetime, sys, os
REPO='ywsbid/shici'
def creds():
    p=subprocess.run(['git','credential','fill'],input='protocol=https\nhost=github.com\n\n',text=True,capture_output=True)
    d=dict(l.split('=',1) for l in p.stdout.splitlines() if '=' in l)
    return d.get('username',''), d.get('password','')
_, token = creds()
def api(method, path, body=None):
    data=json.dumps(body).encode() if body is not None else None
    req=urllib.request.Request('https://api.github.com'+path, data=data, method=method)
    req.add_header('Authorization','Bearer '+token); req.add_header('Accept','application/vnd.github+json'); req.add_header('X-GitHub-Api-Version','2022-11-28')
    if data is not None: req.add_header('Content-Type','application/json')
    try:
        with urllib.request.urlopen(req, timeout=120) as r: return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        print('HTTP',e.code,e.read().decode()[:400]); raise
ref=api('GET','/repos/%s/git/ref/heads/main'%REPO)
parent=ref['object']['sha']
commit_meta=api('GET','/repos/%s/git/commits/%s'%(REPO,parent))
base_tree=commit_meta['tree']['sha']
# remote tree recursive
raw=api('GET','/repos/%s/git/trees/%s?recursive=1'%(REPO,base_tree))
remote={e['path']:(e['mode'],e['sha']) for e in raw['tree'] if e['type']=='blob'}
out=subprocess.check_output(['git','ls-tree','-r','-z','HEAD']).decode()
local={}
for rec in out.split('\0'):
    if not rec: continue
    meta,path=rec.split('\t',1); mode,typ,sha=meta.split(); local[path]=(mode,sha)
entries=[]
for path,(mode,sha) in local.items():
    if path not in remote or remote[path][1]!=sha or remote[path][0]!=mode:
        content=open(path,'rb').read()
        r=api('POST','/repos/%s/git/blobs'%REPO, {'content':base64.b64encode(content).decode(),'encoding':'base64'})
        entries.append({'path':path,'mode':mode,'type':'blob','sha':r['sha']}); print('blob',path)
for path,(mode,sha) in remote.items():
    if path not in local:
        entries.append({'path':path,'mode':mode,'type':'blob','sha':None}); print('delete',path)
tree=api('POST','/repos/%s/git/trees'%REPO, {'base_tree':base_tree,'tree':entries})
local_tree=subprocess.check_output(['git','rev-parse','HEAD^{tree}']).decode().strip()
print('tree match', tree['sha']==local_tree, tree['sha'])
if tree['sha']!=local_tree: sys.exit(1)
info=subprocess.check_output(['git','cat-file','-p','HEAD']).decode().split('\n')
def ident(line):
    rest=line.split(' ',1)[1]; nm,rest2=rest.split(' <',1); em,rest3=rest2.split('> ',1); ts,tz=rest3.split()
    sign=1 if tz[0]=='+' else -1; off=int(tz[1:3])*3600+int(tz[3:5])*60
    dt=datetime.datetime.fromtimestamp(int(ts), tz=datetime.timezone(sign*datetime.timedelta(seconds=off)))
    return {'name':nm,'email':em,'date':dt.isoformat()}
a=ident([l for l in info if l.startswith('author ')][0]); c=ident([l for l in info if l.startswith('committer ')][0])
msg='\n'.join(info[info.index('')+1:])
cm=api('POST','/repos/%s/git/commits'%REPO, {'message':msg,'tree':tree['sha'],'parents':[parent],'author':a,'committer':c})
local_sha=subprocess.check_output(['git','rev-parse','HEAD']).decode().strip()
print('commit match', cm['sha']==local_sha, cm['sha'])
if cm['sha']!=local_sha: sys.exit(1)
api('PATCH','/repos/%s/git/refs/heads/main'%REPO, {'sha':cm['sha'],'force':False})
subprocess.check_call(['git','update-ref','refs/remotes/origin/main',cm['sha']])
print('PUSH2 DONE')
