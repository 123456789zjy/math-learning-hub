(function (root) {
  const titles = [
    ['3.1-percentage-changes', ['百分變化進階', 'Successive and component changes']],
    ['3.2-growth-decay', ['增長與衰減', 'Growth and decay']],
    ['3.3-simple-interest', ['單利息', 'Simple interest']],
    ['3.4-compound-interest', ['複利息', 'Compound interest']]
  ];
  const sections = titles.map(([path, title], index) => ({
    ...root.S3PercentSections?.[index + 1], number: index + 1, path, title
  }));

  function mockItem(section, topic, prompt, reading, answer, unit, solution) {
    const N = root.SchoolNumbers;
    return {
      source: 'upper', info: {section: '3.' + section, topic},
      q: {
        prompt, figure: ui => ui.math(reading), solution,
        grade(input) {
          let value = String(input).normalize('NFKC').trim();
          if (unit === '%') value = value.replace(/%$/, '').trim();
          if (unit === '$') value = value.replace(/^\$/, '').trim();
          return N.same(N.parse(value), N.parse(answer));
        }
      }
    };
  }

  function chapterMock(random = Math.random) {
    const draw = (min, max) => root.S1Planar.integer(random, min, max);
    const money = cents => (cents / 100).toFixed(2);
    const up = 5 * draw(2, 10), down = 5 * draw(2, 9);
    const finalReading = (100 + up) * (100 - down) / 100;
    const net = ((100 + up) * (100 - down) - 10000) / 100;
    const a = draw(1, 4), b = draw(2, 5);
    // Choosing rates in multiples of the total ratio gives an exact integer net percentage.
    const growth = (a + b) * draw(2, 7), loss = (a + b) * draw(1, 4);
    const combined = (a * growth - b * loss) / (a + b);
    const start = 100 * draw(3, 15), decay = 5 * draw(1, 6);
    const end = start * (100 - decay) ** 2 / 10000;
    const principal = draw(4, 20) * 300, months = draw(1, 11), rate = draw(2, 9);
    const simple = principal * rate * months / 1200;
    const deposit = draw(4, 16) * 100, annual = 2 * draw(2, 6), half = annual / 2;
    const interestCents = deposit / 100 * ((100 + half) ** 2 - 10000);
    const comparison = draw(2, 20) * 100, comparisonRate = draw(3, 12);
    const gapCents = comparison / 100 * comparisonRate ** 2;
    return [
      mockItem(1, ['連續兩次變化', 'Successive changes'],
        ['感應器讀數先上升，再按上升後的讀數下降。求相對於最初讀數的百分變化，下跌以負數表示。',
          'A sensor reading rises, then falls from its new level. Find the net percentage change from the initial reading. Use a negative sign for a fall.'],
        '+' + up + '%　→　−' + down + '%', net, '%',
        ['若從 100 開始，最後為 ' + finalReading + '，所以百分變化為 ' + net + '%。',
          'Starting at 100 gives ' + finalReading + ' at the end, a change of ' + net + '%.']),
      mockItem(1, ['分組後的整體變化', 'Change of a combined population'],
        ['兩隊原有人數比為 A∶B，如圖。A 隊增加，B 隊減少。求兩隊總人數的有向百分變化。',
          'Teams A and B start in the ratio shown. A grows and B shrinks. Find the signed percentage change in their combined size.'],
        'A ∶ B = ' + a + ' ∶ ' + b + '　　A +' + growth + '%　 B −' + loss + '%', combined, '%',
        ['按原人數比加權，總變化率為 (' + a + ' × ' + growth + ' − ' + b + ' × ' + loss + ') ÷ ' + (a + b) + ' = ' + combined + '%。',
          'Weight each rate by its initial share. The signed rate is (' + a + ' × ' + growth + ' − ' + b + ' × ' + loss + ') ÷ ' + (a + b) + ' = ' + combined + '%.']),
      mockItem(2, ['逆推衰減前的讀數', 'Recover a value before decay'],
        ['每經過一小時，信號強度便按當時讀數下降。兩小時後讀數如下。求最初讀數。',
          'Each hour the signal loses the indicated percentage of its current strength. Its reading after two hours is shown. Find the initial reading.'],
        '−' + decay + '%　→　−' + decay + '%　→　' + end, start, '',
        ['將末值連續兩次除以 ' + ((100 - decay) / 100) + '，得到原值 ' + start + '。',
          'Divide the final reading twice by ' + ((100 - decay) / 100) + ' to recover ' + start + '.']),
      mockItem(3, ['不足一年的單利息', 'Simple interest for part of a year'],
        ['圖中列出本金、年單利率及存款月數。求到期所賺的利息（元）。',
          'The principal, simple annual rate and time in months are shown. Find the interest earned in dollars.'],
        '$' + principal + '　' + rate + '% p.a.　' + months + ' mo', simple, '$',
        ['利息 = ' + principal + ' × ' + rate + '% × ' + months + ' ÷ 12 = $' + simple.toFixed(2) + '。',
          'Interest = ' + principal + ' × ' + rate + '% × ' + months + ' ÷ 12 = $' + simple.toFixed(2) + '.']),
      mockItem(4, ['每半年結息', 'Half-yearly compounding'],
        ['以圖示名義年利率存款一年，每半年複利一次。只求這年所賺利息（元）。',
          'Deposit the amount shown for a year at the quoted nominal annual rate, compounded half-yearly. Find just the interest earned in dollars.'],
        '$' + deposit + '　　' + annual + '% p.a.', money(interestCents), '$',
        ['每半年的利率為 ' + half + '%。用兩期後的本利和減去原本金，得 $' + money(interestCents) + '。',
          'Each half-year earns ' + half + '%. Subtract the initial principal from the amount after two periods to get $' + money(interestCents) + '.']),
      mockItem(4, ['比較兩種結息方式', 'Compare simple and compound interest'],
        ['兩個戶口的本金、年利率相同，為期兩年。每年複利的利息比單利息多多少元？',
          'Two accounts have the same initial deposit and annual rate for two years. How much more interest in dollars is earned by annual compounding than by simple interest?'],
        '$' + comparison + '　　' + comparisonRate + '% p.a.', money(gapCents), '$',
        ['第一年利息相同。額外收入是第一年利息在第二年再賺的利息，共 $' + money(gapCents) + '。',
          'Year one earns the same amount. The excess is the second year’s interest on the first year’s interest, $' + money(gapCents) + '.'])
    ];
  }

  root.FormLabs ||= {};
  root.FormLabs.s3 ||= {};
  root.FormLabs.s3[3] = {sections, chapterMock};
  if (typeof module !== 'undefined' && module.exports) module.exports = root.FormLabs.s3[3];
})(globalThis);
