// Films the feature guides, start to finish. Usage: node features.mjs [ids...]
import { ttsStop, launch, film, caption, title, point, click, hideCursor, typeSlow, typeTarget, sleep, APP } from './lib.mjs';

const only = process.argv.slice(2);
const want = id => !only.length || only.includes(id);
const { browser, page } = await launch();
await page.evaluate(() => localStorage.clear());
await page.goto(APP);

const home = async () => { await page.goto(APP); await page.click('[data-open]'); if (await page.$('input[name=pin]')) { await page.fill('input[name=pin]', '1234'); await page.click('button[type=submit]'); } await page.waitForSelector('.hero'); };
const top = (t, hold = 0) => caption(page, t, hold, 'top');

// 01 Getting started
await film(page, 'guide-01-getting-started', async () => {
  await title(page, 'KeyBridge video guide 1', 'Getting started');
  await point(page, '.brand');
  await caption(page, 'KeyBridge teaches typing with no internet. Every lesson is free.', 3000);
  await point(page, '[data-guide=guide-01-getting-started]');
  await caption(page, 'Short video guides like this one are here whenever you need help.', 2800);
  await click(page, 'input[name=name]');
  await caption(page, 'Make your own profile. Type your name.', 0);
  await typeSlow(page, 'Amina', 180); await sleep(700);
  await click(page, 'input[name=pin]');
  await caption(page, 'A 4-digit PIN is optional. It keeps your results private.', 0);
  await typeSlow(page, '1234', 220); await sleep(900);
  await click(page, '#newProfile button[type=submit]');
  await caption(page, 'Your profile is ready. This is your home screen.', 2800);
  await click(page, '[data-go=logout]');
  await point(page, '[data-open]');
  await caption(page, 'On a shared computer, each student clicks their own name.', 2600);
  await click(page, '[data-open]');
  await caption(page, 'Type your PIN, then press Unlock.', 0);
  await typeSlow(page, '1234', 220);
  await click(page, '#pinForm button[type=submit]');
  await caption(page, 'You are in. Next guide: the home screen.', 2600);
});

// 02 Home
if (!(await page.$('.hero'))) await home();
await film(page, 'guide-02-home', async () => {
  await title(page, 'KeyBridge video guide 2', 'The home screen');
  await point(page, '.hero .card >> nth=0');
  await caption(page, 'Placement test: check your level any time, even before your first lesson.', 3400);
  await point(page, '.hero .card >> nth=1');
  await caption(page, 'Lessons: every lesson is free and unlocked. Start anywhere.', 3000);
  await point(page, 'nav.row button >> nth=0');
  await caption(page, 'My progress: your scores, history and chart.', 2600);
  await point(page, 'nav.row button >> nth=1');
  await caption(page, 'Practise weak keys: drills for the keys you miss most.', 2600);
  await point(page, 'nav.row button >> nth=2');
  await caption(page, 'My profile: change your name or PIN.', 2300);
  await point(page, 'nav.row button >> nth=3');
  await caption(page, 'Settings: text size, test length and sound.', 2300);
  await point(page, 'nav.row button >> nth=4');
  await caption(page, 'Video guides: every guide in one place.', 2300);
  await point(page, '[data-go=logout]');
  await caption(page, 'Switch: let the next student use this computer.', 2600);
});

