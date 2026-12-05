import { Link } from 'react-router-dom';
import Translator from '../../components/Translator/Translator';
import styles from './TranslatePage.module.css';

export default function TranslatePage() {
    return (
        <main className={styles.translatePage}>
            <header className={styles.header}>
                <h1 className={styles.title}>Translate a word</h1>
                <p className={styles.subtitle}>
                    Choose a Philippine language and type a word to look it up.
                </p>
            </header>

            <Translator />

            <p className={styles.note}>
                Translations come from community contributions.
                {' '}Missing a word? <Link to="/contribute" className="no-effect">Contribute a translation.</Link>
            </p>
        </main>
    );
}
