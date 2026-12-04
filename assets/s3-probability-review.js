(function(root){
  'use strict';
  const G=root.S1Planar,N=root.SchoolNumbers,eq=(raw,n,d=1)=>N.same(N.parse(raw),N.frac(n,d));
  const bi=(zh,en)=>[zh,en];
  const clean=v=>String(v).normalize('NFKC').trim().toUpperCase();
  function listMatches(raw,answers){
    const s=clean(raw).replace(/^\{(.*)\}$/,'$1').trim();
    if(!/^\d+(?:[,，、\s]+\d+)*$/.test(s))return false;
    const input=s.split(/[,，、\s]+/).map(Number);return input.length===answers.length&&answers.every(x=>input.includes(x));
  }
  function make(n,topic,prompt,fields,check,solution){
    return {source:'upper',info:{section:'11.'+n,topic},q:{prompt,fields,solution,grade:v=>Array.isArray(v)&&v.length===fields.length&&check(v)}};
  }
  function mock(rng=Math.random){
    const draw=(a,b)=>G.integer(rng,a,b),k=draw(1,6),extra=draw(2,7),factor=draw(2,4);
    const shape=draw(0,2),a=[k,extra],b=[k*factor,extra*factor+(shape===0?0:shape===1?1:-1)];
    if(draw(0,1))for(let i=0;i<2;i++)[a[i],b[i]]=[b[i],a[i]];
    const diff=a[0]*b[1]-b[0]*a[1],who=diff===0?'E':diff>0?'A':'B';
    const one=make(1,bi('比較混合比例','Compare mixtures'),bi('袋 A 有 '+a[0]+' 星及 '+a[1]+' 圓，B 有 '+b[0]+' 星及 '+b[1]+' 圓。兩袋各粒均等機會抽出。哪袋較容易抽中星（A/B/E，E 表示相同）？B 袋有多少粒能反駁「一定抽到星」？',
      'Pouch A has '+a[0]+' stars and '+a[1]+' circles. B has '+b[0]+' stars and '+b[1]+' circles. Each tile in its pouch is equally likely. Which pouch is likelier to yield a star (A/B/E, E = equal)? How many tiles in B disprove certainty?'),
      [bi('選擇 A、B 或 E','Choose A, B or E'),bi('B 中的反例數','Contrary tiles in B')],v=>clean(v[0])===who&&eq(v[1],b[1]),
      bi('先比較兩袋內星佔整袋的份量，得 '+who+'。B 中每個圓均是反例。','Compare the star shares of the two entire pouches to obtain '+who+'. Every circle in B is a counterexample to certainty.'));
    const lo=draw(-3,3),hi=lo+draw(9,16),ns=Array.from({length:hi-lo+1},(_,i)=>lo+i),primes=ns.filter(n=>n>1&&!Array.from({length:Math.max(0,Math.floor(Math.sqrt(n))-1)},(_,i)=>i+2).some(f=>n%f===0));
    const two=make(2,bi('有利結果與整數端點','Favourable integers and endpoints'),bi('從 '+lo+' 至 '+hi+' 等機會選出一個整數（包括兩端）。列出所有質數，並求抽到質數的概率。','Choose one integer uniformly from '+lo+' to '+hi+', including endpoints. List all prime outcomes and give the probability of a prime.'),
      [bi('質數，以逗號分隔','Primes, comma-separated'),bi('概率','Probability')],v=>listMatches(v[0],primes)&&eq(v[1],primes.length,ns.length),
      bi('質數為 '+primes.join('、')+'；分母為 '+ns.length+'。','Prime outcomes are '+primes.join(', ')+' among '+ns.length+' equiprobable integers.'));
    const n=draw(10,22),div=draw(3,6),ids=Array.from({length:n},(_,i)=>i+1),both=ids.filter(x=>x%2===0&&x%div===0),either=ids.filter(x=>x%2===0||x%div===0);
    const three=make(3,bi('聯集的重疊','Overlapping events'),bi('等機會抽出一張 1 至 '+n+' 的編號票。求同時是偶數及 '+div+' 的倍數的票數，再求是偶數或 '+div+' 的倍數（包括兩者）的概率。',
      'Choose a ticket uniformly from numbers 1 to '+n+'. Count those both even and divisible by '+div+', then find the probability of even or divisible by '+div+' (inclusive).'),
      [bi('重疊票數','Overlap count'),bi('聯集概率','Inclusive OR probability')],v=>eq(v[0],both.length)&&eq(v[1],either.length,n),
      bi('重疊票是 '+both.join('、')+'。聯集包含 '+either.length+' 張不同票，每張只計一次。','Overlapping tickets are '+both.join(', ')+'. The union contains '+either.length+' different tickets, counted once each.'));
    const blue=draw(3,9),yellow=draw(2,7),add=draw(1,5),total=blue+yellow;
    const four=make(3,bi('改變分母','Changing the denominator'),bi('袋中 '+blue+' 粒藍，其餘黃。等機會抽一粒為藍的概率是 '+blue+' ÷ '+total+'。再加 '+add+' 粒黃。求原有黃粒數及現在抽到黃的概率。',
      'A pouch has '+blue+' blue tiles and the rest yellow. A uniform draw is blue with probability '+blue+' ÷ '+total+'. Add '+add+' yellow tiles. Find the original yellow count and the new probability of yellow.'),
      [bi('原有黃粒數','Original yellow count'),bi('新的概率','New probability')],v=>eq(v[0],yellow)&&eq(v[1],yellow+add,total+add),bi('原有 '+yellow+' 粒黃。增加物件後，有利及總粒數均增加 '+add+'。','Originally there were '+yellow+' yellow tiles. Adding yellow increases both the numerator and total by '+add+'.'));
    const m=draw(2,5),choose=draw(0,1)?1:m-1,paths=2**m;
    const five=make(4,bi('恰好與至少','Exactly and at least'),bi('每個公平轉盤只分日、月兩個等大的區，各次獨立。轉 '+m+' 次，求恰有 '+choose+' 月的概率，及至少一次月的概率。',
      'An equal two-sector sun/moon wheel is spun independently '+m+' times. Find the probability of exactly '+choose+' moons and of at least one moon.'),
      [bi('恰好','Exactly'),bi('至少一次','At least once')],v=>eq(v[0],m,paths)&&eq(v[1],paths-1,paths),bi('可辨認次序的結果共 '+paths+' 個。恰好指定月數有 '+m+' 種；全為日只佔一種。','There are '+paths+' ordered paths. Exactly '+choose+' moons occurs on '+m+' paths, while only one path has no moon.'));
    const os=draw(1,4),es=draw(1,4),values=[...Array.from({length:os},(_,i)=>2*i+1),...Array.from({length:es},(_,i)=>2*i+2)].sort((x,y)=>x-y);
    const count=values.length,pairs=count*(count-1)/2,odd=os*es;
    const six=make(4,bi('同時抽兩粒','Choose two simultaneously'),bi('編號為 '+values.join('、')+' 的不同實物中，同時隨機抽兩個，每對均等機會。可有多少個不同的無序組合？兩數之和為單數的概率是多少？',
      'From distinct tiles numbered '+values.join(', ')+', draw two simultaneously, all distinct pairs equally likely. Give the number of unordered pairs and the probability of an odd sum.'),
      [bi('組合總數','Number of pairs'),bi('和為單數的概率','Probability of an odd sum')],v=>eq(v[0],pairs)&&eq(v[1],odd,pairs),
      bi('共有 '+pairs+' 對。單數和須一單一雙，即 '+os+' × '+es+' 對。','There are '+pairs+' possible pairs. An odd sum needs one odd and one even tile, giving '+os+' × '+es+' pairs.'));
    const prob=draw(0,10),trials=draw(3,24),fixed=prob===0||prob===10;
    const seven=make(5,bi('期望與實際','Expected versus realised'),bi('每次成功概率 '+prob*10+'%，獨立進行 '+trials+' 次。求預期成功次數，並說明單批的實際成功數是否必定等於該值（Y/N）。',
      'Each of '+trials+' independent trials succeeds with probability '+prob*10+'%. Give the expected successes and state whether one batch must produce exactly that number (Y/N).'),
      [bi('預期成功數','Expected successes'),['Y / N','Y / N']],v=>eq(v[0],prob*trials,10)&&clean(v[1])===(fixed?'Y':'N'),
      bi('預期為次數乘以成功概率。'+(fixed?'此例為必然或不可能事件，每批數目固定。':'每批數目仍有隨機變化。'),'Multiply the trial count by its probability. '+(fixed?'This boundary case has a fixed result.':'Individual batch counts can vary.')));
    const w=draw(2,4),high=draw(7,13),low=draw(1,5),loss=draw(1,3),den=2*w+4,sum=w*high+w*low-4*loss;
    const eight=make(5,bi('求公平入場費','Find a fair fee'),bi('等大扇區有 '+w+' 個各得 '+high+' 分、'+w+' 個各得 '+low+' 分、其餘 4 個各失 '+loss+' 分。每次收多少分入場才使預期淨收益為零？',
      'An equal-sector wheel has '+w+' sectors paying '+high+' points each, '+w+' paying '+low+', and 4 losing '+loss+' each. Find the fixed entry charge for zero expected net gain.'),
      [bi('固定收費（分）','Charge (points)')],v=>eq(v[0],sum,den),bi('收費應等於每次的預期總得分，將所有扇區分值總和 '+sum+' 除以 '+den+' 即得。','Set the charge equal to the expected gross: divide the sum of payoffs '+sum+' by '+den+' equal sectors.'));
    return [one,two,three,four,five,six,seven,eight];
  }
  root.S3ProbabilityMock=mock;if(typeof module!=='undefined'&&module.exports)module.exports=mock;
})(globalThis);
