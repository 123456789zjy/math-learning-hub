const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('../assets/shared/math-renderer.js');
require('../assets/shared/number-engine.js');
require('../assets/polygon-geometry.js');
require('../assets/s1-planar-geometry.js');
require('../assets/algebra.js');
require('../assets/polynomial-operations.js');
const {grade} = require('../assets/shared/review-mock.js');

test('S2 multiple-choice questions accept exactly one of the options passed by the classroom interface', () => {
  const dir = path.join(__dirname,'../assets');
  let seed = 1301;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 2**32);
  const formFiles = fs.readdirSync(dir).filter(name => /^s2-.*\.js$/.test(name));
  let cases = 0;
  for (const file of formFiles) {
    const chapter = require(path.join(dir,file));
    for (const section of chapter.sections) {
      for (const level of [0,1,2]) {
        for (let i=0; i<100; i++) {
          const q = section.generate(random,level);
          if (!q.options) continue;
          cases++;
          for (const language of [0,1]) {
            const labels=q.options.map(option=>String(Array.isArray(option)?option[language]:option));
            assert.equal(new Set(labels).size,labels.length,section.path+' duplicate option: '+labels.join(', '));
          }
          assert.equal(q.options.filter(choice => grade({source:'upper',q},choice)).length,1,
            section.path+' · '+q.prompt[1]+' · '+JSON.stringify(q.options));
        }
      }
    }
  }
  assert.ok(cases >= 100);
});
