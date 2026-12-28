# Robert Mburu Njoroge — Murang'a Senatorial Campaign 2027

Responsive single-page campaign website built with **React + Vite**, modern CSS, and **Lucide React** icons.

## Commands

```bash
npm install      # Install dependencies
npm run dev      # Start local development server
npm run build    # Build production bundle to dist/
npm run preview  # Preview the production build locally
```

## Updating Official Assets & Content

### 1. Official Candidate Photograph
1. Place the official portrait image at:
   `public/images/mburu-njoroge-portrait.png`
2. Open `src/data/campaignData.js` and change:
   `portraitAvailable: false` → `portraitAvailable: true`

### 2. Official Manifesto PDF
1. Place the original PDF at:
   `public/documents/muranga-transformation-manifesto.pdf`
2. No code changes are required — both **Download Manifesto PDF** and **View PDF Online** check for the PDF and activate automatically.

### 3. Verbatim Manifesto Commitments, Targets, Updates & Contacts
All campaign text lives in a single file: `src/data/campaignData.js`.
Replace the placeholder items under:
- `aboutProfile.paragraphs`
- `manifestoPillars` (each pillar's `commitments` array and `sourceNote`)
- `keyPriorities.items` (exact targets and figures from the PDF)
- `campaignUpdates.items`
- `contactInfo.channels` and `contactInfo.socials`

### 4. Note on Honesty
No unverified promises, statistics, achievements, phone numbers, email addresses, or social media handles were invented in this starter build.
