(()=>{"use strict";const{lesson:J,T:r}=S1FoundationUI;const l=document.createElement("section");l.className="foundation-model lab-panel lab-workspace divisibility";J.append(l);const w={2:1,5:1,10:1,4:2,8:3};const V={6:[2,3],15:[5,3],18:[2,9],30:[10,3],45:[5,9]};const C=[["個","ones"],["十","tens"],["百","hundreds"],["千","thousands"],["萬","ten thousands"],["十萬","hundred thousands"]];const X=Array.from({length:10},(t,e)=>e);const j=(t,e)=>({digits:[...String(t)].map(Number),div:e,missing:-1,trial:null,cut:Math.max(1,String(t).length-2),saved:null});let s=j(3216,8);let $=false,p=false,d=null,b=null,y=null;const S=[],x=[];const m=(t,e,i="")=>`<button type="button" data-model="${t}" ${i}>${e}</button>`;const M=(t,e,i)=>`<option value="${t}" ${t===i?"selected":""}>${e}</option>`;const T=()=>s.digits.map((t,e)=>e===s.missing?s.trial:t);const L=()=>T().map(t=>t??"□").join("");const A=()=>s.missing===-1||s.trial!==null;function I(t){S.push(t);if(S.length>80)S.shift();x.length=0}function h(t,e=false){const i={...s,...t};if(e)$=p=false;if(JSON.stringify(i)!==JSON.stringify(s))I(s);s=i;d=b=null;E()}function P(t,e){if(!t.length)return;e.push(s);const i=t.pop();if(s.div!==i.div||s.missing!==i.missing)$=p=false;s=i;d=b=null;E()}function W(){if(s.missing!==-1)return r("這一格可以填哪些數字？怎樣知道沒有遺漏？","Which digits fit? How can you find them all?");if(w[s.div]){const t=s.digits.length-s.cut;return r(`只看末 ${t} 位，能確定整個數可否被 ${s.div} 整除嗎？`,`${t===1?"Is the last digit":"Are the last "+t+" digits"} enough to test divisibility by ${s.div}?`)}return r(`交換兩位，能否改變被 ${s.div} 整除的結果？`,`Can swapping two digits change divisibility by ${s.div}?`)}function G(){const t=s.digits.length;const e=Boolean(w[s.div]);const i=T().map((a,n)=>{const o=d==="slot:"+n;const c=e&&n>=s.cut?"tail":"";const g=r(C[t-1-n][0]+"位",C[t-1-n][1]);const f=g+" "+(a??r("空格","blank"));return m("slot:"+n,a??"□",`class="place-card math ${c} ${s.missing===n?"masked":""}"
         data-object="slot:${n}" data-receiver="slot:${n}" aria-label="${f}" aria-pressed="${o}"`)}).join("");return`<div class="place-board" data-count="${t}" style="--count:${t};--cut:${s.cut}">
      ${e&&t>2?`<input class="boundary" type="range" data-parameter="cut" min="1" max="${t-1}" value="${s.cut}"
         aria-label="${r("左右拖動，改變分隔位置","Drag to change the split")}">`:""}
      ${e?'<span class="cut-line" aria-hidden="true"></span>':""}
      <div class="places">${i}</div>
    </div>`}function z(){if(!w[s.div])return"";const t=L(),e=t.length-s.cut;return`<div class="split-expression math"><span>${t.slice(0,s.cut)} × ${10**e}</span>
      <span>+</span><span>${t.slice(s.cut)}</span></div>`}function F(t,e,i){return`<span class="dot-group ${i}" aria-hidden="true">${Array.from({length:t},(a,n)=>`<i class="${n<e?"occupied":""}"></i>`).join("")}</span>`}function N(t,e){return`${t} = ${Math.floor(t/e)} × ${e}${t%e?" + "+t%e:""}`}function K(t){const{cut:e,div:i}=s;const a=t.length-e,n=10**a,o=n%i;const c=Number(t.slice(0,e))*n;const g=t.slice(e);const f=o?r(`每 ${n} 個餘 ${o} 個。前段換了，餘數可能改變。`,`Each ${n} leaves ${o}. A new prefix can change the remainder.`):r(`每 ${n} 個都能分盡，前段取多少份都可以只看末 ${a} 位。`,`Each ${n} divides evenly. For any prefix, test the final ${a===1?"digit":a+" digits"} alone.`);return`<div class="group-evidence">
      <div class="group-count math" aria-label="${N(n,i)}">
        ${n} = ${Math.floor(n/i)} × ${F(i,i,"full")}
        ${o?"+ "+F(i,o,"part"):""}
      </div>
      <div class="evidence-row">
        <span>${r("每一份","Each block")} <b class="math">${N(n,i)}</b></span>
        <span>${r("整個前段","Whole prefix")} <b class="math">${N(c,i)}</b></span>
        <span>${r("末段","Last digits")} <b class="math">${N(g,i)}</b></span>
      </div>
      <p>${f}</p>
    </div>`}function Q(t){const e=V[s.div];const i=e?e[1]:s.div;const a=[...t].reduce((v,u)=>v+Number(u),0);const n=Number(t)-a;const o=`<span class="math">${[...t].join(" + ")} = ${a}</span>`;if(!e){const v=[...t].slice(0,-1).map((u,tt)=>`${u} × ${10**(t.length-tt-1)-1}`);return`<div class="sum-evidence">${r("數位和","Digit sum")} ${o}
        <div class="math">${v.join(" + ")} = ${n}</div>
        <div class="math">${t} = ${n} + ${a} = ${n/i} × ${i} + ${a}</div>
        <p>${r(`每個位值減去 1 都是 ${i} 的倍數，換位後數位和不變。`,`Each place value minus 1 is a multiple of ${i}. Swapping digits preserves the sum.`)}</p>
      </div>`}const c=Number(t.at(-1)),g=e[0];const f=(v,u)=>v%u===0?r(`可被 ${u} 整除`,`Divisible by ${u}`):r(`除以 ${u} 餘 ${v%u}`,`Remainder ${v%u} on division by ${u}`);return`<div class="evidence-row paired">
      <span>${r("個位","Ones digit")} <b class="math">${c}</b><strong>${f(c,g)}</strong></span>
      <span>${r("數位和","Digit sum")} ${o}<strong>${f(a,i)}</strong></span>
    </div><p>${r(`要被 ${s.div} 整除，這兩項檢查必須同時通過。`,`For divisibility by ${s.div}, both tests must pass.`)}</p>`}function O(){const t=L();const{div:e,missing:i}=s;let a="";if($&&A())a+=w[e]?K(t):Q(t);if(p&&A()){const n=Number(t);a+=`<div class="decision"><span class="math">${N(n,e)}</span>
        <strong>${n%e?r(`餘 ${n%e}，不可整除`,`Remainder ${n%e}, not divisible`):r("餘 0，可整除","Remainder 0, divisible")}</strong></div>`}if(p&&i!==-1){const n=SchoolNumbers.missing(s.digits,i,[e]);a+=`<div class="decision">${r("所有可填數字","All possible digits")}
        <strong class="math">${n.join(", ")||r("無解","None")}</strong></div>`}if($&&!A())a+=`<p>${r("把一張數字卡放入空格，觀察這次試填的結果。","Fill the blank to inspect this trial.")}</p>`;return a}function H(){const{div:t,digits:e}=s;if(!w[t]){const n=e.slice();[n[n.length-2],n[n.length-1]]=[n.at(-1),n.at(-2)];if(n.join("")!==e.join("")&&n[0])return n}const i=e.slice();const a=s.cut-1;i[a]=i[a]<=1?i[a]+1:i[a]-1;return i}function Y(){const{div:t,missing:e,digits:i}=s;const a=H();const n=e!==-1;const o=(g,f,v)=>`<label>${f}<select data-parameter="${g}">${v}</select></label>`;const c=[2,3,4,5,6,8,9,10,15,18,30,45];return`<aside class="digit-tools">
      <div class="setup">
        <label>${r("被除數","Number")}<input class="math" type="text" inputmode="numeric" data-parameter="number" autocomplete="off"
          value="${L()}" ${n?"disabled":""}></label>
        ${o("div",r("除數","Divisor"),c.map(g=>M(g,g,t)).join(""))}
      </div>
      ${o("missing",r("遮住一位","Cover a digit"),M(-1,r("全部顯示","Show all"),e)+i.map((g,f)=>{const[v,u]=C[i.length-1-f];return M(f,r(v+"位",u),e)}).join(""))}
      ${n?m("clear-trial",r("收回試填","Clear trial"),s.trial===null?"disabled":""):m("compare",r("對照","Compare")+' <span class="math">'+a.join("")+"</span>")}
      <div class="reveals">
        ${m("reveal",$?r("收起推理","Hide reasoning"):w[t]?r("展示分組","Show groups"):r("展示判別方法","Show the test"),`aria-pressed="${$}"`)}
        ${m("verdict",p?r("隱藏判定","Hide result"):r("揭示判定","Reveal result"),`aria-pressed="${p}"`)}
      </div>
    </aside>`}function Z(){if(s.missing!==-1||!s.saved)return"";const t=s.saved.join("");return`<div class="comparison">
      ${r("原數","Previous")} <span class="math">${t}</span>
      ${p?'<span class="math">'+N(Number(t),s.div)+"</span>":""}
      ${m("unpin",r("移除對照","Dismiss"))}
    </div>`}function E(){const t=document.activeElement;const e=t?.dataset.parameter,i=t?.dataset.model;const a=X.map(n=>m("digit:"+n,n,`class="math" data-object="digit:${n}" aria-pressed="${d==="digit:"+n}"`)).join("");l.innerHTML=`<div class="digit-lab">
      <div class="number-stage">
        <h2>${W()}</h2>
        <div class="equation-board">
          ${G()} <span class="division-sign math">÷ ${s.div}</span>
        </div>
        ${z()}
      </div>
      ${Y()}
      <div class="number-tray">
        <div class="digit-bank">${a}</div>
        <p role="status" class="${b?"wrong":""}">${b?r(...b):r("拖卡替換數字，或把兩張大卡互換。","Drag a digit onto a card or swap two large cards.")}</p>
      </div>
      <div class="evidence-stage">
        <div class="proof" aria-live="polite">${O()}</div>
        ${Z()}
      </div>
    </div>
    <div class="history">
      ${m("example",r("換例","New example"))}
      ${m("undo",r("復原","Undo"),S.length?"":"disabled")}
      ${m("redo",r("重做","Redo"),x.length?"":"disabled")}
      ${m("reset",r("重設","Reset"))}
      ${$||p?m("conceal",r("全部收起","Hide all")):""}
    </div>`;if(e)l.querySelector(`[data-parameter="${e}"]`)?.focus({preventScroll:true});if(i)l.querySelector(`[data-model="${i}"]`)?.focus({preventScroll:true})}function q(t,e){b=[t,e];d=null;E()}function D(t,e){const i=Number(e.split(":")[1]);const[a,n]=t.split(":");const o=Number(n);const c=s.digits.slice();if(a==="slot"){if(i===o)return;if(i===s.missing||o===s.missing)return q("請從下方拖數字到空格試填。","Use a digit from the tray to fill the blank.");[c[i],c[o]]=[c[o],c[i]]}else{if(o===0&&i===0)return q("首位不可填 0。","The first digit cannot be zero.");if(i===s.missing)return h({trial:o});c[i]=o}if(c[0]===0)return q("首位不可填 0。","The first digit cannot be zero.");h({digits:c})}AlgebraDrag.connect(l,{target:(t,e)=>t!==e&&e.startsWith("slot:"),drop:D});const U=t=>/^[1-9]\d{1,5}$/.test(t);l.addEventListener("mousedown",t=>{if(t.target.closest("[data-model]")&&l.querySelector("[data-parameter=number]:focus"))t.preventDefault()});l.addEventListener("click",t=>{const e=t.target.closest("button")?.dataset.model;if(!e)return;const i=l.querySelector("[data-parameter=number]:focus");if(i){const n=U(i.value);i.blur();if(!n||!l.querySelector(`[data-model="${e}"]:enabled`))return}const[a]=e.split(":");b=null;if(a==="undo")return P(S,x);if(a==="redo")return P(x,S);if(a==="reset"){S.length=x.length=0;s=j(3216,8);$=p=false}if(a==="example"){const n=Math.floor(1e3+Math.random()*9e3);return h(j(n===Number(L())?n+(n===9999?-1:1):n,s.div),true)}if(a==="compare")return h({digits:H(),saved:s.digits});if(a==="unpin")return h({saved:null});if(a==="clear-trial")return h({trial:null});if(a==="slot"||a==="digit"){if(d&&d!==e){if(a==="slot")return D(d,e);if(d.startsWith("slot:"))return D(e,d)}d=d===e?null:e}else d=null;if(a==="reveal")$=!$;if(a==="verdict")p=!p;if(a==="conceal")$=p=false;E()});function _(t){if(y===null)y=s;s={...s,cut:Number(t.value)};const e=l.querySelector(".place-board");e.style.setProperty("--cut",s.cut);e.querySelectorAll(".place-card").forEach((a,n)=>a.classList.toggle("tail",n>=s.cut));l.querySelector("h2").textContent=W();l.querySelector(".split-expression").outerHTML=z();l.querySelector(".proof").innerHTML=O();const i=l.querySelector("[data-model=compare] .math");if(i)i.textContent=H().join("")}l.addEventListener("input",t=>{if(t.target.dataset.parameter==="cut")_(t.target)});let k=null;function B(t){const e=l.querySelector(".boundary");const i=e.parentElement.getBoundingClientRect();e.value=Math.round((t.clientX-i.left)*s.digits.length/i.width);_(e)}function R(t){if(t)s=y??s;else if(y&&y.cut!==s.cut)I(y);y=null;k=null;E()}l.addEventListener("pointerdown",t=>{if(!t.isPrimary||t.button!==0||!t.target.matches(".boundary,.places"))return;const e=l.querySelector(".boundary");if(!e)return;t.preventDefault();k=t.pointerId;e.focus({preventScroll:true});e.setPointerCapture(k);B(t)});l.addEventListener("pointermove",t=>{if(k===t.pointerId)B(t)});l.addEventListener("pointerup",t=>{if(k===t.pointerId)R(false)});l.addEventListener("pointercancel",t=>{if(k===t.pointerId)R(true)});l.addEventListener("change",t=>{const e=t.target.dataset.parameter,i=t.target.value;if(e==="cut")R(false);if(e==="div")h({div:Number(i),saved:null},true);if(e==="missing")h({missing:Number(i),trial:null,saved:null},true);if(e==="number"){if(!U(i))return q("請輸入 2 至 6 位整數，首位不可為 0。","Enter 2–6 digits without a leading zero.");h(j(i,s.div),true)}});l.addEventListener("keydown",t=>{if(t.target.dataset.parameter==="number"&&t.key==="Enter")t.target.blur();const e=t.target.dataset.model;if(e?.startsWith("slot:")&&/^\d$/.test(t.key))D("digit:"+t.key,e)});document.addEventListener("foundation-language",E);E()})();
