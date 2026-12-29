// Renders the optional "deep dive" block on a brand page — sits between
// the brand's hero/subhero section and the FAQ. Data-driven off
// content.deepDive in lib/brandContent.js so this scales to other brands
// without touching this file; brands without a deepDive block just don't
// render it (see app/brands/[slug]/page.js).
//
// Section shapes so far:
// - chew / durability: BetterBone's hardness-level pattern. Durability
//   cards combine the lifestyle dog photo AND the product packaging shot
//   in one card (packaging shot as a small inset badge) — Option 1 from
//   the two combined-layout mockups shown to KT.
// - intro / featureSplit / stats / checklist / fitCards: Puzzle Feeder's
//   pattern — not every brand sells "hardness levels", so this is a
//   separate set of shapes for brands where a size/type comparison makes
//   more sense than a durability scale.
//
// Both durability cards and fit cards render <ProductAddButton> — Add to
// Cart, with a variant-picker modal when there's more than one real
// option. `products` (the brand's already-fetched product list, same data
// ShopClient renders below) is threaded through from page.js so the
// button never needs its own fetch — see ProductAddButton.jsx for the
// matching logic.
import { Fragment } from 'react';
import Link from 'next/link';
import ProductAddButton from './ProductAddButton';
import { findMatches, pickPrimaryMatch } from '../lib/matching';
import { productUrl } from '../lib/productDisplayName';
import { formatPrice } from '../lib/formatPrice';
import { productImageUrl, THUMB_SIZE } from '../lib/api';
import ImageCarousel from './ImageCarousel';
import RecipeSelector from './RecipeSelector';
import CategoryBrowser from './CategoryBrowser';
import FitCard from './FitCard';
import WildBalanceDeepDive from './WildBalanceDeepDive';
import HardnessSelector from './HardnessSelector';
import BetterBoneGuide from './BetterBoneGuide';

// Out-of-stock sink (Aug 2026, per KT) — same rule as GiGwi's category
// browser (see CategoryBrowser.jsx), applied here to the fitCards /
// fitCardGroups sections used by Puzzle Feeder, East Sea Brother,
// Lillidale, and Salmoil: a card only sinks to the bottom of its section
// once EVERY variant inside it is out of stock — a multi-size card with
// even one size still buyable stays in its normal position. A variant
// with no matching active product at all counts the same as
// out-of-stock here (not purchasable either way), same convention as
// CategoryBrowser. Deliberately preserves whatever order the items were
// already in within each partition — these sections never had a New/
// Featured/Alphabetical system the way GiGwi's does, so this only adds
// the OOS rule KT actually asked for, not a new sort scheme nobody
// requested.
function itemAllVariantsOOS(item, products) {
  return item.variants.every(v => {
    const matches = findMatches(products, {
      seriesIncludes: v.seriesIncludes, seriesExcludes: v.seriesExcludes,
      variationIncludes: v.variationIncludes, variationIncludesAny: v.variationIncludesAny,
    });
    if (matches.length === 0) return true; // no match = not purchasable = treat as OOS for sort purposes
    return matches.every(p => p.stock_status === 'out_of_stock');
  });
}
// Exported (Aug 2026) so WildBalanceDeepDive.jsx can reuse the exact
// same out-of-stock sorting logic when it builds its own fitCard-style
// grids, rather than duplicating this — same reasoning as everywhere
// else in this codebase that a small utility gets pulled out once a
// second real caller needs it.
export function sortItemsByStock(items, products) {
  const available = items.filter(item => !itemAllVariantsOOS(item, products));
  const oos = items.filter(item => itemAllVariantsOOS(item, products));
  return [...available, ...oos];
}

function ImageSlot({ image, alt, hint, className, style }) {
  if (image) return <img src={image} alt={alt} className={className} style={style} />;
  return (
    <div className={`${className} img-placeholder`} style={style}>
      <span>{hint}</span>
    </div>
  );
}

function BiteMeter({ level }) {
  return (
    <div className="bite-meter" aria-hidden="true">
      {[1, 2, 3].map(n => (
        <span key={n} className={n <= level ? 'dot filled' : 'dot'} />
      ))}
    </div>
  );
}

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M5 12l5 5L20 7" /></svg>
);
const VetIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 21s-6.5-4.35-9-8.5C1 8.5 3 5 6.5 5c2 0 3.5 1.5 5.5 4 2-2.5 3.5-4 5.5-4C21 5 23 8.5 21 12.5c-2.5 4.15-9 8.5-9 8.5z" /></svg>
);

