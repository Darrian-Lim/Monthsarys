/* =====================================================================
   A YEAR BEGINS WITH YOU — EVERYTHING PERSONAL LIVES IN THIS FILE
   ---------------------------------------------------------------------
   You should never need to touch index.html, the CSS or the other
   scripts to personalise the film. Edit the words and photo paths here.

   PLACEHOLDERS
   Any text that starts with "TODO:" is a placeholder. On the page it
   shows with a dashed gold outline and a small ✎ tag, and the "Draft"
   ribbon in the bottom-left corner counts how many are left.
   Rewrite the text in your own words and delete the "TODO:" part.
   When nothing starts with "TODO:" any more (and every photo slot has
   a file), the ribbon disappears by itself.

   To preview the page without the dashed outlines while you work,
   set showPlaceholderMarks to false. (The ribbon still counts.)

   PHOTOS
   Put photos in assets/photos/ and write the path relative to
   index.html, e.g. "assets/photos/memory-01.jpg".
   Leave a photo as "" to show a styled "photo goes here" print.
   You can reuse photos from other months:
     photo: "../8thMonth/assets/images/us-smiling.webp"
   (that works on GitHub Pages because both folders are in the same repo)
   `position` picks which part of the photo stays in frame: "50% 20%".
   ===================================================================== */
