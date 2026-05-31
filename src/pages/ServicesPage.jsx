import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createApiClient } from "../api/client.js";
import { servicesApi } from "../api/services.js";
import PageShell, { useToast } from "../commandCenter/PageShell.jsx";
import { Section, Empty, Icon, Pill, Modal, StatCard } from "../commandCenter/components/Primitives.jsx";
import PhysioSection from "./PhysioSection.jsx";
import YogaSection from "./YogaSection.jsx";
import { useFeatureFlags } from "../features/FeatureFlagsContext.jsx";
import { FeatureGate } from "../features/FeatureGate.jsx";
import { filterByFeature } from "../features/featureCatalog.js";
import {
  DEMO_BOOKING_MODELS,
  DEMO_TRAINER_CATEGORIES,
  PUNE_MARKETPLACE_STATS,
  filterDemoTrainers,
  getDemoTrainerById,
  getDemoTrainerReviews,
  isDemoTrainerId,
  mergeTrainersWithDemo,
} from "../data/demoTrainers.js";

const TABS = [
  { id: "hire", label: "Hire Trainer", icon: "dumbbell", feature: "services.trainers" },
  { id: "physio", label: "Hire Physiotherapist", icon: "heart", feature: "services.physio" },
  { id: "yoga", label: "Yoga & Meditation", icon: "brain", feature: "services.yoga" },
  { id: "bookings", label: "My Bookings", icon: "check-circle", feature: "services.bookings" },
];

const SORT_OPTS = [
  { id: "rating", label: "Top rated" },
  { id: "price_low", label: "Price: low → high" },
  { id: "price_high", label: "Price: high → low" },
  { id: "experience", label: "Most experienced" },
];

const MODE_OPTS = [
  { id: "", label: "Anywhere" },
  { id: "online", label: "Online" },
  { id: "in_person", label: "In person" },
];

const formatPrice = (n, currency = "INR") => {
  if (n == null || Number.isNaN(Number(n))) return "—";
  const symbol = currency === "INR" ? "₹" : currency === "USD" ? "$" : "";
  return `${symbol}${Number(n).toLocaleString("en-IN")}`;
};

const Stars = ({ value = 0, size = 14 }) => {
  const full = Math.round(value);
  return (
    <span className="svc-stars" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} fill={i <= full ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </span>
  );
};

