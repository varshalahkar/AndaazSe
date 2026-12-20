import { useState } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from './components/Sidebar';
import HomePage from './pages/HomePage';
import CookGPTPage from './pages/CookGPTPage';
import RecipeCardsPage from './pages/RecipeCardsPage';
import ServingCalculatorPage from './pages/ServingCalculatorPage';
import { translations } from './services/translations';

export default function App() {
  const [lang, setLang] = useState('en');
  const [activePage, setActivePage] = useState('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cookRecipe, setCookRecipe] = useState(null);

  const t = translations[lang];

  const openCookGpt = (recipe) => {
    setCookRecipe(recipe);
    setActivePage('cookgpt');
  };

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        t={t}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label="Toggle Menu"
          >
            <Menu size={20} />
          </button>

          <div style={{ marginLeft: 'auto' }} className="lang-switcher" role="group" aria-label="Language">
            <button
              type="button"
              className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
              onClick={() => setLang('en')}
            >
              English
            </button>
            <button
              type="button"
              className={`lang-btn ${lang === 'hi' ? 'active' : ''}`}
              onClick={() => setLang('hi')}
            >
              हिंदी
            </button>
          </div>
        </header>

        <main className="content-wrap">
          {activePage === 'home' && <HomePage lang={lang} t={t} onOpenCookGpt={openCookGpt} />}
          {activePage === 'cookgpt' && <CookGPTPage activeRecipe={cookRecipe} lang={lang} t={t} />}
          {activePage === 'cards' && <RecipeCardsPage favoritesOnly={false} t={t} onOpenCookGpt={openCookGpt} />}
          {activePage === 'favorites' && <RecipeCardsPage favoritesOnly={true} t={t} onOpenCookGpt={openCookGpt} />}
          {activePage === 'calculator' && <ServingCalculatorPage t={t} />}
        </main>
      </div>
    </div>
  );
}
