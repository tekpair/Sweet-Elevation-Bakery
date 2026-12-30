// Edit this file to update both Classes pages. Upload pictures to assets/classes/
// and use their paths in "image" or "photos". The first photo is the cover.
// For a real date, copy the preview object into sessions, give it a unique id,
// and set start to "YYYY-MM-DDTHH:mm:00-04:00" (use -05:00 in standard time).
// Minutes are the class length. Set spots to the number still open, or 0 for sold out.
const bakeryClasses = {
  location: "356 Troy Schenectady Rd, Latham, NY 12110",
  sessions: [],

  // One local-only example. Set preview to null to remove it.
  preview: {
    id: "floral-cookies",
    topic: "cookies",
    title: "Floral Cookie Decorating",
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
      image: "assets/classes/cookies.svg",
      intro: "Turn simple sugar cookies into tiny works of art with royal icing.",
      more: "Get a feel for icing consistency, practice smooth outlines and learn how to fill shapes and add fine details."
    },
    {
      id: "vintage",
      title: "Vintage Cake Decorating",
      image: "assets/classes/vintage.svg",
      intro: "Give your cake a vintage touch with swags, shells and ruffles.",
      more: "Learn to space delicate garlands evenly, layer piped borders and finish your cake with a flourish."
    },
    {
      id: "piping",
      title: "Buttercream Piping",
      image: "assets/products/mini-cakes.svg",
      intro: "Practice the swirls and rosettes that make a cupcake stand out.",
      more: "Try different tips and see how a small change in angle or pressure can turn a swirl into a flower."
    },
    {
      id: "macarons",
      title: "French Macaron Demonstrations",
      image: "assets/products/macarons.svg",
      intro: "See how delicate shells and creamy fillings come together.",
      more: "Watch the process from whipping meringue to folding the batter. Learn the visual cues for piping, baking and pairing shells."
    },
    {
      id: "seasonal",
      title: "Seasonal & Holiday Classes",
      image: "assets/landing/holiday-cookies.svg",
      intro: "Celebrate the season with festive colors and playful designs.",
      more: "Each seasonal class brings a fresh set of designs, with decorating ideas you can use for your own holiday table."
    },
    {
      id: "beginner",
      title: "Beginner Cake Decorating",
      image: "assets/products/sugar-free.svg",
      intro: "Start with the basics for smooth sides and a beautiful finish.",
      more: "Learn how to stack layers, apply a crumb coat and make the first pass with a cake scraper."
    }
  ],

  // Illustrated spaces for the gallery until the first real class has ended.
  gallery: ["assets/about/family.svg", "assets/about/sweet-elevation.svg", "assets/about/cake-placid.svg"]
};
