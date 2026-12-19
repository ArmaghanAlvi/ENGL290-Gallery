# ENGL290 Gallery: Conventions

Copied from the ticket plan's shared spec. Every ticket follows this.


### Rules for every thread
1. Read `/mnt/project-files/portfolio/game-plan/01-design-review-and-plan.md` and this file before starting.
2. Only create or edit the files listed under your ticket's **Owns**. If you need a change in a file you don't own, don't make it. Describe it under "Needed from other tickets" in your PR description.
3. Don't add npm dependencies. T0 adds everything needed. If you truly need one, say so in the PR instead.
4. Never put portfolio text in code. All words the player reads come from `public/content/gallery.yaml`, except tiny UI labels (like "Enter/Space").
5. Open the PR with a short summary, how to test it (which room to jump to with the debug keys), and screenshots if you can.
6. Keep it playful, not hard: no deaths, no timers. Rooms should feel active (use the top half, give the player things to do on the way to the signs). Some spots can take a few tries, but nothing should need more than 2-3 attempts.

### Stack
- Phaser 3 (latest 3.x, pinned exact version), Arcade Physics, Vite, plain JavaScript ES modules, `js-yaml` for the content file.
- `npm run dev`, `npm run build` (outputs `dist/`). Netlify UI is set to: branch `main`, base directory empty, build `npm run build`, publish `dist`. T0 adds a matching `netlify.toml` (`[build] command = "npm run build"`, `publish = "dist"`, plus `[build.environment] NODE_VERSION = "22"`).
- Two Vite entry pages: `index.html` (the game) and `reader.html` (read-all-text page).

### Screen, grid, palette
- Game size 960 × 540, `Phaser.Scale.FIT` + `CENTER_BOTH`. Tile size 30 px, so a room is 32 columns × 18 rows.
- Player is 30 px tall (hitbox about 12 × 28).
- Colors (in `src/theme.js`): background `#C9A45C`, ground `#4A2F1B`, platform `#7A5230`, cream `#F3E9D2`, text `#2B1B0E`, accent/highlight `#E07B2A`, exit red `#C0392B`.
- Font: one open-license handwritten font (for example Patrick Hand, OFL) bundled in `public/fonts/`, loaded before the game starts.

### Folder layout (created by T0)
```
index.html, reader.html, vite.config.js, package.json, netlify.toml, README.md
docs/CONVENTIONS.md            (copy of this shared spec)
public/content/gallery.yaml    (owned by T1 only; T0 must NOT create it)
public/content/sample-gallery.yaml  (T0's small test content, used only if gallery.yaml is missing)
public/fonts/, public/media/   (room images go in public/media/<roomId>.png)
src/main.js, src/theme.js, src/config.js
src/content/loadContent.js     (fetch + parse gallery.yaml, validate)
src/scenes/BootScene.js, src/scenes/RoomScene.js
src/core/input.js, src/core/progress.js, src/core/roomLoader.js
src/player/Player.js           (physics/controller)
src/player/StickFigure.js      (drawing + animations, T6 owns after T0)
src/ui/DialogBox.js, src/ui/SpeechBubble.js, src/ui/Prompt.js
src/objects/index.js           (type -> module registry, frozen after T0)
src/objects/sign.js, exhibit.js, prop.js
src/objects/bounce.js, fan.js, ice.js            (T4)
src/objects/button.js, door.js, key.js, lock.js, link.js  (T5)
src/rooms/index.js             (ordered list of the 9 rooms, frozen after T0)
src/rooms/room00-entrance.js ... room08-making.js
src/rooms/entrance/            (T2's extra files)
src/reader/                    (T3)
```

### Content schema: `public/content/gallery.yaml`
```yaml
meta:
  title: "ENGL290 Gallery"
  welcome: |
    Welcome to my ENGL290 Gallery! ...
  exitPrompt: "Are you sure? We have only seen {seen}/{total} total exhibits!"
  exitThanks: "Thanks for visiting!"
  curatorNote: |
    [Curator's note coming soon.]
rooms:
  - id: games                 # must match the room module's id
    number: 1
    title: "Games & Play"
    exhibit:                  # omitted for room 0
      id: games-exhibit
      artTitle: "Rules Make Arguments"
      mainPoints: "Rules make arguments. ..."
      text: |
        Paragraph one...

        Paragraph two...
    signs:
      - id: games-r3
        kind: quote           # quote | note
        quoteId: R3           # from quote-bank.md
        required: true
        text: "The rules do not merely create the experience of play..."
        citation: "Ian Bogost, \"The Rhetoric of Video Games,\" ... p. 121"
        url: "https://..."    # optional: official/legitimate online source only
        connection: "One or two sentences linking the quote to this room."
      - id: games-commons-rule
        kind: note
        text: "Rule: sabotage allowed."
        altText: "Rule: hurting others costs you."   # used by toggles
```
Sign ids follow `<roomId>-<short-name>`. Room ids, in loop order: `entrance, games, twine, ai, marathon, classmates, mith, responses, making` (9 rooms, numbered 0–8). There is no separate exit room: the title screen is both entrance and exit.

