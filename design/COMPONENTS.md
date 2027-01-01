# CodeNook design system

For people and AI tools editing this site. Read this before adding or changing a section.
Styles are in `assets/site.css`, behaviour in `assets/site.js`, token values in `design/tokens.json`.

## Rules

1. Use role tokens (`--bg`, `--text`, `--muted`, `--border`, `--action`, `--on-action`, `--danger`), never `--raw-*` or a hex value. The accent colour is for things people press and for agent status. Keep everything else neutral.
2. Set colour by putting a surface class on a section or tile. Everything inside follows, in both themes.
3. After changing a colour in `tokens.json`, make the same change at the top of `site.css`, then run `node design/check-contrast.mjs`. It must pass.
4. Anything people press is at least 44px tall, reachable by keyboard and has a visible focus outline.
5. Never show a state by colour alone. Pair it with a word or an icon.
6. Move things only to confirm a press or show a state change. Use `--motion-feedback` for colour and `--motion-spring` for movement. No scroll effects, and no loops except the spinner while an agent is working. Respect `prefers-reduced-motion`.
7. Glass (`.glass`) is for floating controls and overlays: header, pop-ups, role switcher, captions, video play button and the booking card. Never use it for forms, tables, the agent panel or long text. Keep the tint at the values in `site.css`; they hold text at 4.5:1 over anything behind it. It turns solid for `prefers-reduced-transparency` and forced colours.
8. One `h1` per page, headings in order, real `button`, `a`, `table`, `label` and `section` elements. AI browsing tools depend on these as much as screen readers do.

## Surfaces

| Class | Use for | Do not use for |
| --- | --- | --- |
| `surface-page` | Long text, forms, tables | Emphasis |
| `surface-brand` | The hero of each page, one later section, tiles | Two sections in a row |
| `surface-soft` | Quiet grouping between page sections | Two sections in a row |
| `surface-strong` | Footer, booking section, agent panel, one tile | Long text |
| `surface-highlight` | A new or changed record, success messages, one tile | Full sections, or error messages |

## Components

| Component | What it does | When not to use it |
| --- | --- | --- |
| `.btn` | The main action in a section | More than one per group. Use `.btn.secondary` for the rest |
| `.btn.small` | Actions inside a panel or the header | Heroes |
| `.workspace` | Shows a record (`.record`) with an agent (`.agent`) beside it | For chat on its own. The agent always sits next to data people can check |
| `.agent` | Agent status, a list of steps with sources, and one decision. `data-state` is `waiting`, `working`, `done` or `declined`; children with a matching `data-when` are shown | Without a decline option, or for a step that can't be taken back without asking first |
| `.presets` | Switches between role-based views of the same layout | Page navigation |
| `.bento` + `.tile` | Grid of unequal tiles. Six columns: `.tile` spans 2, `.w3` 3, `.w4` 4, `.w6` 6. One column on phones | Steps in an order. Use `.steps` |
| `.nook` | The logo's bracket, framing a product view | More than once per page, or around plain text |
| `.glass` | Adds the glass layer to a positioned element. Set `--glass-tint` to `var(--glass-overlay)` for pop-ups and captions | See rule 7 |
| `.ribbon` | The folded evergreen artwork behind glass (`assets/ribbon.svg`) | Directly behind text, or more than twice per page |
| `.rows` | Short points with a heading each | More than eight items |
| `.steps` | A process in order. Set `--n` to the number of steps | Unordered points |
| `.field` | Label, input and error text | Placeholder text in place of a label |
| `.pop` | Header pop-ups for the menu and display settings | Page content |

## Display settings

`data-theme` (`light`, `dark`, or absent to match the device) and `data-density` (`compact`, or absent) sit on `<html>`.
Every new component must work in all four combinations.
