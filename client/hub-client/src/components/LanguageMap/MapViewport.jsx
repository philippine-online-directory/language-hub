import { useEffect, useRef, useState } from 'react';
import { locations } from './locations';
import styles from './LanguageMap.module.css';

const FULL_VIEW = { zoom: 1, x: 0, y: 0 };
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;
const CENTER = { x: 0.5, y: 0.5 };
const KEYBOARD_PAN = {
    ArrowUp: { x: 0, y: 0.12 },
    ArrowDown: { x: 0, y: -0.12 },
    ArrowLeft: { x: 0.12, y: 0 },
    ArrowRight: { x: -0.12, y: 0 },
};

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function moveView(view, zoom, from, to = from) {
    const nextZoom = clamp(zoom, FULL_VIEW.zoom, MAX_ZOOM);
    if (nextZoom === FULL_VIEW.zoom) return FULL_VIEW;

    const scale = nextZoom / view.zoom;
    const x = clamp(to.x - (from.x - view.x) * scale, 1 - nextZoom, 0);
    const y = clamp(to.y - (from.y - view.y) * scale, 1 - nextZoom, 0);
    return { zoom: nextZoom, x, y };
}

function position(event) {
    return { x: event.clientX, y: event.clientY };
}

function normalize(point, bounds) {
    return {
        x: (point.x - bounds.left) / bounds.width,
        y: (point.y - bounds.top) / bounds.height,
    };
}

function gesture(pointers) {
    const [first, second] = pointers.values();
    if (!second) return { center: first, distance: 0 };

    return {
        center: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
        distance: Math.hypot(second.x - first.x, second.y - first.y),
    };
}