// 03 Placement test (timer shortened to 20 s for the video only)
await home();
await film(page, 'guide-03-placement-test', async () => {
  await title(page, 'KeyBridge video guide 3', 'The placement test');
  await point(page, '.hero .card >> nth=0');
  await caption(page, 'The test shows your level. You do not need to take any lesson first.', 3200);
  await page.evaluate(() => { window.KB_STORE.db.settings.testSeconds = 20; });
  await click(page, '[data-go=test]');
  await hideCursor(page);
  await top('Type the text you see. Speed, accuracy and time update as you go.');
  const typing = typeTarget(page, 400, 165, [14, 47]);
  await sleep(6500); await top('A wrong key turns red. Press the right key to go on.');
  await sleep(6500); await top('This demo is shortened. Your real test lasts 1 to 3 minutes.');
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

// 04 Lessons
await home();
await film(page, 'guide-04-lessons', async () => {
  await title(page, 'KeyBridge video guide 4', 'Choosing a lesson');
  await click(page, 'button[data-go=lessons]');
  await caption(page, 'Lessons go from the home row to the top row, bottom row, numbers, symbols and capitals.', 3400);
  for (let i = 0; i < 4; i++) { await page.evaluate(() => window.scrollBy({ top: 260, behavior: 'smooth' })); await sleep(700); }
  await caption(page, 'Then words, sentences and paragraphs. Every key on the keyboard is taught.', 3000);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' })); await sleep(900);
  await point(page, '.lesson .stars');
  await caption(page, 'Every lesson is unlocked. Stars show your best result.', 2800);
  await click(page, '[data-lesson=L09]');
  await caption(page, 'Each lesson opens with its new keys.', 2400);
  await point(page, '[data-guide=lesson-L09]');
  await caption(page, 'Every lesson also has its own short video.', 2600);
});

// 05 How a lesson works
await home();
await page.click('button[data-go=lessons]'); await page.click('[data-lesson=L07]');
await film(page, 'guide-05-how-a-lesson-works', async () => {
  await title(page, 'KeyBridge video guide 5', 'How a lesson works');
  await point(page, '.nk >> nth=0');
  await caption(page, 'The big key is the new key. The card says which finger presses it, and how to reach it.', 3800);
  await point(page, '.intro-visual .hands');
  await caption(page, 'The keyboard and the hands light up the same keys and fingers.', 3000);
  await point(page, '.dots.big');
  await caption(page, 'Steps: learn each new key, mix them, then practise.', 3000);
  await click(page, '#startLesson');
  await hideCursor(page);
  await top('Rest your fingers on the home row. Press the lit key with the lit finger.');
  const typing = typeTarget(page, 400, 190, [16]);
  await sleep(5200); await top('A wrong key turns red. Press the right key to go on.');
  await typing;
  await page.waitForSelector('#nextStep');
  await point(page, '.result .nums');
  await caption(page, 'After each step you see your speed and accuracy.', 2800);
  await point(page, '#nextStep');
  await caption(page, 'Continue to the next step, or repeat this one.', 2600);
  await click(page, '#nextStep');
  await hideCursor(page);
  await top('The next step teaches the next key. Finish every step to earn your stars.');
  await typeTarget(page, 14, 200);
  await sleep(600);
});
await page.keyboard.press('Escape');

// Seed history for progress, weak keys and teacher mode (not filmed).
await page.evaluate(() => {
  const S = window.KB_STORE, me = S.db.profiles[0];
  const ks = { e: { presses: 30, misses: 7 }, r: { presses: 25, misses: 5 }, o: { presses: 22, misses: 4 }, p: { presses: 12, misses: 3 }, b: { presses: 10, misses: 2 }, a: { presses: 40, misses: 1 } };
  const rows = [[-20, 'test', 11, 86], [-16, 'lesson', 14, 91], [-12, 'lesson', 17, 93], [-8, 'test', 19, 92], [-4, 'lesson', 22, 95], [-1, 'test', 25, 96]];
  rows.forEach(([d, kind, wpm, acc], i) => {
    const r = { profileId: me.id, kind, wpm, accuracy: acc, errors: Math.round((100 - acc) / 2), seconds: 60, keyStats: ks };
    if (kind === 'test') { r.level = wpm < 15 ? 'Beginner' : 'Developing'; r.recommended = 'L01'; } else { r.lessonId = 'L0' + (i + 1); r.title = 'L0' + (i + 1) + ' - Practice'; r.stars = 2; }
    S.addResult(r);
    S.db.results[S.db.results.length - 1].date = new Date(Date.now() + d * 864e5).toISOString();
  });
  S.save();
});
await page.evaluate(async () => {
  const S = window.KB_STORE;
  for (const [name, w] of [['Kofi', 31], ['Neema', 18], ['Jean', 46]]) {
    const p = await S.createProfile(name, '');
    S.addResult({ profileId: p.id, kind: 'test', wpm: w - 6, accuracy: 91, errors: 6, seconds: 60, keyStats: {}, level: w - 6 < 15 ? 'Beginner' : w - 6 < 30 ? 'Developing' : 'Intermediate', recommended: 'L07' });
    S.addResult({ profileId: p.id, kind: 'test', wpm: w, accuracy: 95, errors: 3, seconds: 60, keyStats: {}, level: w < 30 ? 'Developing' : w < 45 ? 'Intermediate' : 'Advanced', recommended: 'L15' });
  }
});

// 06 Progress
await home();
await film(page, 'guide-06-progress', async () => {
  await title(page, 'KeyBridge video guide 6', 'Your progress');
  await click(page, 'button[data-go=progress]');
  await point(page, '.nums.wide');
  await caption(page, 'Your first test score, best score, average accuracy and lessons completed.', 3600);
  await point(page, '.chart');
  await caption(page, 'The chart shows your speed (solid line) and accuracy (dashed line) over time.', 3600);
  await point(page, 'table');
  await caption(page, 'Every test and lesson is saved here, newest first. Nothing leaves this computer.', 3600);
});

// 07 Weak keys
await home();
await film(page, 'guide-07-weak-keys', async () => {
  await title(page, 'KeyBridge video guide 7', 'Weak-key practice');
  await click(page, 'button[data-go=weak]');
  await point(page, '.keys');
  await caption(page, 'KeyBridge finds the keys you miss most, from all your tests and lessons.', 3400);
  await click(page, '#drill');
  await hideCursor(page);
  await top('The drill mixes those keys with the home row. Type it like a lesson.');
  await typeTarget(page, 30, 200);
  await top('Practise often: these keys will stop slowing you down.', 2400);
});
await page.keyboard.press('Escape');

// 08 Profile
await home();
await film(page, 'guide-08-profile', async () => {
  await title(page, 'KeyBridge video guide 8', 'Your profile and PIN');
  await click(page, 'button[data-go=profile]');
  await point(page, 'input[name=name]');
  await caption(page, 'Change your name here, then press Save name.', 2600);
  await click(page, '#pin input[name=pin]');
  await caption(page, 'Type a new 4-digit PIN, or leave it empty to remove your PIN.', 0);
  await typeSlow(page, '1234', 220);
  await click(page, '#pin button');
  await caption(page, 'Your PIN is saved in a scrambled form, never as the real number.', 3000);
  await point(page, '#del');
  await caption(page, 'Delete removes your profile and all your results. You will be asked first.', 3200);
  await click(page, '#del');
  await point(page, '#cNo');
  await caption(page, 'Choose Cancel to keep your profile.', 2200);
  await click(page, '#cNo');
});

// 09 Settings
await home();
await film(page, 'guide-09-settings', async () => {
  await title(page, 'KeyBridge video guide 9', 'Settings');
  await click(page, 'button[data-go=settings]');
  await point(page, 'select[name=textSize]');
  await caption(page, 'Make the text bigger or smaller.', 0);
  await page.selectOption('select[name=textSize]', 'large'); await sleep(1800);
  await point(page, 'select[name=testSeconds]');
  await caption(page, 'Choose how long the placement test lasts: 1, 2 or 3 minutes.', 0);
  await page.selectOption('select[name=testSeconds]', '120'); await sleep(2200);
  await point(page, 'input[name=sound]');
  await caption(page, 'Turn on a short sound for wrong keys.', 2200);
  await click(page, '#set button.primary');
  await caption(page, 'Saved. Here is the home screen with large text.', 2800);
});
await page.evaluate(() => { const st = window.KB_STORE.db.settings; st.textSize = 'medium'; st.testSeconds = 60; st.sound = false; window.KB_STORE.save(); document.documentElement.dataset.size = 'medium'; });

// 10 Teacher mode
await page.goto(APP);
await film(page, 'guide-10-teacher-mode', async () => {
  await title(page, 'KeyBridge video guide 10', 'Teacher mode');
  await point(page, 'button[data-go=teacher]');
  await caption(page, 'Teachers: open Teacher mode from the first screen.', 2600);
  await click(page, 'button[data-go=teacher]');
  await caption(page, 'The first time, choose a teacher PIN. Keep it private.', 0);
  await click(page, 'input[name=a]'); await typeSlow(page, '2580', 200);
  await click(page, 'input[name=b]'); await typeSlow(page, '2580', 200);
  await click(page, '#tset button');
  await point(page, 'table');
  await caption(page, 'Every student on this computer: first and latest level, best speed, accuracy and lessons.', 4000);
  await point(page, '[data-reset]');
  await caption(page, 'A student forgot their PIN? Remove it here. They can set a new one.', 3200);
  await point(page, '#csv');
  await caption(page, 'Export results to a spreadsheet file (CSV) for your records.', 2800);
  await click(page, '#csv');
  await caption(page, 'The file is saved on this computer. No internet is used.', 2600);
});

// 11 Backup
await film(page, 'guide-11-backup', async () => {
  await title(page, 'KeyBridge video guide 11', 'Backup and restore');
  await point(page, '#bak');
  await caption(page, 'Save backup file: every profile and result, in one file.', 3000);
  await click(page, '#bak');
  await caption(page, 'Keep the backup on a USB stick or a school computer.', 2800);
  await point(page, '.filebtn');
  await caption(page, 'New computer, or lost data? Choose Restore from backup and pick the file.', 3600);
  await caption(page, 'Only someone with the teacher PIN can back up or restore.', 2800);
});

await browser.close();
ttsStop();
