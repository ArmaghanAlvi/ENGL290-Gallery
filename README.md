# ENGL290 Gallery

A small 2D platformer that is also my ENGL290 final portfolio. Every screen is a room from the semester. Walk off either edge to move to the next room; the rooms loop.

- Play: `index.html` (the game)
- Read everything as plain text: `reader.html`

Built with Phaser 3 (Arcade Physics), Vite and plain JavaScript. All the words in the game come from one file: `public/content/gallery.yaml`.

## Run it

```bash
npm install
npm run dev      # local dev server, prints a URL like http://localhost:5173
npm run build    # production build into dist/
npm run preview  # serve the built dist/ locally
```

Needs Node 20 or newer (Netlify uses Node 22, set in `netlify.toml`).

### Controls

| Action | Keys |
|---|---|
| Move | A / D or Left / Right |
| Jump (press again in the air to double jump) | W or Up |
| Interact (read a sign, use a door) | Enter or Space, or click |
| Close a text box | Esc |

Wall slide: hold toward a wall while falling. Wall jump: jump while sliding.

### Debug keys (only in `npm run dev`)

- `0`–`8`: jump to that room
- `G`: show/hide hitboxes
- `P`: print exhibit progress to the browser console

## Edit the text

Open `public/content/gallery.yaml`. Every room, exhibit, quote sign and note is there. Rooms refer to signs by id (for example `games-r3`), so you can change wording freely without touching code. Keep each `id` the same unless you also change the room file that uses it.

If `gallery.yaml` is missing, the game falls back to `public/content/sample-gallery.yaml` (test text) and logs a warning in the console.

## Add or change a room

Rooms live in `src/rooms/roomNN-<id>.js` and are listed in order in `src/rooms/index.js`. A room is:

- `tiles`: 18 strings of 32 characters. `#` ground, `=` platform, `-` one-way platform, `~` ice, `.` empty.
- `objects`: things placed by tile position (`x` = column, `y` = the row the object stands in). Types are in `src/objects/index.js`: `sign`, `exhibit`, `prop`, `bounce`, `fan`, `ice`, `button`, `door`, `key`, `lock`, `link`.
- `spawn`: where the player appears when entering from the left or right.
- Optional `onCreate(scene, api)` and `onUpdate(scene, api, time, delta)` hooks for one-off room behavior.

See `docs/CONVENTIONS.md` for the full format and the API available to rooms and objects.

## Add art

Put a PNG at `public/media/<art>.png`, where `<art>` is the exhibit's `art` value in the room file (usually the room id, like `mith`). It appears in that room's picture frame automatically.

## Deploy (Netlify)

Connected to this GitHub repo. Settings (also in `netlify.toml`): branch `main`, base directory empty, build command `npm run build`, publish directory `dist`.

## Credits

Font: Patrick Hand by Patrick Wagesreiter, SIL Open Font License (`public/fonts/OFL.txt`).
