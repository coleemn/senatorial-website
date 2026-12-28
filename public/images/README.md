# Candidate Portrait Placeholder

Place the official candidate photograph in this directory using the exact filename:

```
public/images/mburu-njoroge-portrait.png
```

## Recommended specifications
- Format: PNG (transparent or clean neutral background) or JPG/WEBP (if using another extension, update `candidate.portraitPath` in `src/data/campaignData.js`)
- Aspect ratio: 4:5 vertical portrait (e.g., 800 × 1000 px or higher)
- Framing: Head and shoulders with slight headroom above the crown

## Enabling the image on the site
1. Copy your photograph to `public/images/mburu-njoroge-portrait.png`.
2. Open `src/data/campaignData.js` and change `portraitAvailable: false` to `portraitAvailable: true`.
3. Rebuild or refresh the dev server (`npm run dev`).
