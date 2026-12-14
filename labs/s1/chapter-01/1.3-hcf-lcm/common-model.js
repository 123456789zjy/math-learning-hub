((root, N) => {
  const primes = Array.from({length: 99}, (_,i) => i + 2)
    .filter(p => N.primes(p).length === 1);
  const product = ns => ns.reduce((a,b) => a * b, 1);
  const passes = (row, p, hcf) =>
    row.filter(n => n % p === 0).length >= (hcf ? row.length : 2);

  function trial(row, p, hcf) {
    return {
      p, row, valid: primes.includes(p) && passes(row, p, hcf),
      remainders: row.map(n => n % p),
      next: row.map(n => n % p ? n : n / p)
    };
  }

  function division(ns, path, hcf) {
    let row = ns;
    const steps = path.map(p => {
      const step = trial(row, p, hcf);
      if (!step.valid) throw Error('Invalid short division');
      row = step.next;
      return step;
    });
    const next = primes.find(p => passes(row, p, hcf));
    const left = product(path);
    return {steps, row, next, left, result: next ? null : hcf ? left : left * product(row)};
  }

  function witnesses(ns, c, hcf) {
    return ns.map(n => {
      const [a,b] = hcf ? [n,c] : [c,n];
      return {n,a,b,q: Math.floor(a / b),r: a % b};
    });
  }

  function inventory(ns, c, hcf) {
    const rows = [...ns,c].map(N.primes);
    return Array.from(new Set(rows.flat())).sort((a,b) => a-b).map(p => {
      const copies = rows.map(row => row.filter(x => x === p).length);
      const current = copies.pop();
      return {p, copies, current, needed: hcf ? Math.min(...copies) : Math.max(...copies)};
    });
  }

  function timeline(ns) {
    const first = N.lcm(ns);
    const step = 10 ** Math.max(0, Math.floor(Math.log10(first)) - 1);
    const end = Math.ceil(first * 1.4 / (5 * step)) * (5 * step);
    return {first, end, sampled: end / Math.min(...ns) > 80};
  }

  const M = {trial, division, witnesses, inventory, timeline, primes};
  if (typeof module !== 'undefined') module.exports = M;
  else root.CommonModel = M;
})(globalThis, globalThis.SchoolNumbers || require('../../../../assets/shared/number-engine.js'));
