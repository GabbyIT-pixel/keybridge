// KeyBridge lesson content. Kept as data, separate from program logic (NFR 9).
// Every lesson is free and unlocked (FR 3.1).
(function () {
  'use strict';

  // Deterministic pseudo-random so a lesson's text is the same each time.
  function seeded(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function drill(keys, words, seed) {
    const rnd = seeded(seed);
    const out = [];
    for (let i = 0; i < words; i++) {
      const len = 2 + Math.floor(rnd() * 4);
      let w = '';
      for (let j = 0; j < len; j++) w += keys[Math.floor(rnd() * keys.length)];
      out.push(w);
    }
    return out.join(' ');
  }

  const WORDS = {
    home: ['as', 'ask', 'sad', 'dad', 'lad', 'fall', 'all', 'add', 'salad', 'flask', 'glass', 'half', 'has', 'had', 'jag', 'lass', 'gaff', 'shall', 'dash', 'flash'],
    top: ['we', 'were', 'you', 'your', 'type', 'quiet', 'pretty', 'tree', 'report', 'there', 'write', 'route', 'power', 'rope', 'tire', 'quote', 'pie', 'wire', 'trip', 'top'],
    bottom: ['zinc', 'box', 'cab', 'van', 'man', 'can', 'mix', 'next', 'move', 'cave', 'zoom', 'bank', 'climb', 'vex', 'buzz', 'comb', 'nice', 'brave', 'camp', 'mob'],
    common: ['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'any', 'can', 'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy', 'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use', 'school', 'learn', 'student', 'teacher', 'computer', 'keyboard', 'practice', 'village', 'water', 'market', 'family', 'future']
  };

  function wordDrill(list, count, seed) {
    const rnd = seeded(seed);
    const out = [];
    for (let i = 0; i < count; i++) out.push(list[Math.floor(rnd() * list.length)]);
    return out.join(' ');
  }

  const SENTENCES = [
    'Practice a little every day and your speed will grow.',
    'Keep your eyes on the screen and your fingers on the home row.',
    'Our school lab has twenty computers and no internet.',
    'Good typing helps you write essays and finish tests on time.',
    'Rest your wrists, sit up straight, and breathe slowly.',
    'The market opens early, so the farmers leave home at dawn.',
    'Learning to type well is a skill you will use for life.',
    'Accuracy comes first; speed follows when the fingers know the way.'
  ];

  const PARAGRAPHS = [
    'Many students learn to type by looking at the keys. It feels faster at first, but it slows you down later. Touch typing means your fingers know where every key is, so your eyes can stay on your work. Start slowly, aim for accuracy, and let speed come with practice.',
    'A small village school received ten old computers. There was no internet, but the teacher installed a typing tutor from a USB stick. Every afternoon the students practised for fifteen minutes. By the end of the term, most of them could type twice as fast as before.',
    'Technology is most useful when it works where people are. An app that needs a fast connection helps only those who already have one. Offline tools can reach classrooms, homes, and libraries that the internet has not yet reached.'
  ];

  const lessons = [];
  let n = 0;
  // newKeys: the keys this lesson introduces (shown on the lesson intro page).
  function add(unit, title, keys, text, newKeys) {
    n++;
    lessons.push({ id: 'L' + String(n).padStart(2, '0'), unit, title, keys, text, order: n, newKeys: newKeys || '' });
  }

  // Unit 1 - Home row
  add('Home row', 'F, J and Space', 'fj ', drill('fj', 24, 1), 'fj ');
  add('Home row', 'D and K', 'dkfj', drill('dkfj', 24, 2), 'dk');
  add('Home row', 'S and L', 'sldkfj', drill('sldkfj', 24, 3), 'sl');
  add('Home row', 'A and ;', 'a;sldkfj', drill('a;sldkfj', 24, 4), 'a;');
  add('Home row', 'G and H', 'ghasdfjkl', drill('ghasdfjkl', 24, 5), 'gh');
  add('Home row', 'Home row words', 'asdfghjkl', wordDrill(WORDS.home, 24, 6));
  // Unit 2 - Top row
  add('Top row', 'E and I', 'eiasdfjkl', drill('eiasdfjkl', 24, 7), 'ei');
  add('Top row', 'R and U', 'rueiasdfjkl', drill('rueiasdfjkl', 24, 8), 'ru');
  add('Top row', 'T and Y', 'tyrueiasdfghjkl', drill('tyrueiasdfghjkl', 24, 9), 'ty');
  add('Top row', 'W, O, Q and P', 'qwopertyuiasdfghjkl', drill('qwopertyuiasdfghjkl', 24, 10), 'woqp');
  add('Top row', 'Top row words', 'qwertyuiop', wordDrill(WORDS.top, 24, 11));
  // Unit 3 - Bottom row
  add('Bottom row', 'V, B, N and M', 'vbnmasdfghjkl', drill('vbnmasdfghjkl', 24, 12), 'vbnm');
  add('Bottom row', 'C, X, Z and punctuation', 'zxc,.asdfjkl', drill('zxc,.asdfjkl', 24, 13), 'cxz,.');
  add('Bottom row', 'Bottom row words', 'zxcvbnm', wordDrill(WORDS.bottom, 24, 14));
  // Unit 4 - Numbers and symbols
  add('Numbers', 'Numbers 1 to 5', '12345', drill('12345', 20, 15), '12345');
  add('Numbers', 'Numbers 6 to 0', '67890', drill('67890', 20, 16), '67890');
  add('Numbers', 'Numbers in context', '0123456789', 'In 2026 the lab had 20 computers and 45 students. Class 3 met at 8 and class 7 met at 10. Room 19 holds 36 chairs.');
  // Unit 4b - Symbols: every symbol key on the keyboard
  add('Symbols', 'Punctuation: \' " : ? /', '\'":?/', 'Is it ready? Yes: it is. "Type well," she said. It\'s 9/10 now. Who\'s next? Ama/Kofi: "Me!"', '\'":?/');
  add('Symbols', 'Symbols ! @ # $ %', '!@#$%', 'Wow! Email: amina@school.rw. Room #12. Pens cost $3. Score: 95%. Great job! Call #4 at 50% off. $20 saved!', '!@#$%');
  add('Symbols', 'Symbols ^ & * ( )', '^&*()', 'Salt & pepper. 2^3 = 8. Note* (read this). Tom & Jerry (cartoon). 5*4 = 20 (yes). Rock & roll ^_^', '^&*()');
  add('Symbols', 'Dashes and brackets - = _ + [ ] { }', '-=_+[]{}', 'x = 5 + 3. well-known first_name [note] {group} 10-4 = 6 a+b [1] {2} score_total = 7 + 8 - 1', '-=_+[]{}');
  add('Symbols', 'Rare keys ` ~ \\ | < >', '`~\\|<>', 'C:\\Users\\Amina 5 > 3 and 2 < 4 ~about 20~ yes|no `code` a|b|c ~home x < y > z', '`~\\|<>');
  add('Symbols', 'Enter, Tab and Backspace', '\n\t\b', 'Name:\tAmina\nClass:\tS3\nTypw\be wekl\b\bll\nDone!', '\n\t\b');
  // Unit 5 - Capitals
  add('Capitals', 'Shift and capitals', 'shift', 'Amina Kigali Rwanda Monday Nairobi Lagos Accra Kampala Dakar Lusaka Harare Gaborone Maputo Tunis', 'AJ');
  // Unit 6 - Words, sentences, paragraphs
  add('Words', 'Common words 1', 'all', wordDrill(WORDS.common, 30, 20));
  add('Words', 'Common words 2', 'all', wordDrill(WORDS.common, 30, 21));
  add('Sentences', 'Short sentences', 'all', SENTENCES.slice(0, 4).join(' '));
  add('Sentences', 'More sentences', 'all', SENTENCES.slice(4).join(' '));
  add('Paragraphs', 'Paragraph 1', 'all', PARAGRAPHS[0]);
  add('Paragraphs', 'Paragraph 2', 'all', PARAGRAPHS[1]);
  add('Paragraphs', 'Paragraph 3', 'all', PARAGRAPHS[2]);

  const TEST_BANK = [
    PARAGRAPHS[0] + ' ' + SENTENCES[0] + ' ' + SENTENCES[3],
    PARAGRAPHS[1] + ' ' + SENTENCES[1] + ' ' + SENTENCES[6],
    PARAGRAPHS[2] + ' ' + SENTENCES[2] + ' ' + SENTENCES[7],
    SENTENCES.join(' ') + ' ' + PARAGRAPHS[0]
  ];

  window.KB_LESSONS = lessons;
  window.KB_TEST_BANK = TEST_BANK;
  window.KB_DRILL = function (keys, words) {
    return drill(keys, words, Date.now() & 0xffff);
  };
})();
