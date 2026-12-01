FoodLink separate runner sign-in patch

Files in this patch:
- app/page.tsx: adds a Become a runner link in the landing page footer
- app/runner/page.tsx: unauthenticated runner dashboard links to /runner/login
- app/runner/login/page.tsx: new runner signup/sign-in page (personal email supported)

Install:
1. Extract this ZIP.
2. Copy the contents into your existing linkbite-demo project folder.
3. Merge the app folder and replace the listed files when prompted.
4. Keep your .env.local unchanged.
5. Restart the dev server (Ctrl+C, then npm run dev).
6. Visit /runner/login or click Become a runner on the landing page.

The runner page uses the existing Supabase auth project; it is a separate entry page, not a separate auth database.
Runner self-registration remains enabled in this prototype. Production should add runner approval/verification.
