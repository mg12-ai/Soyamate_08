# PipeConnect (soyamate)

Wholesale pipe ordering portal: one wholesaler (admin) and up to 6 vendors.
UPVC, CPVC (SDR11), SWR, tap fitting, agriculture, electrical, sink and non-agriculture pipes.

## Features
- Admin: products (MRP, discount, GST, stock, dispatch info), orders (confirm, dispatch, deliver, cancel, confirm payment), vendors (create ID/password, approve selfie, disable), stock requests with expected dates, notices, chat, contact details and UPI ID.
- Vendor: catalogue with prices with/without discount including GST, availability, notify-me when out of stock, place orders, Orders / Transit / Payment (UPI reference) / Track order / Profile, chat with item cards, contacts, notices, selfie verification.

## Run
No build step. Serve the folder over http (needed for the login hashing API):

    python3 -m http.server 8000     # then open http://localhost:8000

or upload the folder to GitHub Pages, Netlify or Vercel as a static site.

## Demo logins
admin / admin123, vendor1 / pipe@101, vendor2 / pipe@102, vendor3 / pipe@103 (vendor3 face still pending).
Change the admin password in `js/config.js`. Reset demo data: run `localDB.reset()` in the browser console.

## Important limits
- Data is stored in each browser's localStorage. Admin and vendors on different devices do NOT see each other's data. It is a working prototype, not a multi-user system.
- Logins, passwords and selfies are checked in the browser, so this is not secure for real business data.
- "Face verification" is a selfie the admin reviews by eye. Payments are UPI references the admin confirms. There is no AI agent yet.

## Making it real (multi-user)
Replace `js/db.js` with a hosted backend that offers the same calls (`collection().onSnapshot/add`, `doc().set/update`),
for example Supabase or Firebase, and move login, roles and payments to the server (Row-Level Security, payment gateway, KYC provider).
Hosting on AWS (Amplify, S3 + CloudFront, Cognito, DynamoDB or RDS) is the usual route.

File layout: `index.html`, `css/style.css`, `js/config.js`, `js/db.js`, `js/seed.js`, `js/app.js`.
