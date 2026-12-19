import { Button } from 'antd'
import { brand, brandAsset } from '../../config/brand.js'
import { useBrandEntrance } from './useBrandEntrance.js'
import styles from './LandingPage.module.css'

// Outer contour in the PNG coordinate space, clockwise from the crest.
const externalShield = 'M628 -18 C703 77 847 143 1064 151 C1092 181 1061 245 1174 275 C1190 400 1195 541 1172 650 C1140 910 951 1111 626 1274 C300 1111 112 910 81 650 C58 541 63 400 79 275 C192 245 161 181 189 151 C406 143 553 77 628 -18 Z'

export default function LandingPage({ onOpenAuth, inert = false }) {
  const { landing, identity, logo, finish } = useBrandEntrance()

  return (
    <div ref={landing} className={styles.landing} inert={inert}>
      <div className={styles.introCover} aria-hidden="true" />
      <header className={styles.header}>
        <div className={styles.brand}>
          <div ref={identity} className={styles.identity}>
            <span ref={logo} className={styles.logoFrame}>
              <img className={styles.logo} src={brandAsset(brand.emblem)} alt="" width={brand.emblem.width} height={brand.emblem.height} />
              <svg className={styles.shieldTrace} viewBox="0 0 1254 1254" aria-hidden="true" focusable="false">
                <path d={externalShield} pathLength="100" />
                <path d={externalShield} pathLength="100" />
                <path d={externalShield} pathLength="100" />
              </svg>
            </span>
            <div className={styles.schoolText}>
              <span className={styles.schoolType}>{brand.schoolType}</span>
              <span className={styles.schoolName}>{brand.schoolShortName}</span>
            </div>
          </div>
          <div className={styles.systemName}>
            <div>
              <strong className={styles.wordmark}>{brand.productPrefix} <span className={styles.accent}>{brand.productSuffix}</span></strong>
              <span className={styles.wordmarkSubtitle} lang="en">{brand.englishName}</span>
            </div>
          </div>
        </div>

        <Button
          className={styles.authButton}
          shape="round"
          onFocus={event => { if (event.currentTarget.matches(':focus-visible')) finish() }}
          onClick={onOpenAuth && (event => { finish(); onOpenAuth(event.currentTarget) })}
          aria-disabled={onOpenAuth ? undefined : true}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="12" cy="7" r="4" />
            <path d="M3.5 21v-2a5 5 0 0 1 5-5h7a5 5 0 0 1 5 5v2" />
          </svg>
          <span>Đăng nhập</span>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M3 12h17m-7-7 7 7-7 7" />
          </svg>
        </Button>
      </header>

      <main className={styles.hero}>
        <div className={styles.heroCopy}>
          <h1 className={styles.title}>
            <span>{brand.productPrefix}</span>{' '}
            <span className={styles.accent}>{brand.productSuffix}</span>
          </h1>
          <div className={styles.heroDetails}>
            <p className={styles.description}>{brand.description}</p>
          </div>
        </div>

        <div className={styles.artwork}>
          <div className={styles.photo}>
            <img
              src={brandAsset(brand.aerial)}
              alt="Ảnh minh họa khuôn viên trường nhìn từ trên cao"
              width={brand.aerial.width}
              height={brand.aerial.height}
              fetchPriority="high"
            />
          </div>
          <div className={styles.accents} aria-hidden="true">
            <span className={styles.blueBand} />
            <span className={styles.navyCorner} />
            <span className={styles.goldLeft} />
            <span className={styles.goldRight} />
          </div>
        </div>
      </main>
    </div>
  )
}