export const ServicesPage = ({ token, onBack, onLogout, embedded = false }) => {
  const { toast, notify } = useToast();
  const { isEnabled } = useFeatureFlags();
  const visibleTabs = useMemo(
    () => filterByFeature(TABS, isEnabled, "hire"),
    [isEnabled]
  );
  const client = useMemo(() => createApiClient(() => token), [token]);
  const api = useMemo(() => servicesApi(client), [client]);

  const [activeTab, setActiveTab] = useState(visibleTabs[0]?.id || "hire");
  const [categories, setCategories] = useState([]);
  const [bookingModels, setBookingModels] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: "",
    bookingModel: "",
    mode: "",
    search: "",
    sort: "rating",
  });
  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [bookingTarget, setBookingTarget] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    bookingModel: "",
    goal: "",
    notes: "",
    deliveryMode: "online",
    preferredDate: "",
    preferredTime: "",
  });
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [myBookings, setMyBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const seededRef = useRef(false);
  const inFlight = useRef(false);

  useEffect(() => {
    if (!visibleTabs.some((t) => t.id === activeTab)) {
      setActiveTab(visibleTabs[0]?.id || "hire");
    }
  }, [visibleTabs, activeTab]);

  const loadMeta = useCallback(async () => {
    try {
      const data = await api.categories();
      setCategories(data.categories?.length ? data.categories : DEMO_TRAINER_CATEGORIES);
      setBookingModels(data.bookingModels?.length ? data.bookingModels : DEMO_BOOKING_MODELS);
    } catch {
      setCategories(DEMO_TRAINER_CATEGORIES);
      setBookingModels(DEMO_BOOKING_MODELS);
    }
  }, [api]);

  const loadTrainers = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const data = await api.listTrainers(params);
      let list = mergeTrainersWithDemo(data.trainers || []);

      if (!data.trainers?.length && !seededRef.current) {
        seededRef.current = true;
        try {
          await api.seed(false);
          const retry = await api.listTrainers(params);
          list = mergeTrainersWithDemo(retry.trainers || []);
        } catch {
          // demo trainers still render when the API is unavailable.
        }
      }
      setTrainers(filterDemoTrainers(list, filters));
    } catch {
      setTrainers(filterDemoTrainers(mergeTrainersWithDemo([]), filters));
    } finally {
      setLoading(false);
      inFlight.current = false;
    }
  }, [api, filters]);

  const loadMyBookings = useCallback(async () => {
    setBookingsLoading(true);
    try {
      const safe = (p) => p.then((r) => r).catch(() => null);
      const [trainerData, physioData] = await Promise.all([
        safe(api.myBookings()),
        safe(api.myPhysioBookings()),
      ]);

      const trainerList = (trainerData?.bookings || []).map((b) => ({
        ...b,
        kind: "trainer",
      }));
      const physioList = (physioData?.bookings || []).map((b) => ({
        ...b,
        kind: "physio",
      }));

      const combined = [...trainerList, ...physioList].sort((a, b) => {
        const aDate = new Date(a.createdAt || 0).getTime();
        const bDate = new Date(b.createdAt || 0).getTime();
        return bDate - aDate;
      });
      setMyBookings(combined);
    } catch (e) {
      if (e.response?.status !== 429) {
        notify(e.response?.data?.msg || "Failed to load bookings");
      }
    } finally {
      setBookingsLoading(false);
    }
  }, [api, notify]);

  useEffect(() => { loadMeta(); }, [loadMeta]);
  useEffect(() => {
    if (activeTab === "hire") loadTrainers();
    if (activeTab === "bookings") loadMyBookings();
  }, [activeTab, loadTrainers, loadMyBookings]);

  const openTrainer = async (trainer) => {
    if (isDemoTrainerId(trainer._id)) {
      setSelectedTrainer({
        trainer: getDemoTrainerById(trainer._id) || trainer,
        reviews: getDemoTrainerReviews(trainer._id),
        loading: false,
      });
      return;
    }

    setSelectedTrainer({ trainer, reviews: [], loading: true });
    try {
      const data = await api.getTrainer(trainer._id);
      setSelectedTrainer({
        trainer: data.trainer,
        reviews: data.reviews || [],
        loading: false,
      });
    } catch (e) {
      notify(e.response?.data?.msg || "Could not load trainer profile");
      setSelectedTrainer(null);
    }
  };

  const openBooking = (trainer, preferredModel) => {
    const defaultModel =
      preferredModel ||
      trainer.pricing?.[0]?.model ||
      bookingModels[0]?.id ||
      "";
    setBookingTarget(trainer);
    setBookingForm({
      bookingModel: defaultModel,
      goal: "",
      notes: "",
      deliveryMode: trainer.isOnline ? "online" : "in_person",
      preferredDate: "",
      preferredTime: "",
    });
  };

  const submitBooking = async (e) => {
    e?.preventDefault?.();
    if (!bookingTarget) return;
    if (!bookingForm.bookingModel) {
      notify("Choose a booking plan.", "warn");
      return;
    }
    setBookingSubmitting(true);
    try {
      if (isDemoTrainerId(bookingTarget._id)) {
        const planLabel =
          bookingModels.find((m) => m.id === bookingForm.bookingModel)?.label ||
          bookingForm.bookingModel.replace(/_/g, " ");
        notify(
          `Demo booking saved for ${bookingTarget.name} (${planLabel}). We'll confirm shortly!`,
          "success"
        );
        setBookingTarget(null);
        return;
      }

      const result = await api.book(bookingTarget._id, bookingForm);
      notify(
        `Booked ${result.trainerName} (${result.planLabel}). We'll be in touch!`,
        "success"
      );
      setBookingTarget(null);
      loadMyBookings();
    } catch (err) {
      notify(
        err.response?.data?.error ||
          err.response?.data?.msg ||
          "Booking failed. Please try again."
      );
    } finally {
      setBookingSubmitting(false);
    }
  };

  const cancelBooking = async (booking) => {
    try {
      if (booking.kind === "physio") {
        await api.cancelPhysioBooking(booking._id);
      } else {
        await api.cancelBooking(booking._id);
      }
      notify("Booking cancelled.", "success");
      loadMyBookings();
    } catch (err) {
      notify(err.response?.data?.msg || "Could not cancel booking");
    }
  };

  const updateFilter = (key, value) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const featured = useMemo(
    () => trainers.filter((t) => t.isFeatured).slice(0, 3),
    [trainers]
  );

  const topNav = (
    <>
      {visibleTabs.map((t) => (
        <button
          key={t.id}
          className={`cc-tab${activeTab === t.id ? " active" : ""}`}
          onClick={() => setActiveTab(t.id)}
        >
          <Icon name={t.icon} size={22} />
          <span>{t.label}</span>
        </button>
      ))}
    </>
  );

  return (
    <PageShell
      title="Services Marketplace"
      subtitle="Hire coaches that match your goals"
      emoji="🏋️"
      brandGradient="linear-gradient(135deg, #f97316, #ec4899, #a855f7)"
      onBack={embedded ? undefined : onBack}
      onLogout={embedded ? undefined : onLogout}
      embedded={embedded}
      topNav={topNav}
      toast={toast}
    >
      {activeTab === "hire" && (
        <FeatureGate feature="services.trainers">
        <>
          <div className="svc-hero">
            <div>
              <h2>Find your perfect coach in Pune</h2>
              <p>
                Vetted trainers across Koregaon Park, Baner, Hinjawadi & more — AI-matched to your
                FitVerse AI goals, recovery data, and diet plan.
              </p>
            </div>
            <div className="svc-hero-meta">
              <Pill tone="gold">
                <Icon name="sparkles" size={14} /> {trainers.length} active coaches
              </Pill>
              <Pill tone="success">
                <Icon name="shield" size={14} /> FitVerse AI Verified
              </Pill>
            </div>
          </div>

          <div className="svc-marketplace-stats">
            <div className="svc-marketplace-stat">
              <span className="svc-marketplace-value">{PUNE_MARKETPLACE_STATS.activeCoaches}+</span>
              <span className="svc-marketplace-label">Pune coaches</span>
            </div>
            <div className="svc-marketplace-stat">
              <span className="svc-marketplace-value">{PUNE_MARKETPLACE_STATS.avgRating}</span>
              <span className="svc-marketplace-label">Avg rating</span>
            </div>
            <div className="svc-marketplace-stat">
              <span className="svc-marketplace-value">{PUNE_MARKETPLACE_STATS.clientRetention}%</span>
              <span className="svc-marketplace-label">Client retention</span>
            </div>
            <div className="svc-marketplace-stat">
              <span className="svc-marketplace-value">{PUNE_MARKETPLACE_STATS.transformations.toLocaleString("en-IN")}+</span>
              <span className="svc-marketplace-label">Transformations</span>
            </div>
            <div className="svc-marketplace-stat highlight">
              <span className="svc-marketplace-value">{PUNE_MARKETPLACE_STATS.aiMatchAccuracy}%</span>
              <span className="svc-marketplace-label">AI coach match accuracy</span>
            </div>
          </div>

          <div className="svc-category-rail">
            <button
              type="button"
              className={`svc-category-chip${!filters.category ? " active" : ""}`}
              onClick={() => updateFilter("category", "")}
              style={{ "--svc-chip-color": "linear-gradient(135deg, #6366f1, #ec4899)" }}
            >
              <span className="svc-category-icon"><Icon name="sparkles" /></span>
              <div className="svc-category-meta">
                <span className="svc-category-label">All Coaches</span>
                <span className="svc-category-desc">Browse every category</span>
              </div>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`svc-category-chip${filters.category === cat.id ? " active" : ""}`}
                onClick={() => updateFilter("category", cat.id)}
                style={{ "--svc-chip-color": cat.color }}
              >
                <span className="svc-category-icon"><Icon name={cat.icon} /></span>
                <div className="svc-category-meta">
                  <span className="svc-category-label">{cat.label}</span>
                  <span className="svc-category-desc">{cat.description}</span>
                </div>
              </button>
            ))}
          </div>

          <div className="svc-filter-bar">
            <div className="svc-search">
              <Icon name="sparkles" size={16} />
              <input
                placeholder="Search trainers, specialties, cities…"
                value={filters.search}
                onChange={(e) => updateFilter("search", e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadTrainers()}
              />
              <button type="button" onClick={loadTrainers}>Search</button>
            </div>
            <select value={filters.bookingModel} onChange={(e) => updateFilter("bookingModel", e.target.value)}>
              <option value="">Any booking plan</option>
              {bookingModels.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
            <select value={filters.mode} onChange={(e) => updateFilter("mode", e.target.value)}>
              {MODE_OPTS.map((m) => (
                <option key={m.id || "any"} value={m.id}>{m.label}</option>
              ))}
            </select>
            <select value={filters.sort} onChange={(e) => updateFilter("sort", e.target.value)}>
              {SORT_OPTS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>

          {!!featured.length && !filters.category && !filters.search && (
            <Section title="Featured coaches" subtitle="Hand-picked top performers this month">
              <div className="svc-featured-grid">
                {featured.map((t) => (
                  <FeaturedCard key={t._id} trainer={t} onOpen={() => openTrainer(t)} onBook={() => openBooking(t)} />
                ))}
              </div>
            </Section>
          )}

          <Section
            title={filters.category
              ? `${categories.find((c) => c.id === filters.category)?.label || "Coaches"}`
              : "All coaches"}
            subtitle={loading ? "Loading…" : `${trainers.length} match${trainers.length === 1 ? "" : "es"}`}
          >
            {loading && !trainers.length ? (
              <div className="cc-loading">Loading coaches…</div>
            ) : !trainers.length ? (
              <Empty icon="🔍" title="No trainers match those filters" hint="Try clearing filters or another category." />
            ) : (
              <div className="svc-trainer-grid">
                {trainers.map((t) => (
                  <TrainerCard
                    key={t._id}
                    trainer={t}
                    onOpen={() => openTrainer(t)}
                    onBook={() => openBooking(t)}
                  />
                ))}
              </div>
            )}
          </Section>
        </>
        </FeatureGate>
      )}

      {activeTab === "physio" && (
        <FeatureGate feature="services.physio">
        <PhysioSection
          api={api}
          notify={notify}
          onBookingCreated={loadMyBookings}
        />
        </FeatureGate>
      )}

      {activeTab === "yoga" && (
        <FeatureGate feature="services.yoga">
        <YogaSection api={api} notify={notify} />
        </FeatureGate>
      )}

      {activeTab === "bookings" && (
        <FeatureGate feature="services.bookings">
        <BookingsPanel
          bookings={myBookings}
          loading={bookingsLoading}
          onRefresh={loadMyBookings}
          onCancel={cancelBooking}
          onBrowse={() => setActiveTab("hire")}
          onBrowsePhysio={() => setActiveTab("physio")}
        />
        </FeatureGate>
      )}

      <Modal
        open={!!selectedTrainer}
        onClose={() => setSelectedTrainer(null)}
        title={selectedTrainer?.trainer?.name || "Coach profile"}
        size="lg"
      >
        {selectedTrainer && (
          <TrainerProfile
            data={selectedTrainer}
            onBook={(model) => {
              setSelectedTrainer(null);
              openBooking(selectedTrainer.trainer, model);
            }}
          />
        )}
      </Modal>

      <Modal
        open={!!bookingTarget}
        onClose={() => setBookingTarget(null)}
        title={bookingTarget ? `Book ${bookingTarget.name}` : "Book trainer"}
        size="md"
        footer={
          <>
            <button className="cc-cta cc-cta-ghost" onClick={() => setBookingTarget(null)}>Cancel</button>
            <button
              className="cc-cta cc-cta-primary"
              onClick={submitBooking}
              disabled={bookingSubmitting || !bookingForm.bookingModel}
            >
              {bookingSubmitting ? "Booking…" : "Confirm booking"}
            </button>
          </>
        }
      >
        {bookingTarget && (
          <BookingForm
            trainer={bookingTarget}
            form={bookingForm}
            setForm={setBookingForm}
            onSubmit={submitBooking}
            bookingModels={bookingModels}
          />
        )}
      </Modal>
    </PageShell>
  );
};

