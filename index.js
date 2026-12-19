(function(){
  var KEY="noteapp:v2", COLORS=["none","lavender","mint","sky","peach","rose"];
  var PIN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/></svg>';
  var notes=[], q="", tagFilter="", editing=null, color="none", pinned=false, last=null, toastTimer=null;
  var $=function(s){return document.querySelector(s)};
  var grid=$("#grid"), count=$("#count"), empty=$("#empty"), chips=$("#chips"), ov=$("#ov"), panel=$("#panel");
  var et=$("#et"), eb=$("#eb"), eg=$("#eg"), epin=$("#epin"), edel=$("#edel"), sws=$("#sws"), words=$("#words"), toast=$("#toast");
  var rm=window.matchMedia("(prefers-reduced-motion: reduce)");
  function can(){return !!window.gsap && !rm.matches}
  function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}

  function load(){
    try{var r=localStorage.getItem(KEY); if(r){var a=JSON.parse(r); if(Array.isArray(a)) return a;}}catch(e){}
    return null;
  }
  function save(){try{localStorage.setItem(KEY,JSON.stringify(notes));}catch(e){$("#warn").hidden=false;}}

  var stored=load();
  if(stored){notes=stored;}
  else{
    var now=Date.now();
    notes=[
      {id:uid(),title:"Welcome to Note App",body:"Tap a note to edit it.\nPin important notes to keep them on top.\nAdd a tag, then filter by it above.",tag:"start",color:"lavender",pinned:true,updated:now},
      {id:uid(),title:"Deleting is safe",body:"If you delete a note by mistake, tap Undo in the message at the bottom.",tag:"start",color:"mint",pinned:false,updated:now-1000}
    ];
    save();
  }

  function fmt(ts){
    var d=new Date(ts);
    return d.toDateString()===new Date().toDateString()?"Today":d.toLocaleDateString(undefined,{day:"numeric",month:"short"});
  }
  function wc(s){var t=s.trim();return t?t.split(/\s+/).length:0}

  function card(n){
    var el=document.createElement("article");
    el.className="card"; el.tabIndex=0; el.setAttribute("role","button");
    el.dataset.id=n.id; el.dataset.color=n.color;
    var h=document.createElement("h3"); h.textContent=n.title||"Untitled";
    var f=document.createElement("footer");
    var left=document.createElement("span");
    if(n.tag){var t=document.createElement("span"); t.className="tag"; t.textContent=n.tag; left.append(t);}
    left.append(fmt(n.updated));
    var b=document.createElement("button"); b.type="button"; b.className="pin";
    b.setAttribute("aria-pressed",String(n.pinned)); b.setAttribute("aria-label",n.pinned?"Unpin note":"Pin note");
    b.innerHTML=PIN;
    b.addEventListener("click",function(e){e.stopPropagation();n.pinned=!n.pinned;save();render(false);});
    f.append(left,b);
    el.append(h);
    if(n.body){var p=document.createElement("p"); p.textContent=n.body; el.append(p);}
    el.append(f);
    el.addEventListener("click",function(){openEditor(n.id)});
    el.addEventListener("keydown",function(e){if((e.key==="Enter"||e.key===" ")&&e.target===el){e.preventDefault();openEditor(n.id)}});
    return el;
  }

  function renderChips(){
    var tags=[]; notes.forEach(function(n){if(n.tag&&tags.indexOf(n.tag)<0)tags.push(n.tag)});
    if(tagFilter&&tags.indexOf(tagFilter)<0) tagFilter="";
    chips.hidden=tags.length===0;
    chips.replaceChildren();
    ["All"].concat(tags).forEach(function(t){
      var b=document.createElement("button"); b.type="button"; b.className="chip"; b.textContent=t;
      var on=(t==="All"&&!tagFilter)||t===tagFilter;
      b.setAttribute("aria-pressed",String(on));
      b.addEventListener("click",function(){tagFilter=t==="All"?"":t;render(false)});
      chips.append(b);
    });
  }

  function render(enter){
    var s=q.trim().toLowerCase();
    var list=notes.filter(function(n){
      return (!tagFilter||n.tag===tagFilter)&&(!s||(n.title+" "+n.body+" "+n.tag).toLowerCase().indexOf(s)>-1);
    }).sort(function(a,b){return (Number(b.pinned)-Number(a.pinned))||(b.updated-a.updated)});
    renderChips();
    grid.replaceChildren.apply(grid,list.map(card));
    count.textContent=(s||tagFilter)?(list.length+" of "+notes.length+" notes"):(notes.length+(notes.length===1?" note":" notes"));
    empty.hidden=list.length>0;
    if(!list.length){
      empty.replaceChildren();
      var st=document.createElement("strong"); st.textContent=(s||tagFilter)?"No matching notes":"No notes yet";
      var m=document.createElement("span"); m.textContent=(s||tagFilter)?"Try a different word or tag.":"Tap “New note” to write your first one.";
      empty.append(st,m);
    }
    if(enter&&can()&&list.length){
      gsap.from(grid.children,{autoAlpha:0,scale:.92,y:16,duration:.4,stagger:{each:.06,from:"start"},ease:"back.out(1.4)",clearProps:"all"});
    }
  }

  function buildSwatches(){
    COLORS.forEach(function(c){
      var b=document.createElement("button"); b.type="button"; b.className="sw"; b.dataset.color=c;
      b.setAttribute("aria-label","Colour "+c); b.setAttribute("aria-pressed","false");
      b.addEventListener("click",function(){setColor(c)});
      sws.append(b);
    });
  }
  function setColor(c){
    color=c;
    sws.querySelectorAll(".sw").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.color===c))});
  }
  function setPin(v){pinned=v;epin.setAttribute("aria-pressed",String(v));epin.textContent=v?"Pinned":"Pin";}
  function updWords(){var n=wc(eb.value);words.textContent=n+(n===1?" word":" words");}

  function openEditor(id){
    editing=id;
    var n=id?notes.filter(function(x){return x.id===id})[0]:null;
    et.value=n?n.title:""; eb.value=n?n.body:""; eg.value=n?n.tag:"";
    setColor(n?n.color:"none"); setPin(n?n.pinned:false); updWords();
    edel.hidden=!n; ov.hidden=false;
    if(can()){
      gsap.fromTo(ov,{autoAlpha:0},{autoAlpha:1,duration:.2});
      gsap.fromTo(panel,{y:24,scale:.96,autoAlpha:0},{y:0,scale:1,autoAlpha:1,duration:.3,ease:"power3.out",clearProps:"transform"});
    }
    (n?eb:et).focus();
  }
  function closeEditor(){
    function done(){ov.hidden=true;editing=null;if(window.gsap)gsap.set([ov,panel],{clearProps:"all"});}
    if(can()) gsap.to(ov,{autoAlpha:0,duration:.18,onComplete:done}); else done();
  }

  function commit(){
    var title=et.value.trim(), body=eb.value.trim(), tag=eg.value.trim().toLowerCase();
    if(!title&&!body){closeEditor();return;}
    var newId=null;
    if(editing){
      var n=notes.filter(function(x){return x.id===editing})[0];
      if(n){n.title=title;n.body=body;n.tag=tag;n.color=color;n.pinned=pinned;n.updated=Date.now();}
    }else{
      newId=uid();
      notes.push({id:newId,title:title,body:body,tag:tag,color:color,pinned:pinned,updated:Date.now()});
    }
    save(); render(false); closeEditor();
    if(newId&&can()){
      var el=grid.querySelector('[data-id="'+newId+'"]');
      if(el) gsap.from(el,{scale:.9,autoAlpha:0,duration:.4,ease:"back.out(1.4)",clearProps:"all"});
    }
  }

  function showToast(msg){
    $("#tmsg").textContent=msg; toast.hidden=false;
    if(can()) gsap.fromTo(toast,{y:20,autoAlpha:0},{y:0,autoAlpha:1,duration:.25,clearProps:"transform"});
    clearTimeout(toastTimer); toastTimer=setTimeout(function(){toast.hidden=true;last=null},6000);
  }
  function remove(){
    var i=notes.findIndex(function(x){return x.id===editing});
    if(i<0) return;
    last=notes.splice(i,1)[0];
    save(); closeEditor(); render(false); showToast("Note deleted");
  }
  function undo(){
    if(!last) return;
    notes.push(last); last=null; save(); toast.hidden=true; clearTimeout(toastTimer); render(false);
  }

  buildSwatches();
  $("#new").addEventListener("click",function(){openEditor(null)});
  $("#esave").addEventListener("click",commit);
  $("#ecancel").addEventListener("click",closeEditor);
  epin.addEventListener("click",function(){setPin(!pinned)});
  edel.addEventListener("click",remove);
  $("#undo").addEventListener("click",undo);
  eb.addEventListener("input",updWords);
  ov.addEventListener("click",function(e){if(e.target===ov)closeEditor()});
  document.addEventListener("keydown",function(e){
    if(ov.hidden) return;
    if(e.key==="Escape") closeEditor();
    if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)) commit();
  });
  $("#q").addEventListener("input",function(e){q=e.target.value;render(false)});
  render(true);
})();
