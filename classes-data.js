// Edit this file to update both Classes pages. Upload pictures to assets/classes/
// and use their paths in "image" or "photos". The first photo is the cover.
// For a real date, copy the preview object into sessions, give it a unique id,
// and set start to "YYYY-MM-DDTHH:mm:00-04:00" (use -05:00 in standard time).
// Minutes are the class length. Set spots to the number still open, or 0 for sold out.
const bakeryClasses = {
  location: "356 Troy Schenectady Rd, Latham, NY 12110",
  sessions: [],

  // Show one example on the site until there is a real session. Set preview to null to remove it.
  preview: {
    id: "floral-cookies",
    topic: "cookies",
    title: "Cookie Decorating",
    start: null,
    minutes: 120,
    price: 55,
    spots: 6,
    ages: "Ages 12+",
    level: "Beginner",
    photos: [
      "assets/classes/cookies.svg",
      "assets/classes/icing.svg",
      "assets/classes/baking-tools.svg"
    ],
    description: "Turn a tray of sugar cookies into a little garden. We’ll practice with royal icing, then pipe daisies, hearts and delicate borders in your favorite colors.",
    learn: "Mix icing colors, outline and flood a cookie, and pipe petals and tiny dots with a steady hand.",
    included: "Sugar cookies, colored royal icing, piping bags and all the decorating tools you’ll use in class.",
    takeHome: "A box of your hand-decorated cookies and a piping guide to keep practicing.",
    policies: "This is a practice reservation. No seat will be held and no payment will be taken."
  },

  // Match a session’s topic to one of these ids. These cards stay up year-round.
  favorites: [
    {
      id: "cookies",
      title: "Cookie Decorating",
      image: "assets/classes/icing.svg",
      intro: "Turn simple sugar cookies into tiny works of art with royal icing.",
      more: "Get a feel for icing consistency, practice smooth outlines and learn how to fill shapes and add fine details."
    }
  ],

  // Add photo paths here to replace the white spaces in A Look Back.
  gallery: []
};
