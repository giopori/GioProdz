{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// name, sport, description, size (1 big, 2 big in Hockey only, 3 wide)
const photos=[
['face','hockey','Hockey player in a maroon jersey looking up ice from behind his cage',1],
['swing','baseball','Baseball batter at full extension after a swing'],
['tunnel','hockey','Black and white shot of hockey players walking the tunnel to the ice'],
['sideline','football','Football player in a gold helmet walking the sideline at dusk'],
['hug','hockey','Hockey teammates in a hug after a goal'],
['ninetyeight','hockey','Hockey player seen from behind, kicking up snow as he turns'],
['lights','baseball','Black and white portrait of a baseball player under stadium lights'],
['helmet','football','Football player in a gold helmet and maroon jersey against a blue sky',1],
['scoreboard','hockey','Hockey player in black and gold looking up at the scoreboard'],
['snap','hockey','Hockey player loading up a shot'],
['drive','hockey','Hockey player leaning into a turn with the stick out front',1],
['huddle','football','Football team arm in arm in a pregame huddle'],
['visor','hockey','Hockey player in maroon smiling behind his cage'],
['wait','hockey','Hockey player standing at center ice between whistles'],
['five','hockey','Hockey teammates in black and gold trading high fives'],
['bench','hockey','Hockey player skating hard in front of the home bench'],
['battle','hockey','Hockey player skating away with the puck as an opponent dives'],
['eleven','hockey','Hockey player number 11 waiting in front of the net',1],
['stretch','hockey','Hockey player stretched low to reach the puck'],
['past','hockey','Hockey player in maroon driving between two opponents'],
['chase','hockey','Hockey player carrying the puck up ice with opponents closing in'],
['alone','hockey','Hockey player standing alone on the ice before the game'],
['reach','hockey','Two hockey players fighting for the puck along the boards'],
['crease','hockey','Hockey player crowding the crease in front of the goalie'],
['arms','hockey','Hockey teammates in black and gold celebrating by the boards'],
['ten','hockey','Hockey player number 10 bent over at a faceoff, seen from behind',1],
['glide','hockey','Hockey player in maroon carrying the puck up ice'],
['kick','hockey','Hockey player in black and gold following through on a shot'],
['rush','hockey','Two hockey players in black and gold rushing up the boards'],
['wide','hockey','Hockey player in maroon handling the puck across open ice',3],
['windup','hockey','Hockey player winding up along the boards'],
['blueline','hockey','Hockey players in maroon lined up before a faceoff',2],
['celly','hockey','Hockey team in maroon crowding together to celebrate a goal'],
['whistle','hockey','Hockey player turning up ice near the net'],
['pack','hockey','Hockey players in black and gold skating against a team in yellow'],
['shoulder','hockey','Two hockey players battling shoulder to shoulder'],
['breakout','hockey','Hockey player in maroon breaking away with the puck',2],
['look','hockey','Hockey player reading the play as a teammate waits below'],
['crowd','hockey','Hockey players chasing the puck in front of a full crowd'],
['forecheck','hockey','Hockey player in black and gold reaching for the puck'],
['carry','hockey','Hockey player in maroon stickhandling at center ice'],
['trio','hockey','Hockey players spread across the ice during a game'],
['boards','hockey','Hockey players leaning into each other for the puck'],
['turn','hockey','Hockey player number 10 turning toward the play']];
if($('.hero')){
let fx=null;const pl=$('.player'),hit=$('.swap10');let touch=false;
function swap(on,e){
  if(fx){pl.dataset.full=on?1:'';fx.full(on);hit.setAttribute('aria-pressed',on);return}
  if(e){const r=pl.getBoundingClientRect();pl.style.setProperty('--x',e.clientX-r.left+'px');pl.style.setProperty('--y',e.clientY-r.top+'px')}
  if(on)pl.classList.add('live');
  pl.classList.toggle('on',on);hit.setAttribute('aria-pressed',on);
}
pl.addEventListener('transitionend',e=>{if(e.target===pl&&!pl.classList.contains('on'))pl.classList.remove('live')});
hit.onpointerenter=e=>{touch=e.pointerType!=='mouse';if(!touch&&!fx)swap(true,e)};
hit.onpointerleave=e=>{if(e.pointerType==='mouse'&&!fx)swap(false,e)};
const flip=()=>swap(fx?!pl.dataset.full:!pl.classList.contains('on'));
hit.onclick=e=>{if(fx)return flip();if(e.detail===0)swap(!pl.classList.contains('on'));else if(touch)swap(!pl.classList.contains('on'),e)};
$('.tip').onclick=flip;
Promise.all([heroFluid($('.hero'),$('.fx'),$('.player .a'),$('.player .b'),['/assets/cover.webp','/assets/cover-bw.webp']),...pl.getAnimations().map(a=>a.finished)])
  .then(([f])=>{if(f){swap(false);fx=f;$('.hero').classList.add('fluid')}}).catch(()=>{});
}
if($('.grid')){
const grid=$('.grid'),bar=$('.filters'),dlg=$('dialog'),all_=$('.all');let list=photos,at=0;
function draw(sport,all){
  list=photos.filter(p=>sport==='all'||p[1]===sport);
  grid.className='grid '+(sport==='all'?'':sport);
  const first=sport==='hockey'?19:24, rest=all?0:Math.max(0,list.length-first);
  const big=(p,i)=>sport==='all'?p[3]===1:sport==='hockey'&&(i<first?i===0||i===9:p[3]===1||p[3]===2);
  const size=(p,i)=>big(p,i)?(sport==='hockey'&&i===9?'big swap':'big'):p[3]===3?'wide':'';
  grid.innerHTML=(rest?list.slice(0,first):list).map((p,i)=>`<button class="${size(p,i)}" data-i="${i}" aria-label="Open photo: ${p[2]}"><img src="/assets/${p[0]}${size(p,i)?'':'-sm'}.webp" alt="${p[2]}" loading="lazy" decoding="async"></button>`).join('');
  $$('.filters button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===sport));
  all_.hidden=list.length<=first;all_.textContent=all?'Show less':`Show all ${list.length} photos`;
  all_.onclick=()=>{draw(sport,!all);
    if(all)all_.scrollIntoView({block:'center',behavior:'instant'});   // collapsing: stay by the button, not further down the page
    else grid.children[first].focus({preventScroll:true})};
}
if(bar)bar.onclick=e=>{const b=e.target.closest('button');if(b)draw(b.dataset.s)};
draw(grid.dataset.sport);
function show(i){at=(i+list.length)%list.length;const p=list[at],im=dlg.querySelector('img');im.src=`/assets/${p[0]}.webp`;im.alt=p[2];dlg.querySelector('span').textContent=`${at+1} of ${list.length}`}
grid.onclick=e=>{const b=e.target.closest('button');if(b){show(+b.dataset.i);dlg.showModal()}};
dlg.onclick=e=>{const d=e.target.dataset.d;if(d==='0')dlg.close();else if(d)show(at+ +d)};
dlg.onkeydown=e=>{if(e.key==='ArrowLeft')show(at-1);if(e.key==='ArrowRight')show(at+1)};
}
const lis=$$('.services li'),shots=$$('.shot img');
if(shots.length){
const pick=n=>[lis,shots].forEach(a=>a.forEach((x,i)=>x.classList.toggle('on',i===n)));
lis.forEach((li,i)=>li.onpointerenter=()=>pick(i));pick(0);
}
}
