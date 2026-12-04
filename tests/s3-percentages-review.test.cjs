const test = require('node:test');
const assert = require('node:assert/strict');
require('../assets/s1-planar-geometry');
require('../assets/shared/number-engine');
const chapter = require('../assets/s3-percentages');
const {grade} = require('../assets/shared/review-mock');

test('six original percentage review questions are solvable from their displayed data', () => {
  let seed = 733;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32);
  const distinct = Array.from({length: 6}, () => new Set());
  for (let sample = 0; sample < 350; sample++) {
    const items = chapter.chapterMock(random);
    assert.equal(items.length, 6);
    items.forEach((item, index) => {
      const figure = item.q.figure({math: x => x});
      distinct[index].add(figure);
      const numbers = figure.match(/\d+(?:\.\d+)?/g).map(Number);
      const [a,b,c,d] = numbers;
      let result;
      switch (index) {
        case 0: result = (1+a/100)*(1-b/100)*100-100; break;
        case 1: result = (((a+a*c/100)+(b-b*d/100))/(a+b)-1)*100; break;
        case 2: result = c/(1-a/100)/(1-b/100); break;
        case 3: result = (a*b/100)/12*c; break;
        case 4: {
          const first = a*b/200;
          result = first+(a+first)*b/200;
          break;
        }
        case 5: {
          const yearly = a*b/100;
          result = (a+yearly)*b/100-yearly;
          break;
        }
      }
      const answer = String(Number(result.toFixed(6)));
      assert.ok(grade(item,answer), figure+' → '+result);
      assert.ok(grade(item,index<2?answer+'%':index>2?'$'+answer:answer+'/1'));
      assert.ok(!grade(item,''), figure);
      assert.ok(!grade(item,(Number(answer)+0.01).toFixed(2)), figure);
    });
  }
  assert.ok(distinct.every(set => set.size >= 15));
});
