# Maktabty · مكتبتي

A personal book tracker: what I have, what I want, and what needs replacing. Search it before buying a book.

Open `index.html` in a browser. There is nothing to install.

Dummy books for trying the design are in `js/samples.js`. They no longer load by themselves: an empty library offers them, and **More > Remove sample books** clears them.

## My own books
`js/mybooks.js` lists 642 books (291 from ما وراء الطبيعة, فانتازيا, سافاري, رجفة الخوف and روايات عالمية للجيب, then 10 as batch 2, 6 as batch 3, 14 as batch 4, 13 as batch 5, 45 as batch 6, 1 as batch 7, 2 as batch 8, 5 as batch 9, 30 as batch 10, 18 as batch 11, 9 as batch 12, 87 as batch 13, 8 as batch 14, 10 as batch 15, 1 as batch 16, 62 as batch 17 and 30 as batch 18) that go into "I have" once in every browser that opens the page.
Deleted ones stay deleted. To add more books later, give them the next `batch` number: browsers that already have the earlier ones get only the new batch. The first list and covers (`assets/covers/`) come from the `ahmed-khaled-tawfik` project; the cover art belongs to its publishers.

`js/tobuy.js` does the same for 198 books in "To buy", marked Maybe. Different editions of one title are separate, with the edition noted.
`js/goodreads.js` brings in the Goodreads library export (2,282 books): the books not here yet go in through `TO_BUY` (batch 8), want to read ones as not owned, read ones as not marked yet, owned ones as books I have, each linked to its Goodreads page; books already here get their Goodreads reading (read with the day, want to read, owned) as `MY_READ` batch 32.

## Moving books between lists
**Move to** is on every card and in the opened book: To buy, I have, To read, Better copy, Let go, Most wanted. Each move can be undone.

An opened book shows everything on one page on a computer (details, cover, marks, reading, notes, editions and related books) and on two on a phone. `fit()` in `js/app.js` makes the contents a little smaller when a window is too short for them.
"To read" is added on top of the book's other list, because reading a book and owning it are separate.

