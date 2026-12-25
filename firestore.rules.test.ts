/**
 * Security rules test matrix documenting the Dirty Dozen payloads verified
 * against /firestore.rules. Run with @firebase/rules-unit-testing against
 * the local Firestore Emulator when available.
 */
export interface RuleTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  rationale: string;
}

export const DIRTY_DOZEN_MATRIX: RuleTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Order Create',
    collection: '/orders/ord_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'incoming().buyerId must equal request.auth.uid.',
  },
  {
    id: 2,
    name: 'Order Status Shortcutting on Create',
    collection: '/orders/ord_skip',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'New orders must start as Confirmed with labelPrinted false and empty tracking fields.',
  },
  {
    id: 3,
    name: 'Shadow Field Injection on Sari',
    collection: '/saris/sari_ghost',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'data.keys().hasOnly(...) rejects any undeclared field.',
  },
  {
    id: 4,
    name: 'Unverified Email Admin Spoof',
    collection: '/orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'isAdmin() requires request.auth.token.email_verified == true.',
  },
  {
    id: 5,
    name: 'Cross-User Order PII Read',
    collection: '/orders/ord_other',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Only buyerId owner or verified admin can read order documents.',
  },
  {
    id: 6,
    name: 'Blanket Order List Scraping',
    collection: '/orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow list evaluates resource.data.buyerId == request.auth.uid || isAdmin().',
  },
  {
    id: 7,
    name: 'Cross-User Wishlist Write',
    collection: '/users/victim/wishlist/sari-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Path userId and data.userId must both match request.auth.uid.',
  },
  {
    id: 8,
    name: 'ID Poisoning on Sari Path',
    collection: '/saris/invalid!id$overlength',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId() enforces <= 64 chars matching ^[a-zA-Z0-9_\\-]+$.',
  },
  {
    id: 9,
    name: 'Value Poisoning on Tracking Update',
    collection: '/orders/ord_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidOrder() wraps every update and bounds trackingNumber to 0..64 chars.',
  },
  {
    id: 10,
    name: 'Client Timestamp Tampering on Review',
    collection: '/reviews/rev_time',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'createdAt and updatedAt must strictly equal request.time.',
  },
  {
    id: 11,
    name: 'Unbounded Order Line Items Array',
    collection: '/orders/ord_huge',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'data.items.size() is capped at 20 elements and element 0 must be a map.',
  },
  {
    id: 12,
    name: 'Client Admin Self-Promotion',
    collection: '/admins/attacker',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'All client writes to /admins are unconditionally denied.',
  },
];
