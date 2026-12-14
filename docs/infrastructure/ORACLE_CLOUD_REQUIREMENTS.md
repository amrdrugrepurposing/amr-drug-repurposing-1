# Oracle Cloud requirements

Planning notes only. **Nothing is provisioned.** Every availability, price and
region statement below is **pending verification** against Oracle's current
documentation and the owner's account. Full product requirements:
`docs/product/prds/PRD-001-ORACLE-CLOUD-INFRASTRUCTURE.md`.

## What must run
| Service | Image | Needs |
| --- | --- | --- |
| Docking worker | `docker/docking/Dockerfile` | CPU-bound (one single-threaded Vina process per slot), outbound HTTPS and Postgres, 1 to 2 GB RAM per few slots (to be measured) |
| Update worker | `docker/worker/Dockerfile` | Run on demand; ~1.3 GB image; outbound to ChEMBL, FDA, Supabase |

## Hard constraints from the code
- Workers are stateless and share only Supabase Postgres and Storage.
- The docking image pins the **x86-64** Linux Vina 1.2.5 binary by SHA-256. An
  ARM (Ampere) host would need a separately verified ARM build; until then ARM
  is a blocker, not an option.
- Connect through the transaction pooler (port 6543). The pooler's connection
  limit (200 observed) caps how many workers can run.
- Credentials must be supplied at run time; none may be baked into an image.
- Docking parameters (including `DOCKING_EXHAUSTIVENESS`) must be identical
  across workers or results are not comparable.

## Pending verification
1. Which compute shapes, free-tier allowances and GPU shapes exist in the chosen region.
2. Pricing and quota limits.
3. Region and latency to Supabase `ap-south-1`.
4. Container registry, secret store and logging options and their cost.
5. Whether ARM is acceptable after an ARM Vina build is validated.

## Minimum architecture
One or more x86-64 VMs running Docker; images pulled from a registry; secrets in
a vault; outbound-only network; logs shipped off the host; spend alerts.

## Out of scope here
GPU docking engines and any change to scoring (separate scientific review).
