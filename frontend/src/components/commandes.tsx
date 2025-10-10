import React, { useEffect, useState } from "react";

interface OrderItem {
  pin_id: number;
  title: string;
  price: number;
  quantity: number;
  currentStock: number;
}

interface Order {
  id: string;
  user_id: string;
  user_nom: string;
  user_prenom: string;
  status: string;
  created_at: string;
  items: OrderItem[];
  total_price?: number;
}

const Orders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);

      const res = await fetch("/api/admin/orders", { credentials: "include" });
      if (!res.ok) throw new Error("Erreur fetch orders");

      const dataOrders: Order[] = await res.json();
      setOrders(
        dataOrders.map((order) => {
          const itemsWithStock = order.items.map((item) => ({
            ...item,
            currentStock: item.currentStock ?? 0,
          }));
          const computedTotal = itemsWithStock.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0,
          );
          return {
            ...order,
            items: itemsWithStock,
            total_price: order.total_price ?? Number(computedTotal.toFixed(2)),
          };
        }),
      );
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };



  useEffect(() => {
    fetchOrders();
  }, []);

  const updateStatus = async (orderId: string, newStatus: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order || order.status === newStatus) return;

    try {
      setUpdatingStatusId(orderId);

      // ✅ On update le statut côté API
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: newStatus }),
      });
      const payload = await res.json();
      if (!res.ok) {
        alert(payload.error || "Impossible de mettre à jour le statut");
        return;
      }

      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          const updatedItems = payload.items.map((item: OrderItem) => ({
            ...item,
            currentStock: item.currentStock ?? 0,
          }));
          const recomputedTotal = updatedItems.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0,
          );
          return {
            ...o,
            status: payload.status,
            items: updatedItems,
            total_price: payload.total_price ?? Number(recomputedTotal.toFixed(2)),
          };
        })
      );
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingStatusId(null);
    }
  };




  const deleteOrder = async (orderId: string) => {
    if (!confirm("Voulez-vous vraiment supprimer cette commande ?")) return;
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) await fetchOrders();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading)
    return <p className="text-center text-sm text-gray-600 sm:text-base">Chargement des commandes…</p>;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-5 sm:px-6">
      <h1 className="text-2xl font-bold text-bleu sm:text-3xl">Toutes les commandes</h1>
      {orders.length === 0 ? (
        <p className="text-center text-sm text-gray-600 sm:text-base">Aucune commande pour le moment.</p>
      ) : (
        <ul className="space-y-4">
          {orders.map(order => {
            const totalAmount = order.total_price ?? order.items.reduce(
              (sum, item) => sum + item.price * item.quantity,
              0,
            );

            return (
            <li key={order.id} className="space-y-2 rounded-lg border border-bleu/30 bg-white px-4 py-4 text-sm text-gray-700 shadow-sm sm:px-5 sm:text-base">
              <p><strong className="text-bleu">Commande ID :</strong> {order.id}</p>
              <p><strong className="text-bleu">Utilisateur :</strong> {order.user_nom} {order.user_prenom}</p>
              <p>
                <strong className="text-bleu">Statut :</strong>
                <select
                  value={order.status}
                  onChange={e => updateStatus(order.id, e.target.value)}
                  className="ml-2 rounded border px-2 py-1 text-sm sm:text-base"
                  disabled={updatingStatusId === order.id}
                >
                  <option value="en attente">En attente</option>
                  <option value="validée">Validée</option>
                  <option value="expédiée">Expédiée</option>
                  <option value="annulée">Annulée</option>
                </select>
              </p>
              <p><strong className="text-bleu">Date :</strong> {new Date(order.created_at).toLocaleString()}</p>
              <p><strong className="text-bleu">Montant total :</strong> {totalAmount.toFixed(2)} €</p>
              <p><strong className="text-bleu">Articles :</strong></p>
              <ul className="ml-4 list-disc space-y-1 text-sm text-gray-600 sm:text-base">
                {order.items.map((item, idx) => (
                  <li key={idx}>
                    {item.title} - {item.quantity} x {item.price} € (Stock actuel: {item.currentStock})
                  </li>
                ))}
              </ul>
              <button
                onClick={() => deleteOrder(order.id)}
                className="mt-2 rounded bg-red-500 px-3 py-1 text-sm text-white transition hover:bg-red-600"
              >
                Supprimer la commande
              </button>
            </li>
            );
          })}
        </ul>
      )}
    </main>
  );
};

export default Orders;
