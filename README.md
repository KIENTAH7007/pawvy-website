# BetterBone GO on Pawvy.co (website, staging first)

What this adds to the BetterBone brand page:
- "Find the right BetterBone" card (2 questions: how your dog chews, what playtime looks like) with the
  "40% / 15% softer than nylon / The real deal" lines shown once, inside the card
- A Wishbone block and a BetterBone GO block, each with 3 durability cards (Add to Cart opens the size/flavour picker)
- Hero buttons: Wishbone series, GO series (NEW), FAQ
- Card labels "Light / Soft" and "Moderate / Medium" (each name shows only while an active product still uses it)

Safe by design: all of the GO layout appears ONLY once at least one GO product (item series containing
"Better Bone GO") is visible on the website. While the GO SKUs are hidden in Pawvy App the page looks as it does
today, except that the card label now follows the real product names (Light instead of Soft once products are renamed).

Still to come: the new FAQ question (waiting for Janice's text), and the Hard Mini pack shot
(the Hard GO card uses the Small pack for now: replace public/brand-features/betterbone/go-pack-hard.jpg).

Files (complete files, copy over the same paths):
- app/brands/[slug]/page.js
- app/globals.css
- components/BrandDeepDive.jsx
- components/BetterBoneGuide.jsx            (new)
- lib/brandContent.js
- public/brand-features/betterbone/go-*.jpg (6 new images)

## 1. Put on staging
```
cd pawvy-website
git checkout staging
git pull
git merge main
# copy everything inside the "files" folder of this zip into the repo, same paths (replace when asked)
git add -A
git commit -m "BetterBone GO: guide card, Wishbone and GO blocks"
git push origin staging
```

## 2. Check on staging
1. With GO still hidden in Pawvy App: open the BetterBone page, it should look as before.
2. In Pawvy App, un-hide the GO SKUs (BG...) so the staging site can see them, reload the BetterBone page:
   guide card, Wishbone block, GO block and the hero buttons appear.
3. Tap through the guide, press the result button (it jumps to and highlights the card), press Add to Cart on a GO card.
4. Look at it on your phone too.

## 3. Merge to main (after staging looks right)
```
git checkout main
git pull
git merge staging
git push origin main
```
