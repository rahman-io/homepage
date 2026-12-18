(function(){
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s,c){return (c||document).querySelector(s);}
  function $$(s,c){return [].slice.call((c||document).querySelectorAll(s));}

  /* Nav shadow */
  var nav=$("#nav"), scrollHooks=[];
  function onScroll(){ if(nav) nav.classList.toggle("scrolled", window.scrollY>10); scrollHooks.forEach(function(f){f();}); }
  window.addEventListener("scroll", onScroll, {passive:true});

  /* Mobile menu */
  var menu=$("#mmenu"), burger=$("#burger");
  if(menu && burger){
    var setMenu=function(open){
      menu.classList.toggle("open",open); menu.setAttribute("aria-hidden",open?"false":"true");
      burger.setAttribute("aria-expanded",open?"true":"false"); document.body.style.overflow=open?"hidden":"";
      if(open){ $(".x",menu).focus(); }
    };
    burger.addEventListener("click",function(){setMenu(true);});
    $$("[data-close]",menu).forEach(function(el){el.addEventListener("click",function(){setMenu(false);});});
    document.addEventListener("keydown",function(e){ if(e.key==="Escape"&&menu.classList.contains("open")){setMenu(false);burger.focus();} });
  }

  /* Toast */
  var toast=$("#toast"), toastText=$("#toastText"), tt;
  function showToast(msg){ if(!toast)return; toastText.textContent=msg; toast.classList.add("show"); clearTimeout(tt); tt=setTimeout(function(){toast.classList.remove("show");},4200); }
  window.showToast=showToast;
  $$("[data-demo]").forEach(function(b){ b.addEventListener("click",function(e){ e.preventDefault(); showToast(b.getAttribute("data-demo")); }); });

  /* Countdown */
  var cd=$("#cd");
  if(cd){
    var target=new Date("2027-02-28T23:59:00+07:00").getTime();
    var parts={d:$('[data-u="d"]',cd),h:$('[data-u="h"]',cd),m:$('[data-u="m"]',cd),s:$('[data-u="s"]',cd)};
    var pad=function(n){return (n<10?"0":"")+n;};
    var tick=function(){
      var s=Math.floor(Math.max(0,target-Date.now())/1000);
      parts.d.textContent=Math.floor(s/86400); parts.h.textContent=pad(Math.floor(s%86400/3600));
      parts.m.textContent=pad(Math.floor(s%3600/60)); parts.s.textContent=pad(s%60);
    };
    tick(); setInterval(tick,1000);
  }

  /* Reveal, count up, progress bars */
  function countUp(el){
    var end=+el.getAttribute("data-count"), suf=el.getAttribute("data-suffix")||"";
    if(reduce){ el.textContent=end+suf; return; }
    var t0=null, dur=1300;
    var step=function(t){ if(!t0)t0=t; var p=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-p,3); el.textContent=Math.round(end*e)+suf; if(p<1)requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function grow(el){ $$("[data-w]",el).forEach(function(b){ b.style.width=b.getAttribute("data-w")+"%"; }); }
  window.grow=grow;
  if("IntersectionObserver" in window){
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(!en.isIntersecting)return;
        en.target.classList.add("in");
        $$("[data-count]",en.target).forEach(countUp);
        grow(en.target);
        io.unobserve(en.target);
      });
    },{threshold:.12,rootMargin:"0px 0px -30px 0px"});
    $$(".rv").forEach(function(el){io.observe(el);});
  } else {
    $$(".rv").forEach(function(el){el.classList.add("in");grow(el);});
    $$("[data-count]").forEach(countUp);
  }

  /* Tabs (program tabs and portal) */
  $$('[role="tablist"]').forEach(function(list){
    var tabs=$$('[role="tab"]',list);
    var select=function(tab,focus){
      tabs.forEach(function(t){
        var on=t===tab, panel=document.getElementById(t.getAttribute("aria-controls"));
        t.setAttribute("aria-selected",on?"true":"false"); t.tabIndex=on?0:-1;
        if(panel){ panel.hidden=!on; panel.classList.remove("show"); if(on){ void panel.offsetWidth; panel.classList.add("show","in"); grow(panel); } }
      });
      if(focus)tab.focus();
    };
    tabs.forEach(function(t,i){
      t.addEventListener("click",function(){select(t);});
      t.addEventListener("keydown",function(e){
        var horiz=list.getAttribute("aria-orientation")!=="vertical";
        var next=horiz?"ArrowRight":"ArrowDown", prev=horiz?"ArrowLeft":"ArrowUp";
        if(e.key===next){e.preventDefault();select(tabs[(i+1)%tabs.length],true);}
        if(e.key===prev){e.preventDefault();select(tabs[(i-1+tabs.length)%tabs.length],true);}
      });
    });
    $$("[data-goto-tab]").forEach(function(b){ b.addEventListener("click",function(){ var t=document.getElementById(b.getAttribute("data-goto-tab")); if(t&&tabs.indexOf(t)>-1){select(t);window.scrollTo({top:list.getBoundingClientRect().top+window.scrollY-110,behavior:reduce?"auto":"smooth"});} }); });
  });

  /* Steps fill */
  var stepsEl=$("#steps");
  if(stepsEl){
    var items=$$(".step",stepsEl);
    var fillSteps=function(){
      var r=stepsEl.getBoundingClientRect(), mark=window.innerHeight*0.6;
      var total=r.height-16, done=Math.max(0,Math.min(total,mark-r.top));
      stepsEl.style.setProperty("--fill", done+"px");
      items.forEach(function(li){ li.classList.toggle("on", li.getBoundingClientRect().top+20<mark); });
    };
    scrollHooks.push(fillSteps);
  }

  /* Registration form */
  var form=$("#regForm");
  if(form){
    var bar=$("#bar"), cur=1, steps=$$(".fstep",form).length-1;
    var lbls=$$(".prog-lbl span");
    var val=function(id){ var el=document.getElementById(id); return el?el.value.trim():""; };
    var validate=function(n){
      var ok=true;
      $$('.fstep[data-step="'+n+'"] [data-req]',form).forEach(function(inp){
        var f=inp.closest(".field"), bad=!inp.value.trim();
        if(inp.type==="tel"||inp.getAttribute("inputmode")==="tel"){ bad=bad||inp.value.replace(/\D/g,"").length<10; }
        f.classList.toggle("invalid",bad); if(bad&&ok){inp.focus();} if(bad)ok=false;
      });
      return ok;
    };
    var go=function(n){
      cur=n;
      $$(".fstep",form).forEach(function(s){ s.classList.toggle("on", +s.getAttribute("data-step")===n); });
      bar.style.width=Math.min(100,(n/steps)*100)+"%";
      lbls.forEach(function(l){ l.classList.toggle("cur", +l.getAttribute("data-s")===Math.min(n,steps)); });
      if(n===steps){
        var lahir=val("f-lahir"), files=$$(".upload.is-done",form).length;
        var rows=[["Calon murid",val("f-nama")],["Tanggal lahir",lahir?new Date(lahir).toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"}):"Belum diisi"],["Mendaftar ke",val("f-kelas")],["Orang tua",val("f-ortu")],["WhatsApp",val("f-wa")],["Berkas terunggah",files+" dari "+$$(".upload",form).length]];
        var sum=$("#summary"); sum.innerHTML="";
        rows.forEach(function(r){ var d=document.createElement("div"); var a=document.createElement("span"); a.textContent=r[0]; var b=document.createElement("b"); b.textContent=r[1]||"Belum diisi"; d.appendChild(a); d.appendChild(b); sum.appendChild(d); });
      }
      if(n>steps){ var no="TC-2027-"+String(Math.floor(1000+Math.random()*9000)); var el=$("#regNo"); if(el)el.textContent=no; }
    };
    $$("[data-next]",form).forEach(function(b){b.addEventListener("click",function(){ if(validate(cur)) go(cur+1);});});
    $$("[data-prev]",form).forEach(function(b){b.addEventListener("click",function(){go(cur-1);});});
    form.addEventListener("submit",function(e){e.preventDefault();go(steps+1);});
    var rs=$("[data-reset]",form); if(rs) rs.addEventListener("click",function(){form.reset();$$(".upload",form).forEach(function(u){u.classList.remove("is-done","loading");$(".st",u).textContent=u.getAttribute("data-hint");$(".ui i",u).className="fa-solid fa-cloud-arrow-up";});$$(".field",form).forEach(function(f){f.classList.remove("invalid");});go(1);});
    $$(".upload",form).forEach(function(u){
      var act=function(){
        if(u.classList.contains("is-done")||u.classList.contains("loading"))return;
        u.classList.add("loading"); var b=$(".bar i",u); b.style.width="0"; void b.offsetWidth; b.style.width="100%";
        $(".st",u).textContent="Mengunggah...";
        setTimeout(function(){ u.classList.remove("loading"); u.classList.add("is-done"); $(".ui i",u).className="fa-solid fa-check"; $(".st",u).textContent=u.getAttribute("data-file")+" berhasil diunggah (simulasi)"; }, reduce?50:1100);
      };
      u.addEventListener("click",act);
      u.addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){e.preventDefault();act();} });
    });
  }

  /* Fee switch */
  var pangkal=$("#pangkal");
  if(pangkal){
    var note=$("#pangkal-note");
    var modes={lunas:{amt:"Rp6.000.000",note:"Potongan Rp300.000 jika dibayar lunas saat daftar ulang."},cicil:{amt:"Rp2.100.000 <small>x 3 bulan</small>",note:"Total Rp6.300.000, dibayar Maret, April, dan Mei."}};
    $$(".switch button").forEach(function(b){
      b.addEventListener("click",function(){
        $$(".switch button").forEach(function(x){x.setAttribute("aria-pressed",x===b?"true":"false");});
        var m=modes[b.getAttribute("data-mode")];
        pangkal.style.opacity=0;
        setTimeout(function(){ pangkal.innerHTML=m.amt; note.textContent=m.note; pangkal.style.opacity=1; }, reduce?0:180);
      });
    });
  }

  /* Status checker */
  var sf=$("#statusForm");
  if(sf){
    sf.addEventListener("submit",function(e){
      e.preventDefault();
      var v=$("#statusNo").value.trim().toUpperCase(), out=$("#statusOut");
      out.classList.remove("show"); void out.offsetWidth;
      if(!v){ showToast("Masukkan nomor pendaftaran terlebih dahulu. Contoh: TC-2027-0142"); return; }
      $("#stNo").textContent=v;
      out.classList.add("show");
    });
  }

  /* News filter + search */
  var newsList=$("#newsList");
  if(newsList){
    var chips=$$(".chip[data-cat]"), q=$("#newsSearch"), empty=$("#newsEmpty"), cat="semua";
    var apply=function(){
      var term=(q.value||"").toLowerCase().trim(), shown=0;
      $$(".post",newsList).forEach(function(p){
        var okc=cat==="semua"||p.getAttribute("data-cat")===cat;
        var okq=!term||p.textContent.toLowerCase().indexOf(term)>-1;
        var show=okc&&okq; p.classList.toggle("hide",!show); if(show)shown++;
      });
      empty.classList.toggle("show",shown===0);
    };
    chips.forEach(function(c){ c.addEventListener("click",function(){ cat=c.getAttribute("data-cat"); chips.forEach(function(x){x.setAttribute("aria-pressed",x===c?"true":"false");}); apply(); }); });
    q.addEventListener("input",apply);
    $$(".pager button").forEach(function(b){ b.addEventListener("click",function(){ if(b.getAttribute("aria-current"))return; showToast("Di website asli, halaman berikutnya memuat berita yang lebih lama."); }); });
  }

  /* Gallery filter + lightbox */
  var gal=$("#gallery");
  if(gal){
    var gchips=$$(".chip[data-g]"), btns=$$("button",gal), lb=$("#lightbox"), lbImg=$("#lbImg"), lbCap=$("#lbCap"), idx=0;
    var visible=function(){ return btns.filter(function(b){return !b.classList.contains("hide");}); };
    gchips.forEach(function(c){ c.addEventListener("click",function(){ var g=c.getAttribute("data-g"); gchips.forEach(function(x){x.setAttribute("aria-pressed",x===c?"true":"false");}); btns.forEach(function(b){ b.classList.toggle("hide", g!=="semua"&&b.getAttribute("data-g")!==g); }); }); });
    var show=function(i){ var v=visible(); idx=(i+v.length)%v.length; var b=v[idx], img=$("img",b); lbImg.src=img.src; lbImg.alt=img.alt; lbCap.textContent=b.getAttribute("data-cap"); };
    var lastFocus=null;
    var open=function(b){ lastFocus=b; show(visible().indexOf(b)); lb.classList.add("open"); lb.setAttribute("aria-hidden","false"); document.body.style.overflow="hidden"; $(".lb-close",lb).focus(); };
    var close=function(){ lb.classList.remove("open"); lb.setAttribute("aria-hidden","true"); document.body.style.overflow=""; if(lastFocus)lastFocus.focus(); };
    btns.forEach(function(b){ b.addEventListener("click",function(){open(b);}); });
    $(".lb-close",lb).addEventListener("click",close);
    $(".lb-prev",lb).addEventListener("click",function(){show(idx-1);});
    $(".lb-next",lb).addEventListener("click",function(){show(idx+1);});
    lb.addEventListener("click",function(e){ if(e.target===lb)close(); });
    document.addEventListener("keydown",function(e){ if(!lb.classList.contains("open"))return; if(e.key==="Escape")close(); if(e.key==="ArrowLeft")show(idx-1); if(e.key==="ArrowRight")show(idx+1); });
  }

  /* Contact form */
  var cf=$("#contactForm");
  if(cf){
    cf.addEventListener("submit",function(e){
      e.preventDefault(); var ok=true;
      $$("[data-req]",cf).forEach(function(inp){ var f=inp.closest(".field"), bad=!inp.value.trim(); f.classList.toggle("invalid",bad); if(bad&&ok)inp.focus(); if(bad)ok=false; });
      if(!ok)return;
      cf.reset(); showToast("Pesan terkirim (simulasi). Di website asli, pesan masuk ke email dan WhatsApp admin sekolah.");
    });
  }

  /* Share buttons */
  $$("[data-share]").forEach(function(b){ b.addEventListener("click",function(){
    if(b.getAttribute("data-share")==="copy" && navigator.clipboard){ navigator.clipboard.writeText(location.href).then(function(){showToast("Tautan berita disalin.");},function(){showToast("Tautan tidak bisa disalin di peramban ini.");}); }
    else showToast("Di website asli, tombol ini membagikan berita ke "+b.getAttribute("aria-label").replace("Bagikan ke ","")+".");
  }); });

  /* clear field errors as soon as the user fixes them */
  ["input","change"].forEach(function(ev){ document.addEventListener(ev,function(e){ var f=e.target.closest&&e.target.closest(".field.invalid"); if(f&&e.target.value.trim()) f.classList.remove("invalid"); }); });

  onScroll();
})();

/* Open a program tab from the address, e.g. akademik.html#program-sains */
(function(){
  var h=location.hash;
  if(h.indexOf("#program-")===0){
    var t=document.getElementById("t-"+h.slice(9));
    if(t){ t.click(); setTimeout(function(){ var el=document.getElementById("program"); if(el) el.scrollIntoView(); },60); }
  }
})();
