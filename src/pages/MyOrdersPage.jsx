import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createApiClient } from "../api/client.js";
import { orderApi } from "../api/order.js";
import PageShell, { useToast } from "../commandCenter/PageShell.jsx";
import { Section, StatCard, Empty, Icon, Pill, Modal } from "../commandCenter/components/Primitives.jsx";

const STATUS_STEPS = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered"];

const STATUS_TONES = {
  pending: "warn",
  confirmed: "warn",
  preparing: "warn",
  out_for_delivery: "warn",
  delivered: "success",
  cancelled: "danger",
};

export const MyOrdersPage = ({ token, onBack, onLogout, embedded = false }) => {
  const { toast, notify } = useToast();
  const client = useMemo(() => createApiClient(() => token), [token]);
  const order = useMemo(() => orderApi(client), [client]);

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tracking, setTracking] = useState(null);
  const [trackOpen, setTrackOpen] = useState(false);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const data = await order.myOrders();
      setOrders(data.orders || []);
    } catch (e) {
      if (e.response?.status !== 429) {
        notify(e.response?.data?.msg || "Failed to load orders");
      }
    } finally {
      setLoading(false);
      inFlight.current = false;
    }
  }, [order, notify]);

  useEffect(() => { refresh(); }, [refresh]);

  const trackOrder = async (orderId) => {
    try {
      const data = await order.track(orderId);
      setTracking(data.order || null);
      setTrackOpen(true);
    } catch (e) {
      notify(e.response?.data?.msg || "Tracking failed");
    }
  };

  const refreshTracking = async () => {
    if (!tracking?._id) return;
    try {
      const data = await order.track(tracking._id);
      setTracking(data.order || null);
    } catch (e) {
      notify(e.response?.data?.msg || "Tracking failed");
    }
  };

  const totalSpend = orders.reduce((s, o) => s + (o.totalPrice || 0), 0);
  const totalCalories = orders.reduce((s, o) => s + (o.totalCalories || 0), 0);
  const active = orders.filter((o) => o.status !== "delivered" && o.status !== "cancelled");

  return (
    <PageShell
      title="My Orders"
      subtitle="Track deliveries and review history"
      emoji="📦"
      brandGradient="linear-gradient(135deg, #22c55e, #84cc16, #facc15)"
      onBack={embedded ? undefined : onBack}
      onLogout={embedded ? undefined : onLogout}
      embedded={embedded}
      toast={toast}
    >
      <div className="cc-action-bar">
        <button className="cc-cta cc-cta-ghost" onClick={refresh}>Refresh</button>
        <div className="cc-action-spacer" />
        <Pill tone="gold">{active.length} active</Pill>
        <Pill tone="neutral">{orders.length} total</Pill>
      </div>

      <div className="cc-grid-4">
        <StatCard
          icon={<Icon name="check-circle" />}
          label="Total orders"
          value={orders.length}
          accent="linear-gradient(135deg, #22c55e, #84cc16)"
        />
        <StatCard
          icon={<Icon name="zap" />}
          label="Active now"
          value={active.length}
          accent="linear-gradient(135deg, #f97316, #ef4444)"
        />
        <StatCard
          icon={<Icon name="target" />}
          label="Lifetime spend"
          value={`₹${totalSpend}`}
          accent="linear-gradient(135deg, #ec4899, #a855f7)"
        />
        <StatCard
          icon={<Icon name="sparkles" />}
          label="Total kcal ordered"
          value={totalCalories.toLocaleString()}
          accent="linear-gradient(135deg, #06b6d4, #6366f1)"
        />
      </div>

      <Section title="Order history" subtitle="Tap an active order to track it">
        {loading && !orders.length ? (
          <div className="cc-loading">Loading orders…</div>
        ) : !orders.length ? (
          <Empty icon="🥡" title="No orders yet" hint="Place an order from the Order Food page." />
        ) : (
          <div className="cc-orders-grid">
            {orders.map((o) => (
              <article key={o._id} className="cc-order-card">
                <header>
                  <Pill tone={STATUS_TONES[o.status] || "neutral"}>{(o.status || "").replace(/_/g, " ")}</Pill>
                  <span className="cc-order-date">{new Date(o.createdAt).toLocaleDateString()}</span>
                </header>
                {o.restaurantName && <div className="cc-order-rest">{o.restaurantName}</div>}
                <div className="cc-order-items">
                  {(o.items || []).slice(0, 5).map((item, i) => (
                    <span key={i} className="cc-tag">{item.itemName} ×{item.quantity}</span>
                  ))}
                  {o.items?.length > 5 && <span className="cc-tag">+{o.items.length - 5} more</span>}
                </div>
                <footer>
                  <div className="cc-order-totals">
                    <strong>₹{o.totalPrice}</strong>
                    <span>{o.totalCalories} kcal</span>
                  </div>
                  {o.status !== "delivered" && o.status !== "cancelled" && (
                    <button className="cc-cta cc-cta-primary" onClick={() => trackOrder(o._id)}>
                      Track
                    </button>
                  )}
                </footer>
              </article>
            ))}
          </div>
        )}
      </Section>

      <Modal
        open={trackOpen}
        onClose={() => setTrackOpen(false)}
        title="Order tracking"
        footer={
          <>
            {tracking && tracking.status !== "delivered" && tracking.status !== "cancelled" && (
              <button className="cc-cta cc-cta-ghost" onClick={refreshTracking}>Refresh status</button>
            )}
            <button className="cc-cta cc-cta-primary" onClick={() => setTrackOpen(false)}>Close</button>
          </>
        }
      >
        {tracking ? <OrderTracker order={tracking} /> : <p>No tracking data.</p>}
      </Modal>
    </PageShell>
  );
};

const OrderTracker = ({ order }) => {
  const idx = STATUS_STEPS.indexOf(order.status);
  return (
    <div className="cc-tracker">
      <div className="cc-tracker-head">
        <div>
          <Pill tone={STATUS_TONES[order.status] || "neutral"}>{(order.status || "").replace(/_/g, " ")}</Pill>
          <div className="cc-tracker-id">#{String(order._id).slice(-8)}</div>
        </div>
        {order.estimatedDeliveryMin != null && (
          <div className="cc-tracker-eta">
            <div className="cc-tracker-eta-value">{order.estimatedDeliveryMin}<span>min</span></div>
            <div className="cc-tracker-eta-label">ETA</div>
          </div>
        )}
      </div>
      <ol className="cc-tracker-steps">
        {STATUS_STEPS.map((step, i) => (
          <li key={step} className={`cc-tracker-step${i <= idx ? " done" : ""}${i === idx ? " current" : ""}`}>
            <span className="cc-tracker-dot" />
            <span className="cc-tracker-step-label">{step.replace(/_/g, " ")}</span>
          </li>
        ))}
      </ol>
      {Array.isArray(order.items) && (
        <div className="cc-tracker-items">
          <h4>Items</h4>
          <ul>
            {order.items.map((it, i) => (
              <li key={i}>{it.itemName} <span>×{it.quantity}</span></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default MyOrdersPage;
