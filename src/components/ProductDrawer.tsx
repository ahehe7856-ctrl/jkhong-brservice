import { useState } from 'react';
import { PACKAGES, PRODUCTS, PROMOTIONS } from '../data/catalog';

interface ProductDrawerProps {
  open: boolean;
  focusProductIds?: string[];
  onClose: () => void;
}

export function ProductDrawer({ open, focusProductIds = [], onClose }: ProductDrawerProps) {
  const [tab, setTab] = useState<'flavors' | 'packages' | 'promos'>('flavors');
  const [query, setQuery] = useState('');

  if (!open) return null;

  const focusSet = new Set(focusProductIds);
  const filtered = PRODUCTS.filter(
    (p) =>
      p.name.includes(query) ||
      p.flavorSummary.includes(query) ||
      p.allergens.some((a) => a.includes(query))
  ).sort((a, b) => Number(focusSet.has(b.id)) - Number(focusSet.has(a.id)));

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer-sheet" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <div>
            <h3 style={{ fontSize: 17, fontWeight: 800, color: 'var(--br-navy)' }}>
              검수된 제품 · 알레르기 기준표
            </h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              불확실할 땐 추측하지 말고 아래 데이터를 확인 후 안내하세요.
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            닫기
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'flavors' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('flavors')}
            style={{ flex: 1 }}
          >
            플레이버·알레르기
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'packages' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('packages')}
            style={{ flex: 1 }}
          >
            사이즈·보냉
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'promos' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('promos')}
            style={{ flex: 1 }}
          >
            프로모션
          </button>
        </div>

        {tab === 'flavors' && (
          <>
            <input
              type="search"
              className="input-field"
              placeholder="메뉴명 또는 알레르기(예: 견과류, 아몬드) 검색"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ marginBottom: 10, fontSize: 14, padding: '9px 12px' }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filtered.map((item) => (
                <div
                  key={item.id}
                  style={{
                    border: focusSet.has(item.id)
                      ? '1.5px solid var(--br-pink)'
                      : '1px solid var(--border)',
                    borderRadius: 12,
                    padding: 12,
                    background: focusSet.has(item.id) ? '#fff9fc' : '#fff',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 4,
                    }}
                  >
                    <strong style={{ fontSize: 15 }}>{item.name}</strong>
                    {item.hasNuts ? (
                      <span className="badge badge-danger">견과류 함유</span>
                    ) : (
                      <span className="badge badge-success">견과류 원재료 없음</span>
                    )}
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-sub)', marginBottom: 6 }}>
                    {item.flavorSummary}
                  </p>
                  <div style={{ fontSize: 12, color: 'var(--br-navy)', fontWeight: 600 }}>
                    알레르기 성분: {item.allergens.join(', ')}
                  </div>
                  {item.nutDetail && (
                    <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 3 }}>
                      주의: {item.nutDetail}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'packages' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {PACKAGES.map((pkg) => (
              <div
                key={pkg.name}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 12,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>{pkg.name}</div>
                <div style={{ fontSize: 13, color: 'var(--br-pink)', fontWeight: 600 }}>
                  {pkg.scoops}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 4 }}>
                  {pkg.priceRange}
                </div>
                <div style={{ fontSize: 12, color: 'var(--br-navy)', marginTop: 4 }}>
                  보냉 팁: {pkg.dryIceTip}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'promos' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {PROMOTIONS.map((promo) => (
              <div
                key={promo.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 12,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--br-navy)' }}>
                  {promo.title}
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-sub)', marginTop: 4 }}>
                  {promo.summary}
                </p>
                <p style={{ fontSize: 12, color: 'var(--br-pink)', marginTop: 6, fontWeight: 600 }}>
                  응대 팁: {promo.serviceTip}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