export default function MapViewport({ mapRef, selected, onSelect }) {
    const [view, setView] = useState(FULL_VIEW);
    const [dragging, setDragging] = useState(false);
    const stageRef = useRef(null);
    const pointers = useRef(new Map());
    const didDrag = useRef(false);
    const zoomedIn = view.zoom > FULL_VIEW.zoom;

    useEffect(() => {
        const stage = stageRef.current;

        const handleWheel = (event) => {
            event.preventDefault();
            if (!event.deltaY) return;

            const anchor = normalize(position(event), stage.getBoundingClientRect());
            const factor = event.deltaY < 0 ? 1.15 : 1 / 1.15;
            setView((current) => moveView(current, current.zoom * factor, anchor));
        };

        stage.addEventListener('wheel', handleWheel, { passive: false });
        return () => stage.removeEventListener('wheel', handleWheel);
    }, []);

    const zoomBy = (amount) => {
        setView((current) => moveView(current, current.zoom + amount, CENTER));
    };

    const startPointer = (event) => {
        const active = pointers.current;
        if (event.button !== 0 || active.size >= 2) return;

        if (active.size === 0) didDrag.current = false;
        active.set(event.pointerId, position(event));
        if (active.size === 2) didDrag.current = true;
    };

    const movePointer = (event) => {
        const active = pointers.current;
        const previousPoint = active.get(event.pointerId);
        if (!previousPoint) return;

        const point = position(event);
        if (!didDrag.current && Math.hypot(point.x - previousPoint.x, point.y - previousPoint.y) < 5) return;

        const stage = event.currentTarget;
        if (!stage.hasPointerCapture(event.pointerId)) stage.setPointerCapture(event.pointerId);
        didDrag.current = true;
        setDragging(true);

        const previous = gesture(active);
        active.set(event.pointerId, point);
        const next = gesture(active);
        const bounds = stage.getBoundingClientRect();
        const from = normalize(previous.center, bounds);
        const to = normalize(next.center, bounds);
        const scale = previous.distance ? next.distance / previous.distance : 1;
        setView((current) => moveView(current, current.zoom * scale, from, to));
    };

    const endPointer = (event) => {
        if (pointers.current.delete(event.pointerId) && pointers.current.size === 0) {
            setDragging(false);
        }
    };

    const handleKey = (event) => {
        if (event.target !== event.currentTarget || event.ctrlKey || event.metaKey || event.altKey) return;

        const offset = KEYBOARD_PAN[event.key];
        if (offset) {
            event.preventDefault();
            setView((current) => moveView(current, current.zoom, { x: 0, y: 0 }, offset));
        } else if (event.key === '+' || event.key === '=' || event.key === '-') {
            event.preventDefault();
            zoomBy(event.key === '-' ? -ZOOM_STEP : ZOOM_STEP);
        } else if (event.key === 'Home') {
            event.preventDefault();
            setView(FULL_VIEW);
        }
    };

    return (
        <div className={styles.mapSide}>
            <div
                ref={stageRef}
                className={styles.stage}
                role="group"
                aria-label="Language locations"
                aria-describedby="language-map-controls"
                tabIndex={0}
                data-zoomed={zoomedIn}
                data-dragging={dragging}
                onKeyDown={handleKey}
                onPointerDown={startPointer}
                onPointerMove={movePointer}
                onPointerUp={endPointer}
                onPointerCancel={endPointer}
                onPointerLeave={(event) => {
                    if (!event.currentTarget.hasPointerCapture(event.pointerId)) endPointer(event);
                }}
                onLostPointerCapture={(event) => {
                    if (event.target === event.currentTarget) endPointer(event);
                }}
                onClickCapture={(event) => {
                    if (didDrag.current && event.detail > 0) event.stopPropagation();
                }}
            >
                <div
                    className={styles.scene}
                    style={{ transform: `translate(${view.x * 100}%, ${view.y * 100}%) scale(${view.zoom})` }}
                    aria-hidden="true"
                >
                    <div ref={mapRef} className={`${styles.drawing} ${styles.expandedMap}`} />
                    <svg className={styles.leaders} viewBox="0 0 1000 1000">
                        {locations.map(({ slug, point, pin }) => (
                            <g key={slug} className={selected?.slug === slug ? styles.selectedLeader : undefined}>
                                <line x1={point[0]} y1={point[1]} x2={pin[0]} y2={pin[1]} />
                                <circle cx={point[0]} cy={point[1]} r={8 / view.zoom} />
                            </g>
                        ))}
                    </svg>
                </div>

                {locations.map((location) => {
                    const x = location.pin[0] / 1000 * view.zoom + view.x;
                    const y = location.pin[1] / 1000 * view.zoom + view.y;

                    return (
                        <button
                            key={location.slug}
                            type="button"
                            aria-label={`${location.name}, ${location.place}`}
                            aria-pressed={selected?.slug === location.slug}
                            aria-controls="map-language-details"
                            className={styles.pin}
                            data-offscreen={x < 0 || x > 1 || y < 0 || y > 1}
                            style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
                            onClick={() => onSelect(location)}
                        >
                            <span className={styles.pinHead} aria-hidden="true" />
                            <span className={styles.pinName} aria-hidden="true">{location.name}</span>
                        </button>
                    );
                })}
            </div>
            <div className={styles.mapControls} role="group" aria-label="Map zoom controls">
                <button type="button" aria-label="Zoom out" disabled={!zoomedIn} onClick={() => zoomBy(-ZOOM_STEP)}>−</button>
                <output className={styles.zoomLevel} aria-label="Zoom level">{Math.round(view.zoom * 100)}%</output>
                <button type="button" aria-label="Zoom in" disabled={view.zoom >= MAX_ZOOM} onClick={() => zoomBy(ZOOM_STEP)}>+</button>
                <button type="button" disabled={!zoomedIn} onClick={() => setView(FULL_VIEW)}>Reset view</button>
            </div>
            <p id="language-map-controls" className={styles.mapInstructions}>
                Zoom in, then drag or use the arrow keys to move the map.
            </p>
            <a className={`${styles.mapCredit} no-effect`} href="https://simplemaps.com/svg/country/ph" target="_blank" rel="noreferrer">
                Map by Simplemaps
            </a>
        </div>
    );
}
