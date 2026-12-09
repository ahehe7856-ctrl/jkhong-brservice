import { useState } from 'react';
import { PACKAGES, PRODUCTS, PROMOTIONS, SERVICE_STANDARDS } from '../data/catalog';

interface ProductDrawerProps {
  open: boolean;
  focusProductIds?: string[];
  initialTab?: 'standards' | 'flavors' | 'packages' | 'promos';
  onClose: () => void;
}

export function ProductDrawer({
  open,
  focusProductIds = [],
  initialTab = 'flavors',
  onClose,
}: ProductDrawerProps) {
  const [tab, setTab] = useState<'standards' | 'flavors' | 'packages' | 'promos'>(initialTab);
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
              BR 사내 서비스 기준 · 제품 가이드
            </h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {SERVICE_STANDARDS.brandValue.slogan} — 불확실할 땐 추측 대신 기준표를 확인하세요.
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            닫기
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, marginBottom: 12 }}>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'standards' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('standards')}
            style={{ fontSize: 11.5, padding: '6px 4px' }}
          >
            서비스매뉴얼
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'flavors' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('flavors')}
            style={{ fontSize: 11.5, padding: '6px 4px' }}
          >
            플레이버·알레르기
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'packages' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('packages')}
            style={{ fontSize: 11.5, padding: '6px 4px' }}
          >
            사이즈·보냉
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'promos' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('promos')}
            style={{ fontSize: 11.5, padding: '6px 4px' }}
          >
            해피포인트·행사
          </button>
        </div>

        {tab === 'standards' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* 시그니처 서비스 4단계 */}
            <div style={{ border: '1px solid var(--br-pink-border)', borderRadius: 12, padding: 12, background: '#fff9fc' }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--br-navy)', marginBottom: 6 }}>
                시그니처 서비스 4단계 (Have Fun!)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {SERVICE_STANDARDS.signatureService.map((s) => (
                  <div key={s.step} style={{ background: '#fff', borderRadius: 10, padding: 9, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--br-pink)' }}>
                      {s.step}. {s.name}
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>{s.summary}</div>
                    {s.points.map((pt, i) => (
                      <div key={i} style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 2 }}>
                        • {pt}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* 해피스테이션 MOT 6단계 */}
            <div style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--br-navy)', marginBottom: 6 }}>
                해피스테이션 MOT 6단계
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {SERVICE_STANDARDS.happyStationMot.map((m) => (
                  <div key={m.step} style={{ background: '#f8f7fb', borderRadius: 9, padding: 9 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 800, color: 'var(--br-navy)' }}>
                      <span>{m.step}. {m.title}</span>
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-main)', marginTop: 2 }}>{m.script}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--br-pink)', marginTop: 2 }}>{m.note}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* BR Service Identity & MOT 3요소 */}
            <div style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--br-navy)' }}>
                {SERVICE_STANDARDS.serviceIdentity.title}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                {SERVICE_STANDARDS.serviceIdentity.items.map((item) => (
                  <span key={item} className="badge badge-pink">{item}</span>
                ))}
              </div>
              <div style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--br-navy)', marginTop: 12 }}>
                MOT 3요소 및 점포 대기 기준
              </div>
              {SERVICE_STANDARDS.motFramework.elements.map((el) => (
                <div key={el.name} style={{ fontSize: 12.5, color: 'var(--text-sub)', marginTop: 3 }}>
                  • <strong>{el.name}:</strong> {el.detail}
                </div>
              ))}
              <div style={{ fontSize: 12, color: 'var(--danger)', fontWeight: 700, marginTop: 6 }}>
                ※ {SERVICE_STANDARDS.motFramework.storeStandbyRule}
              </div>
            </div>
          </div>
        )}

        {tab === 'flavors' && (
          <>
            <div style={{ background: '#f8f7fb', borderRadius: 10, padding: 10, marginBottom: 10 }}>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--br-navy)', marginBottom: 4 }}>
                Flavorology 4대 구분 (연간 70~85 품목 운영)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {SERVICE_STANDARDS.flavorCategories.map((cat) => (
                  <div key={cat.name} style={{ background: '#fff', borderRadius: 8, padding: 7, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--br-pink)' }}>{cat.name}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--br-navy)' }}>{cat.count}</div>
                  </div>
                ))}
              </div>
            </div>

            <input
              type="search"
              className="input-field"
              placeholder="메뉴명 또는 알레르기(예: 견과류, 아몬드, 요거트) 검색"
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
                  보냉·중량 팁: {pkg.dryIceTip}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'promos' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div
              style={{
                border: '1.5px solid var(--br-pink)',
                background: '#fff9fc',
                borderRadius: 12,
                padding: 12,
              }}
            >
              <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--br-navy)' }}>
                {SERVICE_STANDARDS.happyPointPolicy.title}
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--br-pink)', marginTop: 4 }}>
                {SERVICE_STANDARDS.happyPointPolicy.headline}
              </div>
              {SERVICE_STANDARDS.happyPointPolicy.rules.map((r, i) => (
                <div key={i} style={{ fontSize: 12.5, color: 'var(--text-sub)', marginTop: 3 }}>
                  • {r}
                </div>
              ))}
            </div>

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
