(() => {
const sections=window.CATALOG, $=id=>document.getElementById(id);
const prefix='java-interview-dashboard:v1:'+new URL('.',location.href).pathname+':';
let ephemeral={}, storageAvailable=true, current=null, onlySaved=false, targetQuestion=0, noticeTimer;
function get(key, fallback=null){try{const v=localStorage.getItem(prefix+key);return v===null?fallback:JSON.parse(v)}catch{storageAvailable=false;return ephemeral[key]??fallback}}
function set(key,value){ephemeral[key]=value;try{localStorage.setItem(prefix+key,JSON.stringify(value))}catch{storageAvailable=false;notice('Storage unavailable. Changes last only for this tab.')}}
function notice(message){$('notice').textContent=message;$('notice').style.display='block';clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').style.display='none',3500)}
function pad(n){return String(n).padStart(2,'0')}
function section(id){return sections.find(s=>s.id===Number(id))}
function complete(id){return get('complete:'+id,false)===true}
function saved(id,q=0){return get('bookmark:'+id+':'+q,false)===true}
function toggleBookmark(id,q=0){set('bookmark:'+id+':'+q,!saved(id,q));render();updateReader()}
function route(id,q=0){return '#s'+pad(id)+(q?'-q'+q:'')}
function link(text,href){let a=document.createElement('a');a.textContent=text;a.href=href;return a}
function button(text,fn,label){let b=document.createElement('button');b.type='button';b.textContent=text;if(label)b.setAttribute('aria-label',label);b.addEventListener('click',fn);return b}
function div(c,t){let el=document.createElement('div');if(c)el.className=c;if(t)el.textContent=t;return el}
function render(){
 const completed=sections.filter(s=>complete(s.id)).length;$('overall').value=completed;$('total').textContent=completed+' / 20';
 const last=section(get('last',0));$('resume').textContent=last?'Resume Section '+pad(last.id):'Start Section 01';
 $('heading').textContent=onlySaved?'Bookmarked sections & questions':'All sections';$('summary').textContent=onlySaved?'':'20 study guides';
 const container=$('cards');container.replaceChildren();
 for(const s of sections){
  const qSaved=s.questions.filter(q=>saved(s.id,q.q));if(onlySaved&&!saved(s.id)&&!qSaved.length)continue;
  const card=div('card'), top=div('card-head'), tag=div('label','Section '+pad(s.id));
  const star=button(saved(s.id)?'★':'☆',()=>toggleBookmark(s.id),'Bookmark Section '+pad(s.id));star.className='star';star.setAttribute('aria-pressed',String(saved(s.id)));top.append(tag,star);
  let title=document.createElement('h3');title.textContent=s.title;
  const foot=div('card-foot');foot.append(div('muted',s.count+' questions'),link(complete(s.id)?'Review again →':'Open guide →',route(s.id)));
  card.append(top,title,foot,div('muted',complete(s.id)?'✓ Completed':get('visited:'+s.id,false)?'In progress':'Not started'));
  if(onlySaved)for(const q of qSaved){const row=div('result');row.append(link('Q'+q.q+' · '+q.title,route(s.id,q.q)),button('Remove',()=>toggleBookmark(s.id,q.q)));card.append(row)}
  container.append(card);
 }
 if(!container.children.length)container.append(div('muted','No bookmarks yet. Save a section or question to find it here.'));
 renderSearch();
}
function renderSearch(){
 const raw=$('query').value.trim().toLowerCase(), out=$('results');out.replaceChildren();if(!raw)return;
 const words=raw.split(/\s+/), hits=[];
 for(const s of sections){if(words.every(w=>(pad(s.id)+' '+s.title).toLowerCase().includes(w)))hits.push({s,q:0,title:s.title});for(const q of s.questions)if(words.every(w=>(s.title+' '+q.title).toLowerCase().includes(w)))hits.push({s,q:q.q,title:q.title})}
 out.append(div('muted',hits.length+' matches'+(hits.length>60?' · showing first 60':'')));
 for(const hit of hits.slice(0,60)){const row=div('result');row.append(link('Section '+pad(hit.s.id)+(hit.q?' · Q'+hit.q:'')+' — '+hit.title,route(hit.s.id,hit.q)),button(saved(hit.s.id,hit.q)?'★':'☆',()=>toggleBookmark(hit.s.id,hit.q),'Bookmark search result'));out.append(row)}
}
function updateReader(){if(!current)return;const n=current.id;$('bookmark').textContent=saved(n)?'★ Bookmarked':'☆ Bookmark';$('bookmark').setAttribute('aria-pressed',String(saved(n)));$('done').textContent=complete(n)?'✓ Completed · undo':'Mark complete';const q=Number($('question').value);$('saveQuestion').disabled=!q;$('saveQuestion').textContent=q&&saved(n,q)?'★ Saved question':'☆ Save question'}
function rememberPosition(){if(!current)return;try{const win=$('guide').contentWindow;if(win.location.origin===location.origin&&win.location.pathname===new URL(current.file,location.href).pathname){set('position:'+current.id,win.scrollY)}}catch{}}
function updateChecklist(){try{let boxes=[...$('guide').contentDocument.querySelectorAll('input[type=checkbox]')];$('checklist').textContent=boxes.length?boxes.filter(b=>b.checked).length+' / '+boxes.length+' guide checklist items checked':''}catch{$('checklist').textContent=''}}
function jump(q){const hit=current?.questions.find(x=>x.q===Number(q));if(!hit)return;try{const el=$('guide').contentDocument.getElementById(hit.anchor);if(el){el.scrollIntoView({block:'start'});rememberPosition()}}catch{}}
function openSection(s,q){
 if(current&&current.id!==s.id)rememberPosition();
 const same=current?.id===s.id;current=s;targetQuestion=q;
 set('last',s.id);set('visited:'+s.id,true);$('dashboard').hidden=true;$('reader').hidden=false;$('number').textContent='Section '+pad(s.id)+' of 20';$('title').textContent=s.title;
 $('prev').disabled=s.id===1;$('next').disabled=s.id===20;$('standalone').href=s.file;
 $('question').replaceChildren(new Option('Select a question…','0'),...s.questions.map(x=>new Option('Q'+x.q+' · '+x.title,x.q)));$('question').value=q||0;
 if(!same){$('checklist').textContent='Loading guide…';$('guide').src=s.file;}else if(q)jump(q);
 updateReader();
}
$('guide').addEventListener('load',()=>{
 if(!current)return;const frame=$('guide');try{
 const win=frame.contentWindow,doc=frame.contentDocument;if(win.location.pathname!==new URL(current.file,location.href).pathname)return;
 if(targetQuestion)jump(targetQuestion);else win.scrollTo(0,Number(get('position:'+current.id,0))||0);
 updateChecklist();doc.addEventListener('change',()=>setTimeout(updateChecklist,0));doc.addEventListener('click',()=>setTimeout(updateChecklist,0));
 let timer;win.addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(rememberPosition,150)},{passive:true});
 }catch{notice('Guide could not be accessed. Use Open guide.') }
});
function handleRoute(){const match=location.hash.match(/^#s(\d+)(?:-q(\d+))?$/),s=match&&section(match[1]);if(s){openSection(s,Number(match[2])||0);return}rememberPosition();current=null;$('guide').removeAttribute('src');$('reader').hidden=true;$('dashboard').hidden=false;render()}
$('home').onclick=()=>{onlySaved=false;location.hash='';handleRoute()};$('saved').onclick=()=>{onlySaved=true;location.hash='';handleRoute()};$('resume').onclick=()=>{location.hash=route(section(get('last',0))?.id||1)};
$('prev').onclick=()=>{if(current.id>1)location.hash=route(current.id-1)};$('next').onclick=()=>{if(current.id<20)location.hash=route(current.id+1)};
$('done').onclick=()=>{set('complete:'+current.id,!complete(current.id));updateReader();render()};
$('bookmark').onclick=()=>toggleBookmark(current.id);
$('question').onchange=()=>{const q=Number($('question').value);if(q){jump(q);history.replaceState(null,'',route(current.id,q))}updateReader()};
$('saveQuestion').onclick=()=>{const q=Number($('question').value);if(q)toggleBookmark(current.id,q)};
$('theme').onclick=()=>{const dark=!document.documentElement.classList.contains('dark');document.documentElement.classList.toggle('dark',dark);set('dark',dark)};
document.documentElement.classList.toggle('dark',get('dark',false));$('query').addEventListener('input',renderSearch);
window.addEventListener('hashchange',handleRoute);window.addEventListener('storage',()=>{render();updateReader()});window.addEventListener('pagehide',rememberPosition);
handleRoute();if(!storageAvailable)notice('Browser storage is unavailable. Progress will not persist.');
})();
/* Revisit Section Navigation Fix */
(function () {
    const frame = document.getElementById("guide");

    if (!frame) return;

    frame.addEventListener("load", function () {
        try {
            const doc = frame.contentDocument;
            if (!doc) return;

            doc.querySelectorAll("a[href]").forEach(function (link) {
                const url = new URL(link.href);

                if (
                    url.hostname === "chatgpt.com" &&
                    url.pathname === "/library"
                ) {
                    const match = link.textContent.trim()
                        .match(/^Section\s+(\d{1,2})\b/i);

                    if (match) {
                        const section = Number(match[1]);

                        if (section < 1 || section > 20) return;

                        const route = "#s" +
                            String(section).padStart(2, "0");

                        const destination = new URL(
                            ".", window.location.href
                        );

                        destination.hash = route;
                        link.href = destination.href;
                        link.target = "_top";

                        link.addEventListener("click", function (event) {
                            event.preventDefault();
                            event.stopImmediatePropagation();
                            window.location.hash = route;
                        }, true);
                    } else {
                        link.target = "_blank";
                        link.rel = "noopener noreferrer";
                    }
                }
            });
        } catch (error) {
            console.warn("Guide navigation:", error);
        }
    });
})();
