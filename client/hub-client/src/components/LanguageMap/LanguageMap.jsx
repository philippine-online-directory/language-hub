import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { languageService } from '../../api/languageService';
import { locations } from './locations';
import styles from './LanguageMap.module.css';

function LanguageDetails({ location }) {
    const [language, setLanguage] = useState(null);
    const [error, setError] = useState(false);
    const titleRef = useRef(null);

    useEffect(() => {
        const title = titleRef.current;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        title.focus({ preventScroll: true });
        title.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });
    }, []);

    useEffect(() => {
        let cancelled = false;
        languageService.getLanguageBySlug(location.slug)
            .then((record) => {
                if (!cancelled) setLanguage(record);
            })
            .catch(() => {
                if (!cancelled) setError(true);
            });
        return () => { cancelled = true; };
    }, [location.slug]);

    return (
        <section className={styles.details} aria-labelledby="map-language-title">
            <h3 id="map-language-title" ref={titleRef} tabIndex={-1}>{language?.name ?? location.name}</h3>
            <p className={styles.place}>{location.place}</p>
            <Link to={`/languages/${location.slug}`} className={`${styles.dictionaryLink} no-effect`}>
                Open dictionary <span aria-hidden="true">→</span>
            </Link>
            {language ? (
                <>
                    {language.culturalBackground && (
                        <div className={styles.context}>
                            <h4>Cultural background</h4>
                            <p>{language.culturalBackground}</p>
                        </div>
                    )}
                    {language.preservationNote && (
                        <div className={styles.context}>
                            <h4>Preservation note</h4>
                            <p>{language.preservationNote}</p>
                        </div>
                    )}
                    {!language.culturalBackground && !language.preservationNote && (
                        <p className={styles.context}>There are no cultural notes for this language yet.</p>
                    )}
                </>
            ) : (
                <p className={styles.context} role="status">
                    {error ? 'Cultural notes are unavailable right now.' : 'Loading cultural notes…'}
                </p>
            )}
            <a className={`${styles.sourceLink} no-effect`} href={location.source} target="_blank" rel="noreferrer">
                Location source <span aria-hidden="true">↗</span>
            </a>
        </section>
    );
}

export default function LanguageMap() {
    const [selected, setSelected] = useState(null);
    const dialogRef = useRef(null);
    const launcherRef = useRef(null);
    const previewRef = useRef(null);
    const mapRef = useRef(null);

    const openMap = () => {
        const start = previewRef.current.getBoundingClientRect();
        dialogRef.current.showModal();
        const map = mapRef.current;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const end = map.getBoundingClientRect();
        const scale = start.width / end.width;
        map.getAnimations().forEach((animation) => animation.cancel());
        map.animate([
            { transform: `translate(${start.left - end.left}px, ${start.top - end.top}px) scale(${scale})` },
            { transform: 'none' },
        ], { duration: 720, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    };

    const closeMap = () => {
        dialogRef.current.close();
        setSelected(null);
        launcherRef.current.focus({ preventScroll: true });
    };

    return (
        <div className={styles.languageMap}>
            <button
                ref={launcherRef}
                type="button"
                className={styles.launcher}
                aria-haspopup="dialog"
                onClick={openMap}
            >
                <span ref={previewRef} className={`${styles.drawing} ${styles.preview}`} aria-hidden="true" />
                <span className={styles.launcherLabel}>
                    Explore language map <span aria-hidden="true">↗</span>
                </span>
                <span className={styles.launcherTooltip} aria-hidden="true">Click to explore language map</span>
            </button>

            <dialog
                ref={dialogRef}
                className={styles.dialog}
                aria-labelledby="language-map-title"
                aria-describedby="language-map-description"
                onCancel={(event) => {
                    event.preventDefault();
                    closeMap();
                }}
                onClick={(event) => {
                    if (event.target === event.currentTarget) closeMap();
                }}
            >
                <header className={styles.dialogHeader}>
                    <div>
                        <h2 id="language-map-title">Philippine language map</h2>
                        <p id="language-map-description">Select a pin or a language. Each pin marks one place where the language is spoken.</p>
                    </div>
                    <button type="button" className={styles.close} onClick={closeMap}>Close</button>
                </header>

                <div className={styles.dialogBody}>
                    <div className={styles.mapSide}>
                        <div className={styles.stage} aria-label="Language locations" role="group">
                            <div ref={mapRef} className={`${styles.drawing} ${styles.expandedMap}`} aria-hidden="true" />
                            <svg className={styles.leaders} viewBox="0 0 1000 1000" aria-hidden="true">
                                {locations.map(({ slug, point, pin }) => (
                                    <g key={slug} className={selected?.slug === slug ? styles.selectedLeader : undefined}>
                                        <line x1={point[0]} y1={point[1]} x2={pin[0]} y2={pin[1]} />
                                        <circle cx={point[0]} cy={point[1]} r="8" />
                                    </g>
                                ))}
                            </svg>

                            {locations.map((location) => (
                                <button
                                    key={location.slug}
                                    type="button"
                                    aria-label={`${location.name}, ${location.place}`}
                                    aria-pressed={selected?.slug === location.slug}
                                    aria-controls="map-language-details"
                                    className={styles.pin}
                                    style={{ left: `${location.pin[0] / 10}%`, top: `${location.pin[1] / 10}%` }}
                                    onClick={() => setSelected(location)}
                                >
                                    <span className={styles.pinHead} aria-hidden="true" />
                                    <span className={styles.pinName} aria-hidden="true">{location.name}</span>
                                </button>
                            ))}
                        </div>
                        <a className={`${styles.mapCredit} no-effect`} href="https://simplemaps.com/svg/country/ph" target="_blank" rel="noreferrer">
                            Map by Simplemaps
                        </a>
                    </div>

                    <div className={styles.sidebar}>
                        <div id="map-language-details">
                            {selected && <LanguageDetails key={selected.slug} location={selected} />}
                        </div>

                        <h3 className={styles.listTitle}>Languages on the map</h3>
                        <ul className={styles.languageList}>
                            {locations.map((location) => (
                                <li key={location.slug}>
                                    <button
                                        type="button"
                                        className={styles.languageButton}
                                        aria-pressed={selected?.slug === location.slug}
                                        aria-controls="map-language-details"
                                        onClick={() => setSelected(location)}
                                    >
                                        <span>{location.name}</span>
                                        <span className={styles.place}>{location.place}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </dialog>
        </div>
    );
}
