
import express from 'express';
import morgan from 'morgan';
import fetch from 'node-fetch';

const app = express();
app.use(express.json({limit:'1mb'}));
app.use(morgan('tiny'));

const PORT = process.env.PORT || 10000;
const ADMIN_PIN = process.env.ADMIN_PIN || '';
const RENDER_DEPLOY_HOOK_URL = process.env.RENDER_DEPLOY_HOOK_URL || '';
const NOTION_WEBHOOK_URL = process.env.NOTION_WEBHOOK_URL || '';
const PROJECT_NAME = process.env.PROJECT_NAME || 'CEOIA Bridge';
let KILLED = false;

function requirePin(req, res, next){
  const pin = req.headers['x-admin-pin'] || req.query.pin;
  if (!ADMIN_PIN) return res.status(500).json({ok:false, error:'ADMIN_PIN not set'});
  if (pin !== ADMIN_PIN) return res.status(403).json({ok:false, error:'bad pin'});
  next();
}

app.get('/health', (req,res)=>{
  res.json({ ok: true, service: PROJECT_NAME, killed: KILLED, time: new Date().toISOString() });
});

app.post('/kill', requirePin, (req,res)=>{
  const { state } = req.body || {};
  if (typeof state === 'boolean') { KILLED = state; } else { KILLED = !KILLED; }
  res.json({ ok: true, killed: KILLED });
});

app.post('/deploy/command-center', requirePin, async (req,res)=>{
  if (KILLED) return res.status(423).json({ok:false, error:'killed'});
  if (!RENDER_DEPLOY_HOOK_URL) return res.status(500).json({ok:false, error:'missing RENDER_DEPLOY_HOOK_URL'});
  try{
    const r = await fetch(RENDER_DEPLOY_HOOK_URL, { method:'POST' });
    const text = await r.text().catch(()=>'');
    res.json({ ok: r.ok, status: r.status, body: text.slice(0,300) });
  }catch(e){
    res.status(500).json({ ok:false, error:String(e) });
  }
});

app.post('/webhook/github', async (req,res)=>{
  if (KILLED) return res.status(423).json({ok:false, error:'killed'});
  const event = req.headers['x-github-event'];
  const { repository, action } = req.body || {};
  console.log('GH Webhook:', event, repository?.full_name, action);
  res.json({ ok:true });
});

app.post('/inbox/notion', requirePin, async (req,res)=>{
  if (KILLED) return res.status(423).json({ok:false, error:'killed'});
  if (!NOTION_WEBHOOK_URL) return res.status(500).json({ok:false, error:'missing NOTION_WEBHOOK_URL'});
  try{
    const r = await fetch(NOTION_WEBHOOK_URL, {
      method:'POST',
      headers:{ 'content-type':'application/json' },
      body: JSON.stringify({ type:'inbox', payload:req.body || {}, ts: Date.now() })
    });
    const txt = await r.text().catch(()=>'');
    res.json({ ok: r.ok, status: r.status, body: txt.slice(0,300) });
  }catch(e){
    res.status(500).json({ ok:false, error:String(e) });
  }
});

app.get('/', (req,res)=>{
  res.type('text/plain').send(`${PROJECT_NAME} online. Endpoints:
GET  /health
POST /kill   (header: X-Admin-PIN: <PIN>, body:{state?:boolean})
POST /deploy/command-center  (header: X-Admin-PIN, uses RENDER_DEPLOY_HOOK_URL)
POST /webhook/github
POST /inbox/notion  (header: X-Admin-PIN, forwards to NOTION_WEBHOOK_URL)
`);
});

app.listen(PORT, ()=>{
  console.log(`${PROJECT_NAME} listening on :${PORT}`);
});
app.get("/test", (req, res) => {
  res.json({
    ok: true,
    service: "CEOIA Bridge",
    test: "notion-sync",
    time: new Date().toISOString(),
  });
});
