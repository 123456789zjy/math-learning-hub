/* DSE Practice Hub scale. School-paper levels are estimates, never student scores.
   Reference: https://123456789zjy.github.io/dse-maths-practice-hub/bank/index.json
   Official MC with published correct rates use 20 percentage-point bands. The
   2026 MC paper without rates uses questions 1–8, 9–18, 19–30, 31–40, 41–45.
   Written DSE papers use A(1), A(2), B. A mixed UT's B can mean all written
   answers, so its section letters alone are insufficient. */
(function (root) {
  'use strict';
  const labels = Object.freeze({
    1: ['基礎', 'Foundation'], 2: ['初階', 'Basic'], 3: ['中階', 'Intermediate'],
    4: ['進階', 'Advanced'], 5: ['挑戰', 'Challenge']
  });
  const legacy = {foundation: 1, application: 3, challenge: 5};
  // Static estimates by original paper and printed question, including gaps in
  // the released set. Only the difficulty tags are shipped. The private review
  // uses the stem and rubric (method/reason marks, dependent parts and contexts).
  // A batch of short parallel exercises can carry more marks than a proof.
  // direct = recognition, routine/repeat = familiar procedure(s),
  // link = connected steps, compare/model = conditions or reasoning,
  // synthesis = multi-stage or non-routine transfer.
  const demand = {direct: 1, routine: 2, repeat: 2, link: 3, compare: 4, model: 4, synthesis: 5};
  const profiles = {
    's1-2023-24-ct10': {link:[5,11], model:[6,7,8,9,10]},
    's1-2023-24-ct11': {link:[9,10], model:[7,8,11]},
    's1-2023-24-ct12': {link:[1,2,3,4,5], model:[6,7]},
    's1-2023-24-ct2': {direct:[1,2,3,10], routine:[4,5,6,7,8,9,11], link:[12]},
    's1-2023-24-ct3': {routine:[2,4,5,6], repeat:[1], link:[3], model:[8]},
    's1-2023-24-ct4': {routine:[2,3,4,5,6,7], repeat:[1], link:[8,9,10,11,12], model:[13]},
    's1-2023-24-ct5': {routine:[3,7,8,9,10], repeat:[1], link:[2,5,6,11], model:[4]},
    's1-2023-24-ct6': {repeat:[2,3], link:[1,4], model:[5]},
    's1-2023-24-ct7': {direct:[6], routine:[1,2,5], link:[3,4]},
    's1-2023-24-ct8': {model:[1,2,3,4]},
    's1-2023-24-ct9': {link:[1,2], model:[3]},
    's1-2023-24-t1-exam': {direct:[1,2,3,8,12,21,22,23,24,25,26,27], routine:[4,5,6,7,9,10,13,14,15,18,28,29], link:[11,16,17,19,30,31,32,33,35,36], compare:[20], model:[34], synthesis:[37,38]},
    's1-2023-24-t1-ut': {direct:[1,2,3,4,21,22,23,24,25], routine:[5,6,7,9,10,11,12,13,14,16,17,20,27], link:[8,15,18,19,26,28,29,30], model:[32]},
    's1-2023-24-t2-exam': {direct:[1,3,5,8,21,23,24,25,26], routine:[2,4,6,7,9,10,14,16,22,27,28,30], link:[11,12,13,15,17,18,19,20,29,32,33], model:[31,34,35,36], synthesis:[38]},
    's1-2023-24-t2-ut': {direct:[1,2,5,11,21,22,23,24,25,26], routine:[6,8,27], link:[3,4,7,9,10,12,13,14,15,16,17,18,19,28,29,'33a'], compare:[20], model:[30,31], synthesis:[32]},
    's1-2024-25-t1-exam': {direct:[1,2,21,22,23,24,25,26,28], routine:[4,5,6,7,9,10,12,13,29,30], link:[3,8,11,14,15,16,17,18,19,20,31,32,36,39], model:[33,34,35,37,38,40,41]},
    's1-2024-25-t1-ut': {direct:[1,2,7,9,17,18,19,20,21,22,23], routine:[3,5,6,8,13,24,26,27,29,31], link:[4,10,11,12,14,15,16,25,28,30,33], model:[32]},
    's1-2024-25-t2-exam': {direct:[1,2,3,12,16,21,22,23,24,25], routine:[4,5,6,8,9,11,15,18,26,33], repeat:[30,34], link:[7,10,13,14,17,19,20,27,29,31,32], model:[28,36], synthesis:[35]},
    's1-2024-25-t2-ut': {direct:[1,2,17,18,19,20,22,23], routine:[4,6,7,9,10,21,28], link:[3,5,11,12,13,14,16,24,25,26,27], model:[29,31,32,33]},
    's1-2025-26-t1-exam-p1': {direct:[1,21,22,26], routine:[5,6,9,10,12,13,17,18], link:[2,3,4,7,8,11,14,15,16,19,29,30,31,32,36,37,38,39], compare:[20], model:[33,34,35,40,41,42,43], synthesis:[44]},
    's1-2025-26-t1-ut': {direct:[1,2,7,9,17,18,19,20,21,22,23], routine:[3,4,5,6,8,13,24,26,27,31,32,33], link:[10,11,12,14,15,16,25,28,29,30], model:[34,36], synthesis:[37]},
    's1-2025-26-t2-exam': {direct:[1,2,4,16,19,21,22,23,24,25], routine:[3,5,6,8,9,10,11,26,27,31], repeat:[30,34], link:[7,12,13,14,15,17,18,20,28], model:[29,33,36]},
    's1-2025-26-t2-ut': {direct:[1,17,18,19,20,21,22,23], routine:[6,9,10,29], link:[3,4,5,7,8,11,13,14,15,16,24,25,26,27,32], compare:[12], model:[30,31,33,34,35,36,37]},
    's2-2023-24-ct1': {routine:[1,5,6,7], link:[8], model:[2,3,4]},
    's2-2023-24-ct10': {direct:[8], routine:[1,7], repeat:[2], model:[4,5,6]},
    's2-2023-24-ct11': {routine:[6,7], link:[1,2,5], model:[3,4]},
    's2-2023-24-ct12': {link:[1,2], model:[4]},
    's2-2023-24-ct2': {link:[1,4,5,6], model:[2,3]},
    's2-2023-24-ct3': {routine:[1,2,3,4,5,6,7,8,9,11,12,13,14], model:[15]},
    's2-2023-24-ct4': {direct:[1,2,3,4,5,6], routine:[7,8,9,11,12,13,14,15,16,17], link:[10,18]},
    's2-2023-24-ct5': {direct:[3], routine:[1,2,4,6,8,9,12], link:[5,7,10,11], model:[13]},
    's2-2023-24-ct6': {link:[1,3], model:[2,4,5]},
    's2-2023-24-ct7': {routine:[5], link:[6], model:[1,3,4]},
    's2-2023-24-ct8': {direct:[1,2,3,4], routine:[5], link:[6,7,8,9,10]},
    's2-2023-24-ct9': {link:[1,2,3,4], model:[5]},
    's2-2023-24-t1-exam': {direct:[1,25], routine:[4,5,6,7,8,9,12,13,14,26], link:[10,11,15,16,17,18,19,20,27,28,29,32], model:[31]},
    's2-2023-24-t1-ut': {direct:[2,3,17,21], routine:[1,5,6,7,8,9,11,12,13,15,18,19,20,26], link:[4,10,14], compare:[16], model:[27,29,30,31,32]},
    's2-2023-24-t2-exam': {direct:[2,3,21,22,23,24,25], routine:[1,4,5,6,11,13,14], link:[7,8,9,10,12,15,16,17,18,20,26,27,28,30,33], compare:[19], model:[29,31,32], synthesis:[35]},
    's2-2023-24-t2-ut': {direct:[1,2,21], routine:[4,5,11,12,25], link:[3,6,9,10,13,14,15,16,17,19,20,26,27,28], compare:[18], model:[29,30]},
    's2-2024-25-t1-exam': {direct:[1,3], routine:[4,5,6,7,8,9,10,11,12,13,14,16,28,30], link:[2,15,17,18,19,20,29,33], model:[32,34,35,37]},
    's2-2024-25-t1-ut': {direct:[1,2,7], routine:[5,6,8,9,10,11,15,16], link:[3,4,12,13,14]},
    's2-2024-25-t2-exam': {direct:[1,2,3,6,12], routine:[4,5,10,11,13,14,15,16,21,26,30], link:[7,8,9,17,18,19,20,27,28,29,33], model:[31,34,35]},
    's2-2024-25-t2-ut': {direct:[1,17,18], routine:[3,4,5,6,7,8,9,23,25], link:[2,10,11,12,13,15,16,24,27,29], compare:[14], model:[28]},
    's2-2025-26-t1-exam-p1': {direct:[1,3,24,25,26,27], routine:[2,4,5,6,7,8,9,11,12,13,14,15,17,28], repeat:[35], link:[10,16,18,19,20,29,31,33,34], model:[30,32,36,37,39]},
    's2-2025-26-t1-ut': {direct:[1,2,7], routine:[4,5,6,8,9,10,11], link:[3,12,13,14,15,16,24,27,29,30], model:[26,31,32]},
    's2-2025-26-t2-exam': {direct:[1,2,3,12], routine:[4,6,7,11,13,14,15,21,26,30], link:[5,8,9,10,16,17,18,19,20,28,29,32,34,35], model:[27,33,36,37]},
    's2-2025-26-t2-ut': {direct:[1,2], routine:[3,5,6,8,9,10], link:[4,7,11,12,13,14,15,16,23,24,25,26,29], model:[27,28,30,31]},
    's3-2023-24-ct1': {routine:[2,3,4], repeat:[1], link:[5]},
    's3-2023-24-ct10': {direct:[3], routine:[1], link:[2,4,6], model:[5]},
    's3-2023-24-ct2': {repeat:[1], link:[2,3,4]},
    's3-2023-24-ct3': {link:[1,2,5], model:[3,4]},
    's3-2023-24-ct4': {model:[2], synthesis:[3,4]},
    's3-2023-24-ct5': {routine:[1], link:[2], model:[3], synthesis:[4,5]},
    's3-2023-24-ct7': {routine:[6,7], link:[1,2,3,5,8]},
    's3-2023-24-ct7a': {routine:[3], model:[2]},
    's3-2023-24-ct7b': {routine:[5,6], link:[1,2,3,4]},
    's3-2023-24-ct8': {routine:[2], link:[3], model:[1,4,5]},
    's3-2023-24-ct9': {routine:[3,6], link:[1,4,5,7], model:[2]},
    's3-2023-24-t1-exam-p1': {direct:[1,2], routine:[7,8,9], link:[4,5,6,10,11,12,13,14,17,18,20], compare:[15,19]},
    's3-2023-24-t1-ut-p1': {direct:[1,2,3], routine:[4,5,6,7,8,9,10,11,17,18,28], link:[12,13,14,15,16,19,20,27,30], model:[32,33]},
    's3-2023-24-t2-exam-p1': {direct:[1,2,3,24,25,26,27,29,30], routine:[4,10,31,37], link:[5,6,7,8,11,12,13,14,15,16,17,18,19,20,32,33,34,35,38,39], synthesis:[41,42]},
    's3-2023-24-t2-ut-p1': {direct:[3], routine:[5,7,8,9,10,13,18,26,27], link:[1,2,4,11,12,14,15,16,19,20,28,29], model:[31,32]},
    's3-2024-25-t1-exam-p1': {direct:[1,2], routine:[6,11,13,17,19,20], link:[3,4,7,8,9,10,12,14,15,16,18,29,30,33], compare:[5], model:[31,32,34,35,37,38]},
    's3-2024-25-t1-ut-p1': {direct:[1,2], routine:[3,4,5,6,7,8,9,24,26,27], repeat:[25], link:[10,11,12,13,14,15,28,29,30], compare:[16], model:[32]},
    's3-2024-25-t2-exam-p1': {direct:[1], routine:[2,6,8,26], link:[5,7,9,10,11,12,13,15,16,17,18,19,20,27,28,30,31,32,33], compare:[14], model:[34,35,37]},
    's3-2024-25-t2-ut-p1': {direct:[21,22,23,24], routine:[5,6,7,8,9,11], link:[1,2,3,4,10,13,14,15,29], compare:[16], model:[28,31]},
    's3-2025-26-t1-exam-p1': {direct:[1,2,3], routine:[4,5,9], link:[6,7,10,11,12,13,14,15,16,17,18,19,28,29,30,32,33], compare:[8,20], model:[31,34,35,36,37,38]},
    's3-2025-26-t1-ut-p1': {direct:[1,2], routine:[3,4,5,6,7,8,9,24,26,27], repeat:[25], link:[10,11,12,13,14,15,16,28,29,30], model:[31], synthesis:[33]},
    's3-2025-26-t1-ut-p2': {direct:[1,2,6], routine:[16,17], link:[14,15,26]},
    's3-2025-26-t2-exam-p1': {direct:[1,2,3], routine:[4,10,11,13,14,15], link:[5,6,7,8,9,12,16,17,18,19,20,29,30,31,35], model:[32,34,36,37,38,39]},
    's3-2025-26-t2-ut-p1': {direct:[1,2], routine:[3,8,14], link:[4,5,6,7,9,10,11,12,15,16,23,24,26,27,28,29], compare:[13], model:[31]},
    's3-2025-26-t2-ut-p2': {routine:[16], link:[13,14,15], model:[24,25]},
  };
  const estimates = new Map();
  for (const [paper, groups] of Object.entries(profiles)) {
    for (const [kind, questions] of Object.entries(groups)) {
      for (const number of questions)
        estimates.set(paper + '-q' + String(number).padStart(2, '0'), demand[kind]);
    }
  }
  // Return the source with the level so the Info disclosure can explain an
  // estimate without inferring it from the question's current list position.
  function rating(item) {
    if (!item || item.sourceType === 'notes' || item.exampleHeadingVerified ||
        !['MC', 'Conventional'].includes(item.questionType)) return null;
    const percent = item.historicalCorrectRate;
    if (Number.isFinite(percent) && percent >= 0 && percent <= 100)
      return {level:Math.max(1, 5 - Math.floor(percent / 20)), basis:'rate', estimated:false};
    if (Number.isInteger(item.difficulty) && labels[item.difficulty])
      return {level:item.difficulty, basis:'assigned', estimated:item.difficultyEstimated===true};
    if (estimates.has(item.id)) return {level:estimates.get(item.id), basis:'task', estimated:true};
    if (Object.hasOwn(legacy, item.difficulty)) return {level:legacy[item.difficulty], basis:'legacy', estimated:true};

    if (item.questionType === 'MC') {
      const q = Number(String(item.questionNumber).replace(/^Q/i, ''));
      const count = item.mcCount;
      // Use the printed block size, never the number of retained or filtered items.
      if (Number.isInteger(count) && Number.isInteger(q) && q >= 1 && q <= count) {
        const equivalent = Math.ceil(q * 45 / count);
        const level=equivalent <= 8 ? 1 : equivalent <= 18 ? 2 : equivalent <= 30 ? 3 : equivalent <= 40 ? 4 : 5;
        return {level, basis:'position', estimated:true};
      }
    } else if (item.assessmentType !== 'UT' && item.assessmentType !== 'Quiz') {
      const section = String(item.paperSection || '').toUpperCase().replace(/[()\s]/g, '');
      const level=({A1:2,A2:3,B:4})[section];
      if (level) return {level, basis:'section', estimated:true};
    }

    // Fallback for school questions without DSE section boundaries or rates.
    const topic = Array.isArray(item.topic) ? item.topic.join(' ') : String(item.topic || '');
    const links = item.tags || item.secondaryTopics;
    const combined = Boolean(links?.length) ||
      /證明|應用|建模|逆定理|變化量|proof|application|modelling|converse/i.test(topic);
    const marks = item.marks;
    if (!Number.isInteger(marks) || marks < 1) return null;
    if (item.questionType === 'MC') return {level:combined ? 3 : 2, basis:'topic', estimated:true};
    const base = marks <= 1 ? 1 : marks <= 4 ? 2 : marks <= 7 ? 3 : 4;
    return {level:combined ? base + 1 : base, basis:'marks', estimated:true};
  }
  const rate=item=>rating(item)?.level??null;
  const api = Object.freeze({rate, rating, labels});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ReviewDifficulty = api;
})(typeof globalThis === 'object' ? globalThis : this);