### Room module format: `src/rooms/roomNN-<id>.js`
```js
export default {
  id: 'games',
  // 18 strings of 32 chars. '#' ground/solid, '=' platform (solid), '-' one-way platform,
  // '~' ice (solid, slippery), '.' empty. Bottom row is normally all '#'.
  tiles: [ /* 18 rows */ ],
  // Positions are in tiles (x = column, y = row of the object's bottom-left).
  objects: [
    { type: 'exhibit', x: 13, y: 5, w: 6, signId: 'games-exhibit', art: 'games' },
    { type: 'sign', x: 4, y: 16, signId: 'games-r3' },
    { type: 'bounce', x: 20, y: 16 },
    { type: 'fan', x: 25, y: 16, height: 6 },
    { type: 'button', x: 8, y: 16, target: 'commons-door' },
    { type: 'door', x: 10, y: 16, id: 'commons-door', startsOpen: false },
    { type: 'key', x: 3, y: 4, id: 'floppy' },
    { type: 'lock', x: 28, y: 16, keyId: 'floppy', target: 'mith-computer' },
    { type: 'link', x: 15, y: 16, url: 'https://the-forgotten-island-remade.netlify.app/', label: 'Play it' },
    { type: 'prop', x: 2, y: 16, draw: 'plant' },
  ],
  spawn: { fromLeft: { x: 1, y: 16 }, fromRight: { x: 30, y: 16 } },
  // Optional hook for one-off room behavior. Keep it inside this file.
  onCreate(scene, api) {},
  onUpdate(scene, api, time, delta) {},
};
```
`api` (provided by RoomScene) includes: `api.player`, `api.getObject(id)`, `api.openSign(signId)`, `api.say(text)` (speech bubble), `api.content` (parsed YAML), `api.progress`, `api.emit(event, data)`, `api.on(event, fn)`, `api.goToRoom(index, side)`.

### Object module format: `src/objects/<type>.js`
```js
export default {
  type: 'fan',
  create(scene, def, ctx) { /* return a Phaser object or group */ },
  // optional: update(obj, scene, ctx, time, delta)
};
```
`ctx` = `{ tile: 30, toPx(x,y), player, api, physicsGroups }`. T0 ships every module listed above as a working stub that draws a labeled placeholder rectangle, so rooms can place them before the real versions land.

### Events (via `api.emit` / `api.on`)
- `switch:<id>` with `{ on: true|false }`: from buttons and locks to doors and room hooks.
- `sign:closed` with `{ signId, finished }`: after a text box closes.
- `exhibit:seen` with `{ signId }`: when an exhibit is read to its last page.

### Debug keys (dev only, `import.meta.env.DEV`)
- `0`–`8` jump to that room. `G` toggles hitbox debug drawing. `P` prints progress to the console.

---

## What T0 actually provides (API notes for Wave 1)

These are additions and details beyond the spec above. They are part of the frozen shared code.

### `ctx` (passed to every object module's `create` and `update`)
- `ctx.tile` (30), `ctx.toPx(x, y)` → `{ x, y }` = pixel **bottom-left** of tile cell (x, y). An object at `y: 16` stands on a floor in row 17.
- `ctx.player`, `ctx.api`, `ctx.physicsGroups` = `{ solids, oneWay, ice }` (Arcade static groups).
- `ctx.addInteractable({ getBounds, onInteract, setHighlight?, label?, enabled?, promptX?, promptY? })`: the scene picks the closest overlapping interactable each frame, highlights it, shows the "Enter/Space" prompt, and calls `onInteract()` on Enter/Space. Returns a handle for `ctx.removeInteractable(handle)`.
- `ctx.addSolid(gameObject, callback?)`: adds a collider between the player and a body you created (for doors and moving blocks).

