// The café menu and this week's deals.
// In the React version these were fetched from public/data/*.json. Here they
// are plain JavaScript, so the site works when you open the files directly
// (browsers block fetch() for files opened from disk).
// When the Express backend is ready, load these from /api/menu and /api/deals instead.
const MENU = [
  {
    "id": "caramel-replay",
    "name": "Caramel Replay",
    "tags": [
      "frappes"
    ],
    "tile": "pink",
    "note": "Caramel is already in the cup and on the cream. Skip extra sugar first.",
    "featured": true,
    "recipe": {
      "serve": "blended",
      "size": "medium",
      "shots": 1,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 150,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": "caramel",
      "pumps": 2,
      "sugarTsp": 0,
      "toppings": [
        "whipped",
        "caramelDrizzle"
      ],
      "base": "espresso"
    },
    "price": 850,
    "image": "images/drinks/caramel-replay.jpg"
  },
  {
    "id": "strawberry-matcha",
    "name": "Strawberry Matcha",
    "tags": [
      "iced",
      "matcha"
    ],
    "tile": "lilac",
    "note": "More berry syrup can hide the grassy finish. Start with one pump for a lighter mix.",
    "featured": true,
    "recipe": {
      "serve": "iced",
      "size": "medium",
      "shots": 0,
      "matchaG": 2,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "oat",
      "milkMl": 180,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": "strawberry",
      "pumps": 2,
      "sugarTsp": 0,
      "toppings": [],
      "base": "matcha"
    },
    "price": 850,
    "image": "images/drinks/strawberry-matcha.jpg"
  },
  {
    "id": "iced-latte",
    "name": "Iced Latte",
    "tags": [
      "iced",
      "classics"
    ],
    "tile": "yellow",
    "note": "Extra milk softens the espresso. Add a shot before adding more syrup.",
    "featured": true,
    "recipe": {
      "serve": "iced",
      "size": "medium",
      "shots": 2,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 180,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "espresso"
    },
    "price": 700,
    "image": "images/drinks/iced-latte.jpg"
  },
  {
    "id": "cookie-bass",
    "name": "Cookie Bass",
    "tags": [
      "frappes"
    ],
    "tile": "orange",
    "note": "Cookie crumbs and chocolate both add sweetness. Leave room for the crunch.",
    "featured": true,
    "recipe": {
      "serve": "blended",
      "size": "medium",
      "shots": 1,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 150,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": "chocolate",
      "pumps": 2,
      "sugarTsp": 0,
      "toppings": [
        "whipped",
        "crumble"
      ],
      "base": "espresso"
    },
    "price": 850,
    "image": "images/drinks/cookie-bass.jpg"
  },
  {
    "id": "espresso",
    "name": "Espresso",
    "tags": [
      "hot",
      "classics"
    ],
    "tile": "yellow",
    "note": "Half a teaspoon is plenty to try in one short shot. Milk changes the drink name.",
    "featured": false,
    "recipe": {
      "serve": "hot",
      "size": "small",
      "shots": 1,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": null,
      "milkMl": 0,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "espresso"
    },
    "price": 400,
    "image": "images/drinks/espresso.jpg"
  },
  {
    "id": "doppio",
    "name": "Doppio",
    "tags": [
      "hot",
      "classics"
    ],
    "tile": "orange",
    "note": "Already a double. Try a little water before adding a third shot.",
    "featured": false,
    "recipe": {
      "serve": "hot",
      "size": "small",
      "shots": 2,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": null,
      "milkMl": 0,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "espresso"
    },
    "price": 500,
    "image": "images/drinks/doppio.jpg"
  },
  {
    "id": "macchiato",
    "name": "Macchiato",
    "tags": [
      "hot",
      "classics"
    ],
    "tile": "pink",
    "note": "More milk moves this towards a cortado. Keep the foam light.",
    "featured": false,
    "recipe": {
      "serve": "hot",
      "size": "small",
      "shots": 1,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 15,
      "foamMl": 5,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "espresso"
    },
    "price": 480,
    "image": "images/drinks/macchiato.jpg"
  },
  {
    "id": "cortado",
    "name": "Cortado",
    "tags": [
      "hot",
      "classics"
    ],
    "tile": "lilac",
    "note": "Equal parts milk and espresso keep the coffee prominent. More milk softens it.",
    "featured": false,
    "recipe": {
      "serve": "hot",
      "size": "small",
      "shots": 1,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 30,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "espresso"
    },
    "price": 520,
    "image": "images/drinks/cortado.jpg"
  },
  {
    "id": "flat-white",
    "name": "Flat White",
    "tags": [
      "hot",
      "classics"
    ],
    "tile": "yellow",
    "note": "Keep foam thin. A thick cap changes the texture that defines a flat white.",
    "featured": false,
    "recipe": {
      "serve": "hot",
      "size": "medium",
      "shots": 2,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 120,
      "foamMl": 5,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "espresso"
    },
    "price": 650,
    "image": "images/drinks/flat-white.jpg"
  },
  {
    "id": "latte",
    "name": "Latte",
    "tags": [
      "hot",
      "classics"
    ],
    "tile": "pink",
    "note": "Taste the milk first. Start with half a teaspoon if you want it sweeter.",
    "featured": false,
    "recipe": {
      "serve": "hot",
      "size": "medium",
      "shots": 1,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 90,
      "foamMl": 5,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "espresso"
    },
    "price": 620,
    "image": "images/drinks/latte.jpg"
  },
  {
    "id": "cappuccino",
    "name": "Cappuccino",
    "tags": [
      "hot",
      "classics"
    ],
    "tile": "orange",
    "note": "Keep the foam airy. Heavy sauces can weigh it down.",
    "featured": false,
    "recipe": {
      "serve": "hot",
      "size": "medium",
      "shots": 2,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 60,
      "foamMl": 60,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "espresso"
    },
    "price": 620,
    "image": "images/drinks/cappuccino.jpg"
  },
  {
    "id": "americano",
    "name": "Americano",
    "tags": [
      "hot",
      "classics"
    ],
    "tile": "lilac",
    "note": "Add water gradually. Too much can leave the finish thin.",
    "featured": false,
    "recipe": {
      "serve": "hot",
      "size": "medium",
      "shots": 2,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": null,
      "milkMl": 0,
      "foamMl": 0,
      "waterMl": 120,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "espresso"
    },
    "price": 500,
    "image": "images/drinks/americano.jpg"
  },
  {
    "id": "mocha",
    "name": "Mocha",
    "tags": [
      "hot",
      "classics"
    ],
    "tile": "orange",
    "note": "Chocolate and drizzle already fill the medium sweetness allowance.",
    "featured": false,
    "recipe": {
      "serve": "hot",
      "size": "medium",
      "shots": 1,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 120,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": "chocolate",
      "pumps": 3,
      "sugarTsp": 0,
      "toppings": [
        "chocDrizzle"
      ],
      "base": "espresso"
    },
    "price": 720,
    "image": "images/drinks/mocha.jpg"
  },
  {
    "id": "cold-brew",
    "name": "Cold Brew",
    "tags": [
      "iced"
    ],
    "tile": "yellow",
    "note": "Try it over ice before sweetening. Melting ice will dilute the coffee.",
    "featured": false,
    "recipe": {
      "serve": "iced",
      "size": "medium",
      "shots": 0,
      "matchaG": 0,
      "coldBrewMl": 180,
      "cocoaG": 0,
      "milk": null,
      "milkMl": 0,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "coldbrew"
    },
    "price": 600,
    "image": "images/drinks/cold-brew.jpg"
  },
  {
    "id": "vanilla-cloud",
    "name": "Vanilla Cloud",
    "tags": [
      "iced"
    ],
    "tile": "lilac",
    "note": "Vanilla is already in the base. Try the foam and coffee together first.",
    "featured": false,
    "recipe": {
      "serve": "iced",
      "size": "medium",
      "shots": 0,
      "matchaG": 0,
      "coldBrewMl": 180,
      "cocoaG": 0,
      "milk": null,
      "milkMl": 0,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": "vanilla",
      "pumps": 2,
      "sugarTsp": 0,
      "toppings": [
        "coldfoam"
      ],
      "base": "coldbrew"
    },
    "price": 750,
    "image": "images/drinks/vanilla-cloud.jpg"
  },
  {
    "id": "coffee-frappe",
    "name": "Coffee Frappé",
    "tags": [
      "frappes"
    ],
    "tile": "pink",
    "note": "Blending softens espresso. Taste before adding sugar or another shot.",
    "featured": false,
    "recipe": {
      "serve": "blended",
      "size": "medium",
      "shots": 1,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 150,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [
        "whipped"
      ],
      "base": "espresso"
    },
    "price": 750,
    "image": "images/drinks/coffee-frappe.jpg"
  },
  {
    "id": "matcha-latte",
    "name": "Matcha Latte",
    "tags": [
      "hot",
      "matcha"
    ],
    "tile": "yellow",
    "note": "Strong chocolate can cover the tea. Start with one pump or choose vanilla.",
    "featured": false,
    "recipe": {
      "serve": "hot",
      "size": "medium",
      "shots": 0,
      "matchaG": 2,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 180,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "matcha"
    },
    "price": 750,
    "image": "images/drinks/matcha-latte.jpg"
  },
  {
    "id": "iced-matcha",
    "name": "Iced Matcha",
    "tags": [
      "iced",
      "matcha"
    ],
    "tile": "orange",
    "note": "Milk softens matcha. Try reducing the milk before increasing the powder.",
    "featured": false,
    "recipe": {
      "serve": "iced",
      "size": "medium",
      "shots": 0,
      "matchaG": 2,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 180,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "matcha"
    },
    "price": 750,
    "image": "images/drinks/iced-matcha.jpg"
  },
  {
    "id": "matcha-frappe",
    "name": "Matcha Frappé",
    "tags": [
      "frappes",
      "matcha"
    ],
    "tile": "pink",
    "note": "Pistachio adds crunch. A second strong topping can bury the tea.",
    "featured": false,
    "recipe": {
      "serve": "blended",
      "size": "medium",
      "shots": 0,
      "matchaG": 2,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 150,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [
        "whipped",
        "pistachio"
      ],
      "base": "matcha"
    },
    "price": 850,
    "image": "images/drinks/matcha-frappe.jpg"
  },
  {
    "id": "dirty-matcha",
    "name": "Dirty Matcha",
    "tags": [
      "iced",
      "matcha"
    ],
    "tile": "lilac",
    "note": "Already contains espresso and matcha. Another shot may dominate the tea.",
    "featured": false,
    "recipe": {
      "serve": "iced",
      "size": "medium",
      "shots": 1,
      "matchaG": 2,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 180,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [],
      "base": "matcha"
    },
    "price": 820,
    "image": "images/drinks/dirty-matcha.jpg"
  },
  {
    "id": "pistachio-oat-latte",
    "name": "Pistachio Oat Latte",
    "tags": [
      "iced",
      "new"
    ],
    "tile": "yellow",
    "note": "Contains pistachio. Check the foam ingredients even when choosing oat milk.",
    "featured": false,
    "recipe": {
      "serve": "iced",
      "size": "medium",
      "shots": 2,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "oat",
      "milkMl": 180,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": null,
      "pumps": 0,
      "sugarTsp": 0,
      "toppings": [
        "coldfoam",
        "pistachio"
      ],
      "base": "espresso"
    },
    "price": 850,
    "image": "images/drinks/pistachio-oat-latte.jpg"
  },
  {
    "id": "strawberry-mocha-frappe",
    "name": "Strawberry Mocha Frappé",
    "tags": [
      "frappes",
      "new"
    ],
    "tile": "pink",
    "note": "Chocolate and berry drizzle fill the medium sweetness allowance. Taste before adding sugar.",
    "featured": false,
    "recipe": {
      "serve": "blended",
      "size": "medium",
      "shots": 1,
      "matchaG": 0,
      "coldBrewMl": 0,
      "cocoaG": 0,
      "milk": "whole",
      "milkMl": 150,
      "foamMl": 0,
      "waterMl": 0,
      "syrup": "chocolate",
      "pumps": 2,
      "sugarTsp": 0,
      "toppings": [
        "whipped",
        "berryDrizzle"
      ],
      "base": "espresso"
    },
    "price": 850,
    "image": "images/drinks/strawberry-mocha-frappe.jpg"
  }
];
const DEALS = [
  {
    "id": "student-tuesday",
    "title": "Student Tuesday",
    "blurb": "20% off any iced drink with a student card, every Tuesday.",
    "badge": "20% off",
    "drinkId": "iced-latte",
    "discount": 0.2,
    "tile": "yellow"
  },
  {
    "id": "frappe-pair",
    "title": "Frappé pair",
    "blurb": "Two Caramel Replays for Rs 1,450. Bring a friend.",
    "badge": "2 for 1,450",
    "drinkId": "caramel-replay",
    "fixed": 1450,
    "qty": 2,
    "tile": "pink"
  },
  {
    "id": "pistachio-launch",
    "title": "Pistachio launch",
    "blurb": "Try the new Pistachio Oat Latte at the launch price.",
    "badge": "Launch price",
    "drinkId": "pistachio-oat-latte",
    "off": 100,
    "tile": "pink"
  }
];
