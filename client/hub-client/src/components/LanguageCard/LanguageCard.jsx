import { Link } from 'react-router-dom';
import styles from './LanguageCard.module.css';

const TOTAL_COMMON_WORDS = 2809;

export default function LanguageCard({ language }) {
    const totalWords = language.totalWordCount ?? 0;

    return (
        <Link to={`/languages/${language.slug}`} className={`${styles.languageLink} no-effect`}>
            <div className={styles.copy}>
                <span className={styles.languageName}>{language.name}</span>
                <span className={styles.meta}>
                    {language.isoCode && <span>{language.isoCode.toUpperCase()}</span>}
                    {language.speakerCount > 0 && <span>{language.speakerCount.toLocaleString()} speakers</span>}
                </span>
                <span className={styles.coverage}>
                    <strong>{totalWords.toLocaleString()} {totalWords === 1 ? 'word' : 'words'}</strong>
                    {language.completionCount != null && (
                        <span>{language.completionCount.toLocaleString()} of {TOTAL_COMMON_WORDS.toLocaleString()} core words</span>
                    )}
                </span>
            </div>
            <span className={styles.arrow} aria-hidden="true">→</span>
        </Link>
    );
}