const TrainerCard = ({ trainer, onOpen, onBook }) => (
  <article className="svc-trainer-card">
    <div
      className="svc-trainer-cover"
      style={trainer.coverImageUrl ? { backgroundImage: `url(${trainer.coverImageUrl})` } : undefined}
    >
      {trainer.isFeatured && <span className="svc-featured-badge">Featured</span>}
    </div>
    <div className="svc-trainer-body">
      <div className="svc-trainer-head">
        <div className="svc-trainer-avatar">
          {trainer.avatarUrl ? (
            <img src={trainer.avatarUrl} alt={trainer.name} />
          ) : (
            <span>{(trainer.name || "?").charAt(0)}</span>
          )}
        </div>
        <div className="svc-trainer-meta">
          <h3>{trainer.name}</h3>
          <p>{trainer.headline}</p>
          <div className="svc-trainer-stats">
            <span className="svc-rating">
              <Stars value={trainer.rating} />
              <strong>{trainer.rating?.toFixed(1) || "—"}</strong>
              <span className="svc-rating-count">({trainer.reviewCount || 0})</span>
            </span>
            <span className="svc-dot" />
            <span>{trainer.yearsOfExperience}+ yrs</span>
            <span className="svc-dot" />
            <span>{trainer.city || "Online"}</span>
          </div>
        </div>
      </div>
      <div className="svc-trainer-tags">
        {(trainer.categoryLabels || []).slice(0, 3).map((label) => (
          <span key={label} className="svc-tag">{label}</span>
        ))}
        {trainer.verifiedByFitVerse && <span className="svc-tag svc-tag-verified">FitVerse AI Verified</span>}
        {trainer.isOnline && <span className="svc-tag svc-tag-online">Online</span>}
        {trainer.isInPerson && <span className="svc-tag svc-tag-inperson">In person</span>}
      </div>
      {trainer.aiMatchScore != null && (
        <div className="svc-trainer-innovation">
          <span className="svc-ai-match">
            <Icon name="sparkles" size={12} /> {trainer.aiMatchScore}% AI match
          </span>
          {trainer.retentionRate != null && (
            <span className="svc-retention">{trainer.retentionRate}% retention</span>
          )}
          {trainer.responseTimeMins != null && (
            <span className="svc-response">~{trainer.responseTimeMins}m reply</span>
          )}
        </div>
      )}
      {(trainer.localities || []).length > 0 && (
        <p className="svc-localities">
          <Icon name="shield" size={12} /> {(trainer.localities || []).slice(0, 2).join(" · ")}
        </p>
      )}
      <div className="svc-trainer-foot">
        <div>
          <span className="svc-price-label">Starts from</span>
          <span className="svc-price-value">{formatPrice(trainer.minPrice)}</span>
        </div>
        <div className="svc-trainer-actions">
          <button className="cc-cta cc-cta-ghost" onClick={onOpen}>View profile</button>
          <button className="cc-cta cc-cta-primary" onClick={onBook}>Book</button>
        </div>
      </div>
    </div>
  </article>
);

