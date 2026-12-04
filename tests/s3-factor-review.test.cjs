const assert = require('node:assert/strict');
const test = require('node:test');
require('../assets/shared/math-renderer');
require('../assets/s1-planar-geometry');
require('../assets/algebra');
require('../assets/polynomial-operations');
require('../assets/s3-factor-products');
const {chapterMock} = require('../assets/s3-factorization');
const {grade} = require('../assets/shared/review-mock');

function readTerms(text) {
  const coefficients = {};
  const parts = text.replace(/\s/g,'').replace(/−/g,'-').match(/[+-]?[^+-]+/g);
  for (const part of parts) {
    const match = /^([+-]?)(\d*)([xy²]*)$/.exec(part);
    assert.ok(match, part);
    coefficients[match[3]] = (match[1] === '-' ? -1 : 1) * Number(match[2] || 1);
  }
  return coefficients;
}
function shown(q) {
  return q.figure({math: text => text + '\n'}).replace(/<sup>2<\/sup>/g,'²').replace(/<[^>]+>/g,'').trim().split('\n');
}
function gcd(a,b) {return b ? gcd(b,a%b) : a;}

test('six original mock tasks can be solved from the displayed trial and polynomial', () => {
  let seed = 719127;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const pool = Array.from({length:6}, () => new Set());
  for(let sample=0;sample<200;sample++) {
    const items=chapterMock(random);
    assert.equal(items.length,6);
    for(const [i,item] of items.entries()) {
      const [expression,trial]=shown(item.q);
      let response;
      if (i===1) {
        const base = expression.match(/=\s*\(([^)]+)\)²/)[1];
        const coeff=readTerms(base);
        response=String(2*coeff.x*coeff.y);
      } else {
        const c=readTerms(expression);
        if(i===0) {
          const outside=gcd(c['x²'],-c['']);
          const a=Math.sqrt(c['x²']/outside),b=Math.sqrt(-c['']/outside);
          response=outside+'('+a+'x+'+b+')('+a+'x-'+b+')';
        } else if(i===2) {
          const d=Math.sqrt(c.x**2-4*c['']);
          response='(x+'+((d+c.x)/2)+')(x-'+((d-c.x)/2)+')';
        } else if(i===3) {
          const [first,second] = [...trial.matchAll(/\(([^)]+)\)/g)].map(m=>readTerms(m[1]));
          const sum=first.x*second['']+second.x*first[''];
          assert.notEqual(sum,c.x);
          response=sum+', ('+second.x+'x+'+first['']+')('+first.x+'x+'+second['']+')';
        } else if(i===4) {
          response='(x-y)('+c['x²']+'x+'+(-c['y²'])+'y)';
        } else {
          response='(2x-y)(x+'+(-c['y²'])+'y+'+(-c.y)+')';
        }
      }
      assert.ok(grade(item,response),response+' for '+expression);
      assert.equal(grade(item,''),false);
      assert.equal(grade(item,'0'),false);
      pool[i].add(expression);
    }
  }
  for(const variants of pool) assert.ok(variants.size>=4);
});
