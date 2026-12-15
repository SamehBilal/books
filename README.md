# My Library

A personal book tracker: what I have, what I want, and what needs replacing. Search it before buying a book.

Open `index.html` in a browser. There is nothing to install.

## Sections
| Section | What goes there | Design from the `templates` repo |
|---|---|---|
| Most wanted | The books you want most, new or replacements | 3D Book Shelf (Sumit) |
| Want to buy | Books you don't have yet | Animated Books, hardcover (Marco Barría, Codrops) |
| Books I have | Everything you own, with finished, lent and "needs a better copy" marks | Reading Room (Pavel Troshkin) |
| Want to read | Your reading list, owned or not | Manga Reading List |
| Needs a better copy | Copies that need the original, another edition, or a new one | Book Shelf (realvjy) |
| To let go | Books to give away, sell or donate | Animated Books, paperback |
| Opening a book | Details, status, notes and related books | Book Preview with BookBlock (Codrops) |

## Adding books
- **Add books** (quick): type a title, press Enter, type the next. Suggestions come from a built-in list of well-known books in Arabic
  (`js/known.js`, works offline) and from Open Library. Typing an author lists their books; click each one you have.
  A USB barcode scanner works in the same box.
- **More > Add a list of books**: one per line, `title - author`. Also takes columns pasted from Excel.
- **More > Find missing covers** looks for covers of every book without one.

## Your data
Books are stored in the browser (IndexedDB), separately for each browser, device and address.
Use **More > Save a backup file** regularly. **Restore from a backup** merges: the newer version of each book wins and nothing is removed,
so it also moves books between devices.

Titles, authors and ISBNs you add or look up are sent to openlibrary.org to find details and covers. Nothing else leaves the browser.

## Code
- `js/match.js`: search and duplicate detection, English and Arabic. Test with `node tests/match.test.js`.
- `js/store.js`: saving, and checking of backup files. `js/cover.js`: covers and spines. `js/shelf3d.js`: the 3D shelf. `js/app.js`: the rest.
- `css/app.css`: page, search and forms. `css/templates.css`: the template designs.

The Codrops designs may be used and built upon, but not republished as they are.
