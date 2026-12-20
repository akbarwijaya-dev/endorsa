const $=selector=>document.querySelector(selector)
const app=$('#app'), modal=$('#modal')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(name,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
const btn=(act,text,symbol,cls='',id='')=>`<button type="button" class="btn ${cls}" data-act="${act}" data-id="${id}">${symbol?icon(symbol,17):''}${text}</button>`
const small=(act,symbol,title,id='',cls='')=>`<button type="button" class="iconbtn ${cls}" data-act="${act}" data-id="${id}" title="${title}" aria-label="${title}">${icon(symbol)}</button>`
const options=(arr,selected)=>arr.map(item=>{
  const [val,label]=Array.isArray(item)?item:[item,item]
  return `<option value="${esc(val)}" ${val==selected?'selected':''}>${esc(label)}</option>`
}).join('')
const permissionGroups=[
  ['Dokumen',[
    ['view','Lihat dokumen','Termasuk identitas, riwayat, dan bukti serah terima.'],
    ['add','Tambah dokumen'],
    ['edit','Edit dokumen','Berlaku untuk dokumen yang dibuat sendiri.'],
    ['delete','Hapus dokumen','Berlaku untuk semua dokumen aktif.'],
    ['status','Ubah status','Berlaku untuk dokumen yang dipegang.'],
    ['all_docs','Perluas ke semua dokumen','Untuk izin edit, ubah status, dan serahkan yang dicentang.']
  ]],
  ['Serah terima dan laporan',[
    ['send','Serahkan dokumen','Berlaku untuk dokumen yang dipegang.'],
    ['receive','Terima atau tolak','Bisa dipilih sebagai penerima di bagian tujuan.'],
    ['scan','Pindai kode QR'],
    ['report','Lihat laporan dan ekspor CSV']
  ]],
  ['Sistem',[
    ['users','Kelola pengguna','Tidak bisa mengatur sesama pengelola atau akun dengan izin lebih tinggi.'],
    ['settings','Ubah pengaturan','Nama instansi dan jenis dokumen.'],
    ['audit','Lihat log aktivitas','Termasuk riwayat dokumen yang dihapus.']
  ]]
]
const permissionLabels=Object.fromEntries(permissionGroups.flatMap(([,items])=>items))
const needsView=key=>!['view','users','settings'].includes(key)
const roleById=id=>state.roles.find(r=>r.id===id)
const roleName=id=>esc(roleById(id)?.name)
const has=(key,id=state.me.role)=>roleById(id)?.permissions.includes(key)===true
const mayAssign=r=>isAdmin() || (has('users') && r.id!=='admin' && !r.permissions.includes('users') && r.permissions.every(key=>has(key)))
const roleOptions=roles=>roles.map(r=>[r.id,r.name])
const allowedPage=key=>key==='dashboard' || (key==='peran'?isAdmin():has(({pengguna:'users',pengaturan:'settings',audit:'audit',laporan:'report'})[key]||'view'))
const stages=['Diterima','Menunggu Penyerahan','Dalam Pengiriman','Diterima Bagian Tujuan','Dalam Proses','Selesai','Perlu Tindak Lanjut']
const color={blue:'#2664f6',violet:'#8c5cf5',green:'#10b981',orange:'#f59b17',red:'#f45766'}
const groups=[
  ['Dalam Proses','violet',[4]],['Selesai','green',[5]],['Diterima','blue',[0,3]],['Menunggu','orange',[1,2]],['Tindak Lanjut','red',[6]]
]
const stats=[
  ['Total Dokumen','FileText','blue',[0,1,2,3,4,5,6]],['Dalam Proses','Hourglass','violet',[4]],
  ['Selesai','CircleCheck','green',[5]],['Belum Dikonfirmasi','Clock3','orange',[2]],['Tindak Lanjut','TriangleAlert','red',[6]]
]
const pages={
  dashboard:['Dashboard','LayoutDashboard','Ringkasan aktivitas dan status dokumen endorsement.'],
  dokumen:['Data Dokumen','Files','Kelola data pemohon dan dokumen endorsement.'],
  monitoring:['Monitoring','Activity','Pantau status, lokasi terakhir, dan penanggung jawab dokumen.'],
  serah:['Serah Terima','ArrowLeftRight','Kelola penyerahan dan konfirmasi penerimaan dokumen.'],
  riwayat:['Riwayat','History','Telusuri riwayat perpindahan dan bukti serah terima.'],
  laporan:['Laporan','ChartColumn','Filter dan unduh rekap dokumen atau riwayat perpindahan.'],
  pengguna:['Pengguna','Users','Kelola akun, peran, dan bagian petugas.'],
  peran:['Manajemen Peran','ShieldCheck','Atur nama dan hak akses setiap peran di Endorsa.'],
  pengaturan:['Pengaturan','Settings','Atur identitas instansi dan pilihan jenis dokumen.'],
  audit:['Log Aktivitas','ClipboardList','Jejak perubahan dokumen dan aktivitas akun.']
}
const brand='<div class="brand"><img src="./mark.svg" alt="" width="39" height="39">Endorsa</div>'
const dateFormat=(t,options)=>new Date(t).toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta',...options})
const date=t=>dateFormat(t,{day:'numeric',month:'short',year:'numeric'})
const shortDate=t=>dateFormat(t,{day:'numeric',month:'short'})
const time=t=>new Date(t).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Jakarta'}).replace('.',':')
const day=t=>new Date(t+25200000).toISOString().slice(0,10)
const stamp=t=>date(t)+', '+time(t)+' WIB'
const ago=t=>{
  const diff=Math.floor((Date.now()-t)/60000)
  return diff<1?'Baru saja':diff<60?diff+' menit lalu':diff<1440?Math.floor(diff/60)+' jam lalu':shortDate(t)+', '+time(t)
}
const initials=name=>esc(name.split(' ').filter(Boolean).slice(0,2).map(s=>s[0]).join('').toUpperCase())
const badge=s=>{
  const tone=({Diterima:'green',Menunggu:'orange',Ditolak:'red',Aktif:'green',Nonaktif:'gray'})[s] || groups.find(g=>g[2].includes(stages.indexOf(s)))?.[1] || 'blue'
  return `<span class="badge ${tone}">${esc(s)}</span>`
}
const number=n=>n.toLocaleString('id-ID')
const isAdmin=()=>state.me.role==='admin'
const canAdd=()=>has('add')
const canHandle=d=>(has('all_docs') || d.holder===state.me.id) && !d.deleted && ![stages[2],stages[5]].includes(d.status)
const canSend=d=>has('send') && canHandle(d)
const inbox=()=>state.moves.filter(m=>m.state==='Menunggu' && m.recipient===state.me.id)
const pending=()=>state.moves.filter(m=>m.state==='Menunggu')
const countStatus=ids=>state.docs.filter(d=>ids.includes(stages.indexOf(d.status))).length
const documentTypes=()=>[...new Set([...state.settings.types.split('\n'),...state.docs.map(d=>d.type)])]
let state,page,filters,live,toastTimer,camera,audit=[],range=7,scanMode=false
function toast(text,err=false) {
  const el=$('#toast')
  clearTimeout(toastTimer)
  el.className='show'+(err?' error':'')
  el.innerHTML=icon(err?'CircleAlert':'CircleCheck')+esc(text)
  toastTimer=setTimeout(()=>el.className='',3400)
}
async function api(path,body) {
  const ticket=sessionStorage.getItem('endorsa.session')||''
  if(path==='/session' && !ticket) return {logged:false}
  const resp=await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',
    headers:{'Content-Type':'application/json',apikey:publicKey},
    body:JSON.stringify({path,payload:body||{},ticket})})
  if(!resp.ok) throw Error('Layanan data belum dapat diakses. Coba lagi.')
  const data=await resp.json()
  if(data.ticket) sessionStorage.setItem('endorsa.session',data.ticket)
  if(data.expired || path==='/logout' || path==='/password' && !data.error || data.logged===false) {
    sessionStorage.removeItem('endorsa.session')
    if(data.expired && state) await init()
  }
  if(data.error) throw Error(data.error)
  return data
}
function report(e) {
  const message=e.message==='Failed to fetch'?'Server tidak terhubung. Periksa koneksi dan coba lagi.':e.message
  const el=modal.open?$('#modal .formError'):$('#loginError')
  if(el) el.textContent=message
  else toast(message,true)
}
function show(title,content,wide=false) {
  stopCamera()
  modal.className=wide?'wide':''
  modal.innerHTML=`<div class="modalHead"><h2 id="modalTitle">${esc(title)}</h2>${small('close','X','Tutup')}</div>${content}`
  if(!modal.open) modal.showModal()
  modal.scrollTop=0
  modal.querySelector('[autofocus]')?.focus()
}
function stopCamera() {
  camera?.getTracks().forEach(t=>t.stop())
  camera=null
}
modal.addEventListener('close',stopCamera)
modal.addEventListener('click',e=>{
  if(e.target!==modal) return
  const r=modal.getBoundingClientRect()
  if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) modal.close()
})
const password=(name='password',placeholder='Masukkan kode akses',extra='required')=>`<span class="pass"><input type="password" autocomplete="${name==='current' || !state?'current-password':'new-password'}" name="${name}" maxlength="72" placeholder="${placeholder}" ${extra}>${small('eye','Eye','Tampilkan kode akses')}</span>`
function login() {
  app.innerHTML=`<main class="login">
    <section class="signin"><div>${brand}
      <h1>Selamat datang</h1><p>Masuk untuk mencoba pelacakan dokumen endorsement.</p>
      <form id="login" data-form="login">
        <label>Username<input name="username" autocomplete="username" required maxlength="32" placeholder="Masukkan username"></label>
        <label>Kode akses${password()}</label>
        <div id="loginError" class="formError" role="alert"></div>
        <button class="btn primary">Masuk ${icon('ArrowRight',18)}</button>
      </form>
      <div class="demo"><b>Demo online</b><p>Gunakan kode akses Endorsa dari pengelola. Jangan masukkan kata sandi pribadi atau data pemohon asli.</p></div>
    </div></section>
    <section class="scene"><div><span>${icon('ScanQrCode',18)} Pelacakan dokumen</span><h2>Pantau perjalanan<br>setiap dokumen.</h2><p>Dari loket hingga selesai, setiap perpindahan tercatat dan bisa ditelusuri.</p></div><img src="./port.svg" alt=""></section>
  </main>`
  document.title='Masuk · Endorsa'
}
async function init() {
  clearInterval(live)
  modal.close()
  state=null
  document.body.className=''
  if(!sessionStorage.getItem('endorsa.session')) return login()
  if(!(await api('/session')).logged) return login()
  state=await api('/state')
  if(!state.roles) throw Error('Manajemen peran belum terpasang di server.')
  shell()
  await navigate(location.hash.slice(1)||'dashboard')
  let running=false
  live=setInterval(async()=>{
    if(!state || running || document.hidden) return
    running=true
    try {
      const data=await api('/ping')
      if(state && data.rev!==state.settings.rev) await refresh()
      if(state) $('#network').hidden=true
    } catch { if(state) $('#network')?.removeAttribute('hidden') }
    finally { running=false }
  },4000)
}
function shell() {
  const nav=keys=>keys.filter(allowedPage).map(k=>`<a href="#${k}" data-page="${k}">${icon(pages[k][1],20)}<span>${pages[k][0]}</span>${k==='serah'?'<b id="counter"></b>':''}</a>`).join('')
  const system=nav(['pengguna','peran','pengaturan',...(!has('settings')?['audit']:[])])
  app.innerHTML=`<aside>${brand}
    <nav><h3>Menu Utama</h3>${nav(['dashboard','dokumen','monitoring','serah','riwayat','laporan'])}
      ${system?'<h3>Sistem</h3>'+system:''}
    </nav>
    <div class="port"><img src="./port.svg" alt=""></div>
  </aside>
  <button class="veil" data-act="menu" aria-label="Tutup menu"></button>
  <div class="workspace">
    <header>
      ${small('menu','Menu','Buka atau tutup menu','','navtoggle')}
      <div class="searchbox" ${has('view')?'':'hidden'}>${icon('Search',19)}<input type="search" id="query" placeholder="Cari kode atau nama pemohon..." aria-label="Cari dokumen" autocomplete="off"><kbd>Ctrl K</kbd><div class="popup" id="results" hidden></div></div>
      <div class="headTools">
        <button ${has('scan')?'':'hidden'} class="btn scanner" data-act="scan" aria-label="Pindai QR">${icon('ScanQrCode',19)}<span>Pindai QR</span></button>
        <div class="relative" ${has('view')?'':'hidden'}><button type="button" class="iconbtn bell" data-act="bell" aria-label="Notifikasi">${icon('Bell',21)}<i></i></button><div id="alerts" class="popup" hidden></div></div>
        <div class="relative profile"><button data-act="account"><span class="avatar">${initials(state.me.name)}</span><span class="user">${esc(state.me.name)}<small>${roleName(state.me.role)}</small></span>${icon('ChevronDown',16)}</button>
        <div id="account" class="popup" hidden><strong>${esc(state.me.name)}</strong><small>${esc(state.me.dept)} · ${roleName(state.me.role)}</small>
          ${btn('password','Ubah Kode Akses','KeyRound')}${btn('logout','Keluar','LogOut','dangerText')}</div></div>
      </div>
    </header>
    <div id="network" hidden>Koneksi terputus. Mencoba menyambungkan kembali…</div>
    <main id="main"></main>
  </div>`
  counters()
}
function counters() {
  const n=(isAdmin() || !has('receive')?pending():inbox()).length
  if($('#counter')) $('#counter').textContent=n||''
  $('.bell i').hidden=!(inbox().length || (isAdmin() && n) || state.moves.some(m=>m.sender===state.me.id && m.state==='Ditolak' && state.docs.find(d=>d.id===m.doc)?.status===stages[6]))
}
function hidePopups() {document.querySelectorAll('.popup').forEach(p=>p.hidden=true)}
function search() {
  const q=$('#query').value.trim().toLowerCase(),box=$('#results')
  hidePopups()
  if(!q) return
  const docs=state.docs.filter(d=>(d.code+' '+d.name).toLowerCase().includes(q))
  box.hidden=false
  box.innerHTML=docs.length?docs.slice(0,5).map(d=>`<button data-act="detail" data-id="${d.id}">${icon('FileText')}<span>${esc(d.name)}<small>${d.code} · ${esc(d.location)}</small></span></button>`).join('')+btn('allResults','Lihat semua hasil ('+docs.length+')','ArrowRight','link'):'<p>Dokumen tidak ditemukan.</p>'
}
function notifications() {
  const items=(isAdmin()?pending():inbox()).concat(state.moves.filter(m=>m.sender===state.me.id && m.state==='Ditolak' && state.docs.find(d=>d.id===m.doc)?.status===stages[6]))
  $('#alerts').innerHTML='<strong>Notifikasi</strong>'+(items.length?items.slice(0,5).map(m=>`<button data-act="receipt" data-id="${m.id}">${icon('ArrowLeftRight')}<span>${m.code}<small>${m.state==='Ditolak'?'Ditolak oleh ':'Menunggu konfirmasi '}${esc(m.toName)}</small></span></button>`).join('')+btn('transfers','Lihat serah terima','ArrowRight','link'):'<p>Tidak ada pemberitahuan baru.</p>')
}
async function refresh() {
  if(!state) return
  const prev=state.me
  const openDoc=$('#code')?.dataset.id
  const openMove=$('.receipt')?.dataset.id
  const latest=await api('/state')
  if(!state) return
  if(latest.me.id!==prev.id || latest.me.role!==prev.role) return init()
  const ownRoleChanged=roleById(prev.role)?.version!==latest.roles.find(r=>r.id===prev.role)?.version
  const rolesChanged=JSON.stringify(state.roles)!==JSON.stringify(latest.roles)
  state=latest
  if(ownRoleChanged || (rolesChanged && page==='pengguna' && !modal.open)) {
    shell()
    return navigate(page,filters)
  }
  if(page==='audit') audit=await api('/audit')
  if(state.me.name!==prev.name || state.me.dept!==prev.dept) shell()
  $('#network').hidden=true
  counters()
  if(page==='serah' && $('.tabs')) {
    $('[data-act="tab"][data-id="pending"]').textContent='Menunggu ('+pending().length+')'
    $('[data-act="tab"][data-id="in"]').textContent='Perlu Saya Konfirmasi ('+inbox().length+')'
  }
  if(page==='dashboard' || page==='peran' || !$('#main').children.length) render()
  else if(page!=='pengaturan') renderTable()
  if(modal.open && openDoc && $('#code')?.dataset.id===openDoc) {
    const current=state.docs.find(d=>d.id===Number(openDoc))
    if(!current && !has('audit')) modal.close()
    else if(current && current.updated!==Number($('#code').dataset.updated)) await detail(Number(openDoc))
  }
  if(modal.open && openMove && $('.receipt')?.dataset.id===openMove) receipt(Number(openMove))
}
async function navigate(key,extra={}) {
  if(!state) return
  if(!Object.hasOwn(pages,key) || !allowedPage(key)) key='dashboard'
  modal.close()
  hidePopups()
  document.body.classList.remove('open')
  page=key
  filters={q:'',status:'',type:'',start:'',end:'',tab:page==='serah'?'pending':'docs',p:1,...extra}
  history.replaceState(null,'','#'+page)
  $('#query').value=''
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.dataset.page===page || (page==='audit' && has('settings') && a.dataset.page==='pengaturan')))
  document.title=pages[page][0]+' · Endorsa'
  if(page==='audit') audit=await api('/audit')
  window.scrollTo(0,0)
  render()
}
function render() {
  const add=btn('add','Tambah Dokumen','Plus','primary')
  const actions=({
    dashboard:canAdd()?add:'',dokumen:canAdd()?add:'',monitoring:btn('refresh','Perbarui','RefreshCw'),
    serah:!has('send')?'':btn('move','Serah Terima Baru','Plus','primary'),
    peran:btn('role','Tambah Peran','Plus','primary'),
    pengguna:state.roles.some(mayAssign)?btn('user','Tambah Pengguna','UserPlus','primary'):'',
    pengaturan:has('audit')?btn('audit','Log Aktivitas','History'):'',
    audit:has('settings')?btn('settings','Pengaturan','Settings'):'',riwayat:btn('export','Unduh CSV','Download'),
    laporan:btn('export','Ekspor CSV','Download','primary')
  })[page]
  $('#main').innerHTML=`<div class="pageHead"><div><h1>${pages[page][0]}</h1><p>${pages[page][2]}</p></div><div>${actions}</div></div>`+
    (page==='dashboard'?(has('view')?dashboard():`<section class="card empty">${icon('LockKeyhole',30)}<b>Akses dokumen belum aktif</b><span>Hubungi administrator untuk meminta akses dokumen.</span></section>`):
      page==='peran'?roleList():page==='pengaturan'?settingsForm():listing())
  if(page==='dashboard') resize()
  else if(!['pengaturan','peran'].includes(page)) renderTable()
}


