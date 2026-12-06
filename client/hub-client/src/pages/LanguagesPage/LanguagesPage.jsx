import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { languageService } from '../../api/languageService';
import useDebounce from '../../hooks/useDebounce';
import LanguageCard from '../../components/LanguageCard/LanguageCard';
import Pagination from '../../components/Pagination/Pagination';
import Input from '../../components/Input/Input';
import Button from '../../components/Button/Button';
import LoadingSkeleton from '../../components/LoadingSkeleton/LoadingSkeleton';
import styles from './LanguagesPage.module.css';

const LANGUAGES_PER_PAGE = 20;

export default function LanguagesPage() {
    const [languages, setLanguages] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [pagination, setPagination] = useState(null);
    const [attempt, setAttempt] = useState(0);

    const debouncedSearch = useDebounce(searchQuery, 500);

    useEffect(() => {
        if (searchQuery !== debouncedSearch) return;

        let cancelled = false;

        const fetchLanguages = async () => {
            setLoading(true);
            setError(null);

            try {
                const result = await languageService.getLanguages(
                    currentPage,
                    LANGUAGES_PER_PAGE,
                    debouncedSearch
                );

                if (cancelled) return;
                setLanguages(result.languages);
                setPagination(result.pagination);

                if (currentPage > 1) {
                    window.scrollTo({ top: 0, behavior: 'auto' });
                }
            } catch (err) {
                if (cancelled) return;
                setError('We couldn’t load the dictionaries.');
                console.error('Error fetching languages:', err);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchLanguages();
        return () => { cancelled = true; };
    }, [searchQuery, debouncedSearch, currentPage, attempt]);

    return (
        <main className={styles.container}>
            <header className={styles.header}>
                <h1 className={styles.title}>Explore languages</h1>
                <p className={styles.subtitle}>
                    Choose a language to browse its dictionary and look up words.
                </p>
            </header>

            <div className={styles.tools}>
                <Input
                    id="language-search"
                    label="Search by language name"
                    type="search"
                    value={searchQuery}
                    onChange={(event) => {
                        setSearchQuery(event.target.value);
                        setCurrentPage(1);
                    }}
                    className={styles.search}
                />
                <Link to="/common-words" className={`${styles.textLink} no-effect`}>
                    Compare common words <span aria-hidden="true">→</span>
                </Link>
            </div>

            {loading || searchQuery !== debouncedSearch ? (
                <LoadingSkeleton variant="languages" label="Loading dictionaries" />
            ) : error ? (
                <div className={styles.notice}>
                    <p role="alert">{error}</p>
                    <Button variant="secondary" onClick={() => setAttempt(attempt + 1)}>Try again</Button>
                </div>
            ) : languages.length === 0 ? (
                <p className={styles.notice} role="status">
                    {searchQuery
                        ? 'No languages match that name. Try a different spelling.'
                        : 'No dictionaries are available yet.'}
                </p>
            ) : (
                <>
                    <p className={styles.resultCount} role="status">
                        {pagination?.total === 1
                            ? '1 dictionary'
                            : `${(pagination?.total ?? languages.length).toLocaleString()} dictionaries`}
                    </p>
                    <ul className={styles.languageList}>
                        {languages.map((language) => (
                            <li key={language.id}>
                                <LanguageCard language={language} />
                            </li>
                        ))}
                    </ul>

                    {pagination && pagination.totalPages > 1 && (
                        <Pagination
                            currentPage={currentPage}
                            totalPages={pagination.totalPages}
                            onPageChange={setCurrentPage}
                            totalItems={pagination.total}
                            itemsPerPage={pagination.limit}
                        />
                    )}
                </>
            )}

            <p className={styles.request}>
                Want to suggest a language?{' '}
                <a href="mailto:jongnavarro@jongnavarro.com" className={`${styles.textLink} no-effect`}>
                    Email us
                </a>
            </p>
        </main>
    );
}
