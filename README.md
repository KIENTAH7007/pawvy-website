# Pawvy Website - Overseas checkout stop

## What changed
Cart page now has a **Country** field (Singapore / Other country). Choosing Other country shows a short message and a WhatsApp chat button (Janice, 6596894853, with a prefilled message) and disables the Checkout button. Singapore behaves as before. No other wording on the site was changed. The floating WhatsApp button is unchanged (link logic moved to lib/whatsapp.js).

Deploy the **App zip first**, then this one.

## Files (complete, replace as-is)
- app/cart/page.js
- app/globals.css
- components/WhatsAppButton.jsx
- lib/whatsapp.js  (new)

## Staging
```
git checkout staging
git pull
git merge main
# copy the files from this zip into the repo, same paths
git add app/cart/page.js app/globals.css components/WhatsAppButton.jsx lib/whatsapp.js
git commit -m "Cart: stop checkout for overseas orders, link to WhatsApp"
git push origin staging
```

## Merge to main (after you have checked staging)
```
git checkout main
git pull
git merge staging
git push origin main
```
