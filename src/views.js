import {market} from './market.js'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const brand=`<div class="brand"><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M1 12 16 3l15 9-15 9zM1 17l5-3 10 6 10-6 5 3-15 9zM1 22l5-3 10 6 10-6 5 3-15 9z"/></svg>Bedrock</div>`
const field=csrf=>`<input type="hidden" name="csrf" value="${csrf}">`
const pass=(label,name,type)=>`<label>${label}<input type="password" name="${name}" required autocomplete="${type}-password" maxlength="256"></label>`
function page(title,body,theme='light'){
 return `<!doctype html><html lang="en" data-theme="${theme}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${esc(title)} · Bedrock</title><link rel="stylesheet" href="/style.css"><script defer src="/ui.js"></script>
 <body>${body}</body></html>`
}
export function login(csrf,register,enabled,notice=''){
 const title=register?'Create account':'Sign in'
 return page(title,`<main class="entry"><section class="intro">${brand}
 <div><small>BEDROCK / RESEARCH</small><h1>Market<br>workspace.</h1>
 <p>One place to explore companies and track your watchlist.</p></div>
 ${graph(3,true)}<small>DEMO &nbsp; / &nbsp; SYNTHETIC DATA</small></section>
 <section class="access"><form method="post" action="/${register?'register':'login'}">
 <small>PRIVATE WORKSPACE</small><h2>${title}</h2>
 ${notice?`<p role="alert">${esc(notice)}</p>`:''}
 ${field(csrf)}<label>Email address<input required type="email" autocomplete="username" name="email" maxlength="254"></label>
 ${pass('Password','password',register?'new':'current')}
 ${register?'<p>Use 15–128 characters.</p>':''}
 <button>${title} &nbsp; →</button>
 ${enabled?`<p><a href="/${register?'login':'register'}">${register?'Back to sign in':'Create account'}</a></p>`:''}
 </form></section></main>`)
}
function graph(seed,large=false){
 const pts=Array.from({length:64},(_,n)=>[n*10,Math.round(145-n*1.57+Math.sin(n*.47+seed)*15+Math.cos(n*.14)*18+Math.sin(n*2.4+seed)*10)])
 return `<svg class="${large?'graph':'spark'}" aria-hidden="true" viewBox="0 0 630 200" preserveAspectRatio="none">
 <path d="M0 200 L${pts.join(' ')} L630 200Z" fill="currentColor" opacity=".11"/>
 <polyline points="${pts.join(' ')}" fill="none" stroke="currentColor" stroke-width="${large?4:12}" stroke-linejoin="round"/></svg>`
}
function dashboard(db,user,csrf,watch){
 const rows=market(db,user.id,watch)
 const cards=[['BDX 100','4,862.41','+1.26%'],['Industrial 30','38,520.17','+0.73%'],['Tech composite','16,043.68','+1.81%']]
 return `${watch?'':`<div class="cards">${cards.map(([name,price,pct],i)=>`<article><small>${name}</small><h3>${price}</h3><strong>${pct}</strong>${graph(i*2,true)}</article>`).join('')}</div>`}
 <article class="list"><div class="toolbar"><h3>${watch?'Saved companies':'Company screener'}</h3><input aria-label="Search companies" type="search" placeholder="Search name or symbol" hidden></div>
 <div class="scroll"><table><thead><tr><th>Company</th><th>Sector</th><th>Price</th><th>Day</th><th>Trend</th><th>Score</th><th>Watch</th></tr></thead><tbody>
 ${rows.map((r,i)=>`<tr><td><b>${r.symbol}</b> ${esc(r.name)}</td><td>${r.sector}</td><td>$${r.price.toFixed(2)}</td>
 <td><strong class="${r.change<0?'loss':''}">${r.change>0?'+':''}${r.change.toFixed(2)}%</strong></td><td>${graph(r.symbol.charCodeAt(0))}</td>
 <td>${r.score}</td><td><form method="post" action="/watch">${field(csrf)}
 <input type="hidden" name="symbol" value="${r.symbol}"><input type="hidden" name="from" value="${watch?'watchlist':'dashboard'}">
 <button class="star" aria-label="${r.saved?'Remove':'Save'} ${r.symbol}" name="action" value="${r.saved?'remove':'add'}">${r.saved?'★':'☆'}</button></form></td></tr>`).join('')}</tbody></table></div>
 <p id="empty" ${rows.length?'hidden':''}>${rows.length?'No matches. Try another symbol.':'Select a star on the dashboard to save a company.'}</p></article>`
}
function settings(db,user,csrf){
 const count=db.prepare('SELECT count(*) AS n FROM sessions WHERE user_id=?').get(user.id).n
 return `<div class="settings"><article><h3>Preferences</h3>
 <p>${esc(user.email)}</p><form method="post" action="/theme">${field(csrf)}
 <button name="theme" value="${user.theme==='light'?'dark':'light'}">Switch to ${user.theme==='light'?'dark':'light'} mode</button></form>
 <h3>Sessions</h3><p>Active sessions: ${count}</p><form method="post" action="/revoke">${field(csrf)}<button>Sign out everywhere</button></form></article>
 <article><h3>Change password</h3><p>Use 15–128 characters. Changing your password signs you out everywhere.</p>
 <form method="post" action="/password">${field(csrf)}${pass('Current password','current','current')}${pass('New password','password','new')}<button>Update password</button></form></article></div>`
}
function admin(db){
 const events=db.prepare('SELECT occurred,email,event FROM audit LEFT JOIN users ON users.id=actor ORDER BY audit.id DESC LIMIT 50').all()
 return `<article class="list"><h3>Recent activity</h3><div class="scroll"><table><thead><tr><th>Time (UTC)</th><th>Account</th><th>Event</th></tr></thead>
 <tbody>${events.map(e=>`<tr><td>${new Date(e.occurred).toISOString()}</td><td>${esc(e.email??'Anonymous')}</td><td>${esc(e.event)}</td></tr>`).join('')}</tbody></table></div></article>`
}
export function workspace(db,user,csrf,path){
 const links={'/dashboard':'Dashboard','/watchlist':'Watchlist','/settings':'Settings'}
 if(user.role==='admin')links['/admin']='Admin'
 const content=path==='/admin'?admin(db):path==='/settings'?settings(db,user,csrf):dashboard(db,user,csrf,path==='/watchlist')
 return page(links[path],`<header>${brand}<nav>${Object.entries(links).map(([url,name])=>`<a href="${url}" ${url===path?'aria-current="page"':''}>${name}</a>`).join('')}</nav>
 <form action="/logout" method="post">${field(csrf)}<button class="quiet">Sign out</button></form></header>
 <main class="workspace"><small>RESEARCH &nbsp; / &nbsp; SAMPLE DATA</small><h2>${links[path]}</h2>${content}
 <p>Illustrative companies, prices, scores and charts. For demonstration only.</p></main>`,user.theme)
}
