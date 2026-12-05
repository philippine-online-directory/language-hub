import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Input from '../Input/Input';
import { languageService } from '../../api/languageService';
import styles from './LanguagePickerModal.module.css';

let cachedLanguages = null;

export default function LanguagePickerModal({ isOpen, onClose, onSelect, selectedSlug }) {
    const [languages, setLanguages] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const modalRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;

        const fetchAll = async () => {
            if (cachedLanguages) {
                setLanguages(cachedLanguages);
                setSearchQuery('');
                return;
            }

            setLoading(true);
            setError(null);
            try {
                const first = await languageService.getLanguages(1, 200);
                let all = first.languages;

                if (first.pagination.totalPages > 1) {
                    const remaining = [];
                    for (let p = 2; p <= first.pagination.totalPages; p++) {
                        remaining.push(languageService.getLanguages(p, 200));
                    }
                    const pages = await Promise.all(remaining);
                    pages.forEach(page => {
                        all = all.concat(page.languages);
                    });
                }

                cachedLanguages = all;
                setLanguages(all);
            } catch (err) {
                setError('Failed to load languages.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchAll();
        setSearchQuery('');
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;

        const dialog = modalRef.current;
        dialog.showModal();
        if (window.matchMedia('(min-width: 641px)').matches) {
            dialog.querySelector('input')?.focus();
        }

        return () => dialog.close();
    }, [isOpen]);

    const filtered = languages.filter(lang =>
        lang.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (lang.isoCode && lang.isoCode.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    if (!isOpen) return null;

    const closePicker = () => {
        modalRef.current.close();
        onClose();
    };

    return createPortal(
        <dialog
            className={styles.modal}
            ref={modalRef}
            aria-labelledby="language-picker-title"
            onCancel={(event) => {
                event.preventDefault();
                closePicker();
            }}
            onClick={(event) => {
                if (event.target === event.currentTarget) closePicker();
            }}
        >
            <div className={styles.modalContent}>
                <header className={styles.modalHeader}>
                    <h2 id="language-picker-title" className={styles.modalTitle}>Select a language</h2>
                    <button type="button" className={styles.closeButton} onClick={closePicker}>Close</button>
                </header>

                <Input
                    id="language-picker-search"
                    label="Search by language name or code"
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    className={styles.search}
                />

                <div className={styles.listWrapper}>
                    {loading ? (
                        <p className={styles.notice} role="status">Loading languages…</p>
                    ) : error ? (
                        <p className={styles.notice} role="alert">{error}</p>
                    ) : filtered.length === 0 ? (
                        <p className={styles.notice} role="status">
                            {searchQuery ? 'No languages match your search.' : 'No languages are available.'}
                        </p>
                    ) : (
                        <ul className={styles.list}>
                            {filtered.map((lang) => (
                                <li key={lang.id}>
                                    <button
                                        className={`${styles.langItem} ${lang.slug === selectedSlug ? styles.selected : ''}`}
                                        onClick={() => { onSelect(lang); closePicker(); }}
                                        type="button"
                                        aria-pressed={lang.slug === selectedSlug}
                                    >
                                        <div className={styles.langInfo}>
                                            <span className={styles.langName}>{lang.name}</span>
                                            {lang.speakerCount > 0 && (
                                                <span className={styles.langMeta}>
                                                    {lang.speakerCount.toLocaleString()} speakers
                                                </span>
                                            )}
                                        </div>
                                        {lang.isoCode && <span className={styles.isoCode}>{lang.isoCode.toUpperCase()}</span>}
                                        {lang.slug === selectedSlug && (
                                            <svg aria-hidden="true" className={styles.checkIcon} viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        )}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </dialog>,
        document.body
    );
}
