'use client';

import React, { useState } from 'react';
import { displayBrandName } from '../lib/brandSlugs';
import { productDisplayName, productUrl } from '../lib/productDisplayName';
import { productImageUrl, THUMB_SIZE } from '../lib/api';
import { formatPrice } from '../lib/formatPrice';
import Link from 'next/link';
import QtyStepper from './QtyStepper';
import ImageCarousel from './ImageCarousel';

// Shared between the Shop grid and Cart's upsell section — identical to
// the Vite version, just using next/link instead of react-router-dom.
export default function ProductCard({ product: p, onAdd }) {
  const [qty, setQty] = useState(1);
  const outOfStock = p.stock_status === 'out_of_stock';
  const name = productDisplayName(p);

  return (
    <div className="product-card" style={{ opacity: outOfStock ? 0.6 : 1 }}>
      <Link href={productUrl(p)}>
        <div className="card-tags">
          <span className="brand-tag" style={{ color: p.brand_color || 'var(--navy)' }}>{displayBrandName(p.brand_name)}</span>
          {p.is_new_active && <span className="new-pill">New</span>}
        </div>
        <div className="thumb">
          {p.image_url ? (
            // Extra photos (p.gallery) flip with arrows / swipe; with none, this is the same single <img> as before.
            <ImageCarousel
              images={[p.image_url, ...(p.gallery || [])].map(u => productImageUrl(u, THUMB_SIZE))}
              alt={name}
            >
              <img src={productImageUrl(p.image_url, THUMB_SIZE)} alt={name} loading="lazy" decoding="async" />
            </ImageCarousel>
          ) : (
            <span className="no-img">No image</span>
          )}
        </div>
        <div className="info">
          <h3>{name}</h3>
          <div className="price">
            {p.is_discount_active && <span className="was">{formatPrice(p.price_rrp_sg)}</span>}
            {formatPrice(p.effective_price_rrp_sg)}
          </div>
          {/* Stock status lives in its own reserved-height slot (rendered on
              EVERY card, empty when in stock) instead of sharing the brand
              tag's row. Sharing the row made "Low stock" wrap onto two
              lines on phones, which pushed that card's photo and everything
              below it out of line with its neighbours. */}
          <div className="stock-slot">
            {(p.stock_status === 'low_stock' || outOfStock) && (
              <span className={`stock-tag ${outOfStock ? 'out' : 'low'}`}>{outOfStock ? 'Out of stock' : 'Low stock'}</span>
            )}
          </div>
        </div>
      </Link>

      <div className="info" style={{ paddingTop: 0 }}>
        <div className="cart-row">
          <QtyStepper value={qty} onChange={setQty} disabled={outOfStock} />
          <button
            className="add-btn"
            disabled={outOfStock}
            onClick={() => { onAdd(p, qty); setQty(1); }}
          >
            {outOfStock ? 'Out of stock' : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
}
