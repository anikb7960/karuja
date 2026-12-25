# Security Specification — Katha & Loom Firestore Rules

## 1. Data Invariants
1. **Sari Catalog (`/saris/{sariId}`)**: Publicly readable catalog. Only verified administrators (`isAdmin()`) may create, update, or delete saris. Document ID must match `data.id` and conform to `^[a-zA-Z0-9_\-]+$`.
2. **Customer Orders (`/orders/{orderId}`)**: Strictly PII-isolated. Only the owning buyer (`resource.data.buyerId == request.auth.uid`) or an administrator (`isAdmin()`) can `get` or `list` orders. Creation requires a verified signed-in user setting `buyerId == request.auth.uid`, initial `status == 'Confirmed'`, `labelPrinted == false`, empty `trackingNumber` and `courierName`, and server timestamp `request.time`. Only admins can update fulfillment fields (`status`, `trackingNumber`, `courierName`, `labelPrinted`, `updatedAt`) and only after verifying `isValidOrder()`. Once `status == 'Delivered'`, non-admins are permanently locked out.
3. **Private Wishlists (`/users/{userId}/wishlist/{sariId}`)**: Strictly scoped to the authenticated owner (`request.auth.uid == userId`). No other user or unauthenticated visitor can read, list, create, or delete items.
4. **Customer Reviews (`/reviews/{reviewId}`)**: Publicly readable. Only verified signed-in users can create a review where `authorId == request.auth.uid`, `rating` is an integer 1–5, and the referenced sari exists in `/saris/{sariId}`. Only the author or an admin can update or delete their review.
5. **Admin Roster (`/admins/{adminUid}`)**: Read-only by the matching authenticated user; all client writes denied.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Order Create**: Buyer A submits an order with `buyerId: "buyer-b-uid"` → `PERMISSION_DENIED`.
2. **Order Status Shortcutting**: Buyer submits a new order with `status: "Dispatched"` and `labelPrinted: true` → `PERMISSION_DENIED`.
3. **Shadow Field Injection on Sari**: Admin or attacker submits a sari with ghost field `isFeaturedHack: true` → `PERMISSION_DENIED`.
4. **Email Spoofing Admin Escalation**: Attacker with `email: "anikb7960@gmail.com"` and `email_verified: false` attempts to list `/orders` or create `/saris/hack` → `PERMISSION_DENIED`.
5. **Cross-User PII Leak (`get`)**: Authenticated Buyer A calls `get('/orders/buyer-b-order')` → `PERMISSION_DENIED`.
6. **Blanket Order List Scraping**: Authenticated Buyer A calls `getDocs(collection(db, 'orders'))` without matching `buyerId` filter → `PERMISSION_DENIED`.
7. **Wishlist Cross-User Write**: Buyer A writes to `/users/buyer-b-uid/wishlist/sari-1` → `PERMISSION_DENIED`.
8. **ID Poisoning Attack**: Attacker creates `/saris/<200-char-invalid-id!@#>` → `PERMISSION_DENIED`.
9. **Value Poisoning on Update**: Attacker updates order `trackingNumber` to a 500-char string or boolean → `PERMISSION_DENIED`.
10. **Client Timestamp Tampering**: Buyer creates a review with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` → `PERMISSION_DENIED`.
11. **Unbounded Items Array**: Buyer submits an order with 50 line items in `items` → `PERMISSION_DENIED`.
12. **Client Admin Self-Promotion**: User attempts `setDoc(doc(db, 'admins', user.uid), { role: 'admin', email: user.email })` → `PERMISSION_DENIED`.
