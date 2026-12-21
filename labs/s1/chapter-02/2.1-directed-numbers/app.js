(()=>{"use strict";const{lesson:H,T:s}=S1FoundationUI;const c=document.createElement("section");c.className="foundation-model lab-panel lab-workspace directed-studio";H.append(c);const O=()=>({floor:-2,reference:0,a:-4,b:-2,unit:1});let n=O(),d="lift",l=false,r=false,m=false;let $=[],w=[],f=null;const u=e=>(e>0?"+":"")+String(e).replace("-","−");const U=(e,t)=>Array.from({length:2*e+1},(a,i)=>t(i-e)).join("");const v=(e,t,a="")=>`<button type="button" data-model="${e}" ${a}>${t}</button>`;const D={lift:["升降機","Lift"],compare:["比較大小","Compare"],opposite:["相反數","Opposites"]};const I={floor:["升降機","Lift"],reference:["起算層","Reference"],a:["A","A"],b:["B","B"],opposite:["B","B"]};const x=e=>I[e][0]===I[e][1]?I[e][0]:s(...I[e]);const h=e=>e==="opposite"?-n.a:n[e];const A=e=>e==="floor"||e==="reference";const M=e=>A(e)?5:10;const L=e=>(e+10)*5+"%";const k=e=>{const t=M(e),a=h(e);const i=A(e)?u(a):s("相對零點的格數 "+u(a),"Steps from zero "+u(a));return`role="slider" tabindex="0" aria-label="${x(e)}" aria-orientation="${A(e)?"vertical":"horizontal"}"
      aria-valuemin="-${t}" aria-valuemax="${t}" aria-valuenow="${a}" aria-valuetext="${i}" data-line="${e}"`};function W(){const e=Object.keys(D);return`<div class="directed-bar">
      <div class="directed-modes">${e.map(t=>v("mode:"+t,s(...D[t]),`data-module="${t}" aria-pressed="${d===t}"`)).join("")}</div>
      <select class="directed-mobile" data-parameter="mode" aria-label="${s("活動","Activity")}">
      ${e.map(t=>`<option value="${t}" ${d===t?"selected":""}>${s(...D[t])}</option>`).join("")}</select>
      <div class="directed-actions">
        ${v("example",s("換例","New example"))}
        ${v("undo",s("復原","Undo"),$.length?"":"disabled")}
        ${v("redo",s("重做","Redo"),w.length?"":"disabled")}
        ${v("reset",s("重設","Reset"))}
      </div></div>`}function X(){const e=d==="lift";const t=e?s("數層數","Count floors"):s("量距離","Measure distance");const a=e?s("顯示讀數","Read position"):d==="compare"?s("比較數值","Compare values"):s("顯示相反數","Reflect point");return`<div class="directed-actions">
      ${v(l?"measure":"reveal",t,`aria-pressed="${l}"`)}
      ${v(l&&!r?"reveal":"reading",a,`aria-pressed="${r}"`)}
      ${l||r?v("conceal",s("收起","Hide")):""}
    </div>`}function Y(e){const t=e?1:n.unit;const a=U(10,i=>{const o=i===0||(e?i%5===0:i===t);return`<span class="axis-tick ${i===0?"zero":""} ${i%t===0?"whole":""}" style="left:${L(i)}"></span>
        ${o?`<span class="axis-value math ${i===0?"zero":""}" style="left:${L(i)}">${u(i/t)}</span>`:""}`});return`<div class="directed-axis ${e?"relative-axis":"point-axis"}">
      <div class="axis-rule"></div>${a}
      ${e?F():N("a")+(d==="compare"?N("b"):r?N("opposite"):"")}
    </div>`}function F(){if(!l&&!r)return"";const e=n.floor-n.reference;return`<div class="axis-measure" style="left:${L(Math.min(0,e))};width:${Math.abs(e)*5}%"></div>
      <div class="relative-mark" style="left:${L(e)}"><span class="math">${r?u(e):"?"}</span></div>`}function N(e){const t=h(e),a=e==="a";return`<div class="point-rail ${a?"point-upper":"point-lower"}" data-track="${e}">
      ${l?`<span class="axis-measure" style="left:${L(Math.min(0,t))};width:${Math.abs(t)*5}%"></span>`:""}
      <span ${k(e)} class="point-handle" style="left:${L(t)}">
        <i>${x(e)}</i>
      </span></div>`}function Z(){const{floor:e,reference:t}=n;const a=U(5,o=>`<div class="tower-level ${o===0?"ground":""}" style="top:${(5+o)*10}%">
      <span class="math">${o===0?"G · 0":u(-o)}</span>
      <div class="windows"></div>
    </div>`);const i=(l||r)&&e!==t;return`<div class="tower">
      <div class="tower-head">
        <span>${s("樓層","Floor")}</span><span>${x("floor")}</span><span>${x("reference")}</span>
      </div>
      <div class="building">
        ${a}
        <div class="lift-rail" data-track="floor">
          <div class="cable" style="height:${(5-e)*10}%"></div>
          <div class="lift-car" ${k("floor")} style="top:${(5-e)*10}%">
            <span><i></i><i></i></span>
          </div>
        </div>
        ${i?`<div class="tower-path ${e>t?"rise":"fall"}" style="top:${(5-Math.max(e,t))*10}%;height:${Math.abs(e-t)*10}%"></div>`:""}
        <div class="reference-rail" data-track="reference">
          <div class="reference-flag" ${k("reference")} style="top:${(5-t)*10}%"><span>0</span></div>
        </div>
      </div></div>`}function C(e){const t=h(e),a=A(e);const i=a?s("向下移一層","Down one floor"):s("向左移一格","Left one tick");const o=a?s("向上移一層","Up one floor"):s("向右移一格","Right one tick");const p=(R,S,j)=>v("move:"+e+":"+R,S,`aria-label="${x(e)} · ${j}" ${Math.abs(t+R)>M(e)?"disabled":""}`);return`<div class="nudge ${e}" data-for="${e}"><strong>${x(e)}</strong>
      ${p(-1,a?"↓":"←",i)}
      <span class="math">${a?u(t):r?u(t/n.unit):"?"}</span>
      ${p(1,a?"↑":"→",o)}</div>`}function G(){const e=n.floor-n.reference,t=Math.abs(e);const a=e===0?s("與起算層相同","At the reference level"):s("比起算層"+(e>0?"高":"低")+t+"層",t+" floor"+(t===1?"":"s")+(e>0?" above":" below")+" the reference");return`<div class="lift-layout">${Z()}
      <div class="lift-side">
        <div class="nudge-row">${C("floor")}${C("reference")}</div>
        <p class="lift-help">${s("拖動升降機或橙色起算標記，也可點選同一欄的樓層。","Drag the lift or orange marker, or tap a floor in its column.")}</p>
        <div class="relative-panel">
          <h3>${s("相對起算層的位置","Position from the reference")}</h3>
          ${Y(true)}
          <div class="direction-key"><span>${s("下方","Below")} −</span><span>+ ${s("上方","Above")}</span></div>
        </div>
        ${X()}
        <div class="directed-result" aria-live="polite">
          ${r?`<strong class="math" data-position>${u(e)}</strong>`:""}
          ${r||l?a:s("以橙色標記為 0。升降機在它上方、下方，還是同一層？","Take the orange marker as zero. Is the lift above, below or level with it?")}
          ${r&&!e?`<div>${s("0 非正非負，也是偶數。","Zero is neither positive nor negative. It is even.")}</div>`:""}
        </div>
      </div></div>`}function _(){const e=n.a/n.unit,t=h(d==="compare"?"b":"opposite")/n.unit;const a=s("0 的相反數仍是 0。","Zero is its own opposite.");const i=s("兩點重合，數值相同。","Both points have the same value.");const o=e===t?e===0?a:i:Math.abs(e)===Math.abs(t)?s("兩點分居零的兩側，距零相等，互為相反數。","The points are equally far from zero on opposite sides. They are opposites."):s("較右的點代表較大的數。","The point farther right represents the greater number.");const p=[0,e,t].sort((b,B)=>m?B-b:b-B);const R=p.map((b,B)=>(B===0?"":b===p[B-1]?" = ":m?" &gt; ":" &lt; ")+u(b)).join("");const S=e===t?" = ":e>t?" &gt; ":" &lt; ";const j=b=>!Number.isInteger(b)?s("非整數","not an integer"):b%2===0?s("偶數","even"):s("奇數","odd");return`<div class="point-evidence" aria-live="polite">
      ${l?`<div class="distance-readout">${s("到零的距離","Distance to zero")}
        <span class="math">A → ${Math.abs(e)}</span>
        ${d==="compare"||r?`<span class="math">B → ${Math.abs(t)}</span>`:""}</div>`:""}
      ${r?`<div class="directed-result"><strong class="math" data-comparison>${u(e)}${S}${u(t)}</strong>${o}</div>
        ${d==="compare"?`<div class="ordering">
          ${v("order",m?s("降序","Descending"):s("升序","Ascending"),'aria-pressed="'+m+'"')}
          <span class="math">${R}</span>
          <span class="parity">A · ${j(e)}　B · ${j(t)}</span></div>`:""}`:""}
    </div>`}function y(){return`<div class="point-controls">
      <div class="nudge-row">${C("a")}${d==="compare"?C("b"):""}</div>
      <div class="directed-actions"><span>${s("每單位","Per unit")}</span>
        ${[1,2].map(e=>v("unit:"+e,s(e+" 格",e+" interval"+(e>1?"s":"")),`aria-pressed="${n.unit===e}"`)).join("")}
      </div>
    </div>
    <div class="point-panel">${Y(false)}</div>
    <div class="point-controls">${X()}
      <span class="lift-help">${s("拖動字母，或點選同一行的新位置。","Drag a letter or tap its row at a new location.")}</span>
    </div>${_()}`}function g(e){const t=d==="lift"?s("升降機不動，只改起算層，讀數能由負變正嗎？","Can the reading change from negative to positive without moving the lift?"):d==="compare"?s("哪個數較大？哪個離零較遠？","Which value is greater? Which point is farther from zero?"):s("A 的相反數應放在哪裏？","Where does the opposite of A belong?");c.innerHTML=W()+`<h2>${t}</h2>`+(d==="lift"?G():y());if(e)c.querySelector(e)?.focus({preventScroll:true})}function E(e){$.push(e);if($.length>80)$.shift();w=[]}function P(e,t){t=Math.round(Math.max(-M(e),Math.min(M(e),t)));n=e==="opposite"?{...n,a:-t}:{...n,[e]:t}}function q(e,t){if(!Object.hasOwn(D,e)||d===e)return;z();d=e;l=r=m=false;$=[];w=[];g(t)}c.addEventListener("input",e=>{if(e.target.dataset.parameter==="mode")q(e.target.value,"[data-parameter=mode]")});c.addEventListener("click",e=>{if(f)return;const t=e.target.closest("[data-model]")?.dataset.model;if(!t)return;const[a,i,o]=t.split(":");let p='[data-model="'+t+'"]';switch(a){case"mode":return q(i,p);case"measure":l=!l;break;case"reading":r=!r;break;case"reveal":if(l)r=true;else l=true;break;case"conceal":l=r=false;break;case"move":E(n);P(i,h(i)+Number(o));break;case"order":m=!m;break;case"unit":if(n.unit!==Number(i)){E(n);n={...n,unit:Number(i)}}break;case"undo":if($.length){w.push(n);n=$.pop()}break;case"redo":if(w.length){$.push(n);n=w.pop()}break;case"reset":n=O();$=[];w=[];l=r=m=false;break;case"example":E(n);if(d==="lift")n={...n,floor:(n.floor+8)%11-5,reference:(n.reference+12)%11-5};else n={...n,a:(n.a+17)%21-10,b:(n.b+22)%21-10};l=r=false;break}if(a==="reveal")p=r?'[data-model="reading"]':'[data-model="measure"]';if(a==="conceal")p='[data-model="reveal"]';g(p)});document.addEventListener("keydown",e=>{if(f&&e.key==="Escape"){e.preventDefault();z()}},true);c.addEventListener("keydown",e=>{const t=e.target.dataset.line;if(!t||f)return;const a=h(t),i=M(t);const o={ArrowUp:a+1,ArrowRight:a+1,ArrowDown:a-1,ArrowLeft:a-1,Home:-i,End:i}[e.key];if(o===void 0)return;e.preventDefault();if(o===a||Math.abs(o)>i)return;E(n);P(t,o);g('[data-line="'+t+'"]')});function T(e){const{key:t,rect:a,offset:i}=f;const o=A(t)?5-(e.clientY-a.top-i)*10/a.height:(e.clientX-a.left-i)*20/a.width-10;const p=Math.max(-M(t),Math.min(M(t),Math.round(o)));if(p!==h(t)){P(t,p);g()}}c.addEventListener("pointerdown",e=>{const t=e.target.closest("[data-track]");if(!t||f||!e.isPrimary||e.button!==0)return;e.preventDefault();const a=t.dataset.track,i=t.getBoundingClientRect();const o=e.target.closest("[data-line]");const p=o?A(a)?e.clientY-i.top-(5-h(a))*i.height/10:e.clientX-i.left-(h(a)+10)*i.width/20:0;c.setPointerCapture(e.pointerId);f={key:a,id:e.pointerId,rect:i,offset:p,old:n};T(e)});c.addEventListener("pointermove",e=>{if(e.pointerId===f?.id)T(e)});function z(){if(!f)return;const{id:e,old:t}=f;f=null;if(c.hasPointerCapture(e))c.releasePointerCapture(e);n=t;g()}c.addEventListener("pointerup",e=>{if(e.pointerId!==f?.id)return;const{key:t,rect:a,old:i}=f,o=28;if(e.clientX<a.left-o||e.clientX>a.right+o||e.clientY<a.top-o||e.clientY>a.bottom+o)return z();T(e);f=null;if(n.a!==i.a||n.b!==i.b||n.floor!==i.floor||n.reference!==i.reference)E(i);g('[data-line="'+t+'"]')});for(const e of["pointercancel","lostpointercapture"])c.addEventListener(e,t=>{if((e!=="lostpointercapture"||t.target===c)&&t.pointerId===f?.id)z()});document.addEventListener("foundation-language",()=>{z();g()});g()})();
