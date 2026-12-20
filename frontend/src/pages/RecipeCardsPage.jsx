import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Edit3, Heart, ChefHat, Check, X } from 'lucide-react';
import { fetchRecipes, updateRecipe } from '../services/api';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80';

export default function RecipeCardsPage({ favoritesOnly = false, t, onOpenCookGpt }) {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchRecipes(favoritesOnly);
      setRecipes(data.recipes || []);
      setIndex(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [favoritesOnly]);

  const startEdit = (r) => {
    setEditingId(r.recipeId);
    setEditName(r.name || '');
    setEditSubtitle(r.subtitle || '');
  };

  const saveEdit = async (recipeId) => {
    const updated = await updateRecipe(recipeId, { name: editName, subtitle: editSubtitle });
    setRecipes((prev) => prev.map((r) => (r.recipeId === recipeId ? { ...r, ...updated } : r)));
    setEditingId(null);
  };

  const toggleFavorite = async (r) => {
    const nextFav = !r.isFavorite;
    await updateRecipe(r.recipeId, { isFavorite: nextFav });
    if (favoritesOnly && !nextFav) {
      setRecipes((prev) => prev.filter((item) => item.recipeId !== r.recipeId));
      setIndex((i) => Math.max(0, i - 1));
    } else {
      setRecipes((prev) => prev.map((item) => (item.recipeId === r.recipeId ? { ...item, isFavorite: nextFav } : item)));
    }
  };

  return (
    <div>
      <header className="hero-header">
        <h1>{favoritesOnly ? t.cards.favTitle : t.cards.title}</h1>
        <p>{favoritesOnly ? t.cards.favSubtitle : t.cards.subtitle}</p>
      </header>

      {loading ? (
        <div className="panel-card">Loading...</div>
      ) : recipes.length === 0 ? (
        <div className="panel-card" style={{ textAlign: 'center', padding: 48 }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem' }}>
            {favoritesOnly ? t.cards.emptyFav : t.cards.empty}
          </p>
        </div>
      ) : (
        <div className="carousel-shell">
          <button
            type="button"
            className="arrow-nav-btn"
            aria-label="Previous card"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
          >
            <ChevronLeft size={22} />
          </button>

          <div className="carousel-track-wrap">
            <div
              className="carousel-track"
              style={{ transform: `translateX(-${index * 364}px)` }}
            >
              {recipes.map((r) => {
                const isEditing = editingId === r.recipeId;
                return (
                  <article key={r.recipeId} className="recipe-card-slide">
                    <img
                      src={r.imageUrl || FALLBACK_IMG}
                      alt={r.name}
                      style={{ width: '100%', height: 200, objectFit: 'cover' }}
                    />
                    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {isEditing ? (
                        <>
                          <input
                            className="text-area-input"
                            style={{ minHeight: 'auto', padding: '8px 12px' }}
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                          />
                          <input
                            className="text-area-input"
                            style={{ minHeight: 'auto', padding: '8px 12px', fontSize: '0.86rem' }}
                            value={editSubtitle}
                            onChange={(e) => setEditSubtitle(e.target.value)}
                          />
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button type="button" className="btn-olive" onClick={() => saveEdit(r.recipeId)}>
                              <Check size={15} /> {t.cards.saveEdit}
                            </button>
                            <button type="button" className="btn-outline" onClick={() => setEditingId(null)}>
                              <X size={15} /> {t.cards.cancel}
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <h3 style={{ fontSize: '1.25rem' }}>{r.name}</h3>
                          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', minHeight: 42 }}>
                            {r.subtitle || '—'}
                          </p>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            <button type="button" className="btn-outline" onClick={() => startEdit(r)}>
                              <Edit3 size={14} /> {t.cards.rename}
                            </button>
                            <button type="button" className="btn-outline" onClick={() => toggleFavorite(r)}>
                              <Heart
                                size={14}
                                fill={r.isFavorite ? 'var(--terracotta)' : 'none'}
                                color="var(--terracotta)"
                              />
                              <span>{r.isFavorite ? t.cards.removeFav : t.cards.addFav}</span>
                            </button>
                            <button type="button" className="btn-olive" onClick={() => onOpenCookGpt(r)}>
                              <ChefHat size={14} /> {t.cards.cookNow}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            className="arrow-nav-btn"
            aria-label="Next card"
            onClick={() => setIndex((i) => Math.min(recipes.length - 1, i + 1))}
            disabled={index >= recipes.length - 1}
          >
            <ChevronRight size={22} />
          </button>
        </div>
      )}
    </div>
  );
}
