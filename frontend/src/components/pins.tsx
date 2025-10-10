import React, { useEffect, useState } from "react";

type Pin = {
  id: number;
  title: string;
  price: string;
  description: string;
  imageUrl: string;
  category: string;
  stock: number;
};

type CartItem = Pin & { quantity: number };

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";
const API_URL = `${API_BASE}/api/pins/`;

const MemberPins: React.FC = () => {
  const [pins, setPins] = useState<Pin[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState(String(currentPage));
  const [quantities, setQuantities] = useState<Record<number, string>>({});
  const [categorySearch, setCategorySearch] = useState("");
  const pinsPerPage = 40;

  const [search, setSearch] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);


  const fetchPins = async () => {
    try {
      const res = await fetch(API_URL, { credentials: "include" });
      if (!res.ok) throw new Error("Erreur lors du chargement des pins");
      const data = await res.json();
      setPins(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPins();
    const storedCart = localStorage.getItem("cart");
    if (storedCart) setCart(JSON.parse(storedCart));
  }, []);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/me", { credentials: "include" });
        setIsAuthenticated(res.ok);
      } catch (err) {
        console.error("Impossible de déterminer l'authentification", err);
        setIsAuthenticated(false);
      }
    };

    checkAuth();
  }, []);

  useEffect(() => {
    setPageInput(String(currentPage));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [currentPage]);

  const addToCart = (pin: Pin, quantity?: number) => {
    const fallback = quantities[pin.id];
    const qty = quantity ?? (fallback !== undefined ? Number(fallback) : 1);
    const normalizedQty = Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 1;
    const updatedCart = [...cart, { ...pin, quantity: normalizedQty }];
    setCart(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));
    alert(`${pin.title} ajouté au panier x${normalizedQty} !`);
  };

  // Normalisation catégorie
  const normalizeCategory = (cat: string | null | undefined) => {
    if (!cat) return "Autre";
    const trimmed = cat.trim();
    if (trimmed === "") return "Autre";
    if (trimmed.toLowerCase() === "autre") return "Autre";
    return trimmed;
  };

  const sortCategories = (a: string, b: string) => {
    const AUTRE = "Autre";
    if (a === AUTRE && b !== AUTRE) return 1;
    if (b === AUTRE && a !== AUTRE) return -1;
    return a.localeCompare(b);
  };

  // Toutes les catégories uniques pour le select
  const allCategories = Array.from(new Set(pins.map((p) => normalizeCategory(p.category)))).sort(
    sortCategories
  );

  // --- Filtrage par catégorie
  const categoryFiltered = categorySearch
    ? pins.filter((p) => normalizeCategory(p.category) === categorySearch)
    : pins;

  // --- Filtrage par texte (titre ou description)
  const textFiltered = search
    ? categoryFiltered.filter((p) =>
        (p.title + " " + p.description)
          .toLowerCase()
          .includes(search.toLowerCase())
      )
    : categoryFiltered;

  // --- Ensuite tri sur textFiltered
  const sortedPins = [...textFiltered].sort((a, b) => {
    const catComparison = sortCategories(
      normalizeCategory(a.category),
      normalizeCategory(b.category)
    );
    if (catComparison !== 0) return catComparison;
    return a.title.localeCompare(b.title);
  });

  // --- Pagination
  const totalPages = Math.max(1, Math.ceil(sortedPins.length / pinsPerPage));
  const start = (currentPage - 1) * pinsPerPage;
  const end = start + pinsPerPage;
  const paginatedPins = sortedPins.slice(start, end);

  // --- Groupement par catégorie
  const groupedPins = paginatedPins.reduce((acc, pin) => {
    const cat = normalizeCategory(pin.category);
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(pin);
    return acc;
  }, {} as Record<string, Pin[]>);

  const sortedCategories = Object.keys(groupedPins).sort(sortCategories);
  const parsedPageInput = Number(pageInput);
  const isPageInputValid =
    pageInput !== "" &&
    Number.isFinite(parsedPageInput) &&
    parsedPageInput >= 1 &&
    parsedPageInput <= totalPages &&
    parsedPageInput !== currentPage;

  return (
    <div className="flex flex-col items-center gap-5 px-4 py-5 sm:gap-8 sm:px-6">
      <h1 className="mb-2 text-2xl font-bold text-bleu sm:text-3xl">Liste des articles</h1>

      <input
        type="text"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setCurrentPage(1); // reset pagination quand on fait une recherche
        }}
        placeholder="Rechercher un article..."
        className="mb-3 w-full max-w-md rounded border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
      />

      {/* Select catégorie */}
      <select
        value={categorySearch}
        onChange={(e) => {
          setCategorySearch(e.target.value);
          setCurrentPage(1); // reset page à 1 quand on filtre
        }}
        className="mb-4 w-full max-w-md rounded border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
      >
        <option value="">Toutes les catégories</option>
        {allCategories.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      {/* Liste des pins */}
      <div className="flex w-full flex-col gap-6 sm:gap-8">
        {sortedCategories.map((cat) => (
          <div key={cat}>
            <h2 className="mb-4 text-xl font-semibold text-bleu sm:text-2xl">{cat}</h2>
            <div className="grid w-full grid-cols-1 gap-4 xs:grid-cols-2 sm:gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {groupedPins[cat].map((pin) => (
                <div key={pin.id} className="mx-auto flex max-w-[22rem] flex-col gap-3 rounded-lg border border-bleu/20 bg-white p-3 shadow-sm sm:mx-0 sm:max-w-none sm:p-4">
                  <img src={pin.imageUrl} alt={pin.title} className="h-32 w-full rounded-lg object-cover sm:h-44 lg:h-48" />
                  <h3 className="text-base font-semibold text-gray-900 sm:text-lg">{pin.title}</h3>
                  <p className="text-sm leading-relaxed text-gray-700 sm:text-base">
                    {pin.description.split("\n").map((line, index) => (
                      <React.Fragment key={index}>
                        {line}
                        <br />
                      </React.Fragment>
                    ))}
                  </p>
                  <p className="text-base font-semibold text-bleu sm:text-lg">{pin.price} €</p>

                  <div className="flex flex-col gap-2 border-t border-gray-200 pt-3 text-sm text-gray-700 sm:text-base">
                    <p className="font-semibold text-gray-900">Stock disponible : {pin.stock}</p>
                    {isAuthenticated ? (
                      <>
                        <label className="text-sm font-medium text-gray-700" htmlFor={`qty-${pin.id}`}>
                          Quantité
                        </label>
                        <input
                          id={`qty-${pin.id}`}
                          type="number"
                          min={1}
                          value={quantities[pin.id] ?? ""}
                          onChange={(e) =>
                            setQuantities((prev) => ({
                              ...prev,
                              [pin.id]: e.target.value,
                            }))
                          }
                          className="w-full rounded border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
                          placeholder="0"
                        />
                        <button
                          onClick={() => {
                            const qty = Number(quantities[pin.id]);
                            if (qty >= 1) addToCart(pin, qty);
                          }}
                          className="w-full rounded bg-green-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-green-600"
                          disabled={
                            quantities[pin.id] === "" ||
                            Number(quantities[pin.id]) < 1
                          }
                        >
                          Ajouter au panier
                        </button>
                      </>
                    ) : isAuthenticated === false ? (
                      <p className="text-sm italic text-gray-500 sm:text-base">
                        Connecte-toi pour ajouter cet article au panier.
                      </p>
                    ) : (
                      <p className="text-sm text-gray-500 sm:text-base">Vérification en cours…</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm sm:text-base">
        <button
          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          disabled={currentPage === 1}
          aria-label="Page précédente"
          title="Page précédente"
          className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-lg font-semibold transition-colors duration-150 ${
            currentPage === 1
              ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400"
              : "border-bleu text-bleu hover:bg-bleu hover:text-white"
          }`}
        >
          {"\u2190"}
        </button>

        <span className="rounded-full border-2 border-bleu/40 bg-bleu/5 px-4 py-2 font-semibold text-bleu">
          {currentPage} / {totalPages}
        </span>

        <button
          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          disabled={currentPage === totalPages}
          aria-label="Page suivante"
          title="Page suivante"
          className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-lg font-semibold transition-colors duration-150 ${
            currentPage === totalPages
              ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400"
              : "border-bleu text-bleu hover:bg-bleu hover:text-white"
          }`}
        >
          {"\u2192"}
        </button>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm sm:text-base">
        <input
          type="number"
          min={1}
          max={totalPages}
          value={pageInput}
          onChange={(e) => setPageInput(e.target.value)}
          className="h-10 w-16 rounded-full border-2 border-gray-200 px-3 text-center font-semibold text-gray-700 focus:border-bleu focus:outline-none focus:ring-2 focus:ring-bleu/40 sm:w-20"
        />

        <button
          onClick={() => {
            if (isPageInputValid) setCurrentPage(parsedPageInput);
          }}
          disabled={!isPageInputValid}
          className={`rounded-full border-2 px-4 py-2 font-semibold transition-colors duration-150 ${
            !isPageInputValid
              ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400"
              : "border-bleu bg-bleu text-white hover:bg-bleu/90"
          }`}
        >
          Valider
        </button>

      </div>
    </div>
  );
};

export default MemberPins;