const FeaturedCard = ({ trainer, onOpen, onBook }) => (
  <article className="svc-featured-card" onClick={onOpen}>
    <div
      className="svc-featured-cover"
      style={trainer.coverImageUrl ? { backgroundImage: `url(${trainer.coverImageUrl})` } : undefined}
    />
    <div className="svc-featured-body">
      <div className="svc-featured-row">
        <div className="svc-trainer-avatar lg">
          {trainer.avatarUrl ? <img src={trainer.avatarUrl} alt={trainer.name} /> : <span>{(trainer.name || "?").charAt(0)}</span>}
        </div>
        <div>
          <h3>{trainer.name}</h3>
          <p>{trainer.headline}</p>
        </div>
      </div>
      <div className="svc-featured-stats">
        <span><Stars value={trainer.rating} /> {trainer.rating?.toFixed(1)}</span>
        <span>{trainer.reviewCount} reviews</span>
        <span>{trainer.clientsCoached}+ clients</span>
      </div>
      <div className="svc-featured-foot">
        <span className="svc-price-value">{formatPrice(trainer.minPrice)}</span>
        <button
          className="cc-cta cc-cta-primary"
          onClick={(e) => {
            e.stopPropagation();
            onBook();
          }}
        >
          Book now
        </button>
      </div>
    </div>
  </article>
);

