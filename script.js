(function(){
  var KEY="noteapp:v2", COLORS=["none","lavender","mint","sky","peach","rose"];
  var notes=[], q="", tagFilter="", view="all", editing=null, color="none", pinned=false, last=null, toastTimer=null;
  var $=function(s){return document.querySelector(s)}, $$=function(s){return document.querySelectorAll(s)};
  var content=$("#content"), empty=$("#empty"), ov=$("#ov"), panel=$("#panel"), toast=$("#toast");
  var et=$("#et"), eb=$("#eb"), eg=$("#eg"), epin=$("#epin"), edel=$("#edel"), sws=$("#sws"), words=$("#words");
  var rm=matchMedia("(prefers-reduced-motion: reduce)"), phone=matchMedia("(max-width: 639px)");
  function can(){return !!window.gsap && !rm.matches}
  function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
  function icon(id){return '<svg class="i"><use href="#i-'+id+'"/></svg>'}

  function load(){try{var r=localStorage.getItem(KEY);if(r){var a=JSON.parse(r);if(Array.isArray(a))return a}}catch(e){}return null}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(notes))}catch(e){$("#warn").hidden=false}}
  var st=load();
  if(st){notes=st}else{
    var now=Date.now();
    notes=[
      {id:uid(),title:"Welcome to Note App",body:"Tap a note to edit it.\nPin important notes to keep them on top.\nAdd a tag, then filter by it.",tag:"start",color:"lavender",pinned:true,updated:now},
      {id:uid(),title:"Deleting is safe",body:"Deleted by mistake? Tap Undo in the message at the bottom.",tag:"start",color:"mint",pinned:false,updated:now-1000},
      {id:uid(),title:"Ideas",body:"Plan the week\nBuy groceries\nCall a friend",tag:"personal",color:"peach",pinned:false,updated:now-2000}
    ];
    save();
  }
  (function(){var h=new Date().getHours();$("#hello").textContent=h<12?"Good morning":h<17?"Good afternoon":"Good evening"})();

  function fmt(ts){var d=new Date(ts);return d.toDateString()===new Date().toDateString()?"Today":d.toLocaleDateString(undefined,{day:"numeric",month:"short"})}
  function wc(s){var t=s.trim();return t?t.split(/\s+/).length:0}

  function card(n){
    var el=document.createElement("article");
    el.className="card";el.tabIndex=0;el.setAttribute("role","button");el.dataset.id=n.id;el.dataset.color=n.color;
    var h=document.createElement("h3");h.textContent=n.title||"Untitled";el.append(h);
    if(n.body){var p=document.createElement("p");p.textContent=n.body;el.append(p)}
    var f=document.createElement("footer"),l=document.createElement("span");
    if(n.tag){var t=document.createElement("span");t.className="tag";t.textContent=n.tag;l.append(t)}
    l.append(fmt(n.updated));
    var b=document.createElement("button");b.type="button";b.className="pin";
    b.setAttribute("aria-pressed",String(n.pinned));b.setAttribute("aria-label",n.pinned?"Unpin note":"Pin note");b.innerHTML=icon("pin");
    b.addEventListener("click",function(e){e.stopPropagation();n.pinned=!n.pinned;save();render(false)});
    f.append(l,b);el.append(f);
    el.addEventListener("click",function(){openEditor(n.id)});
    el.addEventListener("keydown",function(e){if((e.key==="Enter"||e.key===" ")&&e.target===el){e.preventDefault();openEditor(n.id)}});
    return el;
  }

  function tagList(){var a=[];notes.forEach(function(n){if(n.tag&&a.indexOf(n.tag)<0)a.push(n.tag)});return a}
  function paintNav(){
    $$("[data-view]").forEach(function(b){b.setAttribute("aria-current",String(b.dataset.view===view&&!tagFilter))});
    $("#n-all").textContent=notes.length;$("#n-pin").textContent=notes.filter(function(n){return n.pinned}).length;
    var tags=tagList();if(tagFilter&&tags.indexOf(tagFilter)<0)tagFilter="";
    var side=$("#tags"),chips=$("#chips");side.replaceChildren();chips.replaceChildren();chips.hidden=!tags.length;
    ["All"].concat(tags).forEach(function(t,i){
      var on=i===0?!tagFilter:t===tagFilter, pick=function(){tagFilter=i===0?"":t;view="all";render(false)};
      var c=document.createElement("button");c.type="button";c.className="chip";c.textContent=t;c.setAttribute("aria-pressed",String(on));c.addEventListener("click",pick);chips.append(c);
      if(i>0){var s=document.createElement("button");s.type="button";s.className="nav";s.innerHTML=icon("tag")+'<span class="lbl"></span>';s.querySelector(".lbl").textContent=t;s.setAttribute("aria-current",String(on));s.addEventListener("click",pick);side.append(s)}
    });
  }

  function section(title,list){
    var s=document.createElement("section"),h=document.createElement("h2");h.className="sec";h.append(title);
    var c=document.createElement("span");c.textContent=list.length;h.append(c);
    var g=document.createElement("div");g.className="grid";list.forEach(function(n){g.append(card(n))});
    s.append(h,g);return s;
  }
  function render(enter){
    var s=q.trim().toLowerCase();
    var list=notes.filter(function(n){return(!tagFilter||n.tag===tagFilter)&&(!s||(n.title+" "+n.body+" "+n.tag).toLowerCase().indexOf(s)>-1)})
      .sort(function(a,b){return(Number(b.pinned)-Number(a.pinned))||(b.updated-a.updated)});
    var pin=list.filter(function(n){return n.pinned}), rest=list.filter(function(n){return!n.pinned}), parts=[];
    if(view==="pinned")parts=[section("Pinned",pin)];
    else if(s||tagFilter)parts=[section(s?"Results":tagFilter,list)];
    else{if(pin.length)parts.push(section("Pinned",pin));if(rest.length)parts.push(section("Notes",rest))}
    var shown=view==="pinned"?pin.length:list.length;
    paintNav();content.replaceChildren.apply(content,shown?parts:[]);
    empty.hidden=shown>0;
    if(!shown){
      empty.replaceChildren();var a=document.createElement("strong"),b=document.createElement("span");
      var searching=s||tagFilter||view==="pinned";
      a.textContent=view==="pinned"&&!s&&!tagFilter?"No pinned notes":searching?"No matching notes":"No notes yet";
      b.textContent=searching?"Try a different word, tag or view.":"Tap New note to write your first one.";
      empty.append(a,b);
    }
    if(enter&&can()&&shown)gsap.from(".card",{autoAlpha:0,y:18,scale:.94,duration:.45,stagger:{each:.05,from:"start"},ease:"back.out(1.4)",clearProps:"all"});
  }

  COLORS.forEach(function(c){
    var b=document.createElement("button");b.type="button";b.className="sw";b.dataset.color=c;
    b.setAttribute("aria-label","Colour "+c);b.setAttribute("aria-pressed","false");b.addEventListener("click",function(){setColor(c)});sws.append(b);
  });
  function setColor(c){color=c;$$(".sw").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.color===c))})}
  function setPin(v){pinned=v;epin.setAttribute("aria-pressed",String(v));epin.querySelector("span").textContent=v?"Pinned":"Pin"}
  function updWords(){var n=wc(eb.value);words.textContent=n+(n===1?" word":" words")}

  function openEditor(id){
    editing=id;var n=id?notes.filter(function(x){return x.id===id})[0]:null;
    et.value=n?n.title:"";eb.value=n?n.body:"";eg.value=n?n.tag:"";
    setColor(n?n.color:"none");setPin(n?n.pinned:false);updWords();edel.hidden=!n;
    ov.hidden=false;document.body.style.overflow="hidden";
    if(can()){
      gsap.fromTo(ov,{autoAlpha:0},{autoAlpha:1,duration:.2});
      gsap.fromTo(panel,phone.matches?{yPercent:100}:{y:24,scale:.96,autoAlpha:0},phone.matches?{yPercent:0,duration:.38,ease:"power3.out",clearProps:"transform"}:{y:0,scale:1,autoAlpha:1,duration:.3,ease:"power3.out",clearProps:"transform"});
    }
    (n?eb:et).focus({preventScroll:true});
  }
  function closeEditor(){
    function done(){ov.hidden=true;editing=null;document.body.style.overflow="";if(window.gsap)gsap.set([ov,panel],{clearProps:"all"})}
    if(can())gsap.to(ov,{autoAlpha:0,duration:.18,onComplete:done});else done();
  }
  function commit(){
    var title=et.value.trim(),body=eb.value.trim(),tag=eg.value.trim().toLowerCase();
    if(!title&&!body){closeEditor();return}
    var newId=null;
    if(editing){var n=notes.filter(function(x){return x.id===editing})[0];if(n){n.title=title;n.body=body;n.tag=tag;n.color=color;n.pinned=pinned;n.updated=Date.now()}}
    else{newId=uid();notes.push({id:newId,title:title,body:body,tag:tag,color:color,pinned:pinned,updated:Date.now()})}
    save();render(false);closeEditor();
    if(newId&&can()){var el=$('[data-id="'+newId+'"]');if(el)gsap.from(el,{scale:.9,autoAlpha:0,duration:.4,ease:"back.out(1.5)",clearProps:"all"})}
  }
  function showToast(m){
    $("#tmsg").textContent=m;toast.hidden=false;
    if(can())gsap.fromTo(toast,{y:20,autoAlpha:0},{y:0,autoAlpha:1,duration:.25,clearProps:"transform"});
    clearTimeout(toastTimer);toastTimer=setTimeout(function(){toast.hidden=true;last=null},6000);
  }
  function remove(){
    var i=notes.findIndex(function(x){return x.id===editing});if(i<0)return;
    last=notes.splice(i,1)[0];save();closeEditor();render(false);showToast("Note deleted");
  }
  function undo(){if(!last)return;notes.push(last);last=null;save();toast.hidden=true;clearTimeout(toastTimer);render(false)}

  function curTheme(){return document.documentElement.dataset.theme||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}
  function paintTheme(){
    var d=curTheme()==="dark";
    $$("#theme-side use,#theme-dock use").forEach(function(u){u.setAttribute("href",d?"#i-sun":"#i-moon")});
    $("#theme-dock").setAttribute("aria-label",d?"Switch to light theme":"Switch to dark theme");
  }
  function toggleTheme(){
    var n=curTheme()==="dark"?"light":"dark";document.documentElement.dataset.theme=n;
    try{localStorage.setItem("noteapp:theme",n)}catch(e){}paintTheme();
  }

  $$("[data-view]").forEach(function(b){b.addEventListener("click",function(){view=b.dataset.view;tagFilter="";render(false);window.scrollTo({top:0})})});
  $("#new").addEventListener("click",function(){openEditor(null)});
  $("#fab").addEventListener("click",function(){openEditor(null)});
  $("#dsearch").addEventListener("click",function(){window.scrollTo({top:0});$("#q").focus()});
  $("#theme-side").addEventListener("click",toggleTheme);$("#theme-dock").addEventListener("click",toggleTheme);
  $("#esave").addEventListener("click",commit);$("#ecancel").addEventListener("click",closeEditor);
  epin.addEventListener("click",function(){setPin(!pinned)});edel.addEventListener("click",remove);$("#undo").addEventListener("click",undo);
  eb.addEventListener("input",updWords);
  ov.addEventListener("click",function(e){if(e.target===ov)closeEditor()});
  document.addEventListener("keydown",function(e){if(ov.hidden)return;if(e.key==="Escape")closeEditor();if(e.key==="Enter"&&(e.metaKey||e.ctrlKey))commit()});
  $("#q").addEventListener("input",function(e){q=e.target.value;render(false)});
  paintTheme();render(true);
})();
