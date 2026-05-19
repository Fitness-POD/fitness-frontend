import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createApiClient } from "../api/client.js";
import { orderApi } from "../api/order.js";
import PageShell, { useToast } from "../commandCenter/PageShell.jsx";
import { Section, Icon, Empty, Pill } from "../commandCenter/components/Primitives.jsx";

export const OrderPage = ({ token, onBack, onLogout, embedded = false }) => {
  const { toast, notify } = useToast();
  const client = useMemo(() => createApiClient(() => token), [token]);
  const order = useMemo(() => orderApi(client), [client]);

  const [searchQuery, setSearchQuery] = useState("");
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const inFlight = useRef(false);

  const search = useCallback(async (q = searchQuery, silent = false) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const data = await order.searchRestaurants({ query: q });
      setRestaurants(data.restaurants || []);
      setSelectedRestaurant(null);
      setMenuItems([]);
      if (!silent && (data.restaurants || []).length === 0) notify("No restaurants found", "warn");
    } catch (e) {
      if (e.response?.status !== 429) {
        notify(e.response?.data?.msg || "Search failed");
      }
    } finally {
      setLoading(false);
      inFlight.current = false;
    }
  }, [order, notify, searchQuery]);

  useEffect(() => { search("", true); /* initial */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadMenu = async (restaurant) => {
    setLoading(true);
    try {
      const data = await order.menu(restaurant.id);
      setSelectedRestaurant(restaurant);
      setMenuItems(data.items || []);
    } catch (e) {
      notify(e.response?.data?.msg || "Menu load failed");
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === item.itemId);
      if (existing) return prev.map((c) => c.itemId === item.itemId ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { ...item, restaurantId: selectedRestaurant.id, restaurantName: selectedRestaurant.name, quantity: 1 }];
    });
  };

  const removeFromCart = (itemId) => {
    setCart((prev) => prev.map((c) => c.itemId === itemId ? { ...c, quantity: c.quantity - 1 } : c).filter((c) => c.quantity > 0));
  };

  const placeOrder = async () => {
    if (!cart.length) return;
    setLoading(true);
    try {
      const items = cart.map((c) => ({ itemId: c.itemId, restaurantId: c.restaurantId, quantity: c.quantity, itemName: c.name }));
      const data = await order.place({ items, deliveryAddress });
      notify(`Order placed! ID: ${data.order?._id || "unknown"}`, "success");
      setCart([]); setDeliveryAddress("");
    } catch (e) {
      notify(e.response?.data?.msg || "Order failed");
    } finally {
      setLoading(false);
    }
  };

  const cartTotal = cart.reduce((s, c) => s + c.price * c.quantity, 0);
  const cartCalories = cart.reduce((s, c) => s + c.calories * c.quantity, 0);

  return (
    <PageShell
      title="Order Healthy Food"
      subtitle="Restaurants · menus · checkout"
      emoji="🍱"
      brandGradient="linear-gradient(135deg, #4facfe, #00f2fe, #06b6d4)"
      onBack={embedded ? undefined : onBack}
      onLogout={embedded ? undefined : onLogout}
      embedded={embedded}
      toast={toast}
    >
      <Section title="Search restaurants" subtitle="By name, cuisine, or area">
        <form
          className="cc-search-bar"
          onSubmit={(e) => { e.preventDefault(); search(); }}
        >
          <Icon name="target" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search restaurants or cuisine…"
          />
          <button type="submit" className="cc-cta cc-cta-primary" disabled={loading}>
            {loading ? "…" : "Search"}
          </button>
        </form>
      </Section>

      {!selectedRestaurant && (
        <Section
          title="Restaurants near you"
          subtitle={`${restaurants.length} result${restaurants.length === 1 ? "" : "s"}`}
        >
          {restaurants.length === 0 ? (
            <Empty icon="🔎" title="No restaurants" hint="Try a different query." />
          ) : (
            <div className="cc-restaurant-grid">
              {restaurants.map((r) => (
                <button key={r.id} className="cc-restaurant-card" onClick={() => loadMenu(r)}>
                  <div className="cc-rest-top">
                    <h3>{r.name}</h3>
                    <Pill tone="gold">★ {r.rating}</Pill>
                  </div>
                  <div className="cc-rest-tags">
                    <span className="cc-tag">{r.cuisine}</span>
                    {r.area && <span className="cc-tag">{r.area}</span>}
                  </div>
                  <div className="cc-rest-meta">
                    <span>⏱ {r.deliveryTime} min</span>
                    {r.priceRange && <span>{"₹".repeat(r.priceRange)}</span>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </Section>
      )}

      {selectedRestaurant && (
        <Section
          title={`${selectedRestaurant.name} · Menu`}
          subtitle={selectedRestaurant.cuisine}
          action={
            <button className="cc-cta cc-cta-ghost" onClick={() => { setSelectedRestaurant(null); setMenuItems([]); }}>
              ← Back to results
            </button>
          }
        >
          {menuItems.length === 0 ? (
            <div className="cc-loading">Loading menu…</div>
          ) : (
            <div className="cc-menu-grid">
              {menuItems.map((item) => {
                const inCart = cart.find((c) => c.itemId === item.itemId);
                return (
                  <article key={item.itemId} className="cc-menu-card">
                    <div className="cc-menu-card-body">
                      <h4>{item.name}</h4>
                      <p className="cc-menu-macros">
                        {item.calories} kcal · P{item.protein} · C{item.carbs} · F{item.fat}
                      </p>
                      <div className="cc-menu-price">₹{item.price}</div>
                    </div>
                    <div className="cc-menu-card-action">
                      {inCart ? (
                        <div className="cc-qty">
                          <button onClick={() => removeFromCart(item.itemId)} aria-label="Decrease">−</button>
                          <span>{inCart.quantity}</span>
                          <button onClick={() => addToCart(item)} aria-label="Increase">+</button>
                        </div>
                      ) : (
                        <button className="cc-cta cc-cta-primary" onClick={() => addToCart(item)}>
                          <Icon name="plus" /> Add
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </Section>
      )}

      {cart.length > 0 && (
        <div className="cc-cart-dock">
          <div className="cc-cart-dock-inner">
            <div className="cc-cart-summary">
              <div className="cc-cart-summary-top">
                <strong>{cart.length} item{cart.length === 1 ? "" : "s"}</strong>
                <span>{cartCalories} kcal</span>
              </div>
              <div className="cc-cart-total">₹{cartTotal}</div>
            </div>
            <div className="cc-cart-items">
              {cart.map((c) => (
                <div key={c.itemId} className="cc-cart-row">
                  <span>{c.name}</span>
                  <div className="cc-qty cc-qty-sm">
                    <button onClick={() => removeFromCart(c.itemId)}>−</button>
                    <span>{c.quantity}</span>
                    <button onClick={() => addToCart(c)}>+</button>
                  </div>
                  <span className="cc-cart-row-price">₹{c.price * c.quantity}</span>
                </div>
              ))}
            </div>
            <input
              className="cc-cart-address"
              placeholder="Delivery address…"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
            />
            <button
              className="cc-cta cc-cta-primary cc-cart-checkout"
              onClick={placeOrder}
              disabled={loading || !deliveryAddress.trim()}
            >
              {loading ? "Placing…" : `Place Order · ₹${cartTotal}`}
            </button>
          </div>
        </div>
      )}
    </PageShell>
  );
};

export default OrderPage;
