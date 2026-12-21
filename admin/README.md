# Hambit website project tracker

## Set up (once)
1. Firebase console > Authentication > Sign-in method: enable **Email/Password**. Under **Users**, add each person. Under Settings > User actions, turn off sign-up.
2. Console > Firestore Database > **Create database**.
3. For each user, add a document in a `members` collection. Document ID = the user's **UID**. Add a string field `role`: `mainafly`, `director` or `school`.
4. Deploy from this folder:

       npm install -g firebase-tools
       firebase login
       firebase deploy

5. Sign in as a `mainafly` user and press **Load the project plan**.

To try it locally: `npx serve public` (opening index.html directly will not work).

## Updating an earlier install
Replace the files and run `firebase deploy`. Data already loaded is kept.

## Roles
| Role | Can do |
|---|---|
| mainafly | Everything: statuses, notes, all dates (Dates tab), overall status, change requests |
| director | Status and notes on school, shared and decision items, approvals, change requests |
| school | Status and notes on school and shared items, except approvals and decisions |

## Good to know
- Everything in `public/` can be read by anyone with the site address. Live progress and notes are in Firestore, protected by `firestore.rules`. Deploy the rules before using the app.
- The plan text and starting tasks are in `public/data.js`. Editing it does not change data already loaded.
