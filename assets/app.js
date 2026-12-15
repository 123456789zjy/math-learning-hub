(() => {
  const $ = selector => document.querySelector(selector);
  const level = document.body.dataset.level || 's1';
  const form = CURRICULUM[level];
  const url = path => new URL(path, curriculumBase).href;
  const pathKey = href => new URL(href).pathname.replace(/index\.html$/, '');
  const currentLang = () => {
    try {
      const value = localStorage.getItem('mathLabLanguage');
      return value === 'en' ? 'en' : ['bi','both'].includes(value) ? 'bi' : 'zh';
    } catch { return 'zh'; }
  };
  const lang = currentLang();
  const label = (zh,en) => lang === 'en' ? en : zh;
  const name = (zh,en) => label(zh,en) + (lang === 'bi' ? '<small>'+en+'</small>' : '');
  const icons = {
    search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
    clock:'<path d="M3 5v5h5M3.4 10A9 9 0 1 1 5 18M12 7v5l3 2"/>',
    next:'<path d="m9 6 6 6-6 6"/>',
    book:'<path d="M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1zM12 6v14"/>',
    arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>'
  };
  const icon = type => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+icons[type]+'</svg>';
  const drawing = [
    '<circle cx="36" cy="36" r="26"/><path d="M10 36h52M36 10v52" stroke-dasharray="3 4"/><path fill="var(--tint)" d="M36 36V10a26 26 0 0 1 26 26z"/><circle class="pin" cx="36" cy="36" r="3.4"/>',
    '<path d="M4 59 43 9l23 50z"/><path fill="var(--tint)" d="M43 9 19.6 39h37.2z"/><path d="M43 9v50" stroke-dasharray="3 4"/><circle class="pin" cx="43" cy="9" r="3.4"/>',
    '<path d="M10 52V21L36 8l26 13v31L36 65zM10 21l26 13 26-13M36 34v31"/><path fill="var(--tint)" d="M10 21L36 8l26 13-26 13z"/><path d="M10 52l26-13 26 13M36 39V8" stroke-dasharray="3 4"/><circle class="pin" cx="36" cy="34" r="3.4"/>',
    '<path d="M4 38h64M36 5v62" stroke-width="1.3"/><path d="M8 8Q36 110 64 8"/><circle class="pin" cx="36" cy="59" r="3.4"/>',
    '<circle cx="32" cy="38" r="25"/><path fill="var(--tint)" d="M12 53l20-40 20 40z"/><path d="M7 38h25l20 15"/><path d="M32 13v40" stroke-dasharray="3 4"/><circle class="pin" cx="32" cy="38" r="3.4"/>',
    '<path d="M3 36h66M36 6v60" stroke-width="1.3"/><path d="M3 36C14 -1 25 -1 36 36S58 73 69 36"/><circle class="pin" cx="19.5" cy="8.25" r="3.4"/><circle class="pin" cx="52.5" cy="63.75" r="3.4"/>'
  ];
  const art = i => '<svg class="figure" aria-hidden="true" viewBox="0 0 72 72">'+drawing[i]+'</svg>';
  const chapters = Object.entries(CURRICULUM).flatMap(([key,f])=>f.chapters.map((ch,i)=>{
    const n = ch.number ?? i+1;
    const rows = ch[2].map((zh,j)=>{
      const href=url(ch[3][j]);
      const code=new URL(href).pathname.match(/\/(\d+\.\d+)-/)?.[1] || n+'.'+(j+1);
      return {code, zh, en:sectionTitles[key+'-'+n][j], href};
    });
    if(ch[4]) rows.push({code:'',zh:'全章複習',en:'Chapter review',href:url(ch[4])});
    return {key, grade:f.label, n, en:ch[0], zh:ch[1], rows};
  }));
  const list = chapters.filter(c=>c.key===level);
  function row(item) {
    return '<a class="section-live'+(!item.code?' review':'')+'" href="'+item.href+'"><span class="code">'+
      (item.code||icon('book'))+'</span><span>'+name(item.zh,item.en)+'</span>'+icon('arrow')+'</a>';
  }
  function chapter(c) {
    return '<article class="chapter-card quick-chapter" id="unit-'+c.n+'" hidden>'+
      '<div class="chapter-heading"><h2><span>'+label('第 '+c.n+' 章','Chapter '+c.n)+'</span>'+label(c.zh,c.en)+'</h2>'+
      '<p>'+label(c.en,c.zh)+'</p></div><div class="knowledge-points">'+c.rows.map(row).join('')+'</div></article>';
  }
  const heading = label('課堂目錄','Lesson library');
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
  document.title = form.label+' '+heading+' · Math Learning Hub';
  $('#site-shell').innerHTML =
    '<header><div class="wrap mast"><a class="brand" aria-label="Math Learning Hub" href="'+url('index.html')+'">Math Learning Hub</a>'+
    '<details id="recent"><summary>'+icon('clock')+label('最近開啟','Recent')+'</summary><div class="history"></div></details>'+
    '<nav class="languages" aria-label="Language">'+['繁中','English','中英'].map((t,i)=>{
      const code=['zh','en','bi'][i];
      return '<button data-lang="'+code+'" aria-pressed="'+(lang===code)+'">'+t+'</button>';
    }).join('')+'</nav></div></header>'+
    '<main class="wrap"><div class="toolbar"><div class="library-title"><h1>'+heading+'</h1>'+
    (['s1','s2','s3'].includes(level)?'<a href="'+url('review/?form='+form.label)+'">'+icon('book')+label('考前溫習','Exam practice')+'</a>':'')+'</div>'+
    '<div role="search">'+icon('search')+'<input type="search" id="'+(document.body.dataset.level?'chapter':'global')+'-search" autocomplete="off" aria-label="'+
    label('搜尋所有年級','Search all grades')+'" placeholder="'+label('搜尋所有年級，例如 11.2、平行線','Search all grades, e.g. 11.2, angles')+'">'+
    '<button id="clear" hidden aria-label="'+label('清除搜尋','Clear search')+'">'+icon('close')+'</button></div></div>'+
    '<nav class="grades" aria-label="'+label('年級','Grade')+'">'+Object.entries(CURRICULUM).map(([key,f],i)=>
    '<a href="'+url('forms/'+key+'.html')+'"'+(key===level?' aria-current="page"':'')+'><b>'+f.label+'</b><span>'+
    label(f.name.slice(0,2),'Form '+(i+1))+'</span>'+art(i)+'</a>').join('')+'</nav>'+
    '<div class="directory" id="panel-'+level+'"><nav class="chapters" aria-label="'+label('章節','Chapter')+'">'+
    list.map(c=>'<a href="#ch-'+c.n+'"><span>'+String(c.n).padStart(2,'0')+'</span>'+label(c.zh,c.en)+icon('next')+'</a>').join('')+
    '</nav><select aria-label="'+label('選擇章節','Select chapter')+'">'+list.map(c=>'<option value="'+c.n+'">'+
    label('第 '+c.n+' 章','Chapter '+c.n)+' · '+label(c.zh,c.en)+'</option>').join('')+'</select>'+
    '<div class="chapter-list">'+list.map(chapter).join('')+'</div></div>'+
    '<div id="results" hidden><p role="status"></p><div></div></div></main>';
  function select() {
    const current = list.find(c=>'#ch-'+c.n===location.hash) || list[0];
    document.querySelectorAll('.chapters a').forEach((link,i)=>{
      if(list[i]===current) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
      $('#unit-'+list[i].n).hidden=list[i]!==current;
    });
    $('.directory select').value=current.n;
  }
  select();
  window.addEventListener('hashchange',select);
  $('.directory select').onchange=e=>{location.hash='ch-'+e.target.value;};
  const search=$('input[type=search]');
  const normalize=str=>str.normalize('NFKC').toLowerCase().trim().replace(/(s\d)(?=\d+\.)/g,'$1 ');
  const urlQuery=new URL(location.href);
  function find() {
    const q=normalize(search.value);
    $('#clear').hidden=!q;
    $('.directory').hidden=!!q;
    $('#results').hidden=!q;
    if(!q)return;
    const tokens=q.split(/\s+/);
    let count=0;
    $('#results div').innerHTML=chapters.map(c=>{
      const rows=c.rows.filter(r=>{
        const text=normalize([c.grade,CURRICULUM[c.key].name,c.en,c.zh,r.en,r.zh].join(' '));
        return tokens.every(t=>/^\d+\.\d+$/.test(t)?r.code===t:/^\d+$/.test(t)?c.n===Number(t):text.includes(t));
      });
      count+=rows.length;
      return rows.length?'<section><h2>'+c.grade+' · '+c.n+' '+label(c.zh,c.en)+'</h2>'+rows.map(row).join('')+'</section>':'';
    }).join('');
    $('#results p').textContent=count?label('找到 '+count+' 個結果',count+' results'):label('找不到相符的課題。試試節號或英文名稱。','No match. Try a section number or topic.');
  }
  search.oninput=()=>{
    if(search.value)urlQuery.searchParams.set('q',search.value);else urlQuery.searchParams.delete('q');
    urlQuery.hash=location.hash;
    history.replaceState(null,'',urlQuery);
    find();
  };
  search.value=urlQuery.searchParams.get('q')||'';
  find();
  $('#clear').onclick=()=>{search.value='';search.oninput();search.focus();};
  search.onkeydown=e=>{if(e.key==='Enter' && search.value.trim()) $('#results a')?.click();};
  document.querySelectorAll('[data-lang]').forEach(button=>button.onclick=()=>{
    try{localStorage.setItem('mathLabLanguage',button.dataset.lang);}catch{return;}
    location.reload();
  });
  const recent=$('#recent');
  function historyMenu(){
    let keys=[];
    try{const value=JSON.parse(localStorage.getItem('hub.recent'));if(Array.isArray(value))keys=value.slice(0,6);}catch{}
    const links=chapters.flatMap(c=>c.rows.map(r=>({...r,grade:c.grade,n:c.n})));
    $('.history').innerHTML=keys.map(key=>{
      const r=links.find(l=>pathKey(l.href)===key);
      return r?'<a href="'+r.href+'"><b>'+r.grade+' '+(r.code||r.n)+'</b>'+label(r.zh,r.en)+'</a>':'';
    }).join('')||'<p>'+label('開啟課題後，可在這裡再次進入。','Your recent lessons will appear here.')+'</p>';
  }
  recent.ontoggle=historyMenu;
  document.addEventListener('click',e=>{if(!recent.contains(e.target))recent.open=false;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&recent.open){recent.open=false;$('summary').focus();}});
})();
