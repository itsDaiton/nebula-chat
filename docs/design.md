# Design

How every client screen looks. The style is called **Quiet depth**: neutral surfaces that lift by shade, with colour kept for status.
UI text lives in `apps/client/src/resources.ts`.

## Rules

- **One raised sheet.** Content sits on a single sheet over a quiet canvas, with no full-width header. The left
  panel holds the logo, search and account menu; the title and panel buttons sit in the sheet.
- **Lift by shade, not outline.** Cards use a lighter or darker fill, with no border or shadow. Thin lines only split rows.
- **One popup edge.** Everything that floats (menus, popovers, dialogs, the palette, the floating right panel, tooltips and toasts)
  has the same hairline and a short shadow that stays within a few pixels. A wide, dark shadow reads as a glow.
- **Logo.** The new chat galaxy, as four arms around a star. In the app it is one colour beside the "nebula chat" wordmark (`NebulaLogo`); the coloured
  version (`apps/client/public/icon.svg`) is for the favicon and pages outside the app.
- **No outlines on content.** The composer, notices and alerts are a fill alone. A notice or alert carries its state in a tint and
  its icon, and its text stays neutral so it is easy to read.
- **No solid-white surfaces in dark mode.** The send button is the only element filled with the
  foreground colour; primary buttons use a raised neutral. Light mode keeps the near-black primary.
- **Disabled is quieter, never louder.** What cannot be picked, such as a Retired Model, is dimmed, its badge included.
- **Status colours only for status.** Green, amber and red mark state. Provider logos and the teal and rose stars
  of the galaxy (new chat, 404) and nebula (sign-in) are the only other colours. A figure that went up or down is neither good nor
  bad: more spend is not a success, so its change is an arrow in plain text.
- **Readable text.** At least 4.5:1 contrast in both themes; disabled controls are exempt.
- **One casing.** Labels, badges and buttons are in sentence case (`Queued`, `Page not found`), with the product's own words such as Session
  and Run capitalised. A stopped Run is stated in words, not struck through.
- **One type scale.** 11, 12, 13, 14, 16, 20 and 44 px, plus 32 px for the greeting on a phone and the CLI sign-in code. Geist for text and
  figures; Geist Mono only for code and content shown verbatim.
- **Selected is a fill.** A chosen segment, theme card or row takes a stronger shade in both themes, never a ring: a ring means keyboard focus.
- **One corner scale.** 6 (small marks), 10 (controls and rows), 14 (cards inside a surface), 20 (sheet, dialogs,
  menus, composer) and fully round.
- **Cursor.** Everything that takes a click shows the pointer: buttons, menu and list rows, chips, radios, checkboxes. A disabled
  control keeps the arrow, never the "not allowed" sign. The rule is in the base layer, so no component sets its own.
- **Hover and focus.** Hover is one step of shade, the same 6% on every surface: `--hover` over a bare row, `--raised-hover` for
  a control with its own fill. It fades in 150 ms (menu and palette rows follow the pointer at once), quiet text on it turns to the foreground
  colour, and a selected row wears the same shade. Keyboard focus is a 2 px foreground outline, offset 2 px.
- **Loading, empty, error.** Loading is grey blocks in the shape of the content. Empty and error share one centred
  layout: icon, title, one line, and an action when there is one.
- **Narrow windows.** Below 1180 px the right panel floats over the sheet, closed until it is asked for. Tables hide their least important
  columns instead of being cut off.
- **A list is as tall as its results.** The command palette and the pickers grow and shrink with what they hold, up to a cap; no empty box.
  On a phone the Model picker is as wide as the composer, and Send and Stop keep a 32 px circle inside their 44 px target.
- **Key caps.** A filled mark without a border, the same everywhere.
- **Nothing pops in.** Side panels slide, the composer glides down as a chat starts, and a reply is typed out however it arrives. Settings opens each
  section with its data already there. Motion is short (200 to 300 ms) and follows the Motion setting.
- **Phones.** Buttons and rows are at least 44 px, and keyboard shortcuts are not shown. Wherever the left panel is a drawer, toasts come
  in at the top, under the header, clear of the composer and the account area.
- **"tokens", never "tok".** Write the full word in every label, tooltip and table.
- **Account in one place.** The left panel's footer is the account menu (Settings, Admin, sign
  out). Guests get Sign in and Sign up there, styled alike so neither reads as selected. While no session can be had it says so and offers a retry.
- **New chat is centred.** The composer sits in the middle of the sheet, as in any chat app, with the greeting above it and the starters
  below. The galaxy fills the sheet behind them, dimmer in its lower half and clear behind the text. On a phone the composer stays within reach of the thumb, and the whole galaxy sits at the top of the sheet.
- **Avatars are neutral.** Initials sit on a raised neutral circle until the User uploads an image.
- **Settings is a modal** over the app, with no route of its own.
- **The Inspector shows one view per Reply mode**, without tabs. It stays closed until it is opened or a Run starts. Its Session view never shows the system prompt.

## Colour tokens

They live in `apps/client/src/styles/globals.css`.

| Token                | Light     | Dark      |
| -------------------- | --------- | --------- |
| `--canvas`           | `#ececec` | `#080808` |
| `--panel`            | `#ffffff` | `#161616` |
| `--popover`          | `#ffffff` | `#1f1f1f` |
| `--raised`           | `#f4f4f4` | `#202020` |
| `--hover`            | black 6%  | white 6%  |
| `--border`           | `#ececec` | `#242424` |
| `--border-strong`    | `#d8d8d8` | `#333333` |
| `--foreground`       | `#0a0a0a` | `#f5f5f5` |
| `--muted-foreground` | `#595959` | `#a6a6a6` |
| `--faint`            | `#5f5f5f` | `#969696` |
| `--success`          | `#157038` | `#22c55e` |
| `--warning`          | `#a14a06` | `#f59e0b` |
| `--destructive`      | `#b51919` | `#f87171` |
| `--star`             | `#0a8f7c` | `#4fd6c0` |
| `--rose`             | `#c2386a` | `#ff8fb0` |

Primary buttons are filled with `--foreground` in light mode and `#3a3a3a` in dark mode.
A destructive button filled with colour uses `#d92626` with white text in both themes. Code comments are `#6b6b6b`
light and `#8f8f8f` dark; code strings are `#426e44` and `#a5c89a`.
