# Images

Place the Hero environmental portrait here (or under `frontend/public/images/`) and reference it via `VITE_HERO_IMAGE_SRC` in `.env`.

Example:

```bash
# Copy your photograph to public (recommended for large hero assets):
cp your-portrait.webp ../public/images/hero.webp
```

```env
VITE_HERO_IMAGE_SRC=/images/hero.webp
VITE_HERO_IMAGE_ALT=Harsh Srivastava, environmental portrait
```

**Status:** No hero photograph is checked into the repository. The Hero renders a token-based placeholder until this is configured.