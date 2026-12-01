# FoodLink runner workflow setup

This update adds a basic customer-to-runner order flow to the existing project.

## What changed
- Placing an individual or group order creates a `foodlink_orders` row in Supabase.
- `/runner` is a runner dashboard for available requests, accepting a request, and advancing delivery statuses.
- `/orders` is the customer order history/tracking page with realtime status refresh.
- The customer checkout asks for a delivery address.
- The existing student group-ordering flow remains in place.

## Required Supabase setup
1. Open your FoodLink Supabase project.
2. Go to **SQL Editor**.
3. Open `supabase-foodlink-orders.sql`, copy its contents, and run it once.
4. Make sure Realtime is enabled for `foodlink_orders` (the SQL attempts to add it to `supabase_realtime`).

## Demo flow
1. Sign in as a customer and open `/app`.
2. Add food, enter a delivery address, and place an individual or group order.
3. Open `/runner` while signed in with a runner account.
4. Accept the order and click through the status buttons.
5. Open `/orders` in the customer account to see the status update.

For a quick classroom demo, sign up a separate account to use as the runner and register it from the runner portal. The runner profile is stored in `foodlink_runners`. Users can self-register as runners in this prototype; production would require verification and approval.

## Prototype limitations
- Delivery status updates are realtime, but GPS map tracking is not implemented.
- Food prices and store menus are sample data.
- No actual food purchase, payment processing, or dispatch service is connected.
- Runner acceptance is a simple first-accepts-the-order flow; production dispatch would need additional checks and role permissions.

## Security note
The project uses a Supabase publishable/anon client key in browser code, which is intended to be public. Never put a Supabase service-role key in client code or a public repository. Keep `.env.local` private.
