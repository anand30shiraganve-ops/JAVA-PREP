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
// Redirect legacy ChatGPT Library section references to this site's dashboard.
// The guide HTML remains unchanged; links are corrected whenever a guide loads.
function revisitSection(anchor){
 try{
  const url=new URL(anchor.getAttribute('href'),location.href);
  if(url.hostname!=='chatgpt.com'||url.pathname!=='/library'||!url.searchParams.has('file_id'))return null;
  const match=anchor.textContent.trim().match(/^Section\s+(\d{1,2})\b/i);
  return match?section(match[1]):null;
 }catch{return null}
}
function wireGuideLinks(doc){
 for(const a of doc.querySelectorAll('a[href]')){
  const destination=revisitSection(a);
  if(destination){
   const hash=route(destination.id);
   const topUrl=new URL('.',location.href);topUrl.hash=hash;
   a.href=topUrl.href;
   a.target='_top';
   a.addEventListener('click',event=>{
    if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    // Use the parent's router so the current section, resume and checklist stay in sync.
    if(location.hash===hash)openSection(destination,0);
    else location.hash=hash;
   },true);
  }else{
   // External documentation and private source references should never replace the reader.
   try{
    const u=new URL(a.getAttribute('href'),doc.baseURI);
    if((u.protocol==='https:'||u.protocol==='http:')&&u.origin!==location.origin){
     a.target='_blank';a.rel='noopener noreferrer';
    }
   }catch{}
  }
 }
}

function link(text,href){let a=document.createElement('a');a.textContent=text;a.href=href;return a}
function button(text,fn,label){let b=document.createElement('button');b.type='button';b.textContent=text;if(label)b.setAttribute('aria-label',label);b.addEventListener('click',fn);return b}
function div(c,t){let el=document.createElement('div');if(c)el.className=c;if(t)el.textContent=t;return el}
function render(){
 const completed = sections.filter(s => complete(s.id)).length;
 $('overall').max = sections.length;
 $('overall').value = completed;
 $('total').textContent = completed + ' / ' + sections.length;
 const last=section(get('last',0));$('resume').textContent=last?'Resume Section '+pad(last.id):'Start Section 01';
 $('heading').textContent=onlySaved?'Bookmarked sections & questions':'All sections';$('summary').textContent=onlySaved?'':sections.length+' study guides';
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
function jump(q){const hit=current?.questions.find(x=>x.q===Number(q));if(!hit)return;try{const el=$('guide').contentDocument.getElementById(hit.anchor);if(el){if(current.id===21)el.querySelector('details.model')?.setAttribute('open','');el.scrollIntoView({block:'start'});rememberPosition()}}catch{}}
function openSection(s,q){
 if(current&&current.id!==s.id)rememberPosition();
 const same=current?.id===s.id;current=s;targetQuestion=q;
 set('last',s.id);set('visited:'+s.id,true);$('dashboard').hidden=true;$('reader').hidden=false;$('number').textContent='Section '+pad(s.id)+' of '+sections.length;$('title').textContent=s.title;
 $('prev').disabled=s.id===1;$('next').disabled=!section(s.id+1);$('standalone').href=s.file;
 $('question').replaceChildren(new Option('Select a question…','0'),...s.questions.map(x=>new Option('Q'+x.q+' · '+x.title,x.q)));$('question').value=q||0;
 if(!same){$('checklist').textContent='Loading guide…';$('guide').src=s.file;}else if(q)jump(q);
 updateReader();
}
$('guide').addEventListener('load',()=>{
 if(!current)return;const frame=$('guide');try{
 const win=frame.contentWindow,doc=frame.contentDocument;if(win.location.pathname!==new URL(current.file,location.href).pathname)return;
 wireGuideLinks(doc);
 if(targetQuestion)jump(targetQuestion);else win.scrollTo(0,Number(get('position:'+current.id,0))||0);
 updateChecklist();doc.addEventListener('change',()=>setTimeout(updateChecklist,0));doc.addEventListener('click',()=>setTimeout(updateChecklist,0));
 let timer;win.addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(rememberPosition,150)},{passive:true});
 }catch{notice('Guide could not be accessed. Use Open guide.') }
});
function handleRoute(){const match=location.hash.match(/^#s(\d+)(?:-q(\d+))?$/),s=match&&section(match[1]);if(s){openSection(s,Number(match[2])||0);return}rememberPosition();current=null;$('guide').removeAttribute('src');$('reader').hidden=true;$('dashboard').hidden=false;render()}
$('home').onclick=()=>{onlySaved=false;location.hash='';handleRoute()};$('saved').onclick=()=>{onlySaved=true;location.hash='';handleRoute()};$('resume').onclick=()=>{location.hash=route(section(get('last',0))?.id||1)};
$('prev').onclick=()=>{if(current.id>1)location.hash=route(current.id-1)};$('next').onclick=()=>{if(section(current.id+1))location.hash=route(current.id+1)};
$('done').onclick=()=>{set('complete:'+current.id,!complete(current.id));updateReader();render()};
$('bookmark').onclick=()=>toggleBookmark(current.id);
$('question').onchange=()=>{const q=Number($('question').value);if(q){jump(q);history.replaceState(null,'',route(current.id,q))}updateReader()};
$('saveQuestion').onclick=()=>{const q=Number($('question').value);if(q)toggleBookmark(current.id,q)};
$('theme').onclick=()=>{const dark=!document.documentElement.classList.contains('dark');document.documentElement.classList.toggle('dark',dark);set('dark',dark)};
document.documentElement.classList.toggle('dark',get('dark',false));$('query').addEventListener('input',renderSearch);
window.addEventListener('hashchange',handleRoute);window.addEventListener('storage',()=>{render();updateReader()});window.addEventListener('pagehide',rememberPosition);
handleRoute();if(!storageAvailable)notice('Browser storage is unavailable. Progress will not persist.');
})();

