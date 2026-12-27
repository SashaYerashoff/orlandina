const paw =
  '<ellipse cx="9.3" cy="5.8" rx="2.58" ry="3.85" transform="rotate(-9 9 6)"/><ellipse cx="16" cy="6.1" rx="2.58" ry="3.85" transform="rotate(13 17 6)"/><ellipse cx="3.7" cy="10.9" rx="2.17" ry="3.2" transform="rotate(-21 4 11)"/><ellipse cx="21" cy="11.4" rx="2.17" ry="3.2" transform="rotate(24 21 12)"/><path d="M5.2 19.3c0-3.1 3.9-8.1 7-8.1 3.4 0 7.3 5.2 7.3 8.3 0 2.4-2.8 3.2-5 2.2-1.6-.7-2.9-.7-4.7.1-2.5.9-4.6-.1-4.6-2.5z"/>'
const art = {
  timer:
    '<path d="M9 2h6m-3 0v3m6 2 2-2" stroke="currentColor" fill="none" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="14" r="8.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="m11 10 1 4 5-2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  bell: '<path d="M4 17c3-4 1-12 8-12s5 8 8 12H4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="3.5" r="1.9"/><path d="M9 19h6a3 3 0 0 1-6 0"/>',
  camera:
    '<path d="M3 7h3.5L9 3.8h6L17.5 7H21q1 0 1 1v11q0 1-1 1H3q-1 0-1-1V8q0-1 1-1Z" stroke="currentColor" fill="none" stroke-width="2.1" stroke-linejoin="round"/><circle cx="12" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="19" cy="10" r="1"/>',
  stamp:
    '<path d="M2 5h20v14H2zM3 17l5-6 4 4 3-3.6 6 6M16 8.5h3" stroke="currentColor" fill="none" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  archive:
    '<path d="M2 4h20v4H2zm2 4v12h16V8m-11 5h6" stroke="currentColor" fill="none" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"/>',
  savefile:
    '<path d="M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5" stroke="currentColor" fill="none" stroke-width="2.45" stroke-linejoin="round" stroke-linecap="round"/>',
  openfile:
    '<path d="M12 15V2M7 7l5-5 5 5M3 16v5h18v-5" stroke="currentColor" fill="none" stroke-width="2.45" stroke-linejoin="round" stroke-linecap="round"/>',
  rewind:
    '<path d="M4.6 8.6A8.3 8.3 0 1 1 4 15M3.3 3.7l.5 6 6.1-.9M12 7v5l3 2" stroke="currentColor" fill="none" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round"/>',
  center:
    '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="12" r="3"/>',
  letter:
    '<rect x="1" y="4" width="22" height="16" rx="3" fill="#fff1d2"/><path d="M1 18l9-8h4l9 8M2 5l10 9L22 5" stroke="#984532" stroke-width="1.45" fill="none" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.1" fill="#df3825"/><circle cx="12" cy="13" r="1.6" fill="#fcba37"/>',
  lens: '<circle cx="10" cy="10" r="7" stroke-width="2.4" fill="none" stroke="currentColor"/><path d="m15 15 6 6M6.5 10h7M10 6.5v7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>',
  flag: '<path d="M5 22V2" stroke="currentColor" fill="none" stroke-width="2.35" stroke-linecap="round"/><path d="M5 3c5-3 10 4 16 .3v10c-6 4-11-3-16 0Z"/>',
  check:
    '<path d="m4 12 5.2 5.4 11-11" stroke="currentColor" fill="none" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>',
  path: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M2 5.5 8 3l8 3 6-2.5v15L16 21l-8-3-6 2.5ZM8 3v15m8-12v15"/>',
  paw,
  heart:
    '<path d="M12 21S1.7 14.5 1.7 7.9C1.7 1.2 9.1.5 12 5.2 15-.1 22.3 1.8 22.3 8c0 6.7-10.3 13-10.3 13Z"/><path fill="#fff" opacity=".66" d="M5.5 9c-1.8.4-1.5-2.5-.16-3.5 2.4-1.9 5.2-1 3.4.4-2.1.4-2.5 2.7-3.2 3.1Z"/>',
  brick:
    '<path fill="#b73321" d="M1 7l13-4 9 4.7v9.1l-14 5.1-8-4.4z"/><path fill="#f84235" d="M8.8 12.5 23 7.6v9.2l-14.2 5.1z"/><path fill="#ff8560" d="M1 7l13-4 9 4.7-14.2 4.8z"/>' +
    [
      [5, 7],
      [9.3, 9],
      [9.1, 5.6],
      [13.2, 7.6],
      [13.5, 4.2],
      [17.6, 6.1],
    ]
      .map(
        ([x, y]) =>
          '<g transform="translate(' +
          x +
          ',' +
          y +
          ')"><path fill="#cd3627" d="M-1.8 0v-1.65h3.6V0c0 1.14-3.6 1.14-3.6 0Z"/><ellipse cy="-1.7" rx="1.8" ry=".97" fill="#ffb38b"/></g>',
      )
      .join(''),
  go: '<path d="M5 4c0-1.4 1.2-2 2.5-1.4l14 8.1c1 .6 1 1.9 0 2.5l-14 8.3C6.2 22 5 21.3 5 20Z"/>',
  chair:
    '<path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" d="M5 4a18 16 0 0 1 14 0L18 13l1.5 8M5 4l1 9-1.5 8M4 13h16M9.5 12.5 9 4M14.5 12.5 15 4"/>',
  arrow:
    '<path d="m8 3 10 9L8 21" stroke="currentColor" fill="none" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>',
  home: '<path d="M2 11 12 2l10 9v1h-2v9h-6v-6h-4v6H4v-9H2Z"/>',
  close:
    '<path d="M6 6 18 18M6 18 18 6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3"/>',
  book: '<path d="M1.3 4.4C5.4 3 7 3.3 11 5v16c-3.1-1.7-6.3-2.3-9.7-1.4ZM22.7 4.4C18.6 3 17 3.3 13 5v16c3.1-1.7 6.3-2.3 9.7-1.4Z"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.6 4.6 6 6m12 12 1.4 1.4M4.6 19.4 6 18M18 6l1.4-1.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
  snow: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4M18 19l-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1"/>',
  coat: '<path d="M8 3q4 5 8 0l6.5 4-3 6-2.5-1.27L18 21H6l1-9.27L4.5 13l-3-6Z"/>',
  star: '<path d="m12 1 3.7 7.1 7.6 1.1-5.8 5.5 1.5 7.5-7-3.6-7 3.6 1.5-7.5L.7 9.2l7.6-1.1Z"/>',
  pause: '<rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/>',
  lock: '<path fill="none" stroke="currentColor" stroke-width="2.5" d="M7 10V7a5 5 0 0 1 10 0v3"/><rect x="4" y="10" width="16" height="11" rx="2"/>',
  sound:
    '<path d="M2 9h4l6-5v16l-6-5H2Z"/><path d="M16 8q4 4 0 8m3.3-11q6 7 0 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  mute: '<path d="M2 9h4l6-5v16l-6-5H2Z"/><path d="m16 9 6 6m0-6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  settings:
    '<path d="M3 6h18M3 12h18M3 18h18" stroke-width="2.4" stroke-linecap="round" stroke="currentColor"/><circle cx="8" cy="6" r="3"/><circle cx="16" cy="12" r="3"/><circle cx="10" cy="18" r="3"/>',
  trophy:
    '<path d="M6 3h12c0 5.5 0 11.5-5 12.7V19h3v2H8v-2h3v-3.3C6 14.5 6 8.5 6 3Z"/><path d="M6 6H2q0 6 6 6m10-6h4q0 6-6 6" stroke="currentColor" stroke-width="2" fill="none"/>',
}
export function icon(name) {
  return (
    '<svg class="icon ' +
    name +
    '" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">' +
    (art[name] || '') +
    '</svg>'
  )
}
