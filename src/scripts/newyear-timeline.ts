// [NEW YEAR] One clock for picture and sound, in seconds from midnight. Checklist: src/layouts/Layout.astro ([NEW YEAR] block).

/** The stage opens this long before midnight; nothing but the sky shows until the first ten. */
export const SKY_IN_START = -11.4;
export const SKY_IN_SECONDS = 1.3;
/** The last count, 2, gives way to the old year on the last clock tick, before midnight. */
export const YEAR_AT = -1;
/** The old year fades in from YEAR_AT, this quickly; the 2 is already gone. */
export const YEAR_IN_SECONDS = 0.12;
/** The year rolls from the old number to the new one, alone on screen, from midnight. */
export const FLIP_START = 0;
export const FLIP_SECONDS = 0.7;
/** The first shell opens as the 7 lands, picture and sound together. */
export const FIRST_BURST = 0.75;
/** The closing trio opens together here, and every other shell keeps its spacing from FIRST_BURST. */
export const LAST_BURST = FIRST_BURST + 14;
/** "Happy New Year" fades in below the year, about 0.6 s, and stays up. */
export const WISH_AT = 1;
/** The closing trio has had its moment here; sky, words and wish fade out together. */
export const OUTRO_START = LAST_BURST + 1.8;
export const OUTRO_SECONDS = 0.6;
/** The greeting's last shell has had its moment here; the same quick fade follows. */
export const GREETING_OUTRO_START = 7.8;