const TrainerProfile = ({ data, onBook }) => {
  const { trainer, reviews, loading } = data;
  if (loading) return <div className="cc-loading">Loading profile…</div>;
  if (!trainer) return null;

  return (
    <div className="svc-profile">
      <div
        className="svc-profile-cover"
        style={trainer.coverImageUrl ? { backgroundImage: `url(${trainer.coverImageUrl})` } : undefined}
      />
      <div className="svc-profile-head">
        <div className="svc-trainer-avatar xl">
          {trainer.avatarUrl ? <img src={trainer.avatarUrl} alt={trainer.name} /> : <span>{(trainer.name || "?").charAt(0)}</span>}
        </div>
        <div className="svc-profile-title">
          <h3>{trainer.name}</h3>
          <p>{trainer.headline}</p>
          <div className="svc-trainer-stats">
            <span className="svc-rating">
              <Stars value={trainer.rating} />
              <strong>{trainer.rating?.toFixed(1) || "—"}</strong>
              <span className="svc-rating-count">({trainer.reviewCount || 0})</span>
            </span>
            <span className="svc-dot" />
            <span>{trainer.yearsOfExperience}+ yrs exp</span>
            <span className="svc-dot" />
            <span>{trainer.clientsCoached}+ clients</span>
            <span className="svc-dot" />
            <span>{trainer.city || "Online"}</span>
          </div>
        </div>
      </div>

      <div className="cc-grid-4 svc-profile-stats">
        <StatCard
          icon={<Icon name="sparkles" />}
          label="AI match"
          value={trainer.aiMatchScore ?? "—"}
          unit={trainer.aiMatchScore != null ? "%" : ""}
          accent="linear-gradient(135deg, #6366f1, #ec4899)"
        />
        <StatCard
          icon={<Icon name="trophy" />}
          label="Rating"
          value={trainer.rating?.toFixed(1) || "—"}
          unit="/ 5"
          accent="linear-gradient(135deg, #facc15, #f97316)"
        />
        <StatCard
          icon={<Icon name="check-circle" />}
          label="Retention"
          value={trainer.retentionRate ?? "—"}
          unit={trainer.retentionRate != null ? "%" : ""}
          accent="linear-gradient(135deg, #22c55e, #06b6d4)"
        />
        <StatCard
          icon={<Icon name="zap" />}
          label="Success rate"
          value={trainer.successRate ?? "—"}
          unit={trainer.successRate != null ? "%" : ""}
          accent="linear-gradient(135deg, #ef4444, #f97316)"
        />
      </div>

      {(trainer.localities?.length > 0 || trainer.languages?.length > 0) && (
        <div className="svc-profile-meta-row">
          {trainer.localities?.length > 0 && (
            <Pill tone="neutral">
              <Icon name="shield" size={12} /> Serves: {trainer.localities.join(", ")}
            </Pill>
          )}
          {trainer.languages?.length > 0 && (
            <Pill tone="neutral">{trainer.languages.join(" · ")}</Pill>
          )}
          {trainer.verifiedByFitVerse && <Pill tone="success">FitVerse AI Verified</Pill>}
        </div>
      )}

      {trainer.bio && (
        <Section title="About">
          <p className="svc-bio">{trainer.bio}</p>
        </Section>
      )}

      <Section title="Pricing & plans" subtitle="Pick the cadence that fits your goal.">
        <div className="svc-pricing-grid">
          {(trainer.pricing || []).map((p) => (
            <button
              key={p.model}
              type="button"
              className="svc-pricing-card"
              onClick={() => onBook(p.model)}
            >
              <header>
                <h4>{p.description || p.model.replace(/_/g, " ")}</h4>
                <Pill tone="success">{p.model.replace(/_/g, " ")}</Pill>
              </header>
              <div className="svc-price-large">{formatPrice(p.price, p.currency)}</div>
              <ul>
                {p.sessionsIncluded ? <li>{p.sessionsIncluded} sessions included</li> : null}
                {p.durationMinutes ? <li>{p.durationMinutes} min / session</li> : null}
                <li>{p.currency || "INR"} · pay after first chat</li>
              </ul>
              <span className="svc-pricing-cta">Book this plan →</span>
            </button>
          ))}
        </div>
      </Section>

      {!!(trainer.certifications || []).length && (
        <Section title="Certifications">
          <ul className="svc-cert-list">
            {trainer.certifications.map((c, i) => (
              <li key={`${c.name}-${i}`}>
                <span><Icon name="shield" size={14} /></span>
                <div>
                  <strong>{c.name}</strong>
                  <p>{c.issuingBody}{c.year ? ` · ${c.year}` : ""}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {!!(trainer.availability || []).length && (
        <Section title="Available slots" subtitle="Times shown in trainer's local time.">
          <div className="svc-slots-grid">
            {trainer.availability.map((slot, i) => (
              <div key={i} className="svc-slot">
                <span className="svc-slot-day">{weekday(slot.dayOfWeek)}</span>
                <span className="svc-slot-time">{slot.startTime} – {slot.endTime}</span>
                <Pill tone="neutral">{slot.capacity} spots</Pill>
              </div>
            ))}
          </div>
        </Section>
      )}

      {!!(trainer.transformationGallery || []).length && (
        <Section title="Transformations" subtitle="Real results from past clients.">
          <div className="svc-gallery">
            {trainer.transformationGallery.map((g, i) => (
              <article key={i} className="svc-gallery-card">
                <div className="svc-gallery-images">
                  <figure>
                    {g.beforeImageUrl ? <img src={g.beforeImageUrl} alt={`${g.clientName} before`} /> : <div className="svc-placeholder">Before</div>}
                    <figcaption>Before</figcaption>
                  </figure>
                  <figure>
                    {g.afterImageUrl ? <img src={g.afterImageUrl} alt={`${g.clientName} after`} /> : <div className="svc-placeholder">After</div>}
                    <figcaption>After · {g.durationWeeks}w</figcaption>
                  </figure>
                </div>
                <div className="svc-gallery-meta">
                  <h4>{g.headline}</h4>
                  <p>{g.description}</p>
                  <span>— {g.clientName}</span>
                </div>
              </article>
            ))}
          </div>
        </Section>
      )}

      <Section title="Client reviews" subtitle={`${reviews.length} review${reviews.length === 1 ? "" : "s"}`}>
        {!reviews.length ? (
          <Empty icon="💬" title="No reviews yet" hint="Be the first to share an experience." />
        ) : (
          <div className="svc-reviews">
            {reviews.map((r) => (
              <div key={r._id} className="svc-review">
                <div className="svc-review-head">
                  <strong>{r.clientName}</strong>
                  <Stars value={r.rating} />
                  {r.isVerified && <Pill tone="success">Verified client</Pill>}
                </div>
                {r.title && <h5>{r.title}</h5>}
                {r.comment && <p>{r.comment}</p>}
                {r.transformation && <p className="svc-review-transform">Result: {r.transformation}</p>}
                <span className="svc-review-date">{new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
};

const BookingForm = ({ trainer, form, setForm, onSubmit, bookingModels }) => {
  const plans = trainer.pricing || [];
  const selectedPlan = plans.find((p) => p.model === form.bookingModel);

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  return (
    <form className="svc-book-form" onSubmit={onSubmit}>
      <div className="svc-book-summary">
        <div className="svc-trainer-avatar md">
          {trainer.avatarUrl ? <img src={trainer.avatarUrl} alt={trainer.name} /> : <span>{(trainer.name || "?").charAt(0)}</span>}
        </div>
        <div>
          <strong>{trainer.name}</strong>
          <p>{trainer.headline}</p>
        </div>
      </div>

      <label className="svc-field">
        <span>Choose plan *</span>
        <div className="svc-plan-options">
          {plans.map((p) => {
            const label =
              bookingModels.find((m) => m.id === p.model)?.label || p.model;
            return (
              <button
                key={p.model}
                type="button"
                className={`svc-plan-option${form.bookingModel === p.model ? " active" : ""}`}
                onClick={() => update("bookingModel", p.model)}
              >
                <span className="svc-plan-label">{label}</span>
                <span className="svc-plan-price">{formatPrice(p.price, p.currency)}</span>
                {p.description && <span className="svc-plan-desc">{p.description}</span>}
              </button>
            );
          })}
        </div>
      </label>

      <label className="svc-field">
        <span>Goal</span>
        <input
          placeholder="e.g. drop 5 kg before summer, hit a 200kg deadlift"
          value={form.goal}
          onChange={(e) => update("goal", e.target.value)}
        />
      </label>

      <label className="svc-field">
        <span>Delivery</span>
        <select value={form.deliveryMode} onChange={(e) => update("deliveryMode", e.target.value)}>
          {trainer.isOnline && <option value="online">Online</option>}
          {trainer.isInPerson && <option value="in_person">In person</option>}
          {!trainer.isOnline && !trainer.isInPerson && <option value="online">Online</option>}
        </select>
      </label>

      {form.bookingModel === "per_session" && (
        <div className="svc-grid-2">
          <label className="svc-field">
            <span>Preferred date</span>
            <input type="date" value={form.preferredDate} onChange={(e) => update("preferredDate", e.target.value)} />
          </label>
          <label className="svc-field">
            <span>Preferred time</span>
            <input type="time" value={form.preferredTime} onChange={(e) => update("preferredTime", e.target.value)} />
          </label>
        </div>
      )}

      <label className="svc-field">
        <span>Notes (optional)</span>
        <textarea
          rows={3}
          placeholder="Injuries, dietary preferences, anything we should know?"
          value={form.notes}
          onChange={(e) => update("notes", e.target.value)}
        />
      </label>

      {selectedPlan && (
        <div className="svc-book-receipt">
          <span>Total due</span>
          <strong>{formatPrice(selectedPlan.price, selectedPlan.currency)}</strong>
        </div>
      )}
    </form>
  );
};

const BookingsPanel = ({ bookings, loading, onRefresh, onCancel, onBrowse, onBrowsePhysio }) => {
  const trainerCount = bookings.filter((b) => b.kind === "trainer").length;
  const physioCount = bookings.filter((b) => b.kind === "physio").length;

  return (
    <>
      <div className="cc-action-bar">
        <button className="cc-cta cc-cta-primary" onClick={onBrowse}>
          <Icon name="dumbbell" /> Browse trainers
        </button>
        <button className="cc-cta cc-cta-primary" onClick={onBrowsePhysio}>
          <Icon name="heart" /> Browse physios
        </button>
        <button className="cc-cta cc-cta-ghost" onClick={onRefresh}>Refresh</button>
        <div className="cc-action-spacer" />
        <Pill tone="gold">
          {bookings.length} booking{bookings.length !== 1 ? "s" : ""}
          {bookings.length > 0 && ` · ${trainerCount} trainer, ${physioCount} physio`}
        </Pill>
      </div>

      <Section
        title="Your service bookings"
        subtitle="Track upcoming sessions, packages, and recovery programs."
      >
        {loading && !bookings.length ? (
          <div className="cc-loading">Loading bookings…</div>
        ) : !bookings.length ? (
          <Empty icon="📋" title="No bookings yet" hint="Hire a trainer or book a physiotherapist to get started." />
        ) : (
          <div className="svc-booking-list">
            {bookings.map((b) => (
              <BookingCard key={`${b.kind}-${b._id}`} booking={b} onCancel={onCancel} />
            ))}
          </div>
        )}
      </Section>
    </>
  );
};

const BookingCard = ({ booking, onCancel }) => {
  const isPhysio = booking.kind === "physio";
  const provider = isPhysio ? booking.physio : booking.trainer;
  const providerName = provider?.name || (isPhysio ? "Physiotherapist" : "Trainer");
  const subtitle = provider?.headline || "";

  return (
    <article className="svc-booking-card">
      <div className="svc-booking-head">
        <div className="svc-trainer-avatar md">
          {provider?.avatarUrl ? (
            <img src={provider.avatarUrl} alt={providerName} />
          ) : (
            <span>{(providerName || "?").charAt(0)}</span>
          )}
        </div>
        <div className="svc-booking-head-meta">
          <span className={`svc-kind-pill svc-kind-${booking.kind}`}>
            {isPhysio ? "Physiotherapist" : "Trainer"}
          </span>
          <h3>{providerName}</h3>
          <p>{subtitle}</p>
        </div>
        <Pill tone={statusTone(booking.status)}>{booking.status.replace(/_/g, " ")}</Pill>
      </div>

      <div className="svc-booking-meta">
        <div>
          <span>Plan</span>
          <strong>{isPhysio ? booking.planName || booking.planType : booking.planLabel}</strong>
        </div>
        <div>
          <span>Price</span>
          <strong>{formatPrice(booking.price, booking.currency)}</strong>
        </div>
        <div>
          <span>Sessions</span>
          <strong>{booking.sessionsIncluded}</strong>
        </div>
        <div>
          <span>{isPhysio ? "Mode" : "Delivery"}</span>
          <strong>
            {isPhysio
              ? booking.serviceModeLabel || booking.serviceMode?.replace(/_/g, " ")
              : booking.deliveryMode?.replace(/_/g, " ")}
          </strong>
        </div>
        {booking.preferredDate && (
          <div>
            <span>Date</span>
            <strong>
              {booking.preferredDate}
              {booking.preferredTime ? ` ${booking.preferredTime}` : ""}
            </strong>
          </div>
        )}
      </div>

      {isPhysio && booking.serviceMode === "home_visit" && booking.visitAddress && (
        <p className="svc-booking-goal">
          <Icon name="shield" size={12} /> Home visit · {booking.visitAddress}
          {booking.visitCity ? `, ${booking.visitCity}` : ""}
        </p>
      )}
      {isPhysio && booking.condition && (
        <p className="svc-booking-goal">Condition: {booking.condition}</p>
      )}
      {!isPhysio && booking.goal && (
        <p className="svc-booking-goal">Goal: {booking.goal}</p>
      )}

      {booking.status !== "completed" && booking.status !== "cancelled" && (
        <div className="svc-booking-actions">
          <button className="cc-cta cc-cta-ghost" onClick={() => onCancel(booking)}>Cancel</button>
        </div>
      )}
    </article>
  );
};

const statusTone = (status) => {
  switch (status) {
    case "confirmed":
    case "in_progress":
      return "success";
    case "completed":
      return "gold";
    case "cancelled":
      return "danger";
    default:
      return "neutral";
  }
};

const weekday = (idx) =>
  ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][idx] || `Day ${idx}`;

export default ServicesPage;
