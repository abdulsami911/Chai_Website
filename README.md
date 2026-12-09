# Chai & Co.

A custom tea storefront with a scroll-driven photographic Doodh Patti sequence, selectable tea photos, a bag, cash-on-delivery checkout, and recipe replay from saved orders.

## Run locally

On Kali, install Python 3, Node.js 22 LTS or newer with npm, and PostgreSQL (`sudo apt install postgresql`). From the project directory, run `python3 run_chai.py` as your regular user. The launcher creates a password-protected PostgreSQL instance on port 55436, applies the schema, installs dependencies, and starts the app at `http://127.0.0.1:5173`. Press Ctrl+C to stop. Local orders persist under `${XDG_DATA_HOME:-$HOME/.local/share}/chai-and-co` across runs.

### Manual setup

1. Install Node.js 22 or newer and create a PostgreSQL database.
2. Set `DATABASE_URL` to its connection string in your shell.
3. Run `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database.sql`.
4. Run `npm ci` and `npm run dev`.

The SQL file creates the schema and seeds four inventory items. Checkout stores the exact configuration and price of each blend and updates stock in the same transaction. The order screen can replay each saved blend. The bag is stored in the browser. Delivery frequency is saved as a preference. The storefront accepts payment on delivery.

## Deploy to Vercel

The React entry is `src/main.jsx`. Page sections live in `src/components/`, brewing interactions in `src/animation/`, and the PostgreSQL-backed Vercel Function in `api/shop.js`. Choose the repository root as the Vercel project directory. The build command is `npm run build` and the output directory is `dist`. Git integration will rebuild the project on pushes to the production branch.

Push the source to a GitHub repository and import it into Vercel as a Vite project. Initialize a hosted PostgreSQL database using the same SQL file and set its pooled connection string as `DATABASE_URL` in Vercel. Deploy, then verify account creation, inventory, checkout, and order replay on the live URL.

For a commercial launch, connect a fulfillment process, set delivery areas and fees, and add production abuse controls and a privacy policy. Automatic subscription renewals and card payments require separate integrations.

## Recipe references

- [Nestlé Pakistan, Dining Along the Indus](https://www.nestle.pk/sites/g/files/pydnoa361/files/2025-04/Dining%20along%20the%20Indus%2024th%20Dec%202024%20Topical.pdf#page=67) for the milk-first doodh patti variation.
- [Food Fusion, Chai 5 Ways](https://foodfusion.com/recipe/chai-5-ways/) for spiced milk tea.
- [District Budgam, Kashmiri Kahwa](https://budgam.nic.in/culinary-delight/kashmiri-kahwa/) for the green tea and saffron base.
# Chai_Website