/* JAVA-PREP: Reading Layout v1 — append once, after existing app.js code */
(function () {
  const reader = document.getElementById("reader");
  const frame = document.getElementById("guide");

  if (!reader || !frame ||
      document.getElementById("jp-reading-controls")) return;

  const key = "java-prep-reading-layout:v1:" +
    new URL(".", location.href).pathname;

  let prefs = {
    sidebarHidden: true,
    headerHidden: false
  };

  let previous = { ...prefs };

  try {
    const stored = JSON.parse(localStorage.getItem(key));

    if (stored &&
        typeof stored.sidebarHidden === "boolean" &&
        typeof stored.headerHidden === "boolean") {

      prefs = {
        sidebarHidden: stored.sidebarHidden,
        headerHidden: stored.headerHidden
      };

      if (stored.previous &&
          typeof stored.previous.sidebarHidden === "boolean" &&
          typeof stored.previous.headerHidden === "boolean") {
        previous = stored.previous;
      }
    }
  } catch (_) {}

  function save() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ ...prefs, previous })
      );
    } catch (_) {}
  }

  const style = document.createElement("style");

  style.textContent = `
    body.jp-reading {
      height: 100vh;
      height: 100dvh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    body.jp-reading > header {
      flex: none;
    }

    body.jp-reading #reader:not([hidden]) {
      height: auto !important;
      flex: 1 1 0;
      min-height: 0;
      overflow: auto;
      display: flex;
      flex-direction: column;
    }

    #reader > :not(#guide) {
      flex-shrink: 0;
    }

    #guide {
      flex: 1 1 0 !important;
      min-height: 120px;
    }

    #jp-reading-controls {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 7px 10px;
      background: var(--surface, white);
      border-bottom: 1px solid var(--border, #ddd);
      position: sticky;
      top: 0;
      z-index: 5;
    }

    #jp-reading-controls button {
      min-height: 40px;
      padding: 6px 9px;
      font-size: 13px;
    }

    #jp-focus {
      background: var(--accent, #116e72);
      color: var(--surface, white);
      font-weight: 700;
    }

    body.jp-reading.jp-header-hidden > header,
    body.jp-reading.jp-header-hidden #reader >
      :not(#jp-reading-controls):not(#guide) {
      display: none !important;
    }
  `;

  document.head.appendChild(style);

  const bar = document.createElement("div");
  bar.id = "jp-reading-controls";

  bar.innerHTML = `
    <button type="button" id="jp-sidebar">
      Show sidebar
    </button>

    <button type="button" id="jp-header">
      Hide header
    </button>

    <button type="button" id="jp-focus">
      Focus mode
    </button>
  `;

  reader.prepend(bar);

  const sidebarButton = bar.querySelector("#jp-sidebar");
  const headerButton = bar.querySelector("#jp-header");
  const focusButton = bar.querySelector("#jp-focus");

  function guideDoc() {
    try {
      const doc = frame.contentDocument;

      return doc && doc.querySelector(".shell > .sidebar")
        ? doc
        : null;

    } catch (_) {
      return null;
    }
  }

  function apply() {
    const doc = guideDoc();
    const win = doc && frame.contentWindow;

    // Preserve the current reading position.
    const main = doc && doc.querySelector(".shell > main");

    let anchor = null;
    let offset = 0;

    if (main) {
      const r = main.getBoundingClientRect();

      const x = Math.max(
        1,
        Math.min(win.innerWidth - 2, r.left + r.width / 2)
      );

      const node = doc.elementFromPoint(
        x,
        Math.min(48, win.innerHeight - 1)
      );

      if (node && main.contains(node)) {
        anchor = node.closest(
          "p, li, h1, h2, h3, h4, pre, summary, article"
        );

        if (anchor) {
          offset = anchor.getBoundingClientRect().top;
        }
      }
    }

    document.body.classList.toggle(
      "jp-reading",
      !reader.hidden
    );

    document.body.classList.toggle(
      "jp-header-hidden",
      prefs.headerHidden
    );

    if (doc) {

      if (!doc.getElementById("jp-guide-layout")) {

        const css = doc.createElement("style");
        css.id = "jp-guide-layout";

        css.textContent = `
          html.jp-sidebar-hidden .shell > .sidebar {
            display: none !important;
          }

          html.jp-sidebar-hidden .shell {
            display: block !important;
            max-width: none !important;
          }

          html.jp-sidebar-hidden .shell > main {
            width: 100% !important;
            max-width: 78rem !important;
            margin-inline: auto !important;
            min-width: 0;
            padding: clamp(12px, 3vw, 36px) !important;
          }

          html.jp-sidebar-hidden .shell > main > * {
            max-width: 100% !important;
          }

          @media (max-width: 760px) {

            html:not(.jp-sidebar-hidden) .shell {
              display: block !important;
            }

            html:not(.jp-sidebar-hidden) .shell > .sidebar {
              position: fixed !important;
              z-index: 1000;
              top: 0 !important;
              left: 0 !important;
              bottom: 0 !important;
              width: min(85%, 320px) !important;
              max-height: none !important;
              overflow-y: auto !important;
              box-shadow: 4px 0 18px #0003;
            }
          }
        `;

        doc.head.appendChild(css);

        // Automatically close the mobile sidebar
        // after selecting an internal question.
        doc.addEventListener("click", function (event) {

          const link = event.target.closest?.(
            ".sidebar a[href^='#']"
          );

          if (link &&
              win.innerWidth <= 760 &&
              !prefs.sidebarHidden) {

            prefs.sidebarHidden = true;

            save();
            apply();
          }
        });
      }

      doc.documentElement.classList.toggle(
        "jp-sidebar-hidden",
        prefs.sidebarHidden
      );

      if (anchor && anchor.isConnected) {
        win.scrollBy({
          top: anchor.getBoundingClientRect().top - offset,
          behavior: "instant"
        });
      }
    }

    sidebarButton.disabled = !doc;

    sidebarButton.textContent = prefs.sidebarHidden
      ? "Show sidebar"
      : "Hide sidebar";

    headerButton.textContent = prefs.headerHidden
      ? "Show header"
      : "Hide header";

    const focused =
      prefs.sidebarHidden && prefs.headerHidden;

    focusButton.textContent = focused
      ? "Exit focus"
      : "Focus mode";

    sidebarButton.setAttribute(
      "aria-pressed",
      String(!prefs.sidebarHidden)
    );

    headerButton.setAttribute(
      "aria-pressed",
      String(!prefs.headerHidden)
    );

    focusButton.setAttribute(
      "aria-pressed",
      String(focused)
    );
  }

  // Sidebar toggle
  sidebarButton.onclick = function () {

    prefs.sidebarHidden = !prefs.sidebarHidden;

    save();
    apply();
  };

  // Upper header toggle
  headerButton.onclick = function () {

    prefs.headerHidden = !prefs.headerHidden;

    save();
    apply();
  };

  // Focus mode toggle
  focusButton.onclick = function () {

    if (prefs.sidebarHidden && prefs.headerHidden) {

      prefs = { ...previous };

      if (prefs.sidebarHidden && prefs.headerHidden) {
        prefs.headerHidden = false;
      }

    } else {

      previous = { ...prefs };

      prefs = {
        sidebarHidden: true,
        headerHidden: true
      };
    }

    save();
    apply();
  };

  // Apply the layout whenever a new section loads.
  frame.addEventListener("load", apply);

  new MutationObserver(apply).observe(reader, {
    attributes: true,
    attributeFilter: ["hidden"]
  });

  apply();

})();

