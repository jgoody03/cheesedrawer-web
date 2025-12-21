// src/pages/Recipes.jsx
import { useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  doc,
  setDoc,
  updateDoc,
  arrayUnion,
  serverTimestamp,
} from "firebase/firestore";
import { db, auth } from "../firebase";

// Icons
import { FiSearch, FiHeart, FiEye, FiList, FiX, FiStar } from "react-icons/fi";

const SPOONACULAR_API_KEY = import.meta.env.VITE_SPOONACULAR_API_KEY;

function stripHtml(html = "") {
  return String(html).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export default function Recipes() {
  const outletContext = useOutletContext() || {};
  const outletUser = outletContext.user;
  const user = outletUser || auth.currentUser || null;

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [listMessage, setListMessage] = useState("");

  const apiKeyMissing = !SPOONACULAR_API_KEY;

  const helperLine = useMemo(() => {
    if (apiKeyMissing) return "Add your Spoonacular API key to unlock search.";
    if (!user) return "Tip: Sign in to save favorites and send ingredients to Groceries.";
    return "Search a dish, open details, then save or send ingredients to Groceries.";
  }, [apiKeyMissing, user]);

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim() || apiKeyMissing) return;

    setLoading(true);
    setError("");
    setResults([]);
    setSelectedRecipe(null);
    setSaveMessage("");
    setListMessage("");
    setDetailsError("");

    try {
      const params = new URLSearchParams({
        apiKey: SPOONACULAR_API_KEY,
        query: query.trim(),
        number: "12",
      });

      const res = await fetch(
        `https://api.spoonacular.com/recipes/complexSearch?${params.toString()}`
      );

      if (!res.ok) throw new Error("Error from Spoonacular. Check your API key/plan.");

      const data = await res.json();
      const found = data.results || [];
      setResults(found);

      if (found.length === 0) setError("No recipes found. Try another search.");
    } catch (err) {
      console.error(err);
      setError(err?.message || "Something went wrong while searching.");
    } finally {
      setLoading(false);
    }
  }

  async function handleViewDetails(recipeId) {
    if (apiKeyMissing) return;

    // Clear previous messages
    setDetailsError("");
    setSaveMessage("");
    setListMessage("");

    // Close any existing drawer immediately (keeps UI predictable)
    setSelectedRecipe(null);
    setDetailsLoading(true);

    try {
      const params = new URLSearchParams({
        apiKey: SPOONACULAR_API_KEY,
        includeNutrition: "false",
      });

      const res = await fetch(
        `https://api.spoonacular.com/recipes/${recipeId}/information?${params.toString()}`
      );

      if (!res.ok) throw new Error("Unable to load recipe details.");

      const data = await res.json();
      setSelectedRecipe(data);
    } catch (err) {
      console.error(err);
      setDetailsError(err?.message || "Error loading details.");
    } finally {
      setDetailsLoading(false);
    }
  }

  async function handleSaveFavorite(fromListRecipe) {
    if (!user || (!selectedRecipe && !fromListRecipe)) return;
    const recipe = selectedRecipe || fromListRecipe;

    try {
      setSaveMessage("");

      const ref = doc(db, "users", user.uid, "favoriteRecipes", String(recipe.id));

      await setDoc(
        ref,
        {
          id: recipe.id,
          title: recipe.title,
          image: recipe.image || null,
          sourceUrl: recipe.sourceUrl || null,
          summary: recipe.summary || null,
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );

      setSaveMessage("Saved to favorites ✨");
    } catch (err) {
      console.error(err);
      setSaveMessage("Error saving favorite.");
    }
  }

  async function handleAddIngredientsToList() {
    if (!user || !selectedRecipe) return;

    const ingredients =
      selectedRecipe.extendedIngredients?.map((ing) => {
        if (ing.original) return ing.original;
        const parts = [ing.amount, ing.unit, ing.name].filter(Boolean).join(" ");
        return parts || ing.name || "";
      }) || [];

    const cleaned = ingredients.map((s) => (s || "").trim()).filter((s) => s.length > 0);

    if (cleaned.length === 0) {
      setListMessage("No ingredients found to add.");
      return;
    }

    try {
      setListMessage("");

      const listRef = doc(db, "users", user.uid, "lists", "groceries");

      await setDoc(
        listRef,
        {
          name: "Groceries",
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      await updateDoc(listRef, {
        items: arrayUnion(...cleaned),
      });

      setListMessage("Ingredients added to Groceries ✅");
    } catch (err) {
      console.error(err);
      setListMessage("Error adding ingredients to list.");
    }
  }

  function handleCloseDetails() {
    setSelectedRecipe(null);
    setDetailsError("");
    setSaveMessage("");
    setListMessage("");
  }

  return (
    <div className="recipes-page">
      {/* Page header */}
      <div className="recipes-header">
        <div className="recipes-title-row">
          <span className="recipes-title-icon" aria-hidden="true">
            <FiStar />
          </span>
          <div>
            <h2 className="recipes-title">Recipes</h2>
            <p className="recipes-subtitle">{helperLine}</p>
          </div>
        </div>

        <div className="recipes-meta">
          {!user ? (
            <span className="recipes-chip recipes-chip-muted">Sign in to save</span>
          ) : (
            <span className="recipes-chip recipes-chip-good">Saving enabled</span>
          )}
        </div>
      </div>

      {apiKeyMissing && (
        <div className="error" style={{ marginBottom: "0.75rem" }}>
          Spoonacular API key missing. Add <code>VITE_SPOONACULAR_API_KEY</code> to your .env and
          restart the dev server.
        </div>
      )}

      {/* Search card */}
      <section className="recipes-search-card">
        <form className="recipes-search-form" onSubmit={handleSearch}>
          <div className="recipes-search-input-wrap">
            <FiSearch className="recipes-search-icon" />
            <input
              type="text"
              placeholder="Search recipes (e.g. chicken, pasta, tacos)…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={apiKeyMissing}
            />
            {query && !loading && (
              <button
                type="button"
                className="recipes-clear-btn"
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                <FiX />
              </button>
            )}
          </div>

          <button type="submit" disabled={loading || apiKeyMissing} className="recipes-search-btn">
            {loading ? "Searching…" : "Search"}
          </button>
        </form>

        {error && (
          <div className="error" style={{ marginTop: "0.6rem" }}>
            {error}
          </div>
        )}

        {!error && results.length > 0 && (
          <div className="recipes-results-note" aria-live="polite">
            Showing <strong>{results.length}</strong> results for{" "}
            <strong>&quot;{query.trim()}&quot;</strong>
          </div>
        )}
      </section>

      {/* Results */}
      <div className="recipes-results">
        {results.length === 0 && !loading && !error && (
          <div className="recipes-empty">
            <div className="recipes-empty-title">What are we cooking today?</div>
            <div className="recipes-empty-text">
              Search an ingredient or a dish. Then open details to save it or send ingredients to
              Groceries.
            </div>
          </div>
        )}

        {results.map((r) => {
          const isSelected = selectedRecipe && String(selectedRecipe.id) === String(r.id);
          const imageUrl = r.image || null;

          return (
            <div
              key={r.id}
              className={`recipe-card recipe-card-pop ${isSelected ? "is-open" : ""}`}
            >
              <div className="recipe-card-media">
                {imageUrl ? (
                  <img src={imageUrl} alt={r.title} className="recipe-card-image" />
                ) : (
                  <div className="recipe-card-image-placeholder" aria-hidden="true">
                    🍽️
                  </div>
                )}
              </div>

              <div className="recipe-card-body">
                <h3 className="recipe-card-title">{r.title}</h3>

                <div className="recipe-card-actions">
                  <button
                    type="button"
                    className="recipe-btn recipe-btn-primary"
                    onClick={() => (isSelected ? handleCloseDetails() : handleViewDetails(r.id))}
                  >
                    {isSelected ? (
                      <>
                        <FiX style={{ marginRight: 6 }} />
                        Hide
                      </>
                    ) : (
                      <>
                        <FiEye style={{ marginRight: 6 }} />
                        Details
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="recipe-btn recipe-btn-soft"
                    onClick={() => handleSaveFavorite(r)}
                    disabled={!user}
                    title={!user ? "Sign in to save favorites" : "Save favorite"}
                  >
                    <FiHeart style={{ marginRight: 6 }} />
                    Save
                  </button>
                </div>

                {/* Inline details drawer */}
                {isSelected && (
                  <div className="recipe-inline-detail">
                    {detailsLoading && (
                      <div style={{ margin: 0 }}>
                        <p style={{ margin: "0 0 6px 0", fontWeight: 600, color: "#1b102c" }}>
                          Loading details…
                        </p>
                        <p style={{ margin: 0, fontSize: "0.9rem", color: "#4b5563" }}>
                          Pulling ingredients + steps from Spoonacular.
                        </p>
                      </div>
                    )}

                    {detailsError && (
                      <div className="error" style={{ marginBottom: "0.5rem" }}>
                        {detailsError}
                      </div>
                    )}

                    {!detailsLoading && !detailsError && selectedRecipe && (
                      <>
                        {selectedRecipe.summary && (
                          <div className="recipe-summary">{stripHtml(selectedRecipe.summary)}</div>
                        )}

                        {selectedRecipe.extendedIngredients && (
                          <div className="recipe-detail-block">
                            <h4>Ingredients</h4>
                            <ul className="recipe-ingredients-list">
                              {selectedRecipe.extendedIngredients.map((ing) => (
                                <li key={ing.id || ing.original}>{ing.original}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {selectedRecipe.instructions && (
                          <div className="recipe-detail-block">
                            <h4>Instructions</h4>
                            <div className="recipe-instructions">
                              {stripHtml(selectedRecipe.instructions)}
                            </div>
                          </div>
                        )}

                        <div className="recipe-detail-actions">
                          <button
                            type="button"
                            className="recipe-btn recipe-btn-soft"
                            onClick={() => handleSaveFavorite()}
                            disabled={!user}
                            title={!user ? "Sign in to save favorites" : "Save favorite"}
                          >
                            <FiHeart style={{ marginRight: 6 }} />
                            Save to favorites
                          </button>

                          <button
                            type="button"
                            className="recipe-btn recipe-btn-primary"
                            onClick={handleAddIngredientsToList}
                            disabled={!user}
                            title={!user ? "Sign in to add to Groceries" : "Add ingredients to Groceries"}
                          >
                            <FiList style={{ marginRight: 6 }} />
                            Add to Groceries
                          </button>

                          <button
                            type="button"
                            className="recipe-btn recipe-btn-ghost"
                            onClick={handleCloseDetails}
                          >
                            <FiX style={{ marginRight: 6 }} />
                            Close
                          </button>
                        </div>

                        {(saveMessage || listMessage) && (
                          <div className="recipe-feedback" aria-live="polite">
                            {saveMessage && (
                              <div className="recipe-feedback-chip recipe-feedback-good">
                                {saveMessage}
                              </div>
                            )}
                            {listMessage && (
                              <div className="recipe-feedback-chip recipe-feedback-good">
                                {listMessage}
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
