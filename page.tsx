"use client";
import { useEffect, useState } from "react";
import { supabase, rupees } from "@/lib/supabase";

type Variant = {
  id: string; sku: string; size_mm: number; pressure_class: string | null;
  price_paise: number; stock: number; products: { name: string };
};
type Order = { id: string; status: string; total_paise: number; created_at: string };

export default function Home() {
  const [variants, setVariants] = useState<Variant[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState("");

  async function load() {
    // RLS decides what this user may see
    const v = await supabase.from("variants").select("*, products(name)").eq("active", true);
    const o = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    setVariants((v.data as Variant[]) ?? []);
    setOrders((o.data as Order[]) ?? []);
  }
  useEffect(() => { load(); }, []);

  async function placeOrder() {
    const items = Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([variant_id, qty]) => ({ variant_id, qty }));
    const { error } = await supabase.rpc("place_order", { items });
    setMsg(error ? error.message : "Order placed");
    if (!error) { setCart({}); load(); }
  }

  return (
    <main>
      <h1>PipeConnect</h1>
      <p><a href="/login">Login</a></p>

      <h2>Catalogue</h2>
      {variants.map((v) => (
        <div key={v.id} style={{ display: "flex", gap: 8, padding: "6px 0" }}>
          <span style={{ flex: 1 }}>
            {v.products.name} {v.size_mm}mm {v.pressure_class} · {rupees(v.price_paise)} · stock {v.stock}
          </span>
          <input type="number" min={0} style={{ width: 70 }} value={cart[v.id] ?? 0}
                 onChange={(e) => setCart({ ...cart, [v.id]: Number(e.target.value) })} />
        </div>
      ))}
      <button onClick={placeOrder}>Place order</button> <span>{msg}</span>

      <h2>Orders</h2>
      {orders.map((o) => (
        <div key={o.id}>
          {new Date(o.created_at).toLocaleDateString("en-IN")} · {o.status} · {rupees(o.total_paise)}
        </div>
      ))}
    </main>
  );
}