## Sections
The whole page follows **3D Book Shelf** by [Sumit](https://codepen.io/editor/sumit011/pen/01a25663-4d4c-713b-b2fb-edb0513faea3): its paper, type, boxed labels,
shelf, unfolding sheet and ink reveal, with Arabic where the original has Japanese. Some sections keep the way their own template moves:

| Section | What goes there | Movement from the `templates` repo |
|---|---|---|
| Most wanted | The books you want most, new or replacements | 3D Book Shelf (Sumit) |
| Want to buy | Books you don't have yet | Animated Books, hardcover (Marco Barría, Codrops) |
| Books I have | Everything you own, with finished, lent and "needs a better copy" marks | Reading Room (Pavel Troshkin) |
| Want to read | Your reading list, owned or not | Manga Reading List |
| Needs a better copy | Copies that need the original, another edition, or a new one | Book Shelf (realvjy) |
| To let go | Books to give away, sell or donate | Animated Books, paperback |
| Opening a book | Details, status, notes and related books | Book Preview with BookBlock (Codrops) |

## Books not marked yet
`js/aktbooks.js` adds every other book in the ahmed-khaled-tawfik project once per browser: his own, the series he took part in, Lasheen, books he introduced, books about him, writers he influenced and books he loved.
They don't count as yours until marked: **Which ones do you have?** (over Books I have, or in More) lists them with **Have it**, **Want it** and **No**. `own: 'ask'` is that state.

## Editions
Books with the same title and author are treated as editions of one book. The opened book lists them: **One is enough** takes the other editions off the buy list, **Want another edition** adds one to it.
"Swap for another edition" is separate: it means the copy you have should be replaced, and puts it in Better copy.

## Midad look (on trial)
Opening logo, fonts, phone menu, popups and animations after [Midad](https://midad-web-240.pages.dev/). **More > Try the Midad look** switches each one on or off.
The logo is our own مكتبتي drawn in the same blocky style; Midad's logo isn't used. Covers keep their printed lettering.
It all lives in `css/midad.css` and `js/midad.js`, with its markup in `index.html`. `css/capsule.css` gives every menu, field and button the shape of the phone menu; the "Phone menu" switch covers it too.

## Covers
Covers are worn two-ink prints, as in 3D Book Shelf. A book without a picture gets one of that template's twelve artworks with its own title printed on it.
Real covers show in their own colours, a little worn. Turn off **More > Show covers in their own colours** to print them in one ink instead.
The artwork is in `assets/print/` (`c-` covers, `s-` spines, `worn` the worn edge), taken from the template with its lettering removed.

## Adding books
- **Add books** (quick): type a title, press Enter, type the next. Suggestions come from a built-in list of well-known books in Arabic
  (`js/known.js`, works offline) and from Open Library and the Internet Archive. Typing an author lists their books; click each one you have.
  A USB barcode scanner works in the same box.
- **More > Add a list of books**: one per line, `title - author`. Also takes columns pasted from Excel.
- **More > Find missing covers** looks for covers of every book without one.
- **More > Import from Goodreads or Book List** takes a Goodreads export (My Books > Import and export > Export library)
  or a JSON export of the [book-list](https://github.com/SamehBilal/book-list) app. Books already here are skipped.
  When both apps are on one address, the menu offers to bring the lists over directly.

## Buying
Each book to buy has a level: **Now now**, **Must have**, **Soon** or **Maybe**. The list is sorted by it and can be filtered by it.
**Store link** saves links to the book in online stores, with an optional name for each. They show as buttons that open the store in a new tab.

**Shopping list** gathers the books to buy and the copies to replace: the book fair hall by hall in stand order, then shop by shop, with prices
and a total. Set the hall, stand, shop and price when editing a book. Tick a book once it's bought. It prints as a paper list.

## The app, and offline
**More > Install the app** shows screenshots and installs Maktabty on a phone or computer (on iPhone and iPad: Share > Add to Home Screen).
After the first visit every page file, cover, font and picture (about 65 MB) is saved, so opening, searching, adding, editing, the shopping list and backups all work without internet.
Finding new covers and details, and opening store links, needs a connection; covers asked for while offline are looked up when it is back. A phone set to save data is asked before the download.
- Holding the app's icon offers **Do I have it?**, **Add books**, **Shopping list** and **Reports**. On Android, sharing a page from a store to Maktabty starts a book to buy with its link. On a computer, backup files open with the app.
- `manifest.webmanifest` describes the app, `js/pwa.js` does the saving, installing and opening, and `sw.js` answers from the saved copy. New scripts and stylesheets go in the list in `sw.js`.
- **After every change run `node tests/sw.test.js --stamp`**, or visitors keep the old page. It also rewrites `assets/offline.json`, the list of pictures and fonts to save.
- `assets/screenshots/` is what stores and the install window show. Retake them when the look changes, under new file names, because saved pictures are kept by name. `share.jpg` there is the picture shown when the site's link is shared (its tags are at the top of `index.html`).

The opening logo plays each time the page opens. Books added on one device don't appear on another by themselves: move them with a backup file. On iPhone the installed app also keeps a list of its own, apart from Safari.

## Your data
Books are stored in the browser (IndexedDB), separately for each browser, device and address.
Use **More > Save a backup file** regularly. **Restore from a backup** merges: the newer version of each book wins and nothing is removed,
so it also moves books between devices.

Titles, authors and ISBNs you add or look up are sent to openlibrary.org, and Arabic ones to archive.org, to find details and covers. Nothing else leaves the browser.

## Code
- `js/match.js`: search and duplicate detection, English and Arabic. Test with `node tests/match.test.js`.
- `js/lookup.js`: the online catalogues. `js/import.js`: Goodreads and book-list files. Test with `node tests/import.test.js`.
- `js/i18n.js`: the site's words in Arabic, English or both. `js/reports.js`: Reports. `js/results.js`: the page of search results.
- `js/store.js`: saving, and checking of backup files. `js/cover.js`: covers and spines. `js/shelf3d.js`: the 3D shelf. `js/app.js`: the rest.
- `css/app.css`: page, search and forms. `css/templates.css`: covers, shelf and sections.
- Fonts (Open Font License): Newsreader, Inter Tight and Instrument Serif; Markazi Text and Noto Sans Arabic for Arabic; Noto Kufi Arabic and Amiri for the Midad look.

The Codrops designs may be used and built upon, but not republished as they are.

## Reports

More → Reports (also in "Books I have", at the foot of the page, and at `index.html?do=reports`) counts what is read and what is left, in books and pages, and charts series, authors, translators, publishers, topics, lengths, years and lists. `js/reports.js` works everything out from the books each time it draws; every bar opens the books behind it, and "Show numbers" turns the charts into tables.

Page counts for the books that come with the page are in `js/pages.js`, by id. A number typed in Edit → Pages wins. Books without a sure number are left out of the page totals, and the report says how many. Marking a book as finished stores that day's date, for the monthly charts.

## Search results

Typing in the search box shows the quick answer underneath. Enter, or "All results, by category" at the bottom of it, opens the full page of results (`js/results.js`, drawn like Reports): how many match and what share you have, have on the buy list and have finished; one bar cut by list; then bars by reading, how close the match is, author, series, topic, publisher and language, each with its count and percentage. Pressing a bar keeps only those books in the list below, which groups them by list; each book shows how close it is to what was typed.

## Reading progress

"To read" shows the books being read first, under "Currently reading", with pages this week, days in a row and pages to go above them, each with a bar and a box for the page reached; the opened book has the same. Starting a book stores the day (`started`) and the page it starts from; every page typed in after that goes into the book's `log` as `[day, page]`, keeping each day's first and latest entry, and reaching the last page marks it finished. Reports turn the log into "Reading now" (books being read, pages in the last 7 and 30 days, days in a row, average days per book), "How far along each book is", "Pages read each day" for the last 30 days and "Days each book took". Edit has "Started on" and "Page reached" for corrections.

## The site's language

More → Site language chooses the words of the site itself: العربية, English, or Both, the English with an Arabic gloss as the site was first made (the default). Each browser remembers its choice. Arabic turns the page right to left. `js/i18n.js` does it as the page draws: English hides the Arabic glosses; Arabic keeps them, drops the English beside them and translates the rest from its own table, with the counting forms Arabic needs (كتاب واحد، كتابان، 3 كتب، 11 كتابًا). Titles, authors and notes are never changed. A new piece of English in the code needs its Arabic added to that table, or it shows in English.

## A book's language

A book's language is Arabic, English or Mixed (both in one book), chosen in Edit → More details. Left unset, it follows the title: Arabic script is Arabic, Arabic with Latin words is Mixed, anything else English. Older values such as "العربية" are read as Arabic. "I have" can be filtered by language when there is more than one, and Reports count them.

`js/tobuy.js` also works in batches: add new books with the next `batch` number and each browser gets them once.
