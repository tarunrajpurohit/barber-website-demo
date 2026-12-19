# barber-website-demo

Vintage Americana barbershop website with live online booking and a full `/admin` CMS — built with zero npm dependencies on Node.js (`>=18`).

## Features
- Integrated hand-painted storefront sign board with live **Open / Closed** plaque, next open chair, and **Book a chair** CTA
- **Signature Cuts** lookbook gallery (click any look to pre-select that service)
- Fast booking flow: service badges, barber monogram avatars with live next-slot chips, quick date chips, Morning/Afternoon/Evening slot grouping, optional 1-click upsell add-on (server-validated)
- Booking confirmation with **Add to Calendar (.ics)** and **Copy Details**
- Responsive testimonials carousel (1 mobile / 2 tablet / 3 desktop) with Google rating pill
- Password-protected `/admin` dashboard to manage bookings, sign board, shop details, gallery, hours, services, barbers, memberships, reviews, and upsell settings

## Run locally
```bash
npm start
# or choose a custom port & password:
PORT=3100 ADMIN_PASSWORD=your-strong-password npm start
```
- Website: `http://localhost:3100`
- Admin: `http://localhost:3100/admin` (default password if `ADMIN_PASSWORD` is unset: `foundry-admin` — change it in **Account**)

## Deploy note
This app requires a Node.js host (not GitHub Pages). Mount persistent storage for `data/` and `public/uploads/` on Railway, Render, or a VPS, and set the `ADMIN_PASSWORD` environment variable.
