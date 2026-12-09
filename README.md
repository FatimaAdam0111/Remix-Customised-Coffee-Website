# REMIX: plain HTML, CSS and JavaScript version

The same REMIX site as the React version, with no React, no build step and nothing to install.

## How to open it

Double-click `index.html`. It opens in your browser and every page links to the others.

(Optional) To serve it like a real website instead, open a terminal in this folder and run
`python3 -m http.server 8000`, then go to http://localhost:8000.

## What is where

| Page | File | Script that makes it work |
| --- | --- | --- |
| Home | `index.html` | `js/home.js`, `js/cards.js` |
| Menu | `menu.html` | `js/menu.js`, `js/cards.js` |
| Customise | `mix.html` | `js/studio.js`, `js/machine.js`, `js/sound.js` |
| Saved recipes | `saved.html` | `js/saved.js` |
| Log in | `login.html` | `js/login.js` |
| Checkout | `checkout.html` | `js/checkout.js` |
| Contact | `contact.html` | `js/contact.js` |
| About | `about.html` | none, it is plain HTML |

Shared by every page:

- `css/style.css`: all the styles, in sections (fonts, colours and sizes, then each part of the site).
- `js/data.js`: the menu and the deals.
- `js/catalog.js`: ingredients, sizes, limits and prices.
- `js/recipe.js`: drink names, cup volumes, sweetness, allergens and the price of a recipe.
- `js/cup.js`: draws the cup from a recipe.
- `js/store.js`: login, saved mixes, the cart and orders, kept in the browser (localStorage).
  This is where the backend connects: each function says which API route replaces it.
- `js/ui.js`: the header, the cart drawer and small helpers.
- `images/`, `fonts/`: photos and the brand fonts.

Checkout is UI only. Nothing is charged and no card details are taken.
