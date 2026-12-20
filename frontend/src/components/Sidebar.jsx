import { ChefHat, BookOpen, Heart, Calculator, Flame } from 'lucide-react';

export default function Sidebar({ activePage, onNavigate, t, isOpen, onClose }) {
  const navItems = [
    { id: 'cookgpt', label: t.nav.cookgpt, icon: ChefHat },
    { id: 'cards', label: t.nav.recipeCards, icon: BookOpen },
    { id: 'favorites', label: t.nav.favorites, icon: Heart },
    { id: 'calculator', label: t.nav.calculator, icon: Calculator },
  ];

  const handleSelect = (id) => {
    onNavigate(id);
    onClose?.();
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div>
        <div
          className="brand-card"
          role="button"
          tabIndex={0}
          onClick={() => handleSelect('home')}
          onKeyDown={(e) => e.key === 'Enter' && handleSelect('home')}
        >
          <div className="brand-logo">
            <Flame size={24} />
          </div>
          <div>
            <div className="brand-title">AndaazSe</div>
            <div className="brand-sub">{t.brandTagline}</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Main Navigation">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-btn ${activePage === id ? 'active' : ''}`}
              onClick={() => handleSelect(id)}
            >
              <Icon size={20} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="sidebar-footer">{t.sidebarTip}</div>
    </aside>
  );
}