export default function BrandDeepDive({ deepDive, brandDisplayName, products }) {
  if (!deepDive) return null;
  const { chew, durability: durabilityRaw, intro, featureSplit, stats, checklist, fishGroups, fitCards, pillars, beforeAfter, fitCardGroups, selector, categoryIntro, browser, wildBalanceSections } = deepDive;

  // BetterBone GO (Dec 2026): when at least one GO product is active, the
  // page shows a two-question guide, a Wishbone block and a GO block. With no
  // GO products everything below renders exactly as it did before GO existed.
  const goCfg = durabilityRaw && durabilityRaw.go;
  const hasGo = !!(goCfg && findMatches(products, { seriesIncludes: goCfg.seriesIncludes }).length > 0);
  const durability = durabilityRaw && hasGo ? { ...durabilityRaw, ...durabilityRaw.withGo } : durabilityRaw;

  // Card label: shows every naming still in use ("Light / Soft" while some
  // active product still carries the old Soft name), per KT Dec 2026.
  const cardLabel = (lvl, cardMatches) => {
    if (!lvl.labelVariants) return lvl.label;
    const vars = cardMatches.map(m => (m.variation || '').toLowerCase());
    const present = lvl.labelVariants.filter(v => vars.some(x => x.includes(v.toLowerCase())));
    return (present.length ? present : [lvl.labelVariants[0]]).join(' / ');
  };
  const levelHasProducts = (lvl) => findMatches(products, {
    seriesIncludes: lvl.seriesIncludes, seriesExcludes: lvl.seriesExcludes,
    variationIncludes: lvl.variationIncludes, variationIncludesAny: lvl.variationIncludesAny,
  }).length > 0;

  const renderDurability = (dur, o) => (
      <section className={`durability${o.alt ? ' durability-alt' : ''}`} id={o.sectionId}>
          <div className="wrap">
            <div className="durability-head">
              <div className="eyebrow center">{dur.eyebrow}</div>
              <h2>{dur.heading}</h2>
              <p>{dur.sub}</p>
            </div>
            {!o.hideSelector && <HardnessSelector levels={dur.levels} />}
            <div className="durability-grid">
              {dur.levels.map(lvl => {
                // Click-through target (Aug 2026, per customer feedback via
                // KT): same real products this card's Add to Cart button
                // would resolve to — see pickPrimaryMatch's comment in
                // lib/matching.js for why this is a separate, small
                // resolution rather than sharing ProductAddButton's
                // internal logic.
                const cardMatches = findMatches(products, {
                  seriesIncludes: lvl.seriesIncludes,
                  seriesExcludes: lvl.seriesExcludes,
                  variationIncludes: lvl.variationIncludes,
                  variationIncludesAny: lvl.variationIncludesAny,
                });
                const primary = pickPrimaryMatch(cardMatches);
                // Price display (Aug 2026, per KT/Janice) — same
                // min-price/"From $X" logic FitCard.jsx now uses,
                // computed from cardMatches (already resolved above for
                // the click-through target), not a separate lookup.
                const cardPrices = cardMatches.map(m => m.effective_price_rrp_sg).filter(p => p != null);
                const cardMinPrice = cardPrices.length ? Math.min(...cardPrices) : null;
                // Explicit sibling ID list (Aug 2026 fix) — the PDP's
                // variant switcher trusts this over re-deriving via
                // item_series, since that doesn't hold for every brand's
                // data shape (see the comment on ?ids= in pawvy-app's
                // shop.js). cardMatches is exactly the same set this
                // card's own Add to Cart button already resolved.
                const siblingIds = cardMatches.map(m => m.id).join(',');
                const shownLabel = cardLabel(lvl, cardMatches);
                const showClaim = !!lvl.productName; // the 40% / 15% / real-deal line sits on every card, Wishbone and GO
                return (
                <div className="durability-card" id={`${o.cardPrefix}${lvl.label.toLowerCase()}`} key={lvl.label}>
                  {primary ? (
                    <Link href={`${productUrl(primary)}?siblings=${siblingIds}`} className="durability-card-link">
                      <div className="durability-image-wrap">
                        <ImageSlot image={lvl.image} alt={lvl.label} hint={lvl.imageHint} className="durability-image" />
                        {lvl.band && <div className="durability-band" style={{ background: lvl.band }} />}
                        <div className="durability-product-badge">
                          <ImageSlot image={lvl.productImage} alt={lvl.productName} hint={lvl.productImageHint || `${lvl.label} pack`} className="durability-product-badge-img" />
                        </div>
                      </div>
                      <div className="durability-info">
                        <div className="durability-label-row">
                          <span className="durability-label">{shownLabel}</span>
                          <BiteMeter level={lvl.level} />
                        </div>
                        <p className="durability-caption">{lvl.caption}</p>
                        {cardMinPrice != null && (
                          <div className="price">{cardMatches.length > 1 ? `From ${formatPrice(cardMinPrice)}` : formatPrice(cardMinPrice)}</div>
                        )}
                        {showClaim && (
                          <div className="product-divider">
                            <p className="product-name">{lvl.productName}</p>
                          </div>
                        )}
                      </div>
                    </Link>
                  ) : (
                    <>
                      <div className="durability-image-wrap">
                        <ImageSlot image={lvl.image} alt={lvl.label} hint={lvl.imageHint} className="durability-image" />
                        {lvl.band && <div className="durability-band" style={{ background: lvl.band }} />}
                        <div className="durability-product-badge">
                          <ImageSlot image={lvl.productImage} alt={lvl.productName} hint={lvl.productImageHint || `${lvl.label} pack`} className="durability-product-badge-img" />
                        </div>
                      </div>
                      <div className="durability-info">
                        <div className="durability-label-row">
                          <span className="durability-label">{shownLabel}</span>
                          <BiteMeter level={lvl.level} />
                        </div>
                        <p className="durability-caption">{lvl.caption}</p>
                        {cardMinPrice != null && (
                          <div className="price">{cardMatches.length > 1 ? `From ${formatPrice(cardMinPrice)}` : formatPrice(cardMinPrice)}</div>
                        )}
                        {showClaim && (
                          <div className="product-divider">
                            <p className="product-name">{lvl.productName}</p>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                  <div className="durability-info" style={{ paddingTop: 0 }}>
                    <ProductAddButton
                      products={products}
                      productLabel={`BetterBone${o.productPrefix} ${shownLabel}`}
                      seriesIncludes={lvl.seriesIncludes}
                      seriesExcludes={lvl.seriesExcludes}
                      variationIncludes={lvl.variationIncludes}
                      variationIncludesAny={lvl.variationIncludesAny}
                    />
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </section>
  );

  return (
    <>
      {pillars && (
        <section className="lil-pillars">
          <div className="wrap">
            <h2>{pillars.heading}</h2>
            <p className="lil-pillars-sub">{pillars.sub}</p>
            <div className="lil-pillars-grid">
              {pillars.items.map(p => (
                <a className="lil-pillar-card" href={`#${p.anchor}`} key={p.anchor}>
                  <ImageSlot image={p.image} alt={p.heading} hint={p.imageHint} className="lil-pillar-image" />
                  <div className="lil-pillar-body">
                    <h3>{p.heading}</h3>
                    <p>{p.body}</p>
                    <span className="lil-pillar-link">Shop {p.heading} ↓</span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {beforeAfter && (
        <section className="lil-before-after">
          <div className="wrap">
            <div className="eyebrow center on-dark">{beforeAfter.eyebrow}</div>
            <h2>{beforeAfter.heading}</h2>
            <p className="lil-ba-sub">{beforeAfter.sub}</p>
            <div className="lil-ba-grid">
              {beforeAfter.items.map(item => (
                <div className="lil-ba-card" key={item.product}>
                  <div className={`lil-ba-split${item.orientation === 'vertical' ? ' vertical' : ''}`}>
                    <div className="lil-ba-half-wrap">
                      <ImageSlot image={item.beforeImage} alt={`${item.product} before`} hint="Before" className="lil-ba-half" />
                      <span className="lil-ba-tag">{item.beforeTag || 'Before'}</span>
                    </div>
                    <div className="lil-ba-half-wrap">
                      <ImageSlot image={item.afterImage} alt={`${item.product} after`} hint="After" className="lil-ba-half" />
                      <span className="lil-ba-tag">{item.afterTag || 'After'}</span>
                    </div>
                  </div>
                  <div className="lil-ba-body">
                    {item.productImages && item.productImages.length > 0 && (
                      <div className="lil-ba-product-thumbs">
                        {item.productImages.map((img, i) => (
                          <ImageSlot key={i} image={img} alt={item.product} hint={item.product} className="lil-ba-product-thumb" />
                        ))}
                      </div>
                    )}
                    <div className="lil-ba-product">{item.product}</div>
                    <h3>{item.title}</h3>
                    <div className="lil-ba-label">{item.beforeLabel}</div>
                    <div className="lil-ba-label">{item.afterLabel}</div>
                    {item.source && <p className="lil-ba-source">— {item.source}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {chew && (
        <section className="chew-feature">
          <div className="wrap">
            <div className="chew-feature-head">
              <h2>{chew.heading}</h2>
              <p>{chew.intro}</p>
            </div>
            <div className="chew-feature-grid">
              <div className="chew-feature-copy">
                <p>{chew.body}</p>
                <div className="chew-feature-divider" />
              </div>
              <ImageSlot image={chew.image} alt={chew.heading} hint={chew.imageHint} className="chew-feature-image" />
            </div>
          </div>
        </section>
      )}

      {durability && hasGo && (
        <section className="bb-guide-section" id="shop">
          <div className="wrap">
            <BetterBoneGuide
              heading={durability.guide.heading}
              sub={durability.guide.sub}
              playtimeWishbone={durability.guide.playtimeWishbone}
              playtimeGo={durability.guide.playtimeGo}
              levels={durability.levels.map((lvl, i) => {
                const goLvl = durability.go.levels[i];
                return {
                  caption: lvl.caption, claim: lvl.productName, dot: lvl.dot,
                  wishboneName: lvl.labelVariants[0], goName: goLvl.label,
                  wishboneId: `durability-card-${lvl.label.toLowerCase()}`,
                  goId: `go-card-${goLvl.label.toLowerCase()}`,
                  wishboneAvailable: levelHasProducts(lvl),
                  goAvailable: levelHasProducts(goLvl),
                };
              })}
            />
          </div>
        </section>
      )}

      {durability && renderDurability(durability, { sectionId: hasGo ? 'wishbone' : 'shop', cardPrefix: 'durability-card-', hideSelector: hasGo, productPrefix: hasGo ? ' Wishbone' : '' })}
      {durability && hasGo && renderDurability(durability.go, { sectionId: 'go', alt: true, cardPrefix: 'go-card-', hideSelector: true, productPrefix: ' GO' })}

      {intro && (
        <section className="feature-intro">
          <div className="wrap feature-intro-grid">
            <div className="feature-intro-copy">
              <div className="eyebrow">{intro.eyebrow}</div>
              <h2>{intro.heading.split('\n').map((line, i) => <Fragment key={i}>{i > 0 && <br />}{line}</Fragment>)}</h2>
              <p>{intro.body}</p>
            </div>
            <ImageSlot image={intro.image} alt={intro.heading} hint={intro.imageHint} className="feature-intro-image" />
          </div>
          {intro.values && (
            <div className="wrap intro-value-grid">
              {intro.values.map(v => (
                <div className="intro-value-card" key={v.title}>
                  <h3>{v.title}</h3>
                  <p>{v.body}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {featureSplit && (
        <section className="feature-split">
          <div className={`wrap feature-split-grid${featureSplit.imagePosition === 'left' ? ' img-left' : ''}`}>
            <ImageSlot image={featureSplit.image} alt={featureSplit.heading} hint={featureSplit.imageHint} className="feature-split-image" />
            <div className="feature-split-copy">
              <div className="eyebrow">{featureSplit.eyebrow}</div>
              <h2>{featureSplit.heading}</h2>
              {featureSplit.body.split('\n\n').map((para, i) => <p key={i}>{para}</p>)}
            </div>
          </div>
        </section>
      )}

      {selector && <RecipeSelector selector={selector} />}
      {wildBalanceSections && <WildBalanceDeepDive deepDive={deepDive} products={products} />}

      {categoryIntro && (
        <section className="cat-intro">
          <div className="wrap">
            <div className="cat-intro-head">
              <div className="eyebrow center">{categoryIntro.eyebrow}</div>
              <h2>{categoryIntro.heading}</h2>
              <p>{categoryIntro.sub}</p>
            </div>
            <div className="cat-intro-grid">
              {categoryIntro.items.map(item => (
                <div className="cat-intro-card" key={item.title} style={{ '--accent': item.color }}>
                  <div className="cat-intro-icon">
                    <ImageSlot
                      image={item.image} alt={item.title} hint={item.title}
                      className="cat-intro-icon-img"
                      style={item.iconScale ? { transform: `scale(${item.iconScale})` } : undefined}
                    />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {browser && <CategoryBrowser browser={browser} products={products} />}

      {stats && stats.length > 0 && (
        <section className="pf-stats">
          <div className="wrap pf-stats-grid">
            {stats.map(s => (
              <div key={s.label}>
                <div className="pf-stat-num">{s.num}</div>
                <div className="pf-stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {checklist && (
        <section className="pf-checklist">
          <div className="wrap pf-checklist-grid">
            <div className="pf-checklist-copy">
              <div className="eyebrow">{checklist.eyebrow}</div>
              <h2>{checklist.heading}</h2>
              {checklist.items.map(item => (
                <div className="pf-check-item" key={item}>
                  <div className="pf-check-icon"><CheckIcon /></div>{item}
                </div>
              ))}
            </div>
            {checklist.image ? (
              <div className="pf-checklist-photo">
                <img src={checklist.image} alt={checklist.imageAlt || ''} loading="lazy" decoding="async" />
              </div>
            ) : (
              <div className="pf-vet-badge">
                <div className="pf-vet-icon"><VetIcon /></div>
                <h3>{checklist.badgeHeading}</h3>
                <p>{checklist.badgeBody}</p>
              </div>
            )}
          </div>
        </section>
      )}

      {fishGroups && (
        <section className="fish-groups">
          <div className="wrap">
            <div className="fish-groups-head">
              <div className="eyebrow center">{fishGroups.eyebrow}</div>
              <h2>{fishGroups.heading}</h2>
              <p>{fishGroups.sub}</p>
            </div>
            <div className="fish-groups-row">
              {fishGroups.groups.map(g => (
                <div className={`fish-group ${g.key}`} key={g.key} style={{ '--fish-group-color': g.color }}>
                  <div className="fish-group-fishrow">
                    {g.fish.map(f => (
                      <div className="fish-group-fish" key={f.name}>
                        <ImageSlot image={f.icon} alt={f.name} hint={f.name} className="fish-group-fish-img" />
                        <div className="fish-group-fish-name">{f.name}</div>
                      </div>
                    ))}
                  </div>
                  <hr className="fish-group-line" />
                  <p>{g.benefit}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {fitCards && (
        <section className="pf-fit" id="shop">
          <div className="wrap">
            <div className="pf-fit-head">
              <div className="eyebrow center">{fitCards.eyebrow}</div>
              <h2>{fitCards.heading}</h2>
              <p>{fitCards.sub}</p>
            </div>
            <div className="pf-fit-grid">
              {sortItemsByStock(fitCards.items, products).map(item => (
                <FitCard item={item} products={products} key={item.name} />
              ))}
            </div>
          </div>
        </section>
      )}
      {/* Invisible marker for the hero's "Shop now" button — placed
          right before the first real product grid (not on it, since
          fitCardGroups[0]'s own id is already used by other on-page
          navigation, e.g. Lillidale's pillar nav links to #supplements).
          Zero height, so it doesn't add visible space; the browser still
          scrolls to right where the actual Add to Cart cards begin. */}
      {fitCardGroups && fitCardGroups.length > 0 && (
        <div id="shop" style={{ height: 0 }} aria-hidden="true" />
      )}
      {fitCardGroups && fitCardGroups.map(group => (
        <section className={`pf-fit lil-fit-group${group.alt ? ' alt' : ''}`} id={group.anchor} key={group.anchor}>
          <div className="wrap">
            <div className="pf-fit-head">
              <div className="eyebrow center">{group.eyebrow}</div>
              <h2>{group.heading}</h2>
              <p>{group.sub}</p>
            </div>
            <div className="pf-fit-grid">
              {sortItemsByStock(group.items, products).map(item => {
                // Same click-through resolution as durability cards above —
                // each variant in item.variants resolves to a real product
                // via findMatches; prefer the one flagged default:true if
                // it's actually in stock, matching ProductAddButton's own
                // default-selection preference (but computed separately —
                // see pickPrimaryMatch's comment in lib/matching.js).
                const resolvedVariants = item.variants.map(v => ({
                  ...v,
                  product: findMatches(products, {
                    seriesIncludes: v.seriesIncludesAny || v.seriesIncludes,
                    seriesExcludes: v.seriesExcludes,
                    variationIncludes: v.variationIncludes,
                    variationIncludesAny: v.variationIncludesAny,
                  })[0] || null,
                }));
                const inStockVariants = resolvedVariants.filter(v => v.product && v.product.stock_status !== 'out_of_stock');
                const primary = (resolvedVariants.find(v => v.default && v.product && v.product.stock_status !== 'out_of_stock') || inStockVariants[0] || resolvedVariants.find(v => v.product))?.product || null;
                const siblingIds = resolvedVariants.filter(v => v.product).map(v => v.product.id).join(',');
                // Price display (Aug 2026, per KT/Janice) — same min-price/
                // "From $X" logic used everywhere else, computed from
                // resolvedVariants (already resolved above for the
                // click-through target), not a separate lookup. This is a
                // genuinely separate inline card implementation from
                // components/FitCard.jsx (same visual output, different
                // source) — fitCardGroups (Lillidale, Salmoil) renders
                // through this block, fitCards singular (Puzzle Feeder,
                // East Sea Brother) renders through the real <FitCard>
                // component instead. Found the hard way: adding price only
                // to FitCard.jsx left Lillidale/Salmoil silently
                // unaffected until this block got the same fix too.
                const groupPrices = resolvedVariants.map(v => v.product?.effective_price_rrp_sg).filter(p => p != null);
                const groupMinPrice = groupPrices.length ? Math.min(...groupPrices) : null;
                // Same real-photo fallback as FitCard.jsx — this brand's
                // config already sets a static image on every variant, so
                // this doesn't change anything today, just protects
                // against a future item that forgets to.
                const defaultVariant = item.variants.find(v => v.default) || item.variants[0];
                const cardImage = defaultVariant.image || (primary?.image_url ? productImageUrl(primary.image_url) : null);
                // Extra photos (Nov 2026): the card's cover is unchanged; photos added in the
                // Pawvy App to this group's default SKU follow it (arrows / swipe).
                const galleryProduct = resolvedVariants.find(v => v.default && v.product)?.product || primary;
                const cardExtras = (galleryProduct?.gallery || []).map(u => productImageUrl(u, THUMB_SIZE));
                const cardSlot = (
                  <ImageCarousel images={[cardImage, ...cardExtras]} alt={item.name} imgClassName="pf-fit-image">
                    <ImageSlot image={cardImage} alt={item.name} hint={item.imageHint} className="pf-fit-image" />
                  </ImageCarousel>
                );
                return (
                <div className="pf-fit-card" key={item.name}>
                  {primary ? (
                    <Link href={`${productUrl(primary)}?siblings=${siblingIds}`} className="pf-fit-card-link">
                      {cardSlot}
                      <div className="pf-fit-info">
                        <h3>{item.name}</h3>
                        <div className="fit-for">{item.fitFor}</div>
                        {groupMinPrice != null && (
                          <div className="price">{item.variants.length > 1 ? `From ${formatPrice(groupMinPrice)}` : formatPrice(groupMinPrice)}</div>
                        )}
                      </div>
                    </Link>
                  ) : (
                    <>
                      {cardSlot}
                      <div className="pf-fit-info">
                        <h3>{item.name}</h3>
                        <div className="fit-for">{item.fitFor}</div>
                        {groupMinPrice != null && (
                          <div className="price">{item.variants.length > 1 ? `From ${formatPrice(groupMinPrice)}` : formatPrice(groupMinPrice)}</div>
                        )}
                      </div>
                    </>
                  )}
                  <div className="pf-fit-info" style={{ paddingTop: 0 }}>
                    <ProductAddButton products={products} productLabel={item.name} variants={item.variants} />
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </section>
      ))}
    </>
  );
}
