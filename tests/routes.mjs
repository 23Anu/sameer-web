import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import owner from '../api/owner.mjs'
import netlify from '../netlify/functions/owner.mjs'
import { login, dashboard, sample } from '../lib/payload.mjs'

const config = JSON.parse(readFileSync('vercel.json'))
assert.equal(config.outputDirectory, 'public')
assert.deepEqual(config.redirects, [{ source: '/', destination: '/owner-admin', permanent: false }])
const assets = readdirSync('public', {recursive:true})
assert(assets.every(n => /\.(js|png|webp|css|woff2|ttf)$/.test(n)))
for (const text of [login, dashboard]) {
  for (const [,file] of text.matchAll(/(?:src|href)="\/([^"]+)"/g)) {
    assert(file === 'owner-admin/sample.js' || assets.includes(file), file)
  }
}
const server = createServer(async (req,res) => {
  if (req.headers['parsed']) {
    let json = ''
    for await (const chunk of req) json += chunk
    req.body = JSON.parse(json)
  }
  await owner(req,res)
})
await new Promise(resolve => server.listen(0,'127.0.0.1', resolve))
try {
  const host = '127.0.0.1:' + server.address().port
  const url = 'http://' + host
  const home = '/owner-admin'
  const get = (path, cookie='', extra={}) => fetch(url+path,{headers:{cookie,...extra}})
  const post = (path, password, extra={}) => fetch(url+path,{method:'POST',
    headers:{origin:'https://'+host,'content-type':'application/json',...extra},
    body:JSON.stringify({id:'OWNER-DEMO',password})})
  const random = () => randomBytes(32).toString('hex')
  delete process.env.OWNER_DEMO_PASSWORD
  delete process.env.OWNER_SESSION_SECRET
  assert.equal((await get(home+'/sample.js')).status,503)
  const password = random()
  process.env.OWNER_DEMO_PASSWORD = password
  assert.equal((await post(home+'/login',password)).status,503)
  process.env.OWNER_SESSION_SECRET = random()
  for (const path of ['/lib/dashboard.html','/lib/payload.mjs','/lib/sample.js','/.env','/api/owner','/README.md']) {
    assert.equal((await get(path)).status,404)
  }
  for (const rewritten of [false,true]) {
    const path = suffix => {
      const rule = config.rewrites.find(x=>x.source===home+suffix)
      return rewritten ? rule.destination : rule.source
    }
    assert.equal(await (await get(path(''))).text(),login)
    for (const suffix of ['/session','/sample.js']) assert.equal((await get(path(suffix))).status,401)
    assert.equal((await post(path('/login'),password,{origin:'https://other.invalid'})).status,403)
    assert.equal((await post(path('/login'),random())).status,401)
    assert.equal((await post(path('/login'),random().repeat(20))).status,413)
    const res = await post(path('/login'),password,rewritten?{parsed:'1'}:{})
    assert.equal(res.status,204)
    const set = res.headers.get('set-cookie')
    assert.match(set,/HttpOnly; Secure; SameSite=Strict; Max-Age=900/)
    const cookie = set.split(';')[0]
    assert.equal(await (await get(path(''),cookie)).text(),dashboard)
    assert.equal(await (await get(path('/sample.js'),cookie)).text(),sample)
    assert.equal((await get(path('/session'),cookie)).status,204)
    assert.equal((await get(path('/session'),cookie+'x')).status,401)
    const out = await post(path('/logout'),undefined,{cookie})
    assert.equal(out.status,204)
    assert.match(out.headers.get('set-cookie'),/Max-Age=0/)
    assert.equal((await get(path('/session'),out.headers.get('set-cookie').split(';')[0])).status,401)
  }
  for(let i=0;i<6;i++)assert.equal((await post(home+'/login',random())).status,401)
  assert.equal((await post(home+'/login',random())).status,429)
  assert.equal(await (await netlify(new Request('https://example.invalid/owner-admin'))).text(),login)
  console.log('PASS original and rewritten paths, auth, logout, throttle, source isolation, Netlify login, assets:',assets.length)
} finally { server.close(); server.closeAllConnections() }
