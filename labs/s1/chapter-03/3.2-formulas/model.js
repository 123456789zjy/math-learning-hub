(function(root){
  'use strict';
  const N=root.SchoolNumbers;
  const bounds={
    a:[-5,5,.5],b:[0,10],other:[-5,5],length:[1,12],width:[1,12],side:[1,12],
    base:[1,12],alt:[1,12],distance:[0,60],time:[1,12],mass:[1,80],height:[1,2,.1],
    price1:[1,20],price2:[1,20],count1:[0,10],count2:[0,10],budget:[0,400],F:[-100,200]
  };
  const initial=()=>({
    a:-2,b:5,other:-3,length:4,width:3,side:4,base:6,alt:4,distance:18,time:3,mass:36,height:1.5,
    price1:4,price2:7,count1:3,count2:2,budget:26,F:-25,
    placed:[],row:null,joined:false,reversed:false,swapped:false
  });
  function valid(name,x){
    const [low,high,step=1]=bounds[name];
    return Number.isFinite(x)&&x>=low&&x<=high&&Math.abs(Math.round(x/step)-x/step)<1e-8;
  }
  // Values on the rails use integer display units. The half and tenth steps are
  // parsed as rational numbers before multiplication, never rounded for a total.
  function calculate(mode,s) {
    const {frac:F,calc}=N;
    const val=k=>N.parse(String(s[k]));
    const times=(x,y)=>calc('×',x,y);
    const sum=(x,y)=>calc('+',x,y);
    const over=(x,y)=>calc('÷',x,y);
    const pair=(x,y)=>({parts:[x,y],total:sum(x,y)});
    if(mode==='poly'||mode==='dual'){
      const x=val('a'), c=val(mode==='dual'?'other':'b');
      const [q,l]=[times(F(2),times(x,x)),times(F(3),x)];
      return {parts:[q,l,c],total:sum(sum(q,l),c)};
    }
    if(mode==='prices'||mode==='ribbon')return pair(times(val('price1'),val('count1')),times(val('price2'),val('count2')));
    if(mode==='temperature')return {delta:s.F-32,total:over(times(F(5),F(s.F-32)),F(9))};
    const [u,v]=({
      square:[F(4),val('side')],triangle:[times(val('base'),val('alt')),F(2)],
      speed:[val('distance'),val('time')],index:[val('mass'),times(val('height'),val('height'))],
      grid:[val('length'),val('width')]
    })[mode];
    return {parts:[u,v],total:['square','grid'].includes(mode)?times(u,v):over(u,v)};
  }
  function cells(s){
    return Array.from({length:s.width*s.length},(_,i)=>[i%s.length,Math.floor(i/s.length)]);
  }
  function fractionHeight(f){return (200-f)/300;}
  const api={bounds,initial,valid,calculate,cells,fractionHeight};
  if(typeof module!=='undefined') module.exports=api;
  else root.SubstitutionModel=api;
})(globalThis);
