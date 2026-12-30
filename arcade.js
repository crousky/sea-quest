const dives = [
  ['bloom','Abyssal Bloom','#6ff8ff','Steer with the mouse and click to fire. Collect eight pearls to open the portal.'],
  ['reef','Reef Rush','#ff9dc9','Grab seven pink pearls to pop nearby puffers, then dive through the whirlpool.'],
  ['sonar','Echo Patrol','#bcfa69','Recover seven recorders and reach EVAC. The sonar sweep stuns sharks. Avoid red mines.'],
  ['ember','Ember Rift','#ffab61','Fire in bursts. Collect teal cores to cool your guns and unlock the hatch.']
]
const el = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
const stage = el('stage')
let frame
for (const [i,[id,name,color]] of dives.entries()) {
  const a = document.createElement('a')
  a.href='#'+id
  a.className='card'
  a.style.setProperty('--tint',color)
  a.innerHTML=`<img src="${window.shots?.[id] || 'shots/'+id+'.jpg'}" alt=""><div class="caption"><small>0${i+1}</small><h2>${name}</h2><span>Play <svg width="12" height="14" viewBox="0 0 12 14"><path d="M1 1L11 7L1 13Z" fill="currentColor"/></svg></span></div>`
  el('choices').append(a)
}
function leave(){
  if(document.fullscreenElement) document.exitFullscreen()
  location.hash=''
}
function route(){
  const dive=dives.find(([id])=>location.hash==='#'+id)
  stage.replaceChildren()
  frame=null
  el('gallery').hidden=!!dive
  el('player').hidden=!dive
  if(!dive) return
  const [id,name,,hint]=dive
  el('player').querySelector('h2').textContent=name
  el('hint').textContent=hint
  frame=document.createElement('iframe')
  frame.title=name
  if(window.games) frame.srcdoc=window.games[id]
  else frame.src=id+'.html'
  frame.onload=()=>{
    frame.contentWindow.addEventListener('keydown',escapeGame)
    frame.focus()
  }
  stage.append(frame)
}
function escapeGame(e){
  if(e.target.closest?.('dialog')) return
  if(e.key==='Escape' && frame && !dialog.open && !document.fullscreenElement) leave()
}
el('back').onclick=leave
el('help').onclick=()=>dialog.showModal()
dialog.onclose=()=>frame?.focus()
el('full').onclick=async()=>{
  await stage.requestFullscreen()
  frame.focus()
}
document.onfullscreenchange=()=>frame?.focus()
window.onhashchange=route
window.addEventListener('keydown',escapeGame)
route()

// Scatter distant plankton and small schools around the gallery.
function drawWater(){
  const canvas=el('water')
  const w=canvas.width=innerWidth,h=canvas.height=innerHeight
  const c=canvas.getContext('2d')
  let seed=184
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<w*h/2900;i++){
    c.fillStyle='rgba(89,202,255,'+rand()*.4+')'
    c.beginPath()
    c.arc(rand()*w,rand()*h,rand()*1.6,0,Math.PI*2)
    c.fill()
  }
  c.fillStyle='#31769441'
  for(const [x,y,d] of [[w*.928,h*.29,-1],[w*.072,h*.68,1]]){
    for(let i=0;i<12;i++){
      c.save()
      c.translate(x+(rand()-.5)*144,y+(rand()-.5)*94)
      let s=.35+rand()*.7
      c.scale(s*d,s)
      c.fill(new Path2D('M0 0Q10 -8 22 0Q10 8 0 0L-7 4L-7 -4Z'))
      c.restore()
    }
  }
}
window.onresize=drawWater
drawWater()
