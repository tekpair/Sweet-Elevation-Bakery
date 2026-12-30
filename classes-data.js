// Add dated classes to sessions. The first image in photos is the cover.
// Use the local start time with -04:00 during daylight saving time or -05:00 in winter.
// Set spots to 0 to mark a class sold out. Completed classes move to A Look Back.
const bakeryClasses = {
  location: "356 Troy Schenectady Rd, Latham, NY 12110",
  sessions: [
    // {
    //   id: "unique-class-id", topic: "cookies", title: "Cookie Decorating",
    //   start: "YYYY-MM-DDTHH:mm:00-04:00", minutes: 0, price: 0, spots: 0,
    //   ages: "", level: "", photos: ["assets/classes/cookies.svg"],
    //   description: "", learn: "", included: "", takeHome: "", policies: ""
    // }
  ],

  // An empty list keeps Crowd Favorite off the page.
  favorites: [
    // { id: "cookies", title: "Cookie Decorating", image: "assets/classes/icing.svg", intro: "", more: "" }
  ],

  // Add photo paths here to replace the white spaces in A Look Back.
  gallery: []
};
