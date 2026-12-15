# Maktabty · مكتبتي

A personal book tracker: what I have, what I want, and what needs replacing. Search it before buying a book.

Open `index.html` in a browser. There is nothing to install.

Dummy books for trying the design are in `js/samples.js`. They no longer load by themselves: an empty library offers them, and **More > Remove sample books** clears them.

## My own books
`js/mybooks.js` lists 334 books (291 from ما وراء الطبيعة, فانتازيا, سافاري, رجفة الخوف and روايات عالمية للجيب, then 10 as batch 2, 6 as batch 3, 14 as batch 4 and 13 as batch 5) that go into "I have" once in every browser that opens the page.
Deleted ones stay deleted. To add more books later, give them the next `batch` number: browsers that already have the earlier ones get only the new batch. The first list and covers (`assets/covers/`) come from the `ahmed-khaled-tawfik` project; the cover art belongs to its publishers.

`js/tobuy.js` does the same for 198 books in "To buy", marked Maybe. Different editions of one title are separate, with the edition noted.

## Moving books between lists
**Move to** is on every card and in the opened book: To buy, I have, To read, Better copy, Let go, Most wanted. Each move can be undone.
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

## Editions
Books with the same title and author are treated as editions of one book. The opened book has an Editions page: **One is enough** takes the other editions off the buy list, **Want another edition** adds one to it.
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

## On a phone
Opened from a web address (https), the page can be installed from the browser's menu and then works offline. `sw.js` lists the files it keeps:
add new scripts and stylesheets there. The saved copy opens first and a newer one is fetched behind it, so **after every change run
`node tests/sw.test.js --stamp`**, or visitors keep the old page (`node tests/sw.test.js` checks it). Covers, fonts and pictures are saved as they are first shown.
The opening logo plays once per visit, not on every refresh. Books added on one device don't appear on another by themselves: move them with a backup file.

## Your data
Books are stored in the browser (IndexedDB), separately for each browser, device and address.
Use **More > Save a backup file** regularly. **Restore from a backup** merges: the newer version of each book wins and nothing is removed,
so it also moves books between devices.

Titles, authors and ISBNs you add or look up are sent to openlibrary.org, and Arabic ones to archive.org, to find details and covers. Nothing else leaves the browser.

## Code
- `js/match.js`: search and duplicate detection, English and Arabic. Test with `node tests/match.test.js`.
- `js/lookup.js`: the online catalogues. `js/import.js`: Goodreads and book-list files. Test with `node tests/import.test.js`.
- `js/store.js`: saving, and checking of backup files. `js/cover.js`: covers and spines. `js/shelf3d.js`: the 3D shelf. `js/app.js`: the rest.
- `css/app.css`: page, search and forms. `css/templates.css`: covers, shelf and sections.
- Fonts (Open Font License): Newsreader, Inter Tight and Instrument Serif; Markazi Text and Noto Sans Arabic for Arabic; Noto Kufi Arabic and Amiri for the Midad look.

The Codrops designs may be used and built upon, but not republished as they are.
