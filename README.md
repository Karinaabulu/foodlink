# PAU Group Food Order Prototype

A demo-ready frontend prototype for a PAU student innovation project. It demonstrates the central concept: students create or join a restaurant group order and share a long-distance delivery fee.

## Included
- Restaurant discovery cards
- Create a group order
- Select sample meals
- Join an existing group order
- Live participant count and per-person delivery share
- Responsive desktop/mobile layout
- Demo notice explaining that data, payment, and dispatch are simulated

## Run locally
1. Install Node.js (LTS) and Git.
2. In this folder, run `npm install`.
3. Run `npm run dev`.
4. Open `http://localhost:3000`.

## Deploy to Vercel
1. Push this folder to a GitHub repository.
2. Import the repository in Vercel.
3. Vercel detects Next.js; use the default build settings.
4. Deploy and use the generated URL for your presentation.

## Prototype limitations
This version uses local React state and sample data. It does not place real restaurant orders, process payments, persist data between refreshes, or connect to dispatchers. These can be described as future integrations, not completed functionality.
