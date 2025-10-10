import React, { useEffect, useState } from "react";

interface PenneRequest {
  id: number;
  couleur: string;
  liseré: string;
  broderie: string;
  tourDeTete: string;
  status: "en attente" | "traitée";
}

interface OrderItem {
  title: string;
  price: number;
  quantity: number;
}

interface UserOrder {
  id: string;
  status: string;
  created_at: string;
  items: OrderItem[];
  total_price?: number;
}

interface CustomPinRequest {
  id: number;
  title: string;
  quantity: number;
  notes: string;
  logoUrl: string;
  status: "en attente" | "validée" | "refusée";
  created_at: string;
}

const MyOrders: React.FC = () => {
  const [pennes, setPennes] = useState<PenneRequest[]>([]);
  const [orders, setOrders] = useState<UserOrder[]>([]);
  const [customPins, setCustomPins] = useState<CustomPinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = async () => {
    try {
      const resOrders = await fetch("/api/orders", { credentials: "include" });
      const dataOrders: UserOrder[] = resOrders.ok ? await resOrders.json() : [];
      setOrders(dataOrders);

      const resPennes = await fetch("/api/penne-requests/", { credentials: "include" });
      const dataPennes: PenneRequest[] = resPennes.ok ? await resPennes.json() : [];
      setPennes(dataPennes);

      const resCustomPins = await fetch("/api/pins/requests/", { credentials: "include" });
      const dataCustomPins: CustomPinRequest[] = resCustomPins.ok ? await resCustomPins.json() : [];
      setCustomPins(dataCustomPins);

    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Erreur réseau");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  if (loading)
    return <p className="text-center text-sm text-gray-600 sm:text-base">Chargement des commandes...</p>;
  if (error)
    return <p className="text-center text-sm text-red-500 sm:text-base">{error}</p>;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-5 sm:px-6">

      {/* Commandes de penne */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-bleu sm:text-xl">Mes demandes de penne</h2>
        {pennes.length === 0 ? (
          <p className="text-sm text-gray-600 sm:text-base">Aucune demande de penne.</p>
        ) : (
          <ul className="space-y-4">
            {pennes.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-2 rounded-lg border border-bleu/30 bg-white px-4 py-4 text-sm text-gray-700 shadow-sm sm:px-5 sm:text-base"
              >
                <p><strong className="text-bleu">Couleur :</strong> {p.couleur}</p>
                <p><strong className="text-bleu">Liseré :</strong> {p.liseré}</p>
                <p><strong className="text-bleu">Broderie :</strong> {p.broderie}</p>
                <p><strong className="text-bleu">Tour de tête :</strong> {p.tourDeTete}</p>
                <p><strong className="text-bleu">Statut :</strong> {p.status}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Commandes de pins classiques */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-bleu sm:text-xl">Mes commandes d'articles</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-gray-600 sm:text-base">Aucune commande d'articles.</p>
        ) : (
          <ul className="space-y-4">
            {orders.map((order) => {
              const totalAmount = order.total_price ?? order.items.reduce(
                (sum, item) => sum + item.price * item.quantity,
                0,
              );

              return (
              <li
                key={order.id}
                className="flex flex-col gap-2 rounded-lg border border-bleu/30 bg-white px-4 py-4 text-sm text-gray-700 shadow-sm sm:px-5 sm:text-base"
              >
                <p><strong className="text-bleu">Statut :</strong> {order.status}</p>
                <p>
                  <strong className="text-bleu">Date :</strong> {" "}
                  {new Date(order.created_at).toLocaleString()}
                </p>
                <p>
                  <strong className="text-bleu">Montant total :</strong> {totalAmount.toFixed(2)} €
                </p>
                <p><strong className="text-bleu">Articles :</strong></p>
                <ul className="ml-4 list-disc space-y-1 text-sm text-gray-600 sm:text-base">
                  {order.items.map((item, idx) => (
                    <li key={idx}>
                      {item.title} — {item.quantity} × {item.price} €
                    </li>
                  ))}
                </ul>
              </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Commandes de pins personnalisés */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-bleu sm:text-xl">Mes commandes de pins personnalisés</h2>
        {customPins.length === 0 ? (
          <p className="text-sm text-gray-600 sm:text-base">Aucune commande personnalisée.</p>
        ) : (
          <ul className="space-y-4">
            {customPins.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-2 rounded-lg border border-bleu/30 bg-white px-4 py-4 text-sm text-gray-700 shadow-sm sm:px-5 sm:text-base"
              >
                <p><strong className="text-bleu">Titre :</strong> {p.title}</p>
                <p><strong className="text-bleu">Quantité :</strong> {p.quantity}</p>
                <p><strong className="text-bleu">Notes :</strong> {p.notes || "—"}</p>
                <p><strong className="text-bleu">Statut :</strong> {p.status}</p>
                <p>
                  <strong className="text-bleu">Date :</strong> {" "}
                  {new Date(p.created_at).toLocaleString()}
                </p>
                <img
                  src={p.logoUrl}
                  alt={p.title}
                  className="mt-3 h-28 w-28 rounded border object-contain sm:h-32 sm:w-32"
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
};

export default MyOrders;
