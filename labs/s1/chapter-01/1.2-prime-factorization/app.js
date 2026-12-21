(()=>{const{T:a,lesson:G}=S1FoundationUI;const{factors:I}=SchoolNumbers;const{power:W}=MathRenderer;const u=document.createElement("section");u.className="foundation-model lab-panel lab-workspace factor-studio";G.append(u);const C=(e=36)=>({root:{value:e},active:0,width:Math.min(e,5),saved:null});const J=()=>({base:3,count:3});const U=e=>({init:e,current:e(),undo:[],redo:[]});const i=U(C);const E=U(J);let c=i;let j=false,N=false,m=false;let b=0,w=null,g=null;const y=e=>e.children?e.children.flatMap(y):[e];const O=e=>I(e).length===2;const V=e=>y(e).every(t=>O(t.value));const k=()=>y(i.current.root)[i.current.active].value;const z=(e,t)=>t>1&&t<e&&e%t===0;const v=(e,t,r="")=>`<button type="button" data-model="${e}" ${r}>${t}</button>`;const L=(e,t,r,n="")=>v(e,t,`aria-pressed="${r}" ${n}`);function A(e){c.undo.push(structuredClone(c.current));if(c.undo.length>100)c.undo.shift();c.redo.length=0;e(c.current);w=null;f()}function P(){j=N=m=false}function X(e,t){if(!e.length)return;t.push(c.current);const r=e.pop();if(c===i&&r.root.value!==c.current.root.value)P();c.current=r;if(!i.current.saved)m=false;f()}function K(e){const t=y(i.current.root)[e];if(!t)return;m=false;if(e===i.current.active)return f();i.current.active=e;i.current.width=Math.min(5,t.value);f()}function R(e,t=i.current.active){const r=y(i.current.root)[t];if(!r)return;const n=r.value;if(!z(n,e)){const s=n%e;w=s?[`還剩 ${s} 粒，試試改變每行的粒數。`,`${s} left over. Try another row width.`]:["有一個因數是 1，另一個仍是原數。兩個因數都要大於 1。","One factor is 1, so the other is unchanged. Both factors must exceed 1."];f();return}A(s=>{r.children=[{value:e},{value:n/e}];const d=y(s.root);const p=d.findIndex(o=>!O(o.value));s.active=p<0?t:p;s.width=Math.min(5,d[s.active].value)})}function _(e,t=false){let r=0,n=0;const s=[],d=[];function p(l,S){n=Math.max(n,S);const h={value:l.value,level:S};if(l.children){const[B,q]=l.children.map(H=>p(H,S+1));h.column=(B.column+q.column)/2;d.push([h,B],[h,q])}else{h.index=r++;h.column=h.index+.5}s.push(h);return h}p(e,0);const o=l=>l.column/r*100;const $=l=>27+l.level*72;const M=d.map(([l,S])=>`<line x1="${o(l)}%" y1="${$(l)}" x2="${o(S)}%" y2="${$(S)}"/>`).join("");const D=s.map(l=>{const S=`style="left:${o(l)}%;top:${$(l)}px"`;const h=`<span>${l.value}</span>`;const B=l.index!==void 0&&(j||m)&&O(l.value);const q=`${S} class="branch math${B?" is-prime":""}"`;if(t||l.index===void 0)return`<span ${q}>${h}</span>`;const H=a(`第 ${l.index+1} 個末端，${l.value}`,`Leaf ${l.index+1}, ${l.value}`);return L("leaf:"+l.index,h,i.current.active===l.index,`${q} data-receiver="leaf:${l.index}" aria-label="${H}"`)}).join("");return`<div class="tree-scroll"><div class="factor-tree" style="min-width:${r*51}px;height:${n*72+54}px">
      <svg aria-hidden="true" width="100%" height="100%">${M}</svg>${D}</div></div>`}function T(e){const t=new Map;for(const{value:r}of y(e)){if(O(r))t.set(r,(t.get(r)||0)+1)}return[...t].sort(([r],[n])=>r-n)}function Q(e){const t=y(e).filter(n=>!O(n.value));if(e.value===1)return a("1 沒有質因數。","1 has no prime factors.");if(t.length)return a("仍可再拆的末端","Leaves still to split")+"　"+t.map(n=>n.value).join(", ");const r=T(e).map(([n,s])=>s===1?n:W(n,s)).join(" × ");return`<span class="math">${e.value} = ${r}</span>`}function Y({saved:e,root:t}){const r=new Map(T(t));const n=T(e).map(([d,p])=>{const o=r.get(d)||0;return`<tr><th class="math">${d}</th><td>${p}</td><td>${o}</td></tr>`}).join("");const s=V(t)?a("每個質因數的個數都相同。","Each prime occurs equally often in both trees."):a("只計已拆出的質數。","Only prime leaves count so far.");return`<div class="pairing" data-prime-comparison><table><thead><tr>
      <th>${a("質因數","Prime")}</th><th>${a("已保留","Saved")}</th><th>${a("目前","Current")}</th>
      </tr></thead><tbody>${n}</tbody></table><p>${s}</p></div>`}function Z(e,t){const r=Math.ceil(e/t);return`--cols:${t};--rows:${r};--size:min(41px,calc((100cqw - 88px) / ${t}),${93/r}cqh)`}function ee(){const e=k(),t=i.current.width;const r=Math.floor(e/t),n=e%t;const s=e-n;const d=Array.from({length:e},(M,D)=>`<i class="bead${D>=s?" rem":""}"></i>`).join("");const p=n?`<strong>+ ${n}</strong>`:"";const o=a("每行粒數","Dots per row");const $=a(`${r} 整行，餘 ${n} 粒`,`${r} full row${r===1?"":"s"}, ${n} left over`);return`<div class="dot-board"><div class="bead-grid" style="${Z(e,t)}">
        ${d}
        <button type="button" role="slider" data-grip aria-label="${o}" aria-valuemin="1" aria-valuemax="${e}" aria-valuenow="${t}"
          aria-valuetext="${t} · ${$}" ${e===1?"disabled":""}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6m6-12 6 6-6 6"/></svg>
        </button>
      </div>
      </div>
      <div class="dot-evidence" aria-live="polite">
        <span class="math">${e} = ${t} × ${r} ${p}</span>
        <span class="row-readout">${$}</span>
      </div>`}function F(e,t,r,n,s){return`<label class="factor-number">${t}<input id="${e}" type="number" inputmode="numeric"
      data-parameter="${e}" value="${r}" min="${n}" max="${s}" step="1"></label>`}function te(e,t){if(!j)return"";const r=e===1?a("既非質數，亦非合成數","Neither prime nor composite"):t.length===2?a("質數","Prime"):a("合成數","Composite");const n=t.filter(s=>s>1&&s*s<=e).map(s=>v("split:"+s,s+" × "+e/s,`class="math pair" data-object="split:${s}"`)).join("");return`<div id="factors"><p>${a(e+" 的因數","Factors of "+e)}　${t.join(", ")} <br>
      ${a(`${t.length} 個正因數`,`${t.length} positive factor${t.length===1?"":"s"}`)} · <b>${r}</b></p>
      ${n?`<div class="factor-actions">${n}</div>`:""}</div>`}function re(){const e=i.current;const{root:t,width:r,saved:n}=e;const s=k();const d=y(t);const p=I(s);const o=z(s,r);const $=n?a("改用另一種拆法，哪些數會再次出現？","Which numbers reappear with a different split?"):a("每行放幾粒才沒有剩餘？每種排法都能分拆嗎？","Which rows fit exactly? Can every fit split the number?");const M=n&&m;const D=n?`<div class="saved-tree"><h3>${a("保留的分解樹","Saved tree")}</h3>
      ${_(n,true)}${M?Y(e):""}</div>`:"";return`<div class="factor-prompt"><h2>${$}</h2>
      ${F("number",a("原數","Start number"),t.value,1,100)}</div>
      <div class="factor-columns${M?" comparing":""}">
        ${M?D:`<div class="array-space">
          <div class="array-top"><span>${a("拖動把手重新排點","Drag the handle to regroup")}</span>
            <div class="factor-actions">
            ${v("narrow","−",`aria-label="${a("每行減一粒","One fewer per row")}" ${r<=1?"disabled":""}`)}
            ${F("width",a("每行","Per row"),r,1,s)}
            ${v("widen","+",`aria-label="${a("每行加一粒","One more per row")}" ${r>=s?"disabled":""}`)}
            </div>
          </div>
          ${ee()}
          <div class="factor-actions array-bottom">
            ${v("apply",o?a("拆成 ","Split into ")+`<span class="math">${r} × ${s/r}</span>`:a("嘗試分拆","Try this split"),`class="primary" ${o?'data-object="apply"':""}`)}
            ${v("array",a("下一個整齊排列","Next exact fit"))}
          </div>
          <div class="factor-notice" role="status">${w?a(...w):""}</div>
        </div>`}
        <div class="factor-side">
          <div class="factor-tree-head"><h3>${M?a("目前的分解樹","Current tree"):a("分解樹","Factor tree")}</h3>
          ${L("reveal",a("因數與分類","Factors and type"),j,'id="factor-reveal"')}</div>
          <div id="tree">${_(t)}</div>
          ${d.length>1?`<div class="leaf-product math">${t.value} = ${d.map(l=>l.value).join(" × ")}</div>`:""}
          <p class="factor-help">${d.length>1?a("點選末端，重新排列它的點。","Choose a leaf to rearrange its dots."):a("排成長方形後，把因數對拖到原數上。","Once the rows fit, drag a factor pair to the start number.")}</p>
          ${te(s,p)}
          <div class="factor-actions">
            ${L("result",a("質因數分解","Prime factorization"),N)}
            ${n?L("compare-trees",m?a("返回排點","Back to array"):a("配對質因數","Match primes"),m):V(t)&&t.children?v("pin-tree",a("保留並再拆","Save and restart")):""}
          </div>
          ${N?`<div id="result" class="factor-result">${Q(t)}</div>`:""}
        </div>
        ${M?"":D}
      </div>`}function ae(){const{base:e,count:t}=E.current;function r(n){const s=n?"×":"+";const d=Array.from({length:t},()=>`<b>${e}</b>`).join(` <span>${s}</span> `);const p=n?W(e,t):`${t} × ${e}`;const o=n?e**t:e*t;return`<div class="power-line">
        <span>${n?a("連乘","Product"):a("連加","Sum")}</span>
        <div class="power-terms math">${d}</div>
        ${b?`<div class="math power-form">= ${p}${b===2?" = "+o:""}</div>`:""}
      </div>`}return`<div class="factor-prompt"><h2>${a("多放一個相同的數，和與積會怎樣變？","What happens to the sum and product when we add one more copy?")}</h2>
        ${F("base",a("底數","Base"),e,2,9)}</div>
      <div class="power-board" id="power">
        <div class="factor-actions">
          ${v("less","−",`aria-label="${a("移走一個","Remove one")}" ${t===1?"disabled":""}`)}
          ${F("exponent",a("個數","Copies"),t,1,6)}
          ${v("more","+",`aria-label="${a("加多一個","Add one")}" ${t===6?"disabled":""}`)}
        </div>
        ${r(false)}${r(true)}
        ${b?`<p>${a(`底數是 ${e}，指數 ${t} 表示有 ${t} 個相同因數。`,`Base ${e}, index ${t}. The product has ${t} identical factors.`)}</p>`:""}
        <div class="factor-actions">${v("power-reveal",[a("揭示冪的寫法","Show powers"),a("揭示數值","Show values"),a("隱藏結果","Hide results")][b],'id="power-reveal" class="primary"')}
          ${b===1?v("conceal",a("收起","Hide")):""}</div>
      </div>`}function f(){const e=u.contains(document.activeElement)?document.activeElement:null;const t=e?.dataset.model?`[data-model="${e.dataset.model}"]`:e?.matches("[data-grip]")?"[data-grip]":e?.id?"#"+e.id:"";u.innerHTML=`<div class="factor-top">
      <div class="factor-actions">
        ${L("factors",a("排列與分拆","Arrays and trees"),c===i)}
        ${L("powers",a("連加與連乘","Sums and powers"),c===E)}
      </div>
      <div class="factor-actions">
        ${v("example",a("換例","New example"))}
        ${v("undo",a("復原","Undo"),c.undo.length?"":"disabled")}
        ${v("redo",a("重做","Redo"),c.redo.length?"":"disabled")}
        ${v("reset",a("重設","Reset"))}
      </div></div>
      ${c===i?re():ae()}
      ${c===E||m?`<div class="factor-notice" role="status">${w?a(...w):""}</div>`:""}`;if(t)u.querySelector(t)?.focus({preventScroll:true})}function x(e,t){if(e==="number"&&t!==i.current.root.value){P();A(r=>Object.assign(r,C(t)))}else if(e!=="number"){const r=e==="exponent"?"count":e;if(c.current[r]!==t)A(n=>{n[r]=t})}}u.addEventListener("change",e=>{const t=e.target.closest("[data-parameter]");if(!t)return;if(!t.value||!t.validity.valid){w=[`請輸入 ${t.min} 至 ${t.max} 的整數。`,`Enter an integer from ${t.min} to ${t.max}.`];f();return}x(t.dataset.parameter,t.valueAsNumber)});AlgebraDrag.connect(u,{target:(e,t)=>t==="leaf:"+i.current.active&&(e==="apply"||e.startsWith("split:")),drop:(e,t)=>{if(t!=="leaf:"+i.current.active)return;R(e==="apply"?i.current.width:Number(e.split(":")[1]))}});u.addEventListener("mousedown",e=>{if(e.target.closest("[data-model]")&&u.querySelector("[data-parameter]:focus"))e.preventDefault()});u.addEventListener("click",e=>{const t=e.target.closest("[data-model]")?.dataset.model;if(!t||g)return;const r=u.querySelector("[data-parameter]:focus");if(r){const o=r.value&&r.validity.valid;r.blur();if(!o||!u.querySelector(`[data-model="${t}"]:enabled`))return}const{root:n,width:s}=i.current;w=null;const[d,p]=t.split(":");switch(d){case"factors":c=i;break;case"powers":c=E;break;case"undo":return X(c.undo,c.redo);case"redo":return X(c.redo,c.undo);case"reset":c.current=c.init();c.undo=[];c.redo=[];if(c===i)P();else b=0;break;case"example":if(c===i){const o=[36,35,37,48,60,13,1,100];P();return A($=>Object.assign($,C(o[(o.indexOf(n.value)+1)%o.length])))}b=0;return A(o=>{o.base=o.base===9?2:o.base+1;o.count=o.count===6?1:o.count+1});case"narrow":return x("width",s-1);case"widen":return x("width",s+1);case"array":return x("width",I(k()).find(o=>o>s)||1);case"leaf":return K(Number(p));case"split":return R(Number(p));case"apply":return R(s);case"pin-tree":P();return A(o=>{const $=o.root;Object.assign(o,C($.value),{saved:$})});case"compare-trees":m=!m;break;case"reveal":j=!j;break;case"result":N=!N;break;case"less":return x("exponent",E.current.count-1);case"more":return x("exponent",E.current.count+1);case"power-reveal":b=(b+1)%3;break;case"conceal":b=0;break}f()});u.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("[data-parameter]")){e.preventDefault();e.target.blur()}if(!e.target.matches("[data-grip]"))return;const{width:t}=i.current;const r={ArrowLeft:t-1,ArrowRight:t+1,ArrowDown:t-1,ArrowUp:t+1,Home:1,End:k()}[e.key];if(r!==void 0){e.preventDefault();x("width",Math.min(k(),Math.max(1,r)))}});u.addEventListener("pointerdown",e=>{if(!e.target.closest("[data-grip]")||g||!e.isPrimary||e.button!==0)return;e.preventDefault();u.setPointerCapture(e.pointerId);g={id:e.pointerId,left:e.clientX,width:i.current.width}});u.addEventListener("pointermove",e=>{if(e.pointerId!==g?.id)return;const t=Math.max(1,Math.min(k(),g.width+Math.round((e.clientX-g.left)/18)));if(t===i.current.width)return;i.current.width=t;w=null;f()});function ne(e){if(e.pointerId!==g?.id)return;const t=i.current.width;i.current.width=g.width;g=null;if(e.type==="pointerup")x("width",t);f()}for(const e of["pointerup","pointercancel","lostpointercapture"])u.addEventListener(e,ne);document.addEventListener("foundation-language",f);f()})();
