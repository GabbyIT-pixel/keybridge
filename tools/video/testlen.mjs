// Re-films guide 03 (placement test) and guide 09 (settings) after adding the test-length choice.
import { ttsStop, launch, film, caption, title, point, click, hideCursor, typeTarget, freshProfile, sleep } from './lib.mjs';
const { browser, page } = await launch();
await freshProfile(page, 'Amina');
const top = (t, hold = 0) => caption(page, t, hold, 'top');

await film(page, 'guide-03-placement-test', async () => {
  await title(page, 'KeyBridge video guide 3', 'The placement test');
  await point(page, '.hero .card >> nth=0');
  await caption(page, 'The test shows your level. You do not need to take any lesson first.', 3200);
  await point(page, '.lengths');
  await caption(page, 'First, choose how long you want to type: 1, 2, 3 or 5 minutes.', 2800);
  await click(page, '.len >> nth=1');
  await caption(page, 'A longer test gives a steadier result. KeyBridge remembers your choice.', 3000);
  await page.evaluate(() => { window.KB_STORE.db.settings.testSeconds = 20; });
  await click(page, '[data-go=test]');
  await hideCursor(page);
  await top('Type the text you see. Speed, accuracy and the time left update as you go.');
  const typing = typeTarget(page, 400, 165, [14, 47]);
  await sleep(6500); await top('A wrong key turns red. Press the right key to go on.');
  await sleep(6500); await top('This demo is shortened to 20 seconds. Your test runs for the time you chose.');
  await typing;
  await page.waitForSelector('.level');
  await point(page, '.level');
  await caption(page, 'Your level: Beginner, Developing, Intermediate or Advanced.', 3000);
  await point(page, '.result .nums');
  await caption(page, 'Speed in words per minute, accuracy and errors.', 2600);
  await point(page, '.result [data-lesson]');
  await caption(page, 'KeyBridge suggests a lesson to start with. You can still choose any lesson.', 3400);
});
await page.evaluate(() => { window.KB_STORE.db.settings.testSeconds = 60; window.KB_STORE.save(); });

await page.click('.result button[data-go=home]').catch(() => {});
await page.waitForSelector('.hero');
await film(page, 'guide-09-settings', async () => {
  await title(page, 'KeyBridge video guide 9', 'Settings');
  await click(page, 'button[data-go=settings]');
  await point(page, 'select[name=textSize]');
  await caption(page, 'Make the text bigger or smaller.', 0);
  await page.selectOption('select[name=textSize]', 'large'); await sleep(1800);
  await point(page, 'select[name=testSeconds]');
  await caption(page, 'Choose the test length that is picked for you at the start: 1, 2, 3 or 5 minutes. You can still change it on the home screen.', 0);
  await page.selectOption('select[name=testSeconds]', '120'); await sleep(2200);
  await point(page, 'input[name=sound]');
  await caption(page, 'Turn on a short sound for wrong keys.', 2200);
  await click(page, '#set button.primary');
  await caption(page, 'Saved. Here is the home screen with large text.', 2800);
});
await browser.close();
ttsStop();