window.NYE = {
  showPlaceholderMarks: true,

  her: "Karis",
  me: "Darrian",

  /* ---------- 01 · THE INVITATION ---------- */
  opening: {
    presents: "Darrian presents",
    subtitle: "a little film for Karis",
  },
  ticket: {
    venue: "Wherever you are reading this",
    seats: "Row K · Seats 1 & 2",
  },

  /* ---------- 02 · THE YEAR THAT WAS ----------
     One entry per photograph, oldest first. These are moments from the year,
     each with the day its photo was taken — not a list of monthsaries.
     Add or remove entries freely. Landscape photos become landscape prints by themselves.
       date     → the small label on the timeline
       title    → shown when the photo is opened
       caption  → handwritten under the photo
       place    → stamped on the back of the photo
       back     → the note "written on the back" (turn the photo over)
       photo    → path to the image, or "" for a placeholder print       */
  memories: [
    {
      date: "8 April 2026",
      title: "Where it all started",
      caption: "our first date ♡",
      place: "Gardens by the Bay",
      back: "It started with a “good morning bb” from you at 8:00 AM, and I felt really happy that whole day. Under the glass dome, an ordinary afternoon quietly became the first page of our story.",
      photo: "assets/photos/memory-01.jpg", // photo 1
      position: "50% 12%",
    },
    {
      date: "27 May 2026",
      title: "The quiet month",
      caption: "mid-sip",
      place: "",
      back: "We stopped filling silences. That was the month I knew.",
      photo: "assets/photos/memory-02.jpg", // photo 2
      position: "50% 32%",
    },
    {
      date: "8 June 2026",
      title: "Two months",
      caption: "two months ♡",
      place: "",
      back: "The long calls. You fell asleep talking and I stayed on the line, sometimes with your camera still on. I never minded.",
      photo: "assets/photos/memory-03.jpg", // photo 3
      position: "50% 0%",
    },
    {
      date: "21 July 2026",
      title: "Getting better",
      caption: "just past 100 days",
      place: "",
      back: "When things started getting better. 100 days in, and it was still my favourite part of the day to text you good morning. It still is. ♡",
      photo: "assets/photos/memory-04.jpg", // photo 4
      position: "50% 40%",
    },
    {
      date: "25 August 2026",
      title: "Easy",
      caption: "cosy ♡",
      place: "",
      back: "Just plainly, unremarkably easy, which is the rarest thing.",
      photo: "assets/photos/memory-05.jpg", // photo 5
      position: "50% 40%",
    },
    {
      date: "3 October 2026",
      title: "Almost half a year",
      caption: "my favourite person, as usual",
      place: "",
      back: "Almost six months in, and I still catch myself smiling at nothing just because I’m thinking about you.",
      photo: "assets/photos/memory-06.jpg", // photo 6
      position: "50% 30%",
    },
    {
      date: "8 October 2026",
      title: "Six months",
      caption: "six months ♡",
      place: "Science Centre",
      back: "The Science Centre, potat for lunch, and looking for a dress for you together. A perfect day.",
      photo: "assets/photos/memory-07.jpg", // photo 7
      position: "50% 40%",
    },
    {
      date: "6 December 2026",
      title: "Almost eight months",
      caption: "that smile",
      place: "",
      back: "Almost eight months in, and what gets me most isn’t everything we’ve done. It’s how easy being with you still feels.",
      photo: "assets/photos/memory-08.jpg", // photo 8
      position: "50% 24%",
    },
    {
      date: "9 December 2026",
      title: "Eight months and a day",
      caption: "this one ♡",
      place: "",
      back: "Here’s to eight months, and so many more after this.",
      photo: "assets/photos/memory-09.jpg", // photo 9
      position: "50% 35%",
    },
  ],
  memoriesEnding: "…and every day we never thought to photograph.",

  /* ---------- 03 · OUR LITTLE UNIVERSE ----------
     Seven stars. Joined up, they draw a "K" — she finds out at the end.
     x / y are positions inside the constellation's frame (0 = left/top,
     1 = right/bottom). Only change them if you want a different shape;
     then update `lines` too (pairs of star numbers, counting from 0).  */
  stars: [
    { x: 0.22, y: 0.10, title: "A little thing I adore", message: "The exact look on your face right before you start laughing." },
    { x: 0.28, y: 0.50, title: "Our kind of humour", message: "I took your rubber band all the way to Shenzhen, and slept next to it. A rubber band for a hoodie. Awesome trade." },
    { x: 0.19, y: 0.90, title: "A moment I replay", message: "You, confessing that night. I still remember how fast my heart was beating — I think I said “omg” about ten times." },
    { x: 0.53, y: 0.32, title: "Something I admire", message: "You listen to understand, not just to answer. You’ve taught me patience, forgiveness, and what it really means to love someone without conditions." },
    { x: 0.81, y: 0.11, title: "A tiny tradition", message: "It all started with a “let’s jam” on 10 February, and we still do them every now and then." },
    { x: 0.56, y: 0.69, title: "What you taught me", message: "That love isn’t just about the good days or the butterflies. It’s about staying when things get hard, and always finding our way back to each other." },
    { x: 0.83, y: 0.89, title: "One more reason", message: "Being around you feels like coming home." },
  ],
  lines: [[0, 1], [1, 2], [1, 3], [3, 4], [1, 5], [5, 6]],
  constellation: {
    eyebrow: "Constellation complete",
    name: "Karis",
    line: "Seven little stars. Join them up and they spell the first letter of you.",
  },

  /* ---------- 04 · BEFORE THE CLOCK TURNS ---------- */
  countdown: {
    prompt: "Make a wish before it reaches twelve.",
  },

  /* ---------- 05 · 00:00 ---------- */
  midnight: {
    greeting: "Happy New Year, Karis.",
    subline: "And hello, another year with you.",
    message: "Our first New Year together. Here’s to more silly adventures, more Potat sightings, and so many more pages to fill together.",
  },

  /* ---------- 06 · FOR EVERY YEAR AFTER ----------
     Keep it short. Three short paragraphs reads beautifully here.    */
  letter: {
    outside: "For Karis",
    date: "1 January 2027",
    salutation: "My dear pretty girl,",
    paragraphs: [
      "Our first New Year’s Eve together. When 2026 started, I had no idea you’d become the best part of it. Then came a “let’s jam” in February, a “good morning bb” in April, and somehow the whole year turned into you.",
      "Thank you for this year: the long calls, the stolen bites, the silly photos, and for staying through the hard days too. We’re not perfect, but I wouldn’t want to grow and learn with anyone else.",
      "I don’t know everything 2027 will bring, but I know I want to spend it with you. Starting tonight.",
    ],
    wishesTitle: "P.S. Three wishes for 2027",
    wishes: [
      "Our first trip overseas. Genting first, then Japan or China. You said “we shall plan this out next time”, so let’s plan it.",
      "The beach together (“isokay, we go tgt”), USS, and that photobooth picture you want as our pfp.",
      "Our first anniversary on 8 April 2027, and an unlimited supply of cheese sticks and tater tots.",
    ],
    signoff: "Yours and only yours,",
    signature: "Darrian",
  },

  /* ---------- END CREDITS ----------
     [role, name] pairs. Keep it short — six to eight lines.          */
  credits: [
    ["A film for", "Karis"],
    ["Starring", "Karis & Darrian"],
    ["Written, directed & coded by", "Darrian"],
    ["Filmed on location", "Gardens by the Bay · the Science Centre · Potato Corner · a lot of long calls"],
    ["Our song", "Voyager — Xdinary Heroes"],
    ["Special thanks", "Potat, and every “good morning bb”"],
    ["", "No stars were harmed in the making of this film. Seven were borrowed."],
  ],
  finale: "See you in every year after.",

  /* ---------- MUSIC (optional) ----------
     By default a soft score is generated in the browser when Karis turns
     the sound on (nothing ever plays by itself).
     To use your own song instead, put an .mp3 you're allowed to use in
     assets/audio/ and write its path here, e.g. "assets/audio/our-song.mp3".
     Sound effects (ticks, fireworks) still play either way.            */
  music: {
    src: "../6thMonth/audio/voyager.mp3", // our song, already in the 6th Month folder
    volume: 0.6,
  },
};
