import { Link } from 'react-router-dom';
import LanguageMap from '../../components/LanguageMap/LanguageMap';
import Translator from '../../components/Translator/Translator';
import styles from './HomePage.module.css';

export default function HomePage() {
    return (
        <main className={styles.homePage}>
            <header className={styles.intro}>
                <div className={styles.introContent}>
                    <h1 className={styles.title}>Philippine Online Dictionary</h1>
                    <p className={styles.description}>
                        Explore community-built dictionaries that help keep endangered Philippine languages in use.
                    </p>
                    <Link to="/languages" className={`${styles.browseLink} no-effect`}>
                        Browse dictionaries <span aria-hidden="true">→</span>
                    </Link>
                </div>
                <LanguageMap />
            </header>

            <section className={styles.lookup} aria-labelledby="lookup-heading">
                <h2 id="lookup-heading" className={styles.sectionTitle}>Translate a word</h2>
                <p className={styles.sectionDescription}>
                    Choose a Philippine language and type a word to look it up.
                </p>
                <Translator compact />
            </section>

            <section className={styles.contribute} aria-labelledby="contribute-heading">
                <div>
                    <h2 id="contribute-heading" className={styles.sectionTitle}>Help document a language</h2>
                    <p className={styles.sectionDescription}>
                        Share a word you know to help others learn it.
                    </p>
                </div>
                <Link to="/contribute" className={`${styles.contributeLink} no-effect`}>
                    Contribute a translation <span aria-hidden="true">→</span>
                </Link>
            </section>
        </main>
    );
}
