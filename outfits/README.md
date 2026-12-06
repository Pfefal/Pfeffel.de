# Outfits · Pfeffel.de

Static sibling to the gig guide. Only this directory belongs to the wardrobe app. No account, tracker, external assets, or backend. This path and its files are public on GitHub Pages; `noindex` is not access control. Publish only non-identifying derived assets. Never commit original wardrobe/selfie photos or source atlases. Outfit state is saved to localStorage on the current browser only.

## Adding a piece
Add one record to `data.json` with a unique `id`, `name`, `slot` (tee/layer/pants/shoes/accessory/belt), `color`, `status` (owned/ok/rotation/idea), asset filename without `.webp`, and an existing or new `shape` defined in `app.js`. Add a transparent front-on `art/<asset>.webp` cutout. Use `openAsset` for a dedicated open shirt; otherwise the renderer cuts the central opening. Set `belt:true` only when the garment has loops. The two shirt placement options work independently.

The rendered previews are synthetic approximations of cut, texture and styling, not original garment photos, an exact fitting guide, or live shop availability. Two-tone items are filtered by primary color. Source of owned items: wardrobe audit and supplied references; OK and rotation: approved shopping guide; idea: unconfirmed styling options. No brand-provided images scraped or hotlinked.

For optional garment variants, add `rolledAsset` and `rolledOpenAsset` for a long shirt, or `previewAsset` for a realistic on-body view distinct from the inventory thumbnail. Use the same front-on anchors for matching layers. Gesture navigation is optional: tap any flank control to browse all items and use its previous/next buttons; the full figure can also be swiped to change the starter look.

For the first on-body fitting pass, `fit` supplies pre-rendered untucked and tucked variants; for rolled shirts it can also carry `openDraped` and `openTucked` from the same on-body pose. The open layer is painted in rear and front passes around the tee. `pairPreview` maps specific shoe IDs to co-rendered lower halves so the hem naturally meets that shoe; unlisted pairs fall back to the garment layers. Preserve the waist, ankle and shoulder anchors when extending the atlas.
