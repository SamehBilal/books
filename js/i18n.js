// The site's own words in Arabic, in English, or both side by side as it was made ("mixed", the default).
// The pages are written in English with Arabic glosses ("Open / افتح"). English hides the glosses; Arabic keeps
// them, drops the English beside them, translates every other piece of English from the table below and turns the
// page right to left. Books' own titles, authors and notes are never touched: only text that the table knows changes.
// Changing the choice reloads the page.
(function () {
  const KEY = 'ui-lang', MODES = ['mixed', 'en', 'ar'], html = document.documentElement;
  let mode = '';
  try { mode = localStorage.getItem(KEY) || ''; } catch (e) { /* storage refused: mixed */ }
  if (!MODES.includes(mode)) mode = 'mixed';
  html.dataset.ui = mode;
  if (mode === 'ar') { html.lang = 'ar'; html.dir = 'rtl'; }
  const api = window.I18N = { mode, modes: MODES, set(m) { try { localStorage.setItem(KEY, m); } catch (e) { /* nothing to keep it in */ } location.reload(); }, t: s => s };

  // The switch in the More menu, in every mode.
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-ui]');
    if (b && b.dataset.ui !== mode) api.set(b.dataset.ui);
  });
  const mark = () => document.querySelectorAll('[data-ui]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ui === mode));
  document.addEventListener('DOMContentLoaded', mark);
  if (mode === 'mixed') return;

  const AR = /[\u0600-\u06FF]/, LAT = /[A-Za-z]/;
  // Where the words are a book's own, or the brand: left as they are.
  const KEEP = 'script, style, textarea, .cov, .spn, .logo, [data-raw], .s3-title, .s3-sub';
  const keep = el => !!el.closest(KEEP) || (!!el.closest('[dir=auto]') && !el.closest('.s3-why'));

  // ---------- Arabic counting ----------
  // One, two, three to ten, eleven and up.
  const N = {
    book: ['كتاب واحد', 'كتابان', 'كتب', 'كتابًا'], page: ['صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة'], day: ['يوم واحد', 'يومان', 'أيام', 'يومًا'],
    edition: ['طبعة واحدة', 'طبعتان', 'طبعات', 'طبعة'], cover: ['غلاف واحد', 'غلافان', 'أغلفة', 'غلافًا'], other: ['واحدة أخرى', 'اثنتان أخريان', 'أخرى', 'أخرى'],
    match: ['نتيجة واحدة', 'نتيجتان', 'نتائج', 'نتيجة'], series: ['سلسلة واحدة أخرى', 'سلسلتان أخريان', 'سلاسل أخرى', 'سلسلة أخرى'], topic: ['موضوع واحد آخر', 'موضوعان آخران', 'موضوعات أخرى', 'موضوعًا آخر'],
    year: ['سنة', 'سنتان', 'سنوات', 'سنة'], month: ['شهر', 'شهران', 'أشهر', 'شهرًا'], picture: ['صورة واحدة', 'صورتان', 'صور', 'صورة'],
  };
  const count = (n, w) => {
    const f = N[w], v = +String(n).replace(/,/g, '');
    if (!f || isNaN(v)) return null;
    return v === 1 ? f[0] : v === 2 ? f[1] : v % 100 >= 3 && v % 100 <= 10 ? `${n} ${f[2]}` : `${n} ${f[3]}`;
  };
  const UNITS = { book: 'book', books: 'book', page: 'page', pages: 'page', day: 'day', days: 'day', edition: 'edition', editions: 'edition', cover: 'cover', covers: 'cover', other: 'other', others: 'other', match: 'match', matches: 'match', year: 'year', years: 'year', month: 'month', months: 'month' };
  const NUM = '(\\d[\\d,.]*)';
  const unit = s => { const m = s.match(new RegExp(`^${NUM} (books?|pages?|days?|editions?|covers?|others?|matches|match|years?|months?)$`)); return m && count(m[1], UNITS[m[2]]); };

  const MONTHS = { January: 'يناير', February: 'فبراير', March: 'مارس', April: 'أبريل', May: 'مايو', June: 'يونيو', July: 'يوليو', August: 'أغسطس', September: 'سبتمبر', October: 'أكتوبر', November: 'نوفمبر', December: 'ديسمبر' };
  const SHORT = Object.fromEntries(Object.entries(MONTHS).map(([k, v]) => [k.slice(0, 3), v]));

  // ---------- The words ----------
  const D = {
    // Lists and levels
    'Most wanted': 'الأهم', 'Not most wanted': 'ليست الأهم', 'To buy': 'للشراء', 'I have': 'عندي', 'To read': 'للقراءة', 'Better copy': 'نسخة أفضل', 'Let go': 'أستغني',
    'Now now': 'حالًا', 'Must have': 'لازم', Soon: 'قريبًا', Maybe: 'ربما', 'Not set': 'غير محدد', Level: 'الأهمية',
    'Want to buy': 'أريد شراءه', 'Want to read': 'أريد قراءته', Reading: 'أقرؤه', Finished: 'قرأته', 'reading now': 'أقرؤه الآن', 'No plans': 'بلا خطة', 'No plans yet': 'بلا خطة بعد',
    'Books I have': 'كتب عندي', 'Want to buy them': 'أريد شراءها',
    // Buttons
    'Store link': 'رابط متجر', 'I bought it': 'اشتريته', 'I replaced it': 'استبدلته', 'It’s gone': 'خرج', 'Keep it': 'يبقى', Open: 'افتح', Edit: 'تعديل', 'I have it now': 'صار عندي',
    'Shopping list': 'قائمة الشراء', 'Start reading': 'ابدأ القراءة', 'Finished it': 'أنهيته', 'Swap for another edition': 'أبدّلها بغيرها', 'One is enough': 'تكفيني واحدة',
    'Want another edition': 'أريد طبعة أخرى', 'Want this one': 'أريدها', 'Don’t want it': 'لا أريدها', 'Only this one': 'هذه فقط', Close: 'إغلاق',
    'It’s a copy, need the original': 'نسخة وأحتاج الأصل', 'Old, need a new one': 'قديم وأحتاج جديدًا', 'Get rid of it': 'أستغني عنه', 'Move to': 'انقل إلى', 'Show all': 'اعرض الكل', All: 'الكل',
    'Not read': 'لم أقرأه', 'Lent out': 'مُعار', Lent: 'مُعار', 'Need the original': 'أحتاج الأصل', 'Different edition': 'طبعة مختلفة', 'Old, need new': 'قديم', Reports: 'تقارير',
    'Add a book to buy': 'أضف كتابًا', 'Add a book you have': 'أضف كتابًا', 'Add something to read': 'أضف كتابًا', 'I have it': 'عندي', 'I don’t have it': 'ليس عندي', 'Have it': 'عندي', 'Want it': 'أريده', No: 'لا',
    'Add your first books': 'أضف كتبك', 'Paste a list': 'الصق قائمة', 'Try it with sample books': 'جرّبه بكتب تجريبية', Undo: 'تراجع', Refresh: 'حدّث', Editions: 'الطبعات',
    // Top, menu and foot
    'Do I have it?': 'هل عندي؟', 'Search your books by title, author or ISBN': 'ابحث في كتبك بالعنوان أو المؤلف أو الردمك', More: 'المزيد', 'More: add a list, back up, restore': 'المزيد: أضف قائمة، احفظ نسخة، استرجع',
    'Reports and charts': 'التقارير والرسوم', 'Add a list of books': 'أضف قائمة كتب', 'Import from Goodreads or Book List': 'استورد من Goodreads أو Book List', 'Find missing covers': 'ابحث عن الأغلفة الناقصة',
    'Show covers in their own colours': 'اعرض الأغلفة بألوانها', 'Try the Midad look': 'جرّب مظهر مداد', 'Install the app': 'ثبّت التطبيق', 'App and offline': 'التطبيق ودون إنترنت',
    'Save a backup file': 'احفظ نسخة احتياطية', 'Restore from a backup': 'استرجع من نسخة احتياطية', 'Remove sample books': 'احذف الكتب التجريبية', 'Site language': 'لغة الموقع',
    'Your books are stored in this browser only. Save a backup file now and then.': 'كتبك محفوظة في هذا المتصفح فقط. احفظ نسخة احتياطية من حين لآخر.',
    Sections: 'الأقسام', 'Most wanted books. Use the arrow keys to browse and Enter to open.': 'الكتب الأهم. تنقّل بالأسهم واضغط Enter للفتح.', 'Previous book': 'الكتاب السابق', 'Next book': 'الكتاب التالي',
    Show: 'اعرض', Series: 'السلسلة', Language: 'اللغة', 'Sort by': 'ترتيب حسب', 'Newest added': 'الأحدث إضافة', 'Series and number': 'السلسلة والرقم', Title: 'العنوان', Author: 'المؤلف',
    'All lists': 'كل القوائم', 'Maktabty, back to the top': 'مكتبتي، إلى الأعلى', 'Close reports': 'أغلق التقارير', 'Close this list': 'أغلق هذه القائمة', Arabic: 'عربي', English: 'إنجليزي', Mixed: 'مختلط',
    // Sections when empty
    'An example. Your books will stand here': 'مثال. ستقف كتبك هنا', 'Books you want to buy go here.': 'الكتب التي تريد شراءها تظهر هنا.',
    'Nothing to get rid of. Open a book and choose “Get rid of it” to put it here.': 'لا شيء للاستغناء عنه. افتح كتابًا واختر «أستغني عنه» ليظهر هنا.',
    'The books you own will line up on these shelves.': 'ستصطف كتبك على هذه الرفوف.', 'No books here.': 'لا كتب هنا.', 'Your reading list is clear.': 'قائمة قراءتك فارغة.',
    'Photocopies, wrong editions and worn-out books go here until you replace them.': 'النسخ المصورة والطبعات غير المطلوبة والكتب المهترئة تظهر هنا حتى تستبدلها.',
    'This browser isn’t letting the page store anything, so books can’t be saved. Leave private browsing, or open it in another browser.': 'هذا المتصفح لا يسمح للصفحة بحفظ شيء، فلا يمكن حفظ الكتب. اخرج من التصفح الخاص أو افتحها في متصفح آخر.',
    'Give away, sell or donate': 'أهدِه أو بِعه أو تبرّع به', 'Any edition': 'أي طبعة', 'On your shelf': 'على رفك', 'Not bought yet': 'لم أشتره بعد',
    // What a book is
    'the original': 'الأصل', 'a different edition': 'طبعة مختلفة', 'a new copy': 'نسخة جديدة',
    'You have it': 'عندك', 'You have another edition': 'عندك طبعة أخرى', 'You had it and let it go': 'كان عندك وتخلّيت عنه', 'Not marked yet': 'لم يُحدَّد بعد', 'You don’t have it': 'ليس عندك',
    'one edition is enough': 'تكفيك طبعة واحدة', 'want another edition too': 'وتريد طبعة أخرى أيضًا', 'on your most wanted shelf': 'على رف الأهم', 'on your buy list': 'في قائمة الشراء', 'marked to let go': 'للاستغناء',
    'You have another edition, want this one': 'عندك طبعة أخرى، وتريد هذه', 'Had it once, want it back': 'كان عندي، وأريده من جديد', 'Don’t have it yet': 'ليس عندي بعد',
    // Search
    'You have another edition, and want this one too': 'عندك طبعة أخرى، وتريد هذه أيضًا', 'You have another edition, not this one': 'عندك طبعة أخرى، لا هذه',
    'You have one edition, and want another': 'عندك طبعة، وتريد أخرى', 'You already have it, and one edition is enough': 'عندك بالفعل، وتكفيك طبعة واحدة', 'You already have it': 'عندك بالفعل',
    'You don’t have it. It’s on your buy list': 'ليس عندك. إنه في قائمة الشراء', 'It’s listed, but you haven’t marked if you have it': 'مُدرج، لكنك لم تحدد إن كان عندك',
    'No exact match. Is it one of these?': 'لا تطابق تام. هل هو أحد هذه؟', 'You have a book that matches': 'عندك كتاب مطابق', '1 match, and you don’t have it': 'نتيجة واحدة، وليست عندك', 'none you have': 'ليس عندك منها شيء',
    'Add to buy list': 'أضف إلى قائمة الشراء', 'Add as a book I have': 'أضفه كتابًا عندي',
    // An opened book
    Edition: 'الطبعة', 'Looking for': 'أبحث عن', 'Buy at': 'أشتريه من', Price: 'السعر', Pages: 'الصفحات', Started: 'بدأته', Translator: 'المترجم', Topic: 'الموضوع', 'Kept in': 'مكانه', ISBN: 'الردمك',
    'dt:Finished': 'أنهيته', 'Reviews:': 'مراجعات:', 'The book': 'الكتاب', 'How much you want it': 'ما مدى رغبتك فيه', 'h3:Reading': 'القراءة', Notes: 'ملاحظات',
    'Edition not written': 'الطبعة غير مكتوبة', 'No notes yet. Use Edit to write some.': 'لا ملاحظات بعد. اكتب بعضها من «تعديل».', 'Related books': 'كتب ذات صلة', 'You don’t have any edition yet.': 'ليس عندك أي طبعة بعد.',
    'You have this one': 'هذه عندك', 'On your buy list': 'في قائمة الشراء', 'Not wanted': 'غير مطلوبة', 'Next page': 'الصفحة التالية', 'Previous page': 'الصفحة السابقة', Page: 'صفحة',
    // Saving
    'Moved to your most wanted shelf': 'نُقل إلى رف الأهم', 'Moved to your buy list': 'نُقل إلى قائمة الشراء', 'Moved to the books you have': 'نُقل إلى الكتب التي عندك', 'Added to your reading list': 'أُضيف إلى قائمة القراءة',
    'Moved to Better copy, as needing a different edition': 'نُقل إلى «نسخة أفضل» لأنه يحتاج طبعة مختلفة', 'Moved to Let go': 'نُقل إلى «أستغني»',
    'That wasn’t saved: this browser refused to store it. Save a backup file and free up some space.': 'لم يُحفظ: رفض هذا المتصفح تخزينه. احفظ نسخة احتياطية وأفرغ بعض المساحة.',
    'Changes saved': 'حُفظت التغييرات', 'Book added': 'أُضيف الكتاب', 'Book deleted': 'حُذف الكتاب', 'That picture couldn’t be opened. Try a JPG or PNG.': 'تعذّر فتح هذه الصورة. جرّب JPG أو PNG.',
    'Write the title first.': 'اكتب العنوان أولًا.', 'That isn’t a web address. Copy it from the store’s page, like https://store.com/book': 'هذا ليس عنوان موقع. انسخه من صفحة المتجر، مثل https://store.com/book',
    'Type a title or an ISBN first.': 'اكتب عنوانًا أو ردمكًا أولًا.', 'Looking…': 'أبحث…', 'Nothing found. Fill it in yourself and add a photo of the cover.': 'لم أجد شيئًا. املأه بنفسك وأضف صورة الغلاف.',
    'Couldn’t reach the book catalogues. Check your connection and try again.': 'تعذّر الوصول إلى فهارس الكتب. تحقق من اتصالك وحاول مرة أخرى.',
    'That cover couldn’t be downloaded. You can add a photo instead.': 'تعذّر تنزيل هذا الغلاف. يمكنك إضافة صورة بدلًا منه.',
    'That isn’t a Maktabty backup, a Book List export or a Goodreads export.': 'هذا ليس نسخة احتياطية من مكتبتي ولا ملفًا من Book List أو Goodreads.',
    'Everything in that backup is already here': 'كل ما في هذه النسخة موجود هنا بالفعل', 'Those books are all here already': 'هذه الكتب كلها هنا بالفعل', 'There are no books in that file': 'لا كتب في هذا الملف',
    'Every book has a cover': 'لكل كتاب غلاف', 'Couldn’t reach the book catalogues. Try again when you’re online.': 'تعذّر الوصول إلى فهارس الكتب. حاول مرة أخرى حين تتصل.',
    'No more covers found. You can add your own photos.': 'لم أجد أغلفة أخرى. يمكنك إضافة صورك.', 'Marked as replaced': 'عُلّم أنه استُبدل', 'Marked as gone. Search will still remember it.': 'عُلّم أنه خرج. سيظل البحث يتذكره.',
    'Marked as not yours. Search will still remember it.': 'عُلّم أنه ليس عندك. سيظل البحث يتذكره.', 'Keeping it': 'سيبقى', 'Open to other editions again': 'مفتوح لطبعات أخرى من جديد', 'One edition is enough': 'تكفي طبعة واحدة',
    'Edition taken off your buy list': 'أُزيلت الطبعة من قائمة الشراء', 'Edition added to your buy list': 'أُضيفت الطبعة إلى قائمة الشراء', 'Off the most wanted shelf': 'أُنزل من رف الأهم', 'On the most wanted shelf': 'على رف الأهم',
    'Marked as reading': 'عُلّم أنك تقرؤه', 'Marked as finished': 'عُلّم أنك أنهيته', 'Sample books added. Remove them from More.': 'أُضيفت كتب تجريبية. احذفها من «المزيد».', 'Sample books removed': 'حُذفت الكتب التجريبية',
    'Finished it. Well done': 'أنهيته. أحسنت', 'Level cleared': 'أُزيلت الأهمية',
    // The book form
    'Add a book': 'أضف كتابًا', 'Edit book': 'تعديل الكتاب', 'Add a photo': 'أضف صورة', 'Remove picture': 'احذف الصورة', 'Find details and cover': 'ابحث عن التفاصيل والغلاف', 'Asks openlibrary.org and archive.org': 'يسأل openlibrary.org و archive.org',
    'Do you have it?': 'هل هو عندك؟', 'I had it, it’s gone': 'كان عندي وخرج', 'It’s a copy, I need the original': 'نسخة مصورة، أحتاج الأصل', 'I want to swap it for a different edition': 'أريد استبداله بطبعة أخرى',
    'It’s old or worn, I need a new one': 'قديم أو مهترئ، أحتاج نسخة جديدة', 'I want to get rid of it': 'أريد الاستغناء عنه', 'shows on the top shelf': 'يظهر على الرف العلوي',
    'How much do you want it?': 'ما مدى رغبتك فيه؟', 'How much do you want them?': 'ما مدى رغبتك فيها؟', 'Which edition do you want?': 'أي طبعة تريد؟', 'Publisher, translator, hardcover…': 'الناشر، المترجم، غلاف مقوّى…',
    'Where to buy it': 'من أين تشتريه', 'Book fair hall': 'قاعة المعرض', Stand: 'الجناح', 'Shop or publisher': 'المكتبة أو الناشر', 'Price (EGP)': 'السعر (جنيه)', 'Store links': 'روابط المتاجر',
    'Add another link': 'أضف رابطًا آخر', 'Store name': 'اسم المتجر', 'Link to the book in that store': 'رابط الكتاب في ذلك المتجر', 'Remove this link': 'احذف هذا الرابط', 'legend:Reading': 'القراءة',
    'Started on': 'بدأته في', 'Page reached': 'وصلت إلى صفحة', 'Finished on': 'أنهيته في', 'More details': 'تفاصيل أخرى', Volume: 'الجزء', Publisher: 'الناشر', Year: 'السنة', 'From the title': 'حسب العنوان',
    Format: 'الشكل', Hardcover: 'غلاف مقوّى', Paperback: 'غلاف ورقي', 'E-book': 'كتاب إلكتروني', Audiobook: 'كتاب صوتي', 'Where it’s kept': 'مكانه', 'Lent to': 'مُعار إلى', Delete: 'احذف', Cancel: 'إلغاء',
    'Save book': 'احفظ الكتاب', 'Save changes': 'احفظ التغييرات', 'Add as another edition': 'أضفه طبعةً أخرى', 'Add book': 'أضف الكتاب',
    // Quick add and a list
    'Add books': 'أضف كتبًا', 'These are': 'هذه الكتب', 'Where they’re kept': 'مكانها', 'stays until you change it': 'يبقى حتى تغيّره', 'Title, author or ISBN': 'العنوان أو المؤلف أو الردمك',
    'Type or scan here': 'اكتب أو امسح هنا', Add: 'أضف', 'Enter adds it and clears the box for the next one. Type an author to see their books.': 'زر Enter يضيفه ويفرغ الخانة للكتاب التالي. اكتب اسم مؤلف لترى كتبه.',
    Suggestions: 'اقتراحات', 'Fill in all the details': 'املأ كل التفاصيل', Done: 'تم', 'Already listed': 'مُدرج بالفعل', Remove: 'احذف', 'Looking up that ISBN…': 'أبحث عن هذا الردمك…',
    'The online catalogues don’t know that ISBN. Type the title and it’ll be saved with the number.': 'الفهارس على الإنترنت لا تعرف هذا الردمك. اكتب العنوان وسيُحفظ معه الرقم.',
    'One book per line. Put the author after a dash.': 'كتاب في كل سطر. ضع المؤلف بعد شرطة.', 'Add them as': 'أضفها إلى', 'Already saved here or repeated in the list, so skipped:': 'محفوظة هنا من قبل أو مكررة في القائمة، فتخطيتها:',
    // Shopping, Goodreads, marking
    Print: 'اطبع', 'Nothing to buy. Books you want, and copies that need replacing, show up here.': 'لا شيء للشراء. الكتب التي تريدها والنسخ التي تحتاج استبدالًا تظهر هنا.',
    'Book fair, hall not set': 'المعرض، القاعة غير محددة', 'No place set yet': 'لم يُحدَّد مكان بعد', 'Import from Goodreads': 'استيراد من Goodreads', Import: 'استورد',
    'Goodreads knows what you’ve read, but not what’s on your shelves. Choose for each group, so search doesn’t say you have a book you don’t.': 'يعرف Goodreads ما قرأته، لا ما على رفوفك. اختر لكل مجموعة، حتى لا يقول البحث إن كتابًا عندك وهو ليس عندك.',
    'Choose…': 'اختر…', 'I have them': 'عندي', 'I want to buy them': 'أريد شراءها', 'I don’t have them': 'ليست عندي', 'Don’t import': 'لا تستوردها', 'Currently reading': 'أقرؤها الآن', Read: 'مقروء',
    'Which ones do you have?': 'أيها عندك؟', Others: 'أخرى', 'All marked': 'حُدّدت كلها',
    // Midad and the app
    'Midad look': 'مظهر مداد', 'Turn each part on or off to compare. The change shows at once and this browser remembers it.': 'شغّل كل جزء أو أطفئه للمقارنة. يظهر التغيير فورًا ويتذكره هذا المتصفح.',
    'Opening logo': 'شعار الافتتاح', Fonts: 'الخطوط', 'Phone menu, and buttons and fields to match': 'قائمة الهاتف، وأزرار وخانات تناسبها', Popups: 'النوافذ المنبثقة', Animations: 'الحركة',
    'Turn all on': 'شغّل الكل', 'Turn all off': 'أطفئ الكل', 'Play the logo': 'شغّل الشعار', 'Install Maktabty': 'ثبّت مكتبتي', 'Maktabty app': 'تطبيق مكتبتي', Screenshots: 'لقطات الشاشة',
    'Download now': 'نزّلها الآن', 'Saved for offline': 'محفوظ للعمل دون إنترنت', Install: 'ثبّت',
    'Without internet you can open, search, add, edit, move and back up books. Finding new covers and details, and opening store links, needs a connection.': 'دون إنترنت يمكنك فتح الكتب والبحث وإضافتها وتعديلها ونقلها وحفظ نسخة احتياطية. أما إيجاد أغلفة وتفاصيل جديدة وفتح روابط المتاجر فيحتاج اتصالًا.',
    'Offline saving works on the published site.': 'الحفظ للعمل دون إنترنت يعمل على الموقع المنشور.', 'Getting ready to save your library for offline…': 'أستعد لحفظ مكتبتك للعمل دون إنترنت…',
    'Your phone is set to save data, so the covers haven’t been downloaded yet (about 65 MB).': 'هاتفك مضبوط على توفير البيانات، فلم تُنزَّل الأغلفة بعد (نحو 65 ميجابايت).',
    'Saved on this device. Everything opens without internet.': 'محفوظ على هذا الجهاز. كل شيء يفتح دون إنترنت.', 'Maktabty is installed. Open it from your home screen or apps.': 'ثُبّتت مكتبتي. افتحها من الشاشة الرئيسية أو التطبيقات.',
    Tap: 'اضغط', Share: 'مشاركة', 'in the browser.': 'في المتصفح.', Choose: 'اختر', 'Add to Home Screen': 'إضافة إلى الشاشة الرئيسية', ', then': '، ثم', or: 'أو', 'Install app': 'تثبيت التطبيق',
    'The app on iPhone and iPad keeps its own list. If you changed anything here, save a backup first and restore it in the app.': 'التطبيق على iPhone وiPad يحتفظ بقائمته الخاصة. إن غيّرت شيئًا هنا فاحفظ نسخة احتياطية أولًا ثم استرجعها في التطبيق.',
    'Open the browser’s menu.': 'افتح قائمة المتصفح.', 'Add to Home screen': 'إضافة إلى الشاشة الرئيسية', 'Most wanted shelf': 'رف الأهم', 'All your books': 'كل كتبك', 'An opened book': 'كتاب مفتوح',
    Search: 'البحث', 'Books to buy': 'كتب للشراء', 'A newer version of this page is ready.': 'نسخة أحدث من الصفحة جاهزة.', 'You’re offline. Your books, search and changes all still work.': 'أنت دون إنترنت. كتبك والبحث والتعديلات كلها تعمل.',
    // Search results and Reading now
    'Search results': 'نتائج البحث', 'Close search results': 'أغلق نتائج البحث', 'All results, by category': 'كل النتائج حسب الفئة', 'Where they are': 'أين هي', 'How close the match is': 'مدى التطابق',
    Authors: 'المؤلفون', Topics: 'الموضوعات', Publishers: 'دور النشر', Languages: 'اللغات', 'Exact match': 'تطابق تام', 'All the words': 'كل الكلمات', 'Some of the words': 'بعض الكلمات',
    'Had it': 'كان عندي', 'Not mine': 'ليس عندي', 'Every match': 'كل النتائج', 'Type a title, an author or an ISBN.': 'اكتب عنوانًا أو مؤلفًا أو ردمكًا.', 'you have': 'عندك', finished: 'قرأتها',
    'exact matches': 'تطابق تام', 'exact match': 'تطابق تام', series: 'سلاسل', 'pages together': 'صفحة معًا', author: 'مؤلف', authors: 'مؤلفون', 'Share of each list': 'نصيب كل قائمة', 'Show every match': 'اعرض كل النتائج',
    'Reading now': 'أقرأ الآن', 'Nothing on any of your lists matches': 'لا شيء في قوائمك يطابق', 'Reading report': 'تقرير القراءة', 'book open': 'أقرؤه الآن', 'books open': 'أقرؤها الآن', 'pages this week': 'صفحات هذا الأسبوع', 'day in a row': 'يوم متتالٍ',
    'days in a row': 'أيام متتالية', 'pages to go': 'صفحات باقية', 'Last read yesterday': 'قرأت فيه أمس', 'Read today': 'قرأت فيه اليوم',
    // Reports
    'Which books': 'أي الكتب', 'No books on this list yet.': 'لا كتب في هذه القائمة بعد.', 'Reading all that is left takes': 'قراءة كل ما بقي تستغرق', at: 'بمعدل', 'Pages a day': 'صفحات في اليوم',
    'rp:Finished': 'مقروءة', 'rp:Reading': 'أقرؤها', 'rp:Want to read': 'أريد قراءتها', 'rp:Read': 'قرأت', Left: 'باقٍ', Missing: 'ناقصة', 'Need a new copy': 'تحتاج نسخة جديدة', 'To let go': 'للاستغناء',
    Name: 'الاسم', Together: 'المجموع', Books: 'الكتب', 'th:Share': 'النسبة', Days: 'الأيام', Book: 'الكتاب', List: 'القائمة', What: 'ما تحتاجه', 'Pages:': 'الصفحات:', 'th:On': 'اليوم', 'th:Printed in': 'سنة الطبع', 'th:In': 'الشهر', 'under 100': 'أقل من 100',
    'Type the page you reached on the book, under To read, and the bars and days below follow.': 'اكتب الصفحة التي وصلت إليها على الكتاب في «للقراءة»، فتتبعها الأعمدة والأيام أدناه.',
    'Start a book from To read, then type the page you reach as you go.': 'ابدأ كتابًا من «للقراءة»، ثم اكتب الصفحة التي تصلها أولًا بأول.',
    'The last 30 days, from the pages you type in as you read.': 'آخر 30 يومًا، من الصفحات التي تكتبها أثناء القراءة.', 'The last ten finished with a start date.': 'آخر عشرة أنهيتها ولها تاريخ بدء.',
    'Dark squares are finished. Press one to open the book.': 'المربعات الداكنة مقروءة. اضغط مربعًا لفتح كتابه.', 'Good for a free evening.': 'تصلح لأمسية فارغة.', 'The last twelve months.': 'آخر اثني عشر شهرًا.',
    'From now on, a book you mark as finished gets that day’s date and shows here. For one you finished before, choose Edit and fill in “Finished on”.': 'من الآن، الكتاب الذي تعلّمه مقروءًا يأخذ تاريخ ذلك اليوم ويظهر هنا. ولكتاب أنهيته من قبل، اختر «تعديل» واملأ «أنهيته في».',
    'Counting the books on any of your lists.': 'بحساب الكتب في أي من قوائمك.', 'Left to read, without a page count': 'باقية للقراءة، بلا عدد صفحات',
    'Page counts come from Goodreads, Abjjad and shops, and your copy may be another printing. To correct one, open the book, choose Edit and change Pages.': 'أعداد الصفحات من Goodreads وأبجد والمتاجر، وقد تكون نسختك طبعة أخرى. لتصحيح عدد، افتح الكتاب واختر «تعديل» وغيّر «الصفحات».',
    'Show charts': 'اعرض الرسوم', 'Show numbers': 'اعرض الأرقام',
  };
  const look = (t, ctx) => { for (const c of ctx) if (D[`${c}:${t}`]) return D[`${c}:${t}`]; return D[t] || D[t[0].toUpperCase() + t.slice(1)] || null; };
  // "a and b" from the pieces a book needs.
  const needs = s => { const p = s.split(' and ').map(x => D[x]); return p.every(Boolean) ? p.join(' و') : null; };

  // ---------- Sentences with numbers or names in them ----------
  let ctx = [];
  const T = s => core(s, ctx) ?? s;
  const R = [
    [/^Have it, need (.+)$/, m => needs(m[1]) && `عندي، وأحتاج ${needs(m[1])}`],
    [/^You have it, but need (.+)$/, m => needs(m[1]) && `عندك، لكن تحتاج ${needs(m[1])}`],
    [/^You need (.+)\.$/, m => needs(m[1]) && `تحتاج ${needs(m[1])}.`],
    [/^Replaces yours: needs (.+)$/, m => needs(m[1]) && `بدل نسختك: تحتاج ${needs(m[1])}`],
    [/^lent to (.+)$/, m => `مُعار إلى ${m[1]}`],
    [/^Hall (.+)$/, m => `قاعة ${m[1]}`],
    [/^Book fair, hall (.+)$/, m => `المعرض، قاعة ${m[1]}`],
    [/^EGP ([\d,.]+)$/, m => `${m[1]} جنيه`],
    [/^EGP ([\d,.]+), (\d+) without a price$/, m => `${m[1]} جنيه، و${m[2]} بلا سعر`],
    [/^Bought: (.+)$/, m => `اشتريته: ${m[1]}`],
    [/^Remove (.+)$/, m => `احذف ${m[1]}`],
    [/^Move (.+) to another list$/, m => `انقل ${m[1]} إلى قائمة أخرى`],
    [/^How much you want (.+)$/, m => `ما مدى رغبتك في ${m[1]}`],
    [/^The page you reached in (.+)$/, m => `الصفحة التي وصلت إليها في ${m[1]}`],
    [/^(.+): do you have them\?$/, m => `${T(m[1])}: هل هي عندك؟`],
    [/^(\d+) editions on this list$/, m => `${count(m[1], 'edition')} في هذه القائمة`],
    [new RegExp(`^${NUM} books? in my library$`), m => `${count(m[1], 'book')} في مكتبتي`],
    [new RegExp(`^${NUM} books? \\/ ${NUM} finished$`), m => `${count(m[1], 'book')} / قرأت ${m[2]}`],
    [new RegExp(`^${NUM} books? not marked yet$`), m => `${count(m[1], 'book')} لم تُحدَّد بعد`],
    [/^Mark which books I have \((\d+)\)$/, m => `حدّد الكتب التي عندي (${m[1]})`],
    [new RegExp(`^Bring in ${NUM} books? from Book List$`), m => `أحضر ${count(m[1], 'book')} من Book List`],
    [/^Last backup: (.+)$/, m => `آخر نسخة احتياطية: ${m[1]}`],
    [/^I have all (\d+)$/, m => `كلها عندي (${m[1]})`],
    [/^(\d+) left to mark$/, m => `باقٍ ${m[1]}`],
    [new RegExp(`^${NUM} books? marked as yours$`), m => `عُلّم ${count(m[1], 'book')} أنها عندك`],
    [/^(\d+) matches, (?:(\d+) you have|none you have)$/, m => `${count(m[1], 'match')}، ${m[2] ? `${m[2]} منها عندك` : 'ليس عندك منها شيء'}`],
    [/^You have (\d+) of (\d+)\.$/, m => `عندك ${m[1]} من ${m[2]}.`],
    [/^Read in (.+), (\S+) to (\S+)\.$/, m => unit(m[1]) && `قرأته في ${unit(m[1])}، من ${m[2]} إلى ${m[3]}.`],
    [/^You have (\d+ editions?)(?:, and want (one more|(\d+) more)|(\. That’s enough))?\.$/, m => `عندك ${unit(m[1])}${m[2] ? `، وتريد ${m[3] ? `${m[3]} أخرى` : 'واحدة أخرى'}` : m[4] ? '. وهذا يكفي' : ''}.`],
    [/^(\d+) editions are on your buy list\. Keep them all, or choose the one you want\.$/, m => `${count(m[1], 'edition')} في قائمة الشراء. أبقها كلها أو اختر التي تريدها.`],
    [/^(.+)\. (Another edition is|(\d+) other editions are) still on your buy list\.$/, m => `${T(m[1])}. ${m[3] ? `ما زالت ${count(m[3], 'edition')} أخرى` : 'ما زالت طبعة أخرى'} في قائمة الشراء.`],
    [/^(.*)\. (Press Enter|Click it) again to add it as another edition\.$/, m => `${T(m[1])}. ${m[2] === 'Click it' ? 'انقره مرة أخرى' : 'اضغط Enter مرة أخرى'} لإضافته طبعةً أخرى.`],
    [/^Finding covers, (\d+) to go$/, m => `أبحث عن الأغلفة، باقٍ ${m[1]}`],
    [new RegExp(`^${NUM} books? restored$`), m => `استُرجع ${count(m[1], 'book')}`],
    [new RegExp(`^${NUM} books? added(?:, (\\d+) already here)?$`), m => `أُضيف ${count(m[1], 'book')}${m[2] ? `، و${m[2]} موجودة من قبل` : ''}`],
    [new RegExp(`^Add ${NUM} books?$`), m => `أضف ${count(m[1], 'book')}`],
    [new RegExp(`^Import ${NUM} books?$`), m => `استورد ${count(m[1], 'book')}`],
    [new RegExp(`^${NUM} (?:book is|books are) marked as owned on Goodreads and will be added as books you have\\.$`), m => `${count(m[1], 'book')} معلّمة «عندي» في Goodreads وستُضاف إلى كتبك.`],
    [new RegExp(`^Looking for ${NUM} covers?\\. You can keep using the page\\.$`), m => `أبحث عن ${count(m[1], 'cover')}. يمكنك مواصلة استخدام الصفحة.`],
    [new RegExp(`^${NUM} covers? found$`), m => `وجدت ${count(m[1], 'cover')}`],
    [new RegExp(`^One is enough\\. ${NUM} editions? taken off your buy list$`), m => `تكفي واحدة. أُزيلت ${count(m[1], 'edition')} من قائمة الشراء`],
    [new RegExp(`^Only this edition\\. ${NUM} others? taken off your buy list$`), m => `هذه الطبعة فقط. أُزيلت ${count(m[1], 'other')} من قائمة الشراء`],
    [/^Page (\d+) saved$/, m => `حُفظت الصفحة ${m[1]}`],
    [/^Marked “(.+)”$/, m => `عُلّم «${T(m[1])}»`],
    [/^Page (\d+)$/, m => `صفحة ${m[1]}`],
    [/^of (\d+)(?: · (\d+%))?$/, m => `من ${m[1]}${m[2] ? ` · ${m[2]}` : ''}`],
    [/^(\d+)% read$/, m => `قرأت ${m[1]}%`],
    [/^Started (\S+)$/, m => `بدأته ${m[1]}`],
    [/^(\d+) pages a day$/, m => `${m[1]} صفحة يوميًا`],
    [/^about (.+) left$/, m => unit(m[1]) && `باقٍ نحو ${unit(m[1])}`],
    // results.js and Reading now
    [/^matches? for “(.+)”$/, m => `للبحث عن «${m[1]}»`],
    [/^Nothing matches “(.+)”\.$/, m => `لا شيء يطابق «${m[1]}».`],
    [new RegExp(`^You have ${NUM} of ${NUM}, (\\d+%)$`), m => `عندك ${m[1]} من ${m[2]}، ${m[3]}`],
    [new RegExp(`^${NUM} of ${NUM} you have$`), m => `عندك ${m[1]} من ${m[2]}`],
    [new RegExp(`^(.+), (\\d+%) of ${NUM}$`), m => unit(m[1]) && `${unit(m[1])}، ${m[2]} من ${m[3]}`],
    [new RegExp(`^${NUM} others$`), m => count(m[1], 'other')],
    [/^(.+) with none written\.$/, m => unit(m[1]) && `${unit(m[1])} بلا قيمة مكتوبة.`],
    [/^(\d+)% match$/, m => `تطابق ${m[1]}%`],
    [/^Last read (\d+) days ago$/, m => `آخر قراءة قبل ${count(m[1], 'day')}`],
    [/^(.+) to go$/, m => unit(m[1]) && `باقٍ ${unit(m[1])}`],
    [/^Open (.+)$/, m => `افتح ${m[1]}`],
    [/^(.+): (.+), (\d+)%$/, m => { const a = core(m[1], ctx), b = unit(m[2]); return b && `${a || m[1]}: ${b}، ${m[3]}%`; }],
    // pwa.js
    [/^Saving for offline: (\d+) of (\d+)$/, m => `أحفظ للعمل دون إنترنت: ${m[1]} من ${m[2]}`],
    [/^(\d+) of (\d+) pictures saved\. The rest download when you’re online\.$/, m => `حُفظت ${m[1]} من ${m[2]} صورة. الباقي يُنزَّل حين تتصل.`],
    // reports.js
    [new RegExp(`^${NUM} other (series|topics)$`), m => count(m[1], m[2] === 'series' ? 'series' : 'topic')],
    [/^(\d)00 to \1(99)$/, m => `من ${m[1]}00 إلى ${m[1]}99`],
    [/^(\d)00 or more$/, m => `${m[1]}00 فأكثر`],
    [/^(\d{4}) to (\d{4})$/, m => `من ${m[1]} إلى ${m[2]}`],
    [/^([A-Z][a-z]+) (\d{4})$/, m => MONTHS[m[1]] && `${MONTHS[m[1]]} ${m[2]}`],
    [/^(\d{1,2}) ([A-Z][a-z]+)$/, m => MONTHS[m[2]] && `${m[1]} ${MONTHS[m[2]]}`],
    [/^([A-Z][a-z]+) (\d{1,2})$/, m => MONTHS[m[1]] && `${m[2]} ${MONTHS[m[1]]}`],
    [/^([A-Z][a-z]{2})$/, m => SHORT[m[1]] || null],
    [/^Printed in (.+)$/, m => `طُبع ${/ to /.test(m[1]) ? T(m[1]) : `في ${m[1]}`}`],
    [/^In ([A-Z][a-z]+ \d{4})$/, m => `في ${T(m[1])}`],
    [/^On ([A-Z][a-z]+ \d{1,2}|\d{1,2} [A-Z][a-z]+)$/, m => `يوم ${T(m[1])}`],
    [new RegExp(`^${NUM} of ${NUM} finished(?:, ([\\d.]+%))?$`), m => `قرأت ${m[1]} من ${m[2]}${m[3] ? `، ${m[3]}` : ''}`],
    [new RegExp(`^${NUM} of ${NUM} squares are dark$`), m => `${m[1]} من ${m[2]} مربعًا داكنة`],
    [new RegExp(`^${NUM} of ${NUM}$`), m => `${m[1]} من ${m[2]}`],
    [/^(\d+)%$/, m => m[0]],
    [/^books? still to read$/, () => 'لم أقرأها بعد'],
    [/^(.+) together$/, m => unit(m[1]) && `${unit(m[1])} معًا`],
    [/^over (.+)$/, m => unit(m[1]) && `من ${unit(m[1])}`],
    [/^Not counting (.+) without a page count$/, m => unit(m[1]) && `دون احتساب ${unit(m[1])} بلا عدد صفحات`],
    [new RegExp(`^${NUM} a day on average$`), m => `${m[1]} يوميًا في المتوسط`],
    [/^(.+) without a page count (?:is|are) left out\.$/, m => unit(m[1]) && `استُبعد ${unit(m[1])} بلا عدد صفحات.`],
    [new RegExp(`^${NUM} have no (publisher|topic) written\\.$`), m => `${m[1]} بلا ${m[2] === 'publisher' ? 'ناشر' : 'موضوع'} مكتوب.`],
    [new RegExp(`^Number of books by page count(?:, for the ${NUM} with one)?\\.$`), m => `عدد الكتب حسب عدد الصفحات${m[1] ? `، لـ${m[1]} لها عدد` : ''}.`],
    [new RegExp(`^For the ${NUM} with a year\\.$`), m => `لـ${m[1]} لها سنة.`],
    [new RegExp(`^The ${NUM} with a price cost EGP ${NUM}\\.$`), m => `الـ${m[1]} التي لها سعر تكلّف ${m[2]} جنيه.`],
    [/^(\d+) (years?|months?)(?: and (\d+) (months?))?$/, m => [unit(`${m[1]} ${m[2]}`), m[3] && unit(`${m[3]} ${m[4]}`)].filter(Boolean).join(' و')],
    // Labels with a value: "Finished: 3 books", "Store link: Dune", "Arabic, 40 books", "Label\n3 books, 12.3%"
    [/^(.+), ([\d.]+%)$/, m => `${T(m[1])}، ${m[2]}`],
    [/^([^:]+): (.+)$/, m => { const a = core(m[1], ctx), b = core(m[2], ctx); return a || b ? `${a || m[1]}: ${b || m[2]}` : null; }],
    [/^(.+), (\d[\d,.]* \w+)$/, m => unit(m[2]) && `${T(m[1])}، ${unit(m[2])}`],
    [/^(.*)\. ([^.]+)$/, m => { const b = core(m[2], ctx); return b && `${m[1]}. ${b}`; }],
  ];
  function core(t, c) {
    if (!LAT.test(t)) return null;
    const hit = look(t, c) || unit(t);
    if (hit) return hit;
    for (const [re, f] of R) { const m = t.match(re); if (m) { const v = f(m); if (v) return v; } }
    if (t.endsWith('.') && !t.endsWith('..')) { const v = core(t.slice(0, -1), c); if (v) return v + '.'; }
    if (t.includes(' · ')) { const p = t.split(' · '), v = p.map(x => LAT.test(x) ? core(x, c) : x); if (v.every(Boolean)) return v.join(' · '); }
    // A label read aloud, made of parts: "Title, Read: 60 pages, Left: 143 pages". The parts it knows change.
    if (t.includes(', ')) { const p = t.split(', '), v = p.map(x => core(x, c)); if (v.some(Boolean)) return p.map((x, i) => v[i] || x).join('، '); }
    return null;
  }
  // "Now now / حالًا", "Arabic / عربي (3)": the side for this mode, keeping a count at the end.
  function side(t) {
    const m = t.match(/^(.*[A-Za-z].*?) \/ ([^A-Za-z]*[\u0600-\u06FF][^A-Za-z]*?)(\s*\(\d[\d,]*\))?$/);
    return m && (mode === 'en' ? m[1] : m[2]) + (m[3] || '');
  }
  function say(s, c) {
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), t = m[2].replace(/\s+/g, ' ');
    if (!t || !LAT.test(t)) return null;
    let v = side(t);
    if (v == null && mode === 'ar') { ctx = c; v = core(t, c); }
    return v == null ? null : m[1] + v + m[3];
  }
  const where = el => { const c = []; if (el.closest('#reports, #rpList, #results')) c.push('rp'); const p = el.closest('legend, h3, dt, th'); if (p) c.push(p.localName); return c; };
  api.t = s => (mode === 'ar' ? say(s, []) : side(s)) ?? s;

  // ---------- The glosses ----------
  // An Arabic gloss beside English words, as in "Open / <span lang=ar>افتح</span>".
  const glossy = n => n.nodeType === 3 && LAT.test(n.data);
  function gloss(el) {
    if (el.dataset.g || el === html || el === document.body || el.localName === 'a' || el.closest('.logo, .cov, .spn, [dir=auto], [data-raw], .s3-stage')) return;
    el.dataset.g = '1';
    if (el.matches('.sec-head > p.lbl')) {
      const h = el.parentElement.querySelector('.sec-h');
      if (mode === 'ar' && h) h.textContent = el.textContent;
      el.hidden = true;
      return;
    }
    // "Add books<span class=wide-only> / <span ar>…</span></span>": the English is outside the wrapper.
    let host = el;
    const sib = x => { const a = []; for (let n = x.previousSibling; n; n = n.previousSibling) a.push(n); return a; };
    if (!sib(el).some(glossy) && el.parentElement?.matches('.wide-only')) host = el.parentElement;
    const before = sib(host);
    if (!before.some(glossy)) return;
    if (mode === 'en') {
      if (host !== el) host.hidden = true;
      else { el.hidden = true; const t = before.find(n => n.nodeType === 3); if (t) t.data = t.data.replace(/\s*\/\s*$/, ''); }
      return;
    }
    host.classList.remove('wide-only');
    if (host !== el) sib(el).forEach(n => { if (n.nodeType === 3) n.data = ''; });
    let rest = '';
    for (const n of before) {
      if (n.nodeType === 3) { const left = n.data.replace(/[A-Za-z][A-Za-z’'.,:;!?&-]*|\//g, '').trim(); if (left) rest = left + ' ' + rest; n.data = n.data.trim() ? ' ' : n.data; }
      else if (n.localName === 'br') n.hidden = true;
    }
    // What is left of the English, a number in brackets say, goes after the Arabic unless the Arabic has it already.
    rest = rest.split(/\s+/).filter(w => w && !el.textContent.includes(w.replace(/[()]/g, ''))).join(' ');
    if (rest) el.after(' ' + rest);
  }

  // ---------- Walking the page ----------
  const ATTRS = ['placeholder', 'aria-label', 'data-tip', 'title', 'data-rtip'];
  function text(n) {
    const el = n.parentElement;
    if (!el || !LAT.test(n.data) || keep(el)) return;
    const v = say(n.data, where(el));
    if (v != null && v !== n.data) n.data = v;
  }
  function attr(el, a) {
    const s = el.getAttribute(a);
    if (!s || !LAT.test(s) || el.closest('[data-raw]')) return;
    const c = where(el), v = s.split('\n').map(l => say(l, c) ?? l).join('\n');
    if (v !== s) el.setAttribute(a, v);
  }
  function run(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1) return;
    if (root.matches('.ar, [lang=ar]')) gloss(root);
    root.querySelectorAll('.ar, [lang=ar]').forEach(gloss);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), all = [];
    while (w.nextNode()) all.push(w.currentNode);
    all.forEach(text);
    for (const a of ATTRS) { if (root.hasAttribute(a)) attr(root, a); root.querySelectorAll(`[${a}]`).forEach(el => attr(el, a)); }
  }
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(n => n.isConnected && run(n));
      else if (m.type === 'characterData') text(m.target);
      else attr(m.target, m.attributeName);
    }
  }).observe(html, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  document.addEventListener('DOMContentLoaded', () => run(document.body));
})();