/* JAVA-PREP Listen & Learn — shared reader-header player */
(function () {
  const frame = document.getElementById("guide");
  const jump = document.getElementById("question");
  const header = document.querySelector("#reader .reader-bar");
  const catalog = window.CATALOG;
  const synth = window.speechSynthesis;
  if (!frame || !jump || !header || !catalog || !synth ||
      !window.SpeechSynthesisUtterance) return;

  function hideGuideAudio() {
    const doc = frame.contentDocument;
    if (!doc?.getElementById("listen-start") || doc.getElementById("ll-in-guide")) return;
    const style = doc.createElement("style");
    style.id = "ll-in-guide";
    style.textContent = "#listen-start, #listen-stop, #listen-status { display: none !important; }";
    doc.head.append(style);
  }
  frame.addEventListener("load", hideGuideAudio);
  hideGuideAudio();

  const existingPlayer = document.getElementById("ll-player");
  if (existingPlayer) {
    header.append(existingPlayer);
    return;
  }

  const key = "java-prep-audio-v1:" + new URL(".", location.href).pathname + ":";
  const read = (k, fallback) => {
    try { return JSON.parse(localStorage.getItem(key + k)) ?? fallback; }
    catch (_) { return fallback; }
  };
  const write = (k, v) => {
    try { localStorage.setItem(key + k, JSON.stringify(v)); } catch (_) {}
  };
  const section = () => catalog.find(s =>
    s.id === Number((location.hash.match(/^#s(\d+)/) || [])[1]));
  const prefs = {rate: 1, voice: "", auto: true, skip: true, ...read("settings", {})};
  let active = null, parts = [], at = 0, playing = false;
  let serial = 0, pending = null, syncing = false, utterance = null;

  const panel = document.createElement("details");
  panel.id = "ll-player";
  panel.style.cssText = "flex:1 0 100%;min-width:0;padding:5px 0;color:var(--ink,#222);font-size:14px";
  panel.innerHTML = `<summary style="cursor:pointer;font-weight:700;min-height:36px;padding:6px 0">Listen &amp; Learn</summary>
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:8px">
      <button type="button" id="ll-prev">Previous question</button>
      <button type="button" id="ll-play">Play</button>
      <button type="button" id="ll-next">Next question</button>
      <button type="button" id="ll-stop">Stop</button>
    </div>
    <details style="margin-top:8px">
      <summary style="cursor:pointer">Audio settings</summary>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px">
        <button type="button" id="ll-back">Back a segment</button>
        <button type="button" id="ll-skip">Forward a segment</button>
        <label>Speed <select id="ll-rate"></select></label>
        <label>Voice <select id="ll-voice" style="max-width:180px"></select></label>
        <label><input type="checkbox" id="ll-auto" style="width:auto"> Auto-next</label>
        <label><input type="checkbox" id="ll-code" style="width:auto"> Skip code</label>
      </div>
    </details>
    <progress id="ll-progress" aria-label="Question audio progress" value="0" max="1" style="width:100%;height:6px"></progress>
    <div id="ll-status" role="status">Open a question and press Play.</div>`;
  header.append(panel);
  new MutationObserver(() => {
    if (document.body.classList.contains("jp-header-hidden")) panel.open = false;
  }).observe(document.body, {attributes: true, attributeFilter: ["class"]});
  const el = id => document.getElementById("ll-" + id);
  const status = msg => { el("status").textContent = msg; };
  const resume = document.createElement("button");
  resume.type = "button";
  resume.textContent = "Resume audio";
  document.querySelector("body > header nav")?.append(resume);

  for (const n of [0.75, 1, 1.25, 1.5, 1.75, 2])
    el("rate").add(new Option(n + "x", n));
  el("rate").value = prefs.rate;
  el("auto").checked = prefs.auto;
  el("code").checked = prefs.skip;
  function voices() {
    const list = synth.getVoices();
    el("voice").replaceChildren(new Option("Device default", ""),
      ...list.map(v => new Option(v.name + " (" + v.lang + ")", v.voiceURI)));
    el("voice").value = prefs.voice;
    if (el("voice").selectedIndex < 0) el("voice").value = "";
  }
  voices();
  synth.addEventListener("voiceschanged", voices);

  function docFor(s) {
    try {
      const d = frame.contentDocument;
      return d && new URL(d.URL).pathname ===
        new URL(s.file, location.href).pathname ? d : null;
    } catch (_) { return null; }
  }

  function splitText(text) {
    const out = [];
    let part = "";
    for (const word of text.trim().split(/\s+/)) {
      if (!word) continue;
      if (part && (part.length + word.length > 220 ||
          (part.length > 70 && /[.!?;:]$/.test(part)))) {
        out.push(part); part = "";
      }
      if (word.length > 220) {
        if (part) { out.push(part); part = ""; }
        for (let i = 0; i < word.length; i += 220)
          out.push(word.slice(i, i + 220));
      } else part += (part ? " " : "") + word;
    }
    if (part) out.push(part);
    return out;
  }

  function extract(s, q) {
    const d = docFor(s);
    const item = s.questions.find(x => x.q === q);
    const anchor = d && item && d.getElementById(item.anchor);
    if (!anchor) return [];
    const title = item.title.replace(/^(?:Question\s+|Q)\d+[.·:\s-]*/i, "");
    const intro = "Question " + q + ". " + title + (/\p{P}$/u.test(title) ? " " : ". ");
    let copy;
    const article = anchor.closest("article");
    const spokenAnswer = article?.querySelector("[data-audio-answer]");
    if (spokenAnswer && prefs.skip) return splitText(intro + spokenAnswer.textContent);
    if (article) {
      copy = article.cloneNode(true);
      const heading = anchor === article
        ? copy.querySelector("[data-question-title], h3, h2")
        : copy.querySelector("[id='" + item.anchor + "']");
      heading?.remove();
    } else {
      // Some guides place the answer immediately after the question heading.
      copy = d.createElement("div");
      for (let node = anchor.nextElementSibling; node;
           node = node.nextElementSibling) {
        if (/^H[123]$/.test(node.tagName)) break;
        copy.append(node.cloneNode(true));
      }
    }
    copy.querySelectorAll(
      "script,style,button,input,select,textarea,nav,svg,label,footer"
    ).forEach(n => n.remove());
    if (prefs.skip) copy.querySelectorAll("pre").forEach(n => n.remove());

    // textContent includes model answers inside collapsed details.
    // Insert separators between paragraphs, list items and table cells.
    const blocks = /^(H[1-6]|P|DIV|SECTION|ARTICLE|LI|DT|DD|TR|TD|TH|SUMMARY|DETAILS|PRE|FIGCAPTION|BR)$/;
    function textOf(node) {
      if (node.nodeType === 3) return node.nodeValue;
      const text = Array.from(node.childNodes).map(textOf).join("");
      return blocks.test(node.nodeName) ? " " + text + " " : text;
    }
    return splitText(intro + textOf(copy));
  }

  function report() {
    el("play").textContent = playing ? "Pause" : "Play";
    el("progress").max = Math.max(1, parts.length);
    el("progress").value = at;
    if (active) status("Section " + active.s.id + " · Question " +
      active.q + " · " + Math.min(at + 1, parts.length) + "/" +
      parts.length + " audio segments" + (playing ? " · Playing" : ""));
  }
  function save() {
    if (!active) return;
    const point = {s: active.s.id, q: active.q, at, skip: prefs.skip};
    write("last", point);
    write("section:" + active.s.id, point);
    write("question:" + active.s.id + ":" + active.q, point);
  }
  function halt() {
    serial++; playing = false; synth.cancel(); utterance = null; report();
  }
  function prepare(s, q, restore) {
    halt();
    active = {s, q};
    parts = extract(s, q);
    const old = restore && read("question:" + s.id + ":" + q, null);
    at = old && old.skip === prefs.skip ?
      Math.min(Math.max(0, Number(old.at) || 0), parts.length) : 0;
    report();
    if (!parts.length) status("Question not ready. Wait for the guide to load.");
    return parts.length > 0;
  }
  function selectQuestion(q) {
    syncing = true;
    jump.value = String(q);
    jump.dispatchEvent(new Event("change", {bubbles: true}));
    syncing = false;
  }

  function start() {
    if (!active || !parts.length) return;
    if (at >= parts.length) at = 0;
    halt();
    playing = true;
    report(); save();
    speak(serial);
  }
  function speak(token) {
    if (!playing || token !== serial || !active) return;
    if (at >= parts.length) {
      playing = false; save(); report();
      if (prefs.auto) move(1, true);
      else status("Question completed. Tap Next or Play to replay.");
      return;
    }
    utterance = new SpeechSynthesisUtterance(parts[at]);
    utterance.lang = "en-IN";
    utterance.rate = Number(prefs.rate);
    const v = synth.getVoices().find(x => x.voiceURI === prefs.voice);
    if (v) { utterance.voice = v; utterance.lang = v.lang; }
    utterance.onend = () => {
      if (token !== serial || !playing) return;
      at++; save(); report();
      setTimeout(() => speak(token), 30);
    };
    utterance.onerror = e => {
      if (token !== serial) return;
      playing = false; save(); report();
      status("Audio stopped (" + e.error + "). Tap Play to continue.");
    };
    try { synth.speak(utterance); }
    catch (_) { halt(); status("Audio unavailable. Tap Play again."); }
  }
  function activate(s, q, restore, autoplay) {
    if (prepare(s, q, restore)) {
      selectQuestion(q);
      if (autoplay) start();
      else status("Ready: Section " + s.id + " · Question " + q + ". Tap Play.");
    }
  }
  function go(s, q, autoplay, restore) {
    if (!s) return;
    halt();
    pending = {s, q, autoplay, restore};
    if (section()?.id === s.id && docFor(s)) {
      pending = null;
      activate(s, q, restore, autoplay);
    } else {
      location.hash = "#s" + String(s.id).padStart(2, "0") + "-q" + q;
      status("Loading Section " + s.id + "…");
    }
  }

  function rememberedQuestion(s) {
    const saved = read("section:" + s.id, null);
    if (saved && s.questions.some(item => item.q === saved.q)) return saved.q;
    if (s.id === 21) {
      try {
        const index = JSON.parse(localStorage.getItem("java-prep:section-21:v1:audio-index"));
        if (Number.isInteger(index) && s.questions[index]) return s.questions[index].q;
      } catch (_) {}
    }
    return s.questions[0].q;
  }
  function move(direction, autoplay) {
    if (!active) return;
    const {s, q} = active;
    const i = s.questions.findIndex(x => x.q === q) + direction;
    if (s.questions[i]) go(s, s.questions[i].q, autoplay, false);
    else {
      const next = catalog[catalog.indexOf(s) + direction];
      if (next) go(next, direction > 0 ? next.questions[0].q :
        next.questions[next.questions.length - 1].q, autoplay, false);
      else { halt(); status(direction > 0 ? "All sections completed!" :
        "You are at the first question."); }
    }
  }
  function syncGuide() {
    const s = section();
    if (!s) { pending = null; halt(); active = null; parts = []; return; }
    if (!docFor(s)) { halt(); active = null; parts = []; at = 0; status("Waiting for guide to load…"); return; }
    if (pending && pending.s.id === s.id) {
      const p = pending; pending = null;
      activate(s, p.q, p.restore, p.autoplay);
      return;
    }
    pending = null;
    const q = Number(jump.value) || rememberedQuestion(s);
    if (!active || active.s.id !== s.id || active.q !== q)
      prepare(s, q, true);
  }

  function syncGuideAnchor() {
    const s = section();
    const doc = s && docFor(s);
    const anchor = doc?.location.hash.slice(1);
    if (!anchor) return;
    const question = s.questions.find(item => item.anchor === anchor);
    if (!question || (active?.s.id === s.id && active.q === question.q && Number(jump.value) === question.q)) return;
    activate(s, question.q, true, false);
  }

  frame.addEventListener("load", () => {
    syncGuide();
    if (frame.contentDocument) frame.contentWindow.addEventListener("hashchange", syncGuideAnchor);
  });
  window.addEventListener("hashchange", syncGuide);
  jump.addEventListener("change", () => {
    if (syncing) return;
    const s = section(), q = Number(jump.value);
    if (s && q) prepare(s, q, true);
  });

  el("play").onclick = () => {
    if (playing) { save(); halt(); return; }
    syncGuide();
    if (active && parts.length && docFor(active.s)) { selectQuestion(active.q); start(); }
  };
  el("stop").onclick = () => { save(); halt(); status("Stopped. Position saved."); };
  el("prev").onclick = () => move(-1, playing);
  el("next").onclick = () => move(1, playing);
  function shiftSegment(n) {
    if (!active || !parts.length) return;
    const was = playing; halt();
    at = Math.max(0, Math.min(parts.length - 1, at + n));
    save(); report(); if (was) start();
  }
  el("back").onclick = () => shiftSegment(-1);
  el("skip").onclick = () => shiftSegment(1);
  function changeVoiceOrSpeed() {
    const was = playing; halt();
    prefs.rate = Number(el("rate").value);
    prefs.voice = el("voice").value;
    write("settings", prefs); if (was) start();
  }
  el("rate").onchange = changeVoiceOrSpeed;
  el("voice").onchange = changeVoiceOrSpeed;
  el("auto").onchange = () => {
    prefs.auto = el("auto").checked; write("settings", prefs);
  };
  el("code").onchange = () => {
    const was = playing; halt();
    prefs.skip = el("code").checked; write("settings", prefs);
    if (active) { prepare(active.s, active.q, false); save(); if (was) start(); }
  };
  resume.onclick = () => {
    const last = read("last", null), s = catalog.find(x => x.id === last?.s);
    panel.open = true;
    if (s) go(s, last.q, false, true);
    else { const first = section() || catalog[0]; go(first, rememberedQuestion(first), false, true); }
  };
  window.addEventListener("pagehide", () => { if (playing) save(); halt(); });
  syncGuide();
})();
