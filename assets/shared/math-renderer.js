(function(root){
  const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const variable=name=>'<i>'+escape(name)+'</i>';
  const power=(base,exponent)=>base+'<sup>'+exponent+'</sup>';
  const fraction=(numerator,denominator)=>'<span class="frac"><span>'+numerator+'</span><span>'+denominator+'</span></span>';
  const number=(n,d=1)=>(n<0?'−':'')+(d===1?Math.abs(n):fraction(Math.abs(n),d));
  const equation=(html,primary=false)=>'<div class="stage math'+(primary?' primary-formula':'')+'">'+html+'</div>';
  const structure=markup=>'<math xmlns="http://www.w3.org/1998/Math/MathML">'+markup+'</math>';
  const radical=html=>structure('<msqrt><mrow>'+html+'</mrow></msqrt>');
  const value={escape,variable,power,fraction,number,equation,structure,radical};
  root.MathRenderer=value;
  if(typeof module!=='undefined'&&module.exports)module.exports=value;
})(globalThis);
