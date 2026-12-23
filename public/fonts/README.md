# Local webfonts

JetBrains Mono (OFL) and Newsreader (OFL). Self-hosted so first paint does not
wait on fonts.googleapis.com. Latin faces load first; latin-ext is a second
`@font-face` with the same family name.

Source: Google Fonts static files, 2026-08-18. See
`public/css/tokens/fonts.css`.

Spwashi Hand and Spwashi Outline are not open fonts. They are the creator's own
letters, traced from sheets scanned in October 2026
(`public/images/assets/primes/`), and they stay with this site. Each holds the
letters the sheets hold and no more: accents, arrows, × and ° fall through to the
next family in the stack. The hand is for a word a person has picked out,
`em.hand`; titles and running text are set in Newsreader.
