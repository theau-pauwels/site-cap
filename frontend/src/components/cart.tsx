import React, { useEffect, useState } from "react";

type Pin = {
  id: number;
  title: string;
  price: string;
  description: string;
  imageUrl: string;
  quantity?: number;
};

const Cart: React.FC = () => {
  const [cart, setCart] = useState<Pin[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [quantityInputs, setQuantityInputs] = useState<Record<number, string>>({});


  useEffect(() => {
    const storedCart = localStorage.getItem("cart");
    if (storedCart) {
      const parsed = JSON.parse(storedCart);
      setCart(parsed);
      // Initialise les inputs avec la quantité actuelle
      const initialInputs: Record<number, string> = {};
      parsed.forEach((item: Pin) => {
        initialInputs[item.id] = item.quantity ? String(item.quantity) : "";
      });
      setQuantityInputs(initialInputs);
    }
  }, []);

  const applyQuantity = (id: number) => {
    const qty = Number(quantityInputs[id]);
    if (!qty || qty < 1) return;
    const updatedCart = cart.map((c) =>
      c.id === id ? { ...c, quantity: qty } : c
    );
    setCart(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));
  };

  const removeFromCart = (id: number) => {
    const updatedCart = cart.filter((item) => item.id !== id);
    setCart(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));
  };

  const total = cart.reduce((sum, item) => sum + parseFloat(item.price) * (item.quantity || 1), 0);

  const checkout = async () => {
    if (!cart.length) return;
    setLoading(true);
    setMessage("");

    const items = cart.map((item) => ({
      id: item.id,
      title: item.title,
      price: parseFloat(item.price),
      quantity: item.quantity || 1,
    }));

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ items }),
      });

      if (!res.ok) {
        const j = await res.json();
        setMessage(j.error || `Erreur ${res.status}`);
      } else {
        setMessage("Commande envoyée avec succès !");
        setCart([]);
        localStorage.removeItem("cart");
      }
    } catch (err) {
      setMessage("Erreur réseau lors de la commande.");
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0)
    return <p className="text-center text-sm text-gray-600 sm:text-base">Votre panier est vide.</p>;

  return (
    <div className="flex w-full max-w-5xl flex-col items-center gap-4 rounded-lg bg-white px-4 py-5 shadow sm:px-6">
      <h2 className="text-xl font-bold text-bleu sm:text-2xl">Votre Panier</h2>
      <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2">
        {cart.map((item) => (
          <div
            key={item.id}
            className="flex flex-col gap-3 rounded-lg border bg-slate-50 p-4 shadow-sm sm:p-5"
          >
            <img
              src={item.imageUrl}
              alt={item.title}
              className="h-40 w-full rounded-lg object-cover sm:h-48"
            />

            <h3 className="text-lg font-bold text-gray-900">{item.title}</h3>
            <p className="text-sm text-gray-700 sm:text-base">
              {item.description.split("\n").map((line, index) => (
                <React.Fragment key={index}>
                  {line}
                  <br />
                </React.Fragment>
              ))}
            </p>
            <p className="font-semibold text-bleu">{item.price} €</p>
            <p className="text-sm text-gray-600">Quantité actuelle : {item.quantity}</p>
            {/* Champ pour modifier la quantité */}
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-sm font-medium text-gray-700">Quantité :</label>
              <input
                type="number"
                min={1}
                value={quantityInputs[item.id] ?? ""}
                onChange={(e) =>
                  setQuantityInputs((inputs) => ({
                    ...inputs,
                    [item.id]: e.target.value,
                  }))
                }
                className="w-20 rounded border px-2 py-1"
                placeholder={String(item.quantity ?? 1)}
              />
              <button
                onClick={() => applyQuantity(item.id)}
                className="rounded bg-bleu px-3 py-1 text-sm text-white transition hover:bg-blue-600"
                disabled={
                  quantityInputs[item.id] === "" ||
                  Number(quantityInputs[item.id]) < 1 ||
                  Number(quantityInputs[item.id]) === item.quantity
                }
              >
                Appliquer
              </button>
            </div>
            <button
              onClick={() => {
                const updatedCart = cart.filter((c) => c.id !== item.id);
                setCart(updatedCart);
                localStorage.setItem("cart", JSON.stringify(updatedCart));
              }}
              className="mt-1 rounded bg-red-500 px-3 py-1 text-sm text-white transition hover:bg-red-600"
            >
              Retirer
            </button>
          </div>
        ))}
      </div>
      <p className="mt-2 text-lg font-bold text-gray-900 sm:text-xl">
        Total: {total.toFixed(2)} €
      </p>
      <button
        onClick={checkout}
        disabled={loading}
        className="mt-3 rounded bg-green-500 px-4 py-2 text-white transition hover:bg-green-600 disabled:opacity-50"
      >
        {loading ? "Envoi..." : "Passer la commande"}
      </button>
      {message && <p className="mt-2 text-sm text-red-600 sm:text-base">{message}</p>}
    </div>
  );
};

export default Cart;
