(function (root) {
  const math=root.MathRenderer||(typeof require==="function"?require("./shared/math-renderer"):null);
  const degree = t => t.x + t.y;
  const signature = t => t.x + ',' + t.y;
  const valid = t => Number.isInteger(t.n) && Math.abs(t.n) <= 99 &&
    Number.isInteger(t.d) && t.d >= 1 && t.d <= 99 &&
    ['x','y'].every(k => Number.isInteger(t[k]) && t[k] >= 0 && t[k] <= 5);
  const term = (n, x = 0, y = 0, d = 1) => ({n, d, x, y});
  function polynomialDegree(terms) {
    const groups = new Map();
    for (const t of terms) {
      const [n,d] = groups.get(signature(t)) || [0,1];
      groups.set(signature(t), [n*t.d + t.n*d,d*t.d]);
    }
    const nonzero = terms.filter(t => groups.get(signature(t))[0] !== 0);
    return nonzero.length ? Math.max(...nonzero.map(degree)) : null;
  }
  const ordered = (terms, axis, dir) => terms.every((t,i) => !i || dir*(t[axis]-terms[i-1][axis]) >= 0);
  const value = (t, values) => t.n/t.d * (t.x ? values.x ** t.x : 1) * (t.y ? values.y ** t.y : 1);
  const evaluate = (terms, values) => terms.reduce((sum,t) => sum + value(t,values),0);
  function rationalValue(terms, values) {
    const [n,d] = terms.reduce(([sum,den],t) => {
      const numerator=t.n*(t.x?values.x**t.x:1)*(t.y?values.y**t.y:1);
      return [sum*t.d+numerator*den,den*t.d];
    },[0,1]);
    const gcd=(a,b)=>b?gcd(b,a%b):a;
    const divisor=gcd(Math.abs(n),d);
    return [n/divisor,d/divisor];
  }
  const {number,variable,power}=math;
  function display(t, signed=false, values) {
    const hasFactors = t.x || t.y;
    const sign = t.n < 0 ? '−' : signed ? '+' : '';
    const factors = ['x','y'].filter(k => t[k]).map(k => {
      const base = values ? '('+number(values[k])+')' : variable(k);
      return t[k] > 1 ? power(base,t[k]) : base;
    });
    if (!hasFactors || Math.abs(t.n) !== t.d) factors.unshift(number(Math.abs(t.n),t.d));
    return sign + factors.join(values ? ' × ' : '');
  }
  const expression = (terms, values, decorate=(html)=>html) => terms.map((t,i) => {
    const signed=display(t,i>0,values);
    return decorate(i?signed[0]+' '+signed.slice(1):signed,i);
  }).join(' ');
  // Accept only an explicit coefficient and distinct x/y factors with small positive integer powers.
  function parseTerm(input) {
    if(typeof input !== 'string' || input.length > 50) return null;
    const match = /^([+-]?)(?:(\d{1,2})(?:\/(\d{1,2}))?)?((?:[xy](?:\^[1-5])?){0,2})$/.exec(input.trim().replace(/−/g,'-'));
    if(!match || (!match[2] && !match[4])) return null;
    const t = term((match[1] === '-' ? -1 : 1)*Number(match[2] ?? 1),0,0,Number(match[3] ?? 1));
    for(const [_,axis,power] of match[4].matchAll(/([xy])(?:\^([1-5]))?/g)) {
      if(t[axis]) return null;
      t[axis] = Number(power ?? 1);
    }
    return valid(t) ? t : null;
  }
  root.Algebra = {term, valid, degree, signature, polynomialDegree, ordered, value, evaluate, rationalValue, number, display, expression, parseTerm};
})(globalThis);