function series(arr,x,y) {
  return arr.map((v,i)=>{
    if(!i) return `M${x(i)} ${y(v)}`
    const dx=(x(i)-x(i-1))*.44
    return `C${x(i-1)+dx} ${y(arr[i-1])} ${x(i)-dx} ${y(v)} ${x(i)} ${y(v)}`
  }).join(' ')
}
function spark(values,c,key) {
  const max=Math.max(...values,1)
  const line=series(values,i=>i*10,n=>28-n*23/max)
  return `<svg class="spark" aria-hidden="true" viewBox="0 0 102 36" preserveAspectRatio="none"><defs><linearGradient id="s${key}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".22"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><path d="${line}V36H0Z" fill="url(#s${key})"/><path d="${line}" fill="none" stroke="${c}" stroke-width="2.1" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`
}
function dashboard() {
  const total=state.docs.length
  const cards=stats.map(([title,symbol,tone,ids],i)=>{
    const docs=state.docs.filter(d=>ids.includes(stages.indexOf(d.status)))
    const counts=Array.from({length:11},(_,j)=>docs.filter(d=>d.received===day(Date.now()-(10-j)*86400000)).length)
    return `<button class="card stat ${tone}" data-act="stat" data-id="${i}" title="${i===3?'Dalam Pengiriman':title} · berdasarkan tanggal penerimaan">
      <span><i>${icon(symbol,20)}</i>${title}</span><span><b>${number(docs.length)}</b>${spark(counts,color[tone],i)}</span></button>`
  }).join('')
  let offset=0
  const ring=groups.map(([name,tone,ids],i)=>{
    const count=countStatus(ids)
    if(!count) return ''
    const pct=count/total*100, gap=count===total?0:Math.min(.65,pct*.18)
    const result=`<circle data-act="group" data-id="${i}" cx="100" cy="100" r="84" pathLength="100" stroke="${color[tone]}" stroke-dasharray="${pct-gap} ${100-pct+gap}" stroke-dashoffset="${-offset}" transform="rotate(-90 100 100)"><title>${name} · ${count}</title></circle>`
    offset+=pct
    return result
  }).join('')
  return `<div class="stats">${cards}</div>
  <div class="charts">
    <section class="card plot"><div class="cardhead"><h2>Aktivitas Dokumen</h2>
    <label class="selectRange">${icon('CalendarDays',15)}<select id="range" aria-label="Periode grafik">${options([7,14,30].map(n=>[n,n+' Hari Terakhir']),range)}</select>${icon('ChevronDown',14)}</label></div>
    <div class="keys"><span class="dot blue"></span>Dokumen Masuk<span class="dot green"></span>Dokumen Selesai</div>
    <div id="chart"></div></section>
    <section class="card donutCard"><div class="cardhead"><h2>Distribusi Status</h2>${small('monitoring','ArrowUpRight','Buka monitoring')}</div>
    <div class="dist"><div class="ring"><svg viewBox="0 0 200 200" fill="none" stroke-width="28" aria-label="Distribusi status dokumen">${ring||'<circle cx="100" cy="100" r="84" stroke="#e8edf4"/>'}</svg>
    <div><b>${number(total)}</b>Total Dokumen</div></div>
    <div class="legend">${groups.map(([label,tone,ids],i)=>`<button data-act="group" data-id="${i}" title="${ids.map(j=>stages[j]).join(' dan ')}"><span class="dot ${tone}"></span>${label}<b>${number(countStatus(ids))}</b></button>`).join('')}</div></div></section>
  </div>
  <section class="card recent"><div class="cardhead"><h2>Serah Terima Terbaru</h2><button class="link" data-act="history">Lihat Semua ${icon('ArrowRight',16)}</button></div>
    ${moveTable(state.moves.slice(0,5),true)}</section>`
}
function drawChart() {
  const root=$('#chart')
  if(!root) return
  const dates=Array.from({length:range},(_,i)=>day(Date.now()-(range-i-1)*86400000))
  const received=dates.map(t=>state.docs.filter(d=>d.received===t).length)
  const completed=dates.map(t=>state.docs.filter(d=>d.finished && day(d.finished)===t).length)
  const max=Math.max(4,...received,...completed)
  const step=[1,2,5,10,20,50,100,200,500,1000].find(n=>n*4>=max)||Math.ceil(max/4)
  const w=root.clientWidth,h=root.clientHeight,left=w<420?25:32,right=20,bottom=h-27
  const x=i=>left+i*(w-left-right)/(range-1), y=n=>bottom-n*(bottom-10)/(4*step)
  const grid=Array.from({length:5},(_,i)=>`<text x="${left-12}" y="${y(i*step)+4}" text-anchor="end">${i*step}</text><path stroke="#e0e6f0" stroke-dasharray="4 4" d="M${left} ${y(i*step)}H${w-right+3}"/>`).join('')
  const labels=dates.map((d,i)=>i%Math.ceil(range/(w<390?4:7))?'':`<text x="${x(i)}" y="${h-3}" text-anchor="middle">${shortDate(d)}</text>`).join('')
  const lines=[received,completed].map((arr,j)=>{
    const c=j?color.green:color.blue, path=series(arr,x,y)
    return `<defs><linearGradient id="line${j}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity="${j?.16:.2}"/><stop offset="1" stop-color="${c}" stop-opacity=".015"/></linearGradient></defs>
    <path d="${path}V${bottom}H${left}Z" fill="url(#line${j})"/><path d="${path}" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round"/>
    ${range<=14?arr.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="3.8" stroke-width="2.2" stroke="${c}" fill="white"/>`).join(''):''}`
  }).join('')
  root.innerHTML=`<svg width="100%" height="100%" role="img" aria-label="${dates.map((d,i)=>shortDate(d)+' masuk '+received[i]+', selesai '+completed[i]).join('. ')}">${grid+labels+lines}</svg><div id="tip" hidden></div>`
  root.onpointermove=e=>{
    const i=Math.max(0,Math.min(range-1,Math.round((e.clientX-root.getBoundingClientRect().left-left)/(x(1)-left))))
    const tip=$('#tip')
    tip.hidden=false
    tip.style.left=Math.max(0,Math.min(x(i)-60,w-130))+'px'
    tip.innerHTML=`<b>${date(dates[i])}</b><span>Masuk <b>${received[i]}</b></span><span>Selesai <b>${completed[i]}</b></span>`
  }
  root.onpointerleave=()=>{if($('#tip')) $('#tip').hidden=true}
}
function resize() {
  const box=$('#query')
  if(box) box.placeholder=innerWidth<=650?'Cari dokumen...':'Cari kode atau nama pemohon...'
  drawChart()
}
window.addEventListener('resize',resize)
function table(labels,rows) {
  return rows.length?`<div class="tableWrap"><table><thead><tr>${labels.map(l=>`<th>${l}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>{
    let i=0
    return row.replace(/<td\b/g,()=>`<td data-label="${labels[i++]}"`)
  }).join('')}</tbody></table></div>`:
    `<div class="empty">${icon('Inbox',34)}<b>Belum ada data</b><span>Data yang sesuai akan muncul di sini.</span></div>`
}
const codeCell=code=>`<td class="code">${esc(code)}</td>`
const rowEnd=(act,id,title='Lihat detail')=>`<td>${small(act,'ChevronRight',title,id)}</td></tr>`
const route=m=>`<span class="route">${esc(m.origin)}${icon('ArrowRight',15)}${esc(m.dest)}</span>`
function moveTable(records,recent=false) {
  return table(['Kode Dokumen','Nama Pemohon','Perpindahan',...(recent?[]:['Penerima']),'Status','Waktu',''],records.map(m=>`<tr data-act="receipt" data-id="${m.id}">${codeCell(m.code)}
    <td>${esc(m.name)}</td><td>${route(m)}</td>${recent?'':'<td>'+esc(m.toName)+'</td>'}
    <td>${badge(m.state)}</td><td class="muted" title="${stamp(m.answered||m.sent)}">${recent?ago(m.answered||m.sent):stamp(m.answered||m.sent)}</td>${rowEnd('receipt',m.id)}`))
}
function listKind() {
  if(['riwayat','serah'].includes(page) || page==='laporan' && filters.tab==='moves') return 'moves'
  return ({pengguna:'users',audit:'audit'})[page]||'docs'
}
function listing() {
  const kind=listKind()
  const tabs=page==='serah'?[['pending','Menunggu ('+pending().length+')'],['in','Perlu Saya Konfirmasi ('+inbox().length+')'],['out','Saya Kirim'],['all','Semua']]:
    page==='laporan'?[['docs','Data Dokumen'],['moves','Riwayat Perpindahan']]:[]
  const statuses=kind==='moves'?['Menunggu','Diterima','Ditolak']:stages
  const select=(key,title,values)=>`<select aria-label="${title}" data-filter="${key}">${options([['',title],...values],filters[key])}</select>`
  const q=kind==='users'?'Cari nama atau username':kind==='audit'?'Cari aktivitas, kode atau petugas':'Cari kode atau nama pemohon'
  return `<section class="card list">
    ${tabs.length?`<div class="tabs">${tabs.map(([key,title])=>btn('tab',title,null,key===filters.tab?'selected':'',key)).join('')}</div>`:''}
    <div class="filters">
      <label class="searchField">${icon('Search',17)}<input type="search" aria-label="${q}" placeholder="${q}" value="${esc(filters.q)}" data-filter="q"></label>
      ${kind==='docs' || page==='laporan'?select('type','Semua Jenis',documentTypes()):''}
      ${kind==='docs' || kind==='moves' && !['pending','in'].includes(filters.tab)?select('status','Semua Status',statuses):''}
      ${page==='pengguna'?select('role','Semua Peran',roleOptions(state.roles)):''}
      ${page==='laporan' || page==='riwayat'?`<div class="dates"><input type="date" title="Mulai" aria-label="Mulai" data-filter="start" value="${filters.start}">–<input type="date" aria-label="Sampai" title="Sampai" data-filter="end" value="${filters.end}"></div>`:''}
      ${small('reset','RotateCcw','Atur ulang filter')}
    </div>
    ${filters.group?`<button class="filterTag" data-act="reset">${filters.group} ${icon('X',14)}</button>`:''}
    <div id="records"></div></section>`
}
function filtered(source=state) {
  const kind=listKind(),f=filters,q=f.q.trim().toLowerCase()
  const data=({users:source.users,docs:source.docs,moves:source.moves,audit})[kind]
  return data.filter(r=>{
    if(kind==='users') return (!f.role || r.role===f.role) && (r.name+' '+r.username+' '+r.dept).toLowerCase().includes(q)
    if(kind==='audit') return [r.person,r.action,r.code,r.info].join(' ').toLowerCase().includes(q)
    if(f.status && (r.status||r.state)!==f.status || f.type && r.type!==f.type) return false
    if(f.ids && !f.ids.includes(stages.indexOf(r.status))) return false
    if(kind==='moves') {
      if(['pending','in'].includes(f.tab) && r.state!=='Menunggu') return false
      if(f.tab==='in' && r.recipient!==state.me.id || f.tab==='out' && r.sender!==state.me.id) return false
    }
    const date=r.received||day(r.sent)
    return (!f.start || date>=f.start) && (!f.end || date<=f.end) && (r.code+' '+r.name).toLowerCase().includes(q)
  })
}
function renderTable() {
  if(!$('#records')) return
  const kind=listKind(),all=filtered(),n=10,max=Math.max(1,Math.ceil(all.length/n))
  filters.p=Math.max(1,Math.min(max,filters.p))
  const index=(filters.p-1)*n,rows=all.slice(index,index+n)
  let html
  if(kind==='moves') html=moveTable(rows)
  else if(kind==='users') html=table(['Nama','Username','Peran','Bagian','Status',''],rows.map(u=>{
    const edit=mayAssign(roleById(u.role))
    return `<tr ${edit?'data-act="user" data-id="'+u.id+'"':''}><td>${esc(u.name)}</td><td>${esc(u.username)}</td><td>${roleName(u.role)}</td><td>${esc(u.dept)}</td><td>${badge(u.active?'Aktif':'Nonaktif')}</td><td>${edit?small('user','Pencil','Edit akun',u.id):icon('LockKeyhole',16)}</td></tr>`
  }))
  else if(kind==='audit') html=table(['Waktu','Petugas','Aktivitas','Dokumen','Keterangan'],rows.map(e=>`<tr><td>${stamp(e.at)}</td><td>${esc(e.person)}</td><td>${esc(e.action)}</td><td>${e.doc?btn('detail',e.code,null,'link',e.doc):'—'}</td><td class="wrap">${esc(e.info||'—')}</td></tr>`))
  else {
    const monitoring=page==='monitoring'
    html=table(['Kode Dokumen','Nama Pemohon',...(monitoring?['Lokasi','Penanggung Jawab','Pembaruan Terakhir']:['Jenis Dokumen','Tanggal Terima','Petugas Penerima']),'Status',''],rows.map(d=>`<tr data-act="detail" data-id="${d.id}">${codeCell(d.code)}<td>${esc(d.name)}</td>
      ${monitoring?`<td>${esc(d.location)}</td><td>${esc(d.owner)}</td><td>${stamp(d.updated)}</td>`:`<td>${esc(d.type)}</td><td>${date(d.received)}</td><td>${esc(d.intake)}</td>`}
      <td>${badge(d.status)}</td>${rowEnd('detail',d.id)}`))
  }
  $('#records').innerHTML=html+`<div class="paging">${all.length?index+1:0}–${Math.min(index+n,all.length)} dari ${all.length} data<span></span>${small('prev','ChevronLeft','Sebelumnya')}${filters.p} / ${max}${small('next','ChevronRight','Selanjutnya')}</div>`
  $('[data-act="prev"]').disabled=filters.p===1
  $('[data-act="next"]').disabled=filters.p===max
}


const input=(name,label,value='',extra='required',cls='')=>`<label class="${cls}">${label}<input name="${name}" value="${esc(value)}" ${extra}></label>`
const selectField=(name,label,items,value='',extra='')=>`<label>${label}<select name="${name}" required ${extra}>${options(items,value)}</select></label>`
const note=(name,label,value='',required=false)=>`<label class="full">${label}<textarea name="${name}" maxlength="500" rows="3" ${required?'required':''}>${esc(value)}</textarea></label>`
const form=(name,content,submit,id='',updated='',danger=false)=>`<form data-form="${name}" data-id="${id}" data-updated="${updated}"><div class="fields">${content}</div>
  <div class="formError" role="alert"></div><div class="foot">${name!=='settings'?btn('close','Batal'):''}<button class="btn ${danger?'danger':'primary'}">${submit}</button></div></form>`
const prop=(title,value,wide=false)=>`<div class="${wide?'full':''}"><small>${title}</small><b>${esc(value||'—')}</b></div>`
const heading=d=>`<div class="summary"><div><b>${d.code}</b><span>${esc(d.name)}</span></div>${badge(d.state||d.status)}</div>`
function settingsForm() {
  return `<section class="card settingsForm"><h2>Pengaturan Sistem</h2>${form('settings',
    input('org','Nama instansi',state.settings.org,'required maxlength="120"','full')+
    `<label class="full">Jenis dokumen · satu jenis per baris<textarea name="types" required maxlength="2000" rows="6">${esc(state.settings.types)}</textarea></label>`,
    'Simpan Pengaturan')}</section>`
}
function roleList() {
  return `<section class="card roleList" aria-label="Daftar peran">
    <div class="roleIntro">${icon('Users',20)}<b>${state.roles.length} peran</b><span>Pilih peran untuk setiap akun di menu <a href="#pengguna">Pengguna</a>.</span></div>
    ${state.roles.map(r=>{
      const total=state.users.filter(u=>u.role===r.id).length
      const labels=Object.keys(permissionLabels).filter(k=>r.permissions.includes(k))
      return `<article class="roleRow">
        <div class="roleTitle"><span class="roleIcon">${icon(r.id==='admin'?'ShieldCheck':'UserRoundCheck',21)}</span>
          <div><h2>${esc(r.name)}</h2><small>${total} pengguna</small></div>
        </div>
        <div class="roleSummary">${r.id==='admin'?`<span class="protected">${icon('LockKeyhole',14)} Akses administrator</span>`:
          labels.map(k=>`<span>${permissionLabels[k]}</span>`).join('')||'<small>Belum ada hak akses</small>'}</div>
        ${btn('role','Edit','Pencil','',r.id)}
      </article>`
    }).join('')}</section>`
}
function roleForm(id) {
  if(!isAdmin()) return
  const r=roleById(id),fixed=id==='admin'
  const total=state.users.filter(u=>u.role===id).length
  const name=input('name','Nama peran',r?.name,'required maxlength="50" autofocus placeholder="Contoh: Kepala Bidang"','full')
  const help=fixed?'Nama bisa diganti. Hak administrator dan pengelolaan peran tetap dilindungi.':
    total?`Perubahan berlaku untuk ${total} pengguna yang memakai peran ini.`:'Centang izin yang diperlukan. Tanpa izin, pengguna hanya bisa masuk dan mengubah kode akses.'
  const fields=permissionGroups.map(([title,items])=>`<fieldset class="full roleGroup"><legend>${title}</legend><div>
    ${items.map(([key,label,desc])=>`<label class="check">
      <input type="checkbox" name="permissions" value="${key}" ${r?.permissions.includes(key)?'checked':''} ${fixed?'disabled':''}>
      <span>${label}${desc?`<small>${desc}</small>`:''}</span></label>`).join('')}
    </div></fieldset>`).join('')
  show(id?'Edit Peran':'Tambah Peran',form('role',name+`<p class="full roleInfo">${icon(fixed?'LockKeyhole':'Info',17)}${help}</p>`+fields,'Simpan Peran',id,r?.version||''),true)
}
function userForm(id) {
  const u=state.users.find(u=>u.id===id)||{}
  const choices=state.roles.filter(mayAssign)
  if(!choices.length || (id && !choices.some(r=>r.id===u.role))) return toast('Akun ini dilindungi.',true)
  const fields=input('name','Nama lengkap',u.name,'required maxlength="100"')+input('username','Username',u.username,'required pattern="[a-zA-Z0-9._\\-]{3,32}" title="3–32 huruf, angka, titik, garis bawah atau tanda hubung" autocomplete="off"')+
    selectField('role','Peran',[['','Pilih peran'],...roleOptions(choices)],u.role||'')+input('dept','Bagian',u.dept,'required maxlength="60" list="depts"')+
    `<datalist id="depts">${options([...new Set(state.users.map(x=>x.dept))])}</datalist>
    <label class="full">Kode akses ${id?'baru (opsional)':''}${password('password','Minimal 8 karakter',(id?'':'required ')+'minlength="8"')}</label>
    <label class="check full"><input type="checkbox" name="active" ${!id || u.active?'checked':''}> Akun aktif</label>`
  show(id?'Edit Pengguna':'Tambah Pengguna',form('user',fields,'Simpan Pengguna',id||''))
}
async function docForm(id) {
  const d=id?(await api('/docs/'+id)).doc:{}
  const fields=input('name','Nama pemohon',d.name,'required maxlength="100" autofocus')+
    input('identity','Nomor identitas / pelaut',d.identity,'required maxlength="50"')+
    input('type','Jenis dokumen',d.type,'required maxlength="80" list="types" placeholder="Pilih atau ketik jenis"')+
    `<datalist id="types">${options(documentTypes())}</datalist>`+
    input('received','Tanggal penerimaan',d.received||day(Date.now()),`type="date" required max="${day(Date.now())}"`)+
    prop('Petugas penerima',d.intake||state.me.name)+prop('Status awal','Diterima')+note('note','Keterangan (opsional)',d.note)
  show(id?'Edit Dokumen':'Tambah Dokumen',form('document',fields,id?'Simpan Perubahan':'Daftarkan Dokumen',id||'',d.updated))
}
async function detail(id) {
  const {doc:d,timeline}=await api('/docs/'+id)
  const pendingMove=state.moves.find(m=>m.doc===d.id && m.state==='Menunggu')
  const actions=[]
  if(!d.deleted) {
    if(has('delete') && !pendingMove) actions.push(small('delete','Trash2','Hapus dokumen',id,'dangerText'))
    if(!pendingMove && has('edit') && (has('all_docs') || d.creator===state.me.id)) actions.push(btn('edit','Edit','Pencil','',id))
    if(has('status') && canHandle(d)) actions.push(btn('status','Ubah Status','Activity','',id))
    if(canSend(d)) actions.push(btn('move','Serahkan','Send','primary',id))
    if(pendingMove) actions.push(btn('receipt',pendingMove.recipient===state.me.id?'Konfirmasi Penerimaan':'Lihat Penyerahan','ArrowLeftRight','primary',pendingMove.id))
  }
  show('Detail Dokumen',`<div class="modalBody">${heading(d)}${d.deleted?'<p>Dokumen telah dihapus.</p>':''}
    <div class="detailGrid"><div class="props">${prop('Jenis dokumen',d.type)}${prop('Nomor identitas / pelaut',d.identity)}
    ${prop('Tanggal penerimaan',date(d.received))}${prop('Petugas penerima',d.intake)}
    ${prop('Lokasi terakhir',d.location)}${prop('Penanggung jawab',d.owner)}
    ${prop('Pembaruan terakhir',stamp(d.updated))}${prop('Keterangan',d.note)}</div>
    <div class="qr"><canvas id="code" data-id="${d.id}" data-updated="${d.updated}" aria-label="QR ${d.code}"></canvas>${btn('qr','Unduh QR','Download','link',id)}</div></div>
    <div class="subhead"><h3>Riwayat Aktivitas</h3>${small('print','Printer','Cetak detail dan riwayat')}</div>
    <div class="timeline">${timeline.map(t=>`<div><b>${esc(t.action)} · ${esc(t.status)}</b><small>${esc(t.person)} · ${esc(t.location)} · ${stamp(t.at)}</small>
    ${t.info?'<p>'+esc(t.info)+'</p>':''}${t.move?btn('receipt','Bukti serah terima','FileCheck2','link',t.move):''}</div>`).join('')}</div></div>
    ${actions.length?'<div class="foot">'+actions.join('')+'</div>':''}`,true)
  await makeQR($('#code'),d.code,{width:320,margin:4,errorCorrectionLevel:'M',color:{dark:'#101f39'}})
}
function moveForm(id) {
  const available=state.docs.filter(canSend)
  const d=available.find(d=>d.id===id)
  if(!available.length) return show('Serah Terima Baru','<div class="modalBody"><p>Tidak ada dokumen aktif yang dapat Anda serahkan saat ini.</p></div>')
  const fields=`<div class="full choose">${selectField('doc','Dokumen',[['','Pilih dokumen'],...available.map(d=>[d.id,d.code+' · '+d.name])],id)}${has('scan')?small('scanMove','ScanQrCode','Pindai QR dokumen'):''}</div>
    <div id="from" class="props full"></div>
    <label class="full">Penerima dan bagian tujuan<select name="recipient" required></select></label>${note('note','Keterangan penyerahan (opsional)')}`
  show('Serah Terima Baru',form('move',fields,'Kirim Permintaan',d?.id,d?.updated))
  updateRecipient()
}
function updateRecipient() {
  const el=$('[data-form="move"]')
  const d=state.docs.find(d=>d.id===Number(el.elements.doc.value))
  el.dataset.updated=d?.updated||''
  $('#from').innerHTML=prop('Yang menyerahkan',state.me.name)+prop('Bagian asal',d?.location)
  const users=state.users.filter(u=>u.active && has('receive',u.role) && u.id!==state.me.id && u.dept.toLowerCase()!==d?.location.toLowerCase())
  el.elements.recipient.innerHTML=options([['',users.length?'Pilih penerima':'Tidak ada penerima di bagian lain'],...users.map(u=>[u.id,u.name+' · '+u.dept])])
}
function receipt(id) {
  const m=state.moves.find(m=>m.id===id)
  if(!m) throw Error('Muat ulang untuk melihat serah terima ini.')
  const canConfirm=has('receive') && m.state==='Menunggu' && m.recipient===state.me.id
  const info=`<div class="modalBody receipt" data-id="${m.id}"><small>${esc(state.settings.org)} · ST-${String(m.id).padStart(5,'0')}</small>${heading(m)}
    <div class="props">${prop('Bagian asal',m.origin)}${prop('Bagian tujuan',m.dest)}
    ${prop('Diserahkan oleh',m.fromName)}${prop('Penerima',m.toName)}
    ${prop('Waktu penyerahan',stamp(m.sent))}${prop('Waktu konfirmasi',m.answered&&stamp(m.answered))}
    ${prop('Keterangan penyerahan',m.note,true)}${m.answered?prop(m.state==='Ditolak'?'Alasan penolakan':'Catatan penerimaan',m.reply,true):''}</div></div>`
  const actions=`<div class="foot">${!m.deleted || has('audit')?btn('detail','Detail Dokumen','FileText','',m.doc):''}${small('print','Printer','Cetak bukti')}${canConfirm?btn('reject','Tolak',null,'dangerText',id)+btn('accept','Terima','Check','primary',id):''}</div>`
  show('Bukti Serah Terima',info+actions)
}
function confirmMove(id,yes) {
  const m=state.moves.find(m=>m.id===id)
  show(yes?'Konfirmasi Penerimaan':'Tolak Dokumen',form(yes?'accept':'reject',heading(m)+
    `<p class="full">${yes?'Pastikan dokumen fisik sudah diterima di '+esc(m.dest)+'.':'Dokumen akan ditandai Perlu Tindak Lanjut. Lokasi tetap di '+esc(m.origin)+'.'}</p>`+
    note('reply',yes?'Catatan penerimaan (opsional)':'Alasan penolakan','',!yes),yes?'Konfirmasi Terima':'Tolak Dokumen',id,'',!yes))
}
function updateStatus(id) {
  const d=state.docs.find(d=>d.id===id)
  const newStatus=[['','Pilih status'],...[1,4,5,6].map(i=>stages[i]).filter(s=>s!==d.status)]
  show('Ubah Status',form('status',heading(d)+`<div class="full">${selectField('status','Status baru',newStatus)}</div>`+note('note','Keterangan'),'Simpan Status',id,d.updated))
}
function scan(move=false) {
  scanMode=move
  show('Pindai QR',`<div class="modalBody scan"><div id="viewport">${icon('ScanQrCode',62)}<p>Arahkan kamera ke kode QR dokumen.</p></div>
    <div class="scanTools">${btn('startCamera','Buka Kamera','Camera','primary') }${btn('upload','Pilih Gambar','Upload')}<input id="file" type="file" accept="image/*" hidden></div>
    </div>${form('scan',input('code','Atau masukkan kode dokumen','','required placeholder="END-2026-0001" maxlength="40"','full'),'Lacak Dokumen')}`)
}
async function readCode(code) {
  const d=state.docs.find(d=>d.code===code.trim().toUpperCase())
  if(!d) throw Error('Kode tidak ditemukan. Periksa kode QR atau ketik ulang.')
  if(scanMode && !canSend(d)) throw Error('Dokumen ini tidak dapat Anda serahkan saat ini.')
  stopCamera()
  await api('/scan',{id:d.id})
  if(scanMode) return moveForm(d.id)
  const m=inbox().find(m=>m.doc===d.id)
  if(m) receipt(m.id)
  else await detail(d.id)
}
const frame=document.createElement('canvas')
function decode(source,width,height) {
  const scale=Math.min(1,1200/Math.max(width,height))
  frame.width=Math.round(width*scale)
  frame.height=Math.round(height*scale)
  const ctx=frame.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(source,0,0,frame.width,frame.height)
  const img=ctx.getImageData(0,0,frame.width,frame.height)
  return readQR(img.data,img.width,img.height)?.data
}
async function openCamera() {
  const viewport=$('#viewport')
  try {
    stopCamera()
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
    if(!modal.open || !viewport.isConnected) {stream.getTracks().forEach(t=>t.stop());return}
    camera=stream
    const video=document.createElement('video')
    video.playsInline=true
    video.muted=true
    video.srcObject=stream
    viewport.replaceChildren(video)
    await video.play()
    const tick=()=>{
      if(camera!==stream || !modal.open) return
      const code=video.videoWidth && decode(video,video.videoWidth,video.videoHeight)
      if(!code) return setTimeout(tick,240)
      stopCamera()
      readCode(code).catch(report)
    }
    tick()
  } catch {stopCamera();throw Error('Kamera tidak tersedia. Izinkan akses kamera, pilih gambar, atau ketik kode.')}
}
async function uploadQR(file) {
  if(!file) return
  stopCamera()
  if(file.size>12*1024*1024) throw Error('Ukuran gambar maksimal 12 MB.')
  let bitmap
  try {bitmap=await createImageBitmap(file)} catch {throw Error('Gambar tidak bisa dibaca.')}
  const code=decode(bitmap,bitmap.width,bitmap.height)
  bitmap.close()
  if(!code) throw Error('Kode QR tidak terdeteksi pada gambar.')
  await readCode(code)
}
function download(url,name) {
  const a=document.createElement('a')
  a.href=url
  a.download=name
  a.click()
}
async function exportCSV() {
  if(page!=='laporan' || !has('report')) return
  const source=await api('/report')
  if(page!=='laporan' || !state || !has('report')) return
  const rows=filtered(source)
  if(!rows.length) return toast('Tidak ada data untuk diunduh.',true)
  const moves=listKind()==='moves'
  const grid=moves?[['Kode','Pemohon','Asal','Tujuan','Pengirim','Penerima','Waktu Penyerahan','Status','Waktu Konfirmasi','Keterangan','Balasan'],
    ...rows.map(m=>[m.code,m.name,m.origin,m.dest,m.fromName,m.toName,stamp(m.sent),m.state,m.answered?stamp(m.answered):'',m.note,m.reply])]:
    [['Kode','Pemohon','Jenis','Tanggal Terima','Petugas Penerima','Status','Lokasi','Penanggung Jawab','Pembaruan'],
    ...rows.map(d=>[d.code,d.name,d.type,d.received,d.intake,d.status,d.location,d.owner,stamp(d.updated)])]
  function cell(value) {
    let s=String(value??'')
    if(/^\s*[=@+\-]/.test(s)) s="'"+s
    return '"'+s.replaceAll('"','""')+'"'
  }
  const url=URL.createObjectURL(new Blob(['\ufeff',grid.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
  download(url,'Endorsa-'+(moves?'Riwayat':'Dokumen')+'-'+day(Date.now())+'.csv')
  setTimeout(()=>URL.revokeObjectURL(url),10000)
}


async function submit(f) {
  const b=Object.fromEntries(new FormData(f)),{form:name,id,updated}=f.dataset
  if(name==='login') {
    await api('/login',b)
    return init()
  }
  if(name==='scan') return readCode(b.code)
  if(updated && name!=='role') b.updated=Number(updated)
  const urls={
    role:'/roles'+(id?'/'+id:''),
    document:'/docs'+(id?'/'+id+'/edit':''),user:'/users'+(id?'/'+id:''),settings:'/settings',
    move:'/docs/'+b.doc+'/move',delete:'/docs/'+id+'/delete',status:'/docs/'+id+'/status',
    accept:'/moves/'+id,reject:'/moves/'+id,password:'/password'
  }
  if(name==='role'){
    b.permissions=id==='admin'?roleById(id).permissions:new FormData(f).getAll('permissions')
    b.version=Number(updated)
  }
  if(name==='user') b.active=f.elements.active.checked
  if(['accept','reject'].includes(name)) b.accept=name==='accept'
  const result=await api(urls[name],b)
  modal.close()
  if(name==='password' || (name==='user' && Number(id)===state.me.id && b.password)) {
    await init()
    return toast('Kode akses diubah. Silakan masuk kembali.')
  }
  await refresh()
  if(name==='document' || name==='status') await detail(result.id)
  if(name==='move') receipt(state.moves.find(m=>m.doc===result.id).id)
  if(name==='accept' || name==='reject') receipt(Number(id))
  toast(({role:id?'Peran diperbarui.':'Peran ditambahkan. Pilih peran di menu Pengguna.',document:id?'Perubahan disimpan.':'Dokumen terdaftar. Kode QR siap diunduh.',move:'Permintaan konfirmasi dikirim.',accept:'Penerimaan dikonfirmasi.',reject:'Penolakan tercatat.',delete:'Dokumen dihapus. Riwayat tetap tersimpan.'})[name]||'Perubahan disimpan.')
}
async function act(a,key,el) {
  const id=Number(key)
  const d=state?.docs.find(d=>d.id===id)
  switch(a) {
    case 'eye': {
      const p=el.previousElementSibling
      p.type=p.type==='password'?'text':'password'
      el.innerHTML=icon(p.type==='password'?'Eye':'EyeOff')
      el.title=p.type==='password'?'Tampilkan kode akses':'Sembunyikan kode akses'
      el.setAttribute('aria-label',el.title)
      return
    }
    case 'logout':
      await api('/logout',{})
      history.replaceState(null,'',location.pathname)
      return init()
    case 'menu':
      document.body.classList.toggle(innerWidth<=960?'open':'collapsed')
      requestAnimationFrame(drawChart)
      return
    case 'bell': case 'account': {
      const box=$(a==='bell'?'#alerts':'#account'),was=box.hidden
      hidePopups()
      if(a==='bell') notifications()
      box.hidden=!was
      return
    }
    case 'password':return show('Ubah Kode Akses',form('password',`<label class="full">Kode akses lama${password('current')}</label><label class="full">Kode akses baru${password('password','Minimal 8 karakter','required minlength="8"')}</label>`,'Simpan Kode Akses'))
    case 'allResults':return navigate('dokumen',{q:$('#query').value})
    case 'role':return roleForm(key)
    case 'user':return userForm(id)
    case 'audit':return navigate('audit')
    case 'settings':return navigate('pengaturan')
    case 'history':return navigate('riwayat')
    case 'monitoring':return navigate('monitoring')
    case 'transfers':return navigate('serah')
    case 'stat':return navigate(id?'monitoring':'dokumen',id?{status:stages[stats[id][3][0]]}:{})
    case 'group':return navigate('monitoring',{ids:groups[id][2],group:groups[id][0]})
    case 'refresh':await refresh();return toast('Data telah diperbarui.')
    case 'tab':return navigate(page,{tab:key})
    case 'reset':return navigate(page,{tab:filters.tab})
    case 'prev': case 'next':
      filters.p+=a==='next'?1:-1
      return renderTable()
    case 'export':return exportCSV()
    case 'close':return modal.close()
    case 'add':case 'edit':return docForm(id)
    case 'detail':return detail(id)
    case 'delete':return show('Hapus Dokumen',form('delete',heading(d)+'<p class="full">Dokumen akan dihapus dari daftar aktif. Riwayat perpindahan dan log aktivitas tetap diarsipkan.</p>','Hapus Dokumen',id,d.updated,true))
    case 'move':return moveForm(id)
    case 'receipt':return receipt(id)
    case 'accept':case 'reject':return confirmMove(id,a==='accept')
    case 'status':return updateStatus(id)
    case 'qr':return download($('#code').toDataURL(),$('.summary b').textContent+'.png')
    case 'scan':case 'scanMove':return scan(a==='scanMove')
    case 'startCamera':return openCamera()
    case 'upload':return $('#file').click()
    case 'print':return window.print()
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]'),nav=e.target.closest('[data-page]')
  if(nav) {
    if(nav.dataset.page===page) {e.preventDefault();navigate(page).catch(report)}
    return
  }
  if(!['account','bell'].includes(el?.dataset.act) && !e.target.closest('.searchbox input')) hidePopups()
  if(el) act(el.dataset.act,el.dataset.id||'',el).catch(report)
})
window.addEventListener('hashchange',()=>navigate(location.hash.slice(1)).catch(report))
document.addEventListener('submit',async e=>{
  e.preventDefault()
  const f=e.target
  const error=f.querySelector('.formError')
  if(error) error.textContent=''
  e.submitter?.setAttribute('disabled','')
  try {await submit(f)} catch(e){report(e)} finally {e.submitter?.removeAttribute('disabled')}
})
document.addEventListener('input',e=>{
  if(e.target.id==='query') search()
  if(e.target.dataset.filter) {
    const key=e.target.dataset.filter
    filters[key]=e.target.value
    if(key==='status' && filters.ids) {delete filters.ids;delete filters.group;$('.filterTag')?.remove()}
    filters.p=1
    renderTable()
  }
})
document.addEventListener('change',e=>{
  const el=e.target
  if(el.name==='permissions'){
    const boxes=el.form.querySelectorAll('[name="permissions"]')
    if(el.checked && needsView(el.value)) el.form.querySelector('[value="view"]').checked=true
    if(!el.checked && el.value==='view') for(const box of boxes) if(needsView(box.value)) box.checked=false
  }
  if(el.id==='range') {range=Number(el.value);drawChart()}
  if(el.name==='doc') updateRecipient()
  if(el.name==='status') el.form.elements.note.required=el.value===stages[6]
  if(el.id==='file') {uploadQR(el.files[0]).catch(report);el.value=''}
})
document.addEventListener('keydown',e=>{
  if(!state || modal.open) return
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k') {e.preventDefault();$('#query').focus()}
  if(e.key==='Enter' && e.target.id==='query') navigate('dokumen',{q:e.target.value}).catch(report)
  if(e.key==='Escape') {document.body.classList.remove('open');hidePopups()}
})
document.addEventListener('visibilitychange',()=>{
  if(state && !document.hidden) refresh().catch(report)
  if(document.hidden) stopCamera()
})
init().catch(e=>{login();report(e)})
