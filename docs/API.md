# KAAMCHOWK REST API Reference

Base URL: `/api`

## 1. Public Discovery & Catalog
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | API, DB, and OTP provider mode status |
| `GET` | `/api/public/config` | Public brand & platform settings |
| `GET` | `/api/categories` | Active categories with subcategories and worker counts |
| `GET` | `/api/categories/:slug` | Single category detail |
| `GET` | `/api/locations/cities` | Active cities and nested localities with coordinates & PINs |
| `GET` | `/api/locations/localities` | Filter localities by `city`, `pincode`, or `q` |
| `POST` | `/api/contact` | Submit public Contact Us / Partnership inquiry |

## 2. Workers & Geospatial Search
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/workers/search` | MongoDB `$geoNear` search with auto-expansion `2 → 3 → 5 → 10 km` |
| `GET` | `/api/workers/:id` | Public worker profile + approved community reviews |
| `POST` | `/api/workers/:id/track-click` | Track `call_click`, `whatsapp_click`, or `profile_view` |
| `POST` | `/api/workers/otp/request` | Request OTP (`worker_register` / `worker_auth`) |
| `POST` | `/api/workers/register` | Method A / C self-registration (requires explicit phone consent) |
| `POST` | `/api/workers/login` | OTP login for worker self-management |
| `POST` | `/api/workers/logout` | Clear worker cookie |
| `GET` | `/api/workers/me/profile` | Authenticated worker profile (`requireWorker`) |
| `PATCH` | `/api/workers/me/profile` | Update availability, skills, location, consent, or advanced fields |

## 3. Customer Accounts & Activity
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/customers/otp/request` | Request customer login OTP |
| `POST` | `/api/customers/login` | Verify OTP & sign HTTP-only cookie |
| `POST` | `/api/customers/logout` | Clear customer cookie |
| `GET` | `/api/customers/me` | Current customer profile |
| `PATCH` | `/api/customers/me` | Update customer profile |
| `POST` | `/api/customers/favourites/:workerId` | Toggle favourite worker |
| `GET` | `/api/customers/activity` | Favourites, recently viewed, search history, reviews & reports |

## 4. Feedback, Reports & Expansion Modules
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/reviews` | Submit review (saved with `moderationStatus: 'pending'`) |
| `POST` | `/api/reports` | Report listing issue or correction request |
| `GET` | `/api/businesses` | Approved contractors & manufacturers |
| `GET` / `POST` | `/api/projects` | List or create construction project requests |
| `POST` | `/api/projects/:id/quotations` | Submit contractor quotation for a project |
| `GET` / `POST` | `/api/rfqs` | List or create manufacturing RFQs |
| `POST` | `/api/rfqs/:id/quotations` | Submit manufacturer quote for an RFQ |

## 5. Admin Operations (Protected via `requireAdmin`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/admin/login` | Email + password login |
| `GET` | `/api/admin/analytics/overview` | KPIs, top searched categories, city breakdown, audit logs |
| `GET` / `POST` | `/api/admin/workers` | List or create worker via Method B Admin-Assisted Onboarding |
| `PATCH` / `DELETE` | `/api/admin/workers/:id` | Edit or remove worker listing |
| `PATCH` | `/api/admin/workers/:id/approval` | Approve or reject worker listing |
| `PATCH` | `/api/admin/workers/:id/verification` | Record earned Phone / ID / Skill Doc / Admin checks |
| `GET` / `PATCH` | `/api/admin/customers` | View and toggle customer status |
| `GET` / `POST` / `PATCH` | `/api/admin/categories` | Manage categories & subcategories |
| `GET` / `POST` / `PATCH` | `/api/admin/locations` | Manage cities & localities |
| `GET` / `PATCH` | `/api/admin/reviews` | Moderate community reviews |
| `GET` / `PATCH` | `/api/admin/reports` | Investigate, resolve, or dismiss reports |
| `GET` / `PATCH` | `/api/admin/settings` | Manage global platform settings |
| `GET` | `/api/admin/audit-logs` | View audit trail |
