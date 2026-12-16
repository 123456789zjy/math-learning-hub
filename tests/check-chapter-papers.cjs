const assert = require('node:assert/strict');

// S3 chapter reviews use released or local school papers, even for old bookmarks.
// Never write the paper, the key or the student's draft to an evidence file.
module.exports = async function checkChapterPapers(page, chapterURL) {
  const chapter = Number(new URL(chapterURL).pathname.match(/\/chapter-(\d+)\/$/)[1]);
  const $ = selector => page.locator(selector);
  const action = key => $('[data-review-action="' + key + '"]');
  const practice = key => $('[data-practice="' + key + '"]');
  const itemId = () => $('[data-review-item]').getAttribute('data-review-item');
  const noMock = async () => assert.equal(await $(
    '[data-review-action*="mock"], [data-review-mock-input], .review-mock, .review-mock-question, .review-generator-filters'
  ).count(), 0);
  async function checkImages(selector, paths) {
    assert(paths.length);
    const pictures = $(selector);
    assert.equal(await pictures.count(), paths.length);
    for (const [index, path] of paths.entries()) {
      const image = pictures.nth(index);
      assert(decodeURIComponent(new URL(await image.getAttribute('src'), page.url()).pathname).endsWith('/' + path));
      await image.evaluate(img => img.decode());
      assert(await image.evaluate(img => img.naturalWidth > 0));
    }
  }

  await page.goto(chapterURL + 'review/?source=mock');
  await action('tools-toggle').waitFor();
  await $('[data-language=en]').click();
  await action('tools-toggle').click();
  await noMock();
  assert(await action('teacher').isVisible());
  await action('tools-toggle').click();
  await action('tab-past').click();
  assert.equal(await action('tab-past').getAttribute('aria-pressed'), 'true');
  assert.equal(await action('filters-toggle').getAttribute('aria-expanded'), 'false');
  const papers = await page.evaluate(async () => {
    const bank = await TopicalBank.forForm('S3', curriculumBase);
    return bank.items.filter(row => row.sourceType === 'past');
  });
  const first = await itemId();
  await action('next').click();
  assert.notEqual(await itemId(), first);
  await action('prev').click();
  assert.equal(await itemId(), first);

  for (const format of ['MC', 'Conventional']) {
    await action('filters-toggle').click();
    await action('clear').click();
    await $('[data-review-filter=format]').selectOption(format);
    await action('filters-toggle').click();
    const id = await itemId();
    const row = papers.find(r => r.id === id);
    assert(row && row.questionType === format);
    assert(row.chapter === chapter || row.tags.some(t => t.section.startsWith(chapter + '.')));
    assert(['UT', 'Exam', 'Quiz'].includes(row.assessmentType));
    assert((await $('.review-source').innerText()).includes(row.academicYear));
    assert.match(await $('.review-difficulty').getAttribute('data-difficulty'), /^[1-5]$/);
    assert.equal(await action('info-toggle').getAttribute('aria-expanded'), 'false');
    await action('info-toggle').click();
    const concept = await $('.review-info-link a').getAttribute('href');
    assert(concept.startsWith('../' + chapter + '.'));
    await action('info-toggle').press('Escape');
    assert(await $('.review-info-panel').isHidden());
    await checkImages('.revision-left > .review-media img', row.images);
    await practice('finish').click();
    assert((await $('[data-practice-warning]').innerText()).trim());
    assert.equal(await $('.revision-scheme').count(), 0);
    const mc = format === 'MC';
    if (mc) await practice(row.answer).click();
    else await $('[data-written]').fill('17');
    await $('[data-language=bi]').click();
    assert.equal(await itemId(), id);
    if (mc) assert.equal(await practice(row.answer).getAttribute('aria-pressed'), 'true');
    else assert.equal(await $('[data-written]').inputValue(), '17');
    await practice('finish').click();
    await checkImages('.revision-scheme .review-media img', row.solutionImages);
    if (!mc) {
      await practice('points-0').click();
      await practice('save').click();
    }
    assert((await $('.revision-saved').innerText()).includes((mc ? row.marks : 0) + ' / ' + row.marks));
    await noMock();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
};
