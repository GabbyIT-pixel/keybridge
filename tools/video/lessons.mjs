// Films one guide video per lesson. Usage: node lessons.mjs L01 L02 ...
import { APP, ttsStop, launch, film, caption, title, point, click, hideCursor, typeTarget, freshProfile, sleep } from './lib.mjs';

let ids = process.argv.slice(2);
const { browser, page } = await launch();
await freshProfile(page, 'Demo');
const lessons = await page.evaluate(() => window.KB_LESSONS.map(l => ({ id: l.id, title: l.title, unit: l.unit, newKeys: l.newKeys })));
if (!ids.length) ids = lessons.map(l => l.id);

for (const id of ids) {
  const l = lessons.find(x => x.id === id);
  await page.click('[data-go=lessons]').catch(() => {});
  if (!(await page.$(`[data-lesson=${id}]`))) { await page.goto(APP); await page.click('[data-open]'); await page.click('[data-go=lessons]'); }
  await page.click(`[data-lesson=${id}]`);
  await page.waitForSelector('#startLesson');
  await film(page, 'lesson-' + id, async () => {
    await title(page, `KeyBridge lesson guide - ${l.unit}`, `${l.id}: ${l.title}`);
    if (id === 'L01') {
      await point(page, '.tip');
      await caption(page, 'Rest your left fingers on A S D F and your right fingers on J K L ;', 3400);
      await caption(page, 'Feel the bumps on F and J. Find them without looking.', 2800);
    }
    if (l.unit === 'Capitals') {
      await point(page, '.tip');
      await caption(page, 'For a capital, hold Shift with the little finger of the OTHER hand.', 3400);
    }
    const cards = await page.$$('.nk');
    if (cards.length) {
      await caption(page, cards.length === 1 ? 'This lesson teaches 1 new key.' : `This lesson teaches ${cards.length} new keys.`, 1800);
      for (let i = 0; i < cards.length; i++) {
        const info = await cards[i].evaluate(c => ({ key: c.querySelector('.cap').textContent, finger: c.querySelector('b').textContent, how: c.querySelector('p').textContent }));
        await point(page, `.nk >> nth=${i}`, 500);
        await caption(page, `${info.key}: ${info.finger}. ${info.how}`, Math.min(5200, 2200 + info.how.length * 28));
      }
      await point(page, '.intro-visual .hands', 500);
      await caption(page, 'The keyboard and the hands show the same keys and fingers.', 2600);
    } else {
      await point(page, '.note', 500);
      await caption(page, 'Review lesson: no new keys. Use the right finger for every key.', 3000);
      await point(page, '.intro-visual .hands', 500);
      await caption(page, 'Not sure which finger? Look at the lit-up finger on the hands.', 2800);
    }
    await point(page, '.dots.big', 500);
    const steps = await page.$$eval('.dots.big li', ls => ls.map(x => x.textContent));
    await caption(page, 'Steps in this lesson: ' + steps.join(', then ') + '.', 3000);
    await click(page, '#startLesson');
    await hideCursor(page);
    await caption(page, 'Eyes on the screen. Press the key that is lit, with the lit finger.', 0, 'top');
    await typeTarget(page, 18, 230);
    await caption(page, 'Your turn: open this lesson and press Start lesson.', 2600, 'top');
  });
  await page.keyboard.press('Escape');
  await sleep(200);
}
await browser.close();
ttsStop();
