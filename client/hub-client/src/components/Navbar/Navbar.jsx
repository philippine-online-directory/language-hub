import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../Button/Button';
import styles from './Navbar.module.css';

function ContributeModal({ onClose, onLogin, onRegister }) {
    const ref = useRef(null);

    useEffect(() => {
        const handleKey = (event) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, [onClose]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (ref.current && !ref.current.contains(event.target)) onClose();
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    return (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true" aria-labelledby="contribute-modal-title">
            <div className={styles.modal} ref={ref}>
                <button className={styles.modalClose} onClick={onClose} aria-label="Close">✕</button>
                <div className={styles.modalIcon}>
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                    </svg>
                </div>
                <h2 id="contribute-modal-title" className={styles.modalTitle}>Sign in to contribute</h2>
                <p className={styles.modalText}>
                    You must log in or create an account before contributing translations.
                </p>
                <div className={styles.modalActions}>
                    <Button variant="primary" onClick={onLogin}>Log in</Button>
                    <Button variant="secondary" onClick={onRegister}>Create account</Button>
                </div>
            </div>
        </div>
    );
}

function NavMenu({ id, label, active, open, onToggle, onClose, triggerRef, children }) {
    return (
        <li
            className={styles.menu}
            onBlur={(event) => {
                if (open && !event.currentTarget.contains(event.relatedTarget)) onClose();
            }}
        >
            <button
                ref={triggerRef}
                type="button"
                className={`${styles.navItem} ${active ? styles.active : ''}`}
                aria-expanded={open}
                aria-controls={`nav-${id}-panel`}
                onClick={onToggle}
            >
                {label}
                <svg className={styles.chevron} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                    <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>
            <ul id={`nav-${id}-panel`} className={styles.dropdown} hidden={!open}>
                {children}
            </ul>
        </li>
    );
}

function NavItem({ to, children, onClick }) {
    return (
        <li>
            {to ? (
                <NavLink to={to} className={`${styles.dropdownLink} no-effect`} onClick={onClick}>
                    {children}
                </NavLink>
            ) : (
                <button type="button" className={styles.dropdownLink} onClick={onClick}>
                    {children}
                </button>
            )}
        </li>
    );
}

function navLinkClass({ isActive }) {
    return `${styles.navItem} ${isActive ? styles.active : ''} no-effect`;
}

export default function Navbar() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, loading: authLoading, logout } = useAuth();
    const navRef = useRef(null);
    const triggerRefs = useRef({});
    const [openMenuState, setOpenMenuState] = useState(null);
    const [contributeModalPath, setContributeModalPath] = useState(null);
    const openMenu = openMenuState?.path === location.pathname ? openMenuState.id : null;
    const showContributeModal = contributeModalPath === location.pathname;

    useEffect(() => {
        if (!openMenu) return undefined;

        const handlePointerDown = (event) => {
            if (navRef.current && !navRef.current.contains(event.target)) {
                setOpenMenuState(null);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key !== 'Escape') return;
            const trigger = triggerRefs.current[openMenu];
            setOpenMenuState(null);
            trigger?.focus();
        };

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [openMenu]);

    const closeMenu = () => setOpenMenuState(null);
    const toggleCategory = (id) => {
        setOpenMenuState(openMenu === id ? null : { id, path: location.pathname });
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
        closeMenu();
    };

    const handleContributeClick = (event) => {
        event.preventDefault();
        if (authLoading) return;

        if (user) {
            navigate('/contribute');
        } else {
            setContributeModalPath(location.pathname);
        }
        closeMenu();
    };

    const isSectionActive = (...paths) => paths.some((path) => (
        location.pathname === path || location.pathname.startsWith(`${path}/`)
    ));

    return (
        <>
            <nav className={styles.navbar} aria-label="Primary navigation" ref={navRef}>
                <div className={styles.container}>
                    <Link to="/" className={`${styles.logo} no-effect`} onClick={closeMenu}>
                        <img src="/favicon-96x96.png" width="36" height="36" alt="" />
                        <span>Philippine Online<br />Dictionary</span>
                    </Link>

                    <ul className={styles.navLinks}>
                        <li>
                            <NavLink to="/languages" className={navLinkClass} onClick={closeMenu}>Dictionaries</NavLink>
                        </li>
                        <li>
                            <NavLink to="/translate" className={navLinkClass} onClick={closeMenu}>Translator</NavLink>
                        </li>
                        <NavMenu
                            id="explore"
                            label="Explore"
                            active={isSectionActive('/common-words', '/sets', '/users', '/site-guide', '/about')}
                            open={openMenu === 'explore'}
                            onClose={closeMenu}
                            onToggle={() => toggleCategory('explore')}
                            triggerRef={(node) => { triggerRefs.current.explore = node; }}
                        >
                            <NavItem to="/common-words" onClick={closeMenu}>Common words</NavItem>
                            <NavItem to="/sets" onClick={closeMenu}>Sets &amp; games</NavItem>
                            <NavItem to="/users" onClick={closeMenu}>Community</NavItem>
                            <NavItem to="/site-guide" onClick={closeMenu}>Site guide</NavItem>
                            <NavItem to="/about" onClick={closeMenu}>About</NavItem>
                        </NavMenu>

                        <NavMenu
                            id="contribute"
                            label="Contribute"
                            active={isSectionActive('/contribute', '/contributions', '/admin')}
                            open={openMenu === 'contribute'}
                            onClose={closeMenu}
                            onToggle={() => toggleCategory('contribute')}
                            triggerRef={(node) => { triggerRefs.current.contribute = node; }}
                        >
                            <NavItem onClick={handleContributeClick}>Add translations</NavItem>
                            {!authLoading && user && (
                                <>
                                    <NavItem to="/contributions" onClick={closeMenu}>My words</NavItem>
                                    <NavItem to="/contribute/bulk" onClick={closeMenu}>Bulk upload</NavItem>
                                    {user.role === 'ADMIN' && (
                                        <NavItem to="/admin" onClick={closeMenu}>Admin tools</NavItem>
                                    )}
                                </>
                            )}
                        </NavMenu>
                    </ul>

                    {!authLoading && user && (
                        <div className={styles.actions}>
                            <Link to="/profile/me" className={`${styles.profileButton} no-effect`} onClick={closeMenu} aria-label={`Open ${user.username}'s account`}>
                                <span className={styles.avatar} aria-hidden="true">
                                    {user.username.charAt(0).toUpperCase()}
                                </span>
                                <span className={styles.username}>{user.username}</span>
                            </Link>
                            <button
                                type="button"
                                className={styles.logoutButton}
                                onClick={handleLogout}
                                aria-label="Log out"
                                title="Log out"
                            >
                                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M8 4H4.75A1.75 1.75 0 003 5.75v8.5A1.75 1.75 0 004.75 16H8" />
                                    <path d="M12.5 6.5L16 10l-3.5 3.5M7 10h9" />
                                </svg>
                                <span>Log out</span>
                            </button>
                        </div>
                    )}
                    {!authLoading && !user && (
                        <NavLink to="/login" className={`${styles.login} no-effect`} onClick={closeMenu}>Log in</NavLink>
                    )}
                </div>
            </nav>

            {showContributeModal && (
                <ContributeModal
                    onClose={() => setContributeModalPath(null)}
                    onLogin={() => {
                        setContributeModalPath(null);
                        navigate('/login?redirect=/contribute&intent=contribute');
                    }}
                    onRegister={() => {
                        setContributeModalPath(null);
                        navigate('/register?redirect=/contribute&intent=contribute');
                    }}
                />
            )}
        </>
    );
}
