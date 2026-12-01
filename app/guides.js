// KeyBridge video guides. Files live in src/videos/ and play offline.
// Feature guides are listed in the order a new user meets them, start to finish.
(function () {
  'use strict';
  const FEATURES = [
    { id: 'guide-01-getting-started', title: 'Getting started', desc: 'Create your profile and set an optional PIN.' },
    { id: 'guide-02-home', title: 'The home screen', desc: 'Where to find the test, lessons, progress and settings.' },
    { id: 'guide-03-placement-test', title: 'Placement test', desc: 'Find your level before any lesson, and read your result.' },
    { id: 'guide-04-lessons', title: 'Choosing a lesson', desc: 'All lessons are free and open. Start anywhere.' },
    { id: 'guide-05-how-a-lesson-works', title: 'How a lesson works', desc: 'New keys, the right finger, and the Learn, Mix and Practice steps.' },
    { id: 'guide-06-progress', title: 'Your progress', desc: 'Your history, chart, first and best scores.' },
    { id: 'guide-07-weak-keys', title: 'Weak-key practice', desc: 'Drill the keys you miss most.' },
    { id: 'guide-08-profile', title: 'Your profile and PIN', desc: 'Rename, change or remove your PIN, delete a profile.' },
    { id: 'guide-09-settings', title: 'Settings', desc: 'Text size, test length and sound.' },
    { id: 'guide-10-teacher-mode', title: 'Teacher mode', desc: 'Class summary, export results, reset a PIN.' },
    { id: 'guide-11-backup', title: 'Backup and restore', desc: 'Save all data to a file and bring it back.' }
  ];
  window.KB_GUIDES = {
    features: FEATURES,
    lessonId: lessonId => 'lesson-' + lessonId,
    byId: id => FEATURES.find(g => g.id === id) || null
  };
})();