### `api` (passed to room hooks; also `ctx.api`)
- Everything in the spec: `player, getObject(id), openSign(signId, { alt }), say(text, opts), content, progress, emit, on (returns an unsubscribe fn), goToRoom(index, side)`.
- Extra: `openText(title, text)`, `isBusy()` (a text box is open or the room is changing), `setEdgesEnabled(bool)` (turn edge transitions off, for example during the title intro), `input` (see below), `room`, `roomIndex`, `scene`.
- `goToRoom(index, side)`: `side` is `'left'` (spawn at `fromLeft`) or `'right'` (spawn at `fromRight`). Index wraps around 0–8.
- `say(text, { choices, hint })` opens a speech bubble above the player. Any key or click continues. Resolves `{ finished, choice }`.

### Input (`api.input`, from `src/core/input.js`)
- `isDown(action)`, `pressed(action)` (this frame only), `pressedCode('KeyR')`, `anyKeyPressed()`, `clicked()`, `onceAny(cb)` → Promise (next key or click; clicks on interactive objects like a button are ignored).
- Actions: `left, right, up, down, jump, interact, close`.

### Player (`api.player`, from `src/player/Player.js`)
- `x, y` (body center), `bottom`, `headY`, `body`, `sprite`, `facing`, `state`, `onGround`, `figure` (StickFigure).
- `freeze()` / `unfreeze()`, `setVisible(v)`, `teleport(x, bottomY)`.
- For mechanics: `restoreDoubleJump()` (bounce pads), `setOnIce()` (call each frame the player stands on ice), `externalForceY` (px/s², added once then reset each frame; fans set it negative to push up).
- The player is locked automatically while a text box or bubble is open (`player.modalLock`).

### Gravity (`player.gravityDir`)
- `1` normal, `-1` flipped (falls up, walks on ceilings, figure drawn upside down). `player.setGravityDir(dir)`; `player.feetY` is the y of the surface the feet are on. Teleport/respawn and room changes reset it to normal. Fans and bounce pads only act on normal gravity.

### More object types
- `flip` gravity orb: `{ type: 'flip', x, y, mode?: 'toggle' | 'up' | 'down' }`.
- `mover` moving platform: `{ type: 'mover', x, y, w, to: { x, y }, period?, pause?, phase?, oneWay?, id?, startsOn? }` (x, y = top-left tile; carries the rider).
- `block` switch block: `{ type: 'block', x, y, w, h, id, color?, startsOn?, oneWay? }` (listens for `switch:<id>` like doors).
- `pickup` collectible: `{ type: 'pickup', x, y, group, look?: 'page' | 'star' | 'gear' | 'spark' }`; collecting the whole group emits `switch:<group>` { on: true }.
- `crumble` dropping shelf: `{ type: 'crumble', x, y, w, delay? }` (shakes, drops, comes back after ~2.6 s).
- `portal`: `{ type: 'portal', x, y, id, to, color?, switchId?, startsOn? }` (1x2 tiles; `to` = partner portal's id).

### Signs and exhibits
- `sign` objects return a container with `setSignId(id)`, `getSignId()`, `setAlt(bool)`, `isAlt()`. With `setAlt(true)` a note sign shows its `altText`.
- Signs show a red dot when `required: true`. Quote signs show “ ” on the board.
- Exhibits mark themselves seen when read to the last page (Esc on the last page also counts). Exhibits page through; quote and note signs always fit on one page (`DialogBox.open(..., { fit: true })` grows the box, then shrinks the font if it must).

### Text boxes (`src/ui/DialogBox.js`, `src/ui/SpeechBubble.js`)
- `DialogBox.open(scene, { title, sections, choices })` and `SpeechBubble.open(scene, anchor, { sections, choices, hint })` both return `Promise<{ finished, choice }>`. Only one is open at a time (`scene.modal`).
- `openText(scene, title, text)` is exported from `DialogBox.js` for the curator's note.

### StickFigure API (T6 must keep it)
`constructor(scene)`, `container`, `setPosition(x, bottomY)`, `setFacing(dir)`, `play(state)`, `wave()` → Promise, `enterDoor()` → Promise, `setVisible(v)`, `setAlpha(a)`, `destroy()`.

### Media
Drop `public/media/<art>.png` (the exhibit's `art` value, usually the room id) and it shows in that room's frame. No code change needed.

### Stub rooms
Rooms 1–8 are stubs (flat floor, one exhibit `<id>-exhibit`, one sign `<id>-sample`). Room 1's stub also had a wall-jump shaft (wall jumping has since been removed), a one-way platform and an ice strip for testing. The `<id>-sample` sign ids only exist in `sample-gallery.yaml`; with the real `gallery.yaml` they show "Missing sign" until the room tickets replace the stubs.
