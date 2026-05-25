import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Section, Empty, Icon, Pill, Modal, StatCard } from "../commandCenter/components/Primitives.jsx";
import { useFeatureFlags } from "../features/FeatureFlagsContext.jsx";
import { FeatureGate } from "../features/FeatureGate.jsx";
import { filterByFeature } from "../features/featureCatalog.js";

const SUB_TABS = [
  { id: "classes", label: "All Classes", icon: "sparkles", feature: "services.yoga.classes" },
  { id: "live", label: "Live Schedule", icon: "zap", feature: "services.yoga.live" },
  { id: "subscriptions", label: "Subscriptions", icon: "trophy", feature: "services.yoga.subscriptions" },
  { id: "library", label: "My Library", icon: "check-circle", feature: "services.yoga.library" },
];

const SORT_OPTS = [
  { id: "featured", label: "Featured" },
  { id: "popular", label: "Most popular" },
  { id: "rating", label: "Top rated" },
  { id: "new", label: "Newest" },
];

const FORMAT_OPTS = [
  { id: "", label: "All formats" },
  { id: "live", label: "Live only" },
  { id: "recorded", label: "Recorded only" },
];

const LEVEL_LABELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  all_levels: "All levels",
};

const TIER_LABELS = {
  none: "Pay per class",
  basic: "Basic+",
  premium: "Premium",
};

const formatPrice = (n, currency = "INR") => {
  if (n == null || Number.isNaN(Number(n))) return "—";
  if (Number(n) === 0) return "Free";
  const symbol = currency === "INR" ? "₹" : currency === "USD" ? "$" : "";
  return `${symbol}${Number(n).toLocaleString("en-IN")}`;
};

const Stars = ({ value = 0, size = 14 }) => {
  const full = Math.round(value);
  return (
    <span className="svc-stars">
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} fill={i <= full ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </span>
  );
};

const formatScheduledAt = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const YogaSection = ({ api, notify }) => {
  const { isEnabled } = useFeatureFlags();
  const visibleSubTabs = useMemo(
    () => filterByFeature(SUB_TABS, isEnabled, "classes"),
    [isEnabled]
  );
  const [meta, setMeta] = useState({ categories: [], subscriptionPlans: [] });
  const [subTab, setSubTab] = useState(visibleSubTabs[0]?.id || "classes");
  const [filters, setFilters] = useState({
    type: "yoga",
    category: "",
    format: "",
    search: "",
    sort: "featured",
  });
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState(null);
  const [activePlan, setActivePlan] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [enrollingId, setEnrollingId] = useState(null);
  const [subscribingPlan, setSubscribingPlan] = useState(null);
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [confirmSubPlan, setConfirmSubPlan] = useState(null);
  const seededRef = useRef(false);
  const inFlight = useRef(false);

  useEffect(() => {
    if (!visibleSubTabs.some((t) => t.id === subTab)) {
      setSubTab(visibleSubTabs[0]?.id || "classes");
    }
  }, [visibleSubTabs, subTab]);

  const loadMeta = useCallback(async () => {
    try {
      const data = await api.yogaMeta();
      setMeta({
        types: data.types || [],
        categories: data.categories || [],
        levels: data.levels || [],
        formats: data.formats || [],
        subscriptionPlans: data.subscriptionPlans || [],
      });
    } catch (e) {
      notify(e.response?.data?.msg || "Could not load yoga metadata");
    }
  }, [api, notify]);

  const loadClasses = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      if (subTab === "live") {
        params.format = "live";
        params.liveOnly = true;
        params.sort = "soonest";
      }
      const data = await api.listYogaClasses(params);
      let list = data.classes || [];
      if (!list.length && !seededRef.current) {
        seededRef.current = true;
        try {
          await api.seedYoga(false);
          const retry = await api.listYogaClasses(params);
          list = retry.classes || [];
        } catch {
          // ignore
        }
      }
      setClasses(list);
    } catch (e) {
      if (e.response?.status !== 429) {
        notify(e.response?.data?.msg || "Failed to load yoga classes");
      }
    } finally {
      setLoading(false);
      inFlight.current = false;
    }
  }, [api, filters, subTab, notify]);

  const loadMySubscription = useCallback(async () => {
    try {
      const data = await api.myYogaSubscription();
      setSubscription(data.subscription || null);
      setActivePlan(data.plan || null);
    } catch {
      // ignore
    }
  }, [api]);

  const loadEnrollments = useCallback(async () => {
    setEnrollmentsLoading(true);
    try {
      const data = await api.myYogaEnrollments();
      setEnrollments(data.enrollments || []);
    } catch (e) {
      if (e.response?.status !== 429) {
        notify(e.response?.data?.msg || "Failed to load your library");
      }
    } finally {
      setEnrollmentsLoading(false);
    }
  }, [api, notify]);

  useEffect(() => { loadMeta(); }, [loadMeta]);
  useEffect(() => { loadMySubscription(); }, [loadMySubscription]);
  useEffect(() => {
    if (subTab === "classes" || subTab === "live") loadClasses();
    if (subTab === "library") loadEnrollments();
  }, [subTab, loadClasses, loadEnrollments]);

  const updateFilter = (k, v) => setFilters((p) => ({ ...p, [k]: v }));

  const openClass = async (cls) => {
    setSelectedClass({ ...cls, loading: true });
    try {
      const data = await api.getYogaClass(cls._id);
      setSelectedClass({ ...data.yogaClass, loading: false });
    } catch (e) {
      notify(e.response?.data?.msg || "Could not open class");
      setSelectedClass(null);
    }
  };

  const handleEnroll = async (cls, accessType) => {
    setEnrollingId(cls._id);
    try {
      const result = await api.enrollYogaClass(cls._id, { accessType });
      if (result.alreadyEnrolled) {
        notify("You're already enrolled in this class.", "warn");
      } else {
        notify(`Enrolled in ${result.classTitle}!`, "success");
      }
      setSelectedClass(null);
      loadClasses();
      loadEnrollments();
    } catch (err) {
      notify(
        err.response?.data?.error ||
          err.response?.data?.msg ||
          "Could not enroll. Please try again."
      );
    } finally {
      setEnrollingId(null);
    }
  };

  const handleSubscribe = async (planId) => {
    setSubscribingPlan(planId);
    try {
      const result = await api.subscribeYoga({ plan: planId, billingCycle });
      notify(`${result.plan?.name || "Plan"} activated!`, "success");
      setConfirmSubPlan(null);
      loadMySubscription();
      loadClasses();
    } catch (err) {
      notify(
        err.response?.data?.error ||
          err.response?.data?.msg ||
          "Could not activate subscription"
      );
    } finally {
      setSubscribingPlan(null);
    }
  };

  const handleCancelSubscription = async () => {
    try {
      await api.cancelYogaSubscription();
      notify("Subscription cancelled. You keep access until period ends.", "success");
      loadMySubscription();
    } catch (err) {
      notify(err.response?.data?.msg || "Could not cancel subscription");
    }
  };

  const handleCancelEnrollment = async (enrollment) => {
    try {
      await api.cancelYogaEnrollment(enrollment._id);
      notify("Enrollment cancelled.", "success");
      loadEnrollments();
    } catch (err) {
      notify(err.response?.data?.msg || "Could not cancel enrollment");
    }
  };

  const yogaCategories = useMemo(
    () => (meta.categories || []).filter((c) => c.group === "yoga"),
    [meta.categories]
  );
  const meditationCategories = useMemo(
    () => (meta.categories || []).filter((c) => c.group === "meditation"),
    [meta.categories]
  );

  return (
    <>
      <div className="svc-hero svc-hero-yoga">
        <div>
          <h2>Yoga & Meditation Studio</h2>
          <p>Live cohorts, on-demand library, and all-access subscriptions for body and mind.</p>
        </div>
        <div className="svc-hero-meta">
          {subscription && activePlan ? (
            <Pill tone="success">
              <Icon name="sparkles" size={14} /> {activePlan.name} active
            </Pill>
          ) : (
            <Pill tone="gold">
              <Icon name="trophy" size={14} /> Try Premium
            </Pill>
          )}
        </div>
      </div>

      <div className="yoga-monetize-strip">
        <div className="yoga-monetize-card" style={{ "--svc-mode-color": "linear-gradient(135deg, #ef4444, #ec4899)" }}>
          <span className="svc-mode-icon"><Icon name="zap" /></span>
          <div>
            <strong>Live classes</strong>
            <p>Join scheduled cohorts with live instructors</p>
          </div>
        </div>
        <div className="yoga-monetize-card" style={{ "--svc-mode-color": "linear-gradient(135deg, #6366f1, #06b6d4)" }}>
          <span className="svc-mode-icon"><Icon name="sparkles" /></span>
          <div>
            <strong>Recorded sessions</strong>
            <p>Stream on-demand any time you want</p>
          </div>
        </div>
        <div className="yoga-monetize-card" style={{ "--svc-mode-color": "linear-gradient(135deg, #a855f7, #f97316)" }}>
          <span className="svc-mode-icon"><Icon name="trophy" /></span>
          <div>
            <strong>Subscriptions</strong>
            <p>Unlimited access from ₹499/month</p>
          </div>
        </div>
      </div>

      <div className="yoga-subtabs">
        {visibleSubTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`yoga-subtab${subTab === t.id ? " active" : ""}`}
            onClick={() => setSubTab(t.id)}
          >
            <Icon name={t.icon} size={14} />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {(subTab === "classes" || subTab === "live") && (
        <>
          {subTab === "classes" && (
            <div className="yoga-type-toggle">
              <button
                type="button"
                className={`yoga-type-btn${filters.type === "yoga" ? " active" : ""}`}
                onClick={() => updateFilter("type", "yoga")}
              >
                Yoga
              </button>
              <button
                type="button"
                className={`yoga-type-btn${filters.type === "meditation" ? " active" : ""}`}
                onClick={() => updateFilter("type", "meditation")}
              >
                Meditation
              </button>
            </div>
          )}

          {subTab === "classes" && (
            <div className="svc-category-rail">
              <button
                type="button"
                className={`svc-category-chip${!filters.category ? " active" : ""}`}
                onClick={() => updateFilter("category", "")}
                style={{ "--svc-chip-color": "linear-gradient(135deg, #6366f1, #ec4899)" }}
              >
                <span className="svc-category-icon"><Icon name="sparkles" /></span>
                <div className="svc-category-meta">
                  <span className="svc-category-label">All {filters.type === "meditation" ? "meditations" : "yoga"}</span>
                  <span className="svc-category-desc">Browse every style</span>
                </div>
              </button>
              {(filters.type === "yoga" ? yogaCategories : meditationCategories).map((cat) => (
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
          )}

          <div className="svc-filter-bar">
            <div className="svc-search">
              <Icon name="sparkles" size={16} />
              <input
                placeholder="Search title, instructor, tag…"
                value={filters.search}
                onChange={(e) => updateFilter("search", e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadClasses()}
              />
              <button type="button" onClick={loadClasses}>Search</button>
            </div>
            {subTab === "classes" && (
              <select value={filters.format} onChange={(e) => updateFilter("format", e.target.value)}>
                {FORMAT_OPTS.map((m) => (
                  <option key={m.id || "any"} value={m.id}>{m.label}</option>
                ))}
              </select>
            )}
            <select value={filters.sort} onChange={(e) => updateFilter("sort", e.target.value)}>
              {SORT_OPTS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>

          <Section
            title={subTab === "live" ? "Upcoming live classes" : "All classes"}
            subtitle={loading ? "Loading…" : `${classes.length} class${classes.length === 1 ? "" : "es"}`}
          >
            {loading && !classes.length ? (
              <div className="cc-loading">Loading classes…</div>
            ) : !classes.length ? (
              <Empty
                icon="🧘"
                title={subTab === "live" ? "No upcoming live classes" : "No classes found"}
                hint="Try a different category or filter."
              />
            ) : (
              <div className="yoga-grid">
                {classes.map((cls) => (
                  <ClassCard
                    key={cls._id}
                    yogaClass={cls}
                    onOpen={() => openClass(cls)}
                    onEnroll={() => {
                      const access = cls.includedInSubscription ? "subscription" : "purchase";
                      handleEnroll(cls, access);
                    }}
                    enrolling={enrollingId === cls._id}
                  />
                ))}
              </div>
            )}
          </Section>
        </>
      )}

      {subTab === "subscriptions" && (
        <SubscriptionsPanel
          plans={meta.subscriptionPlans || []}
          billingCycle={billingCycle}
          setBillingCycle={setBillingCycle}
          subscription={subscription}
          activePlan={activePlan}
          subscribingPlan={subscribingPlan}
          onSubscribe={(planId) => setConfirmSubPlan(planId)}
          onCancel={handleCancelSubscription}
        />
      )}

      {subTab === "library" && (
        <LibraryPanel
          enrollments={enrollments}
          loading={enrollmentsLoading}
          onRefresh={loadEnrollments}
          onCancel={handleCancelEnrollment}
          onBrowse={() => setSubTab("classes")}
          subscription={subscription}
          activePlan={activePlan}
        />
      )}

      <Modal
        open={!!selectedClass}
        onClose={() => setSelectedClass(null)}
        title={selectedClass?.title || "Class details"}
        size="lg"
        footer={
          selectedClass && (
            <>
              <button className="cc-cta cc-cta-ghost" onClick={() => setSelectedClass(null)}>Close</button>
              {selectedClass.isEnrolled ? (
                <button className="cc-cta cc-cta-primary" disabled>
                  Already enrolled
                </button>
              ) : selectedClass.includedInSubscription ? (
                <button
                  className="cc-cta cc-cta-primary"
                  onClick={() => handleEnroll(selectedClass, "subscription")}
                  disabled={enrollingId === selectedClass._id}
                >
                  {enrollingId === selectedClass._id ? "Activating…" : "Watch with subscription"}
                </button>
              ) : (
                <button
                  className="cc-cta cc-cta-primary"
                  onClick={() => handleEnroll(selectedClass, "purchase")}
                  disabled={enrollingId === selectedClass._id}
                >
                  {enrollingId === selectedClass._id
                    ? "Processing…"
                    : `Enroll for ${formatPrice(selectedClass.price, selectedClass.currency)}`}
                </button>
              )}
            </>
          )
        }
      >
        {selectedClass && <ClassDetail yogaClass={selectedClass} />}
      </Modal>

      <Modal
        open={!!confirmSubPlan}
        onClose={() => setConfirmSubPlan(null)}
        title="Confirm subscription"
        size="md"
        footer={
          <>
            <button className="cc-cta cc-cta-ghost" onClick={() => setConfirmSubPlan(null)}>
              Cancel
            </button>
            <button
              className="cc-cta cc-cta-primary"
              onClick={() => handleSubscribe(confirmSubPlan)}
              disabled={subscribingPlan === confirmSubPlan}
            >
              {subscribingPlan === confirmSubPlan ? "Activating…" : "Confirm & activate"}
            </button>
          </>
        }
      >
        {confirmSubPlan && (
          <SubscribeConfirm
            plan={(meta.subscriptionPlans || []).find((p) => p.id === confirmSubPlan)}
            billingCycle={billingCycle}
          />
        )}
      </Modal>
    </>
  );
};

const ClassCard = ({ yogaClass, onOpen, onEnroll, enrolling }) => {
  const isLive = yogaClass.format === "live";
  const startsAt = formatScheduledAt(yogaClass.scheduledAt);
  const seatsLeft = isLive
    ? Math.max(0, (yogaClass.capacity || 0) - (yogaClass.enrolledCount || 0))
    : null;
  const cta = yogaClass.isEnrolled
    ? "In your library"
    : yogaClass.includedInSubscription
    ? "Included · Stream"
    : Number(yogaClass.price) === 0
    ? "Add free"
    : `Enroll · ${formatPrice(yogaClass.price, yogaClass.currency)}`;

  return (
    <article className={`yoga-card${isLive ? " yoga-card-live" : ""}`}>
      <button type="button" className="yoga-card-cover" onClick={onOpen}>
        <div
          className="yoga-card-cover-img"
          style={yogaClass.thumbnailUrl ? { backgroundImage: `url(${yogaClass.thumbnailUrl})` } : undefined}
        />
        <div className="yoga-card-cover-overlay">
          <span className={`yoga-badge yoga-badge-${yogaClass.type}`}>
            {yogaClass.type}
          </span>
          {isLive && <span className="yoga-badge yoga-badge-live">● LIVE</span>}
          {yogaClass.isFeatured && <span className="yoga-badge yoga-badge-featured">Featured</span>}
          <span className="yoga-duration">{yogaClass.durationMinutes} min</span>
        </div>
      </button>
      <div className="yoga-card-body">
        <header>
          <h3 onClick={onOpen}>{yogaClass.title}</h3>
          <p className="yoga-card-instructor">
            <span>by {yogaClass.instructor?.name}</span>
            <span className="svc-dot" />
            <span>{LEVEL_LABELS[yogaClass.level] || yogaClass.level}</span>
          </p>
        </header>

        <div className="yoga-card-tags">
          {yogaClass.categoryMeta && (
            <span className="yoga-tag" style={{ background: yogaClass.categoryMeta.color }}>
              {yogaClass.categoryMeta.label}
            </span>
          )}
          {yogaClass.subscriptionTier !== "none" && (
            <span className="yoga-tag yoga-tag-tier">{TIER_LABELS[yogaClass.subscriptionTier]}</span>
          )}
        </div>

        {isLive && startsAt && (
          <div className="yoga-card-schedule">
            <Icon name="zap" size={14} />
            <span>{startsAt}</span>
            {seatsLeft != null && <span className="yoga-seats">{seatsLeft} seats left</span>}
          </div>
        )}

        <div className="yoga-card-foot">
          <div className="yoga-card-rating">
            <Stars value={yogaClass.rating} />
            <strong>{yogaClass.rating?.toFixed(1) || "—"}</strong>
            <span className="svc-rating-count">({yogaClass.reviewCount || 0})</span>
          </div>
          <button
            className={`cc-cta ${yogaClass.isEnrolled ? "cc-cta-ghost" : "cc-cta-primary"}`}
            onClick={onEnroll}
            disabled={yogaClass.isEnrolled || enrolling || (isLive && seatsLeft === 0)}
          >
            {enrolling ? "Enrolling…" : cta}
          </button>
        </div>
      </div>
    </article>
  );
};

const ClassDetail = ({ yogaClass }) => {
  const isLive = yogaClass.format === "live";
  const startsAt = formatScheduledAt(yogaClass.scheduledAt);
  return (
    <div className="yoga-detail">
      <div
        className="yoga-detail-cover"
        style={yogaClass.coverImageUrl ? { backgroundImage: `url(${yogaClass.coverImageUrl})` } : undefined}
      >
        <div className="yoga-detail-overlay">
          <span className={`yoga-badge yoga-badge-${yogaClass.type}`}>{yogaClass.type}</span>
          {isLive && <span className="yoga-badge yoga-badge-live">● LIVE</span>}
          <span className="yoga-duration">{yogaClass.durationMinutes} min</span>
        </div>
      </div>

      <div className="yoga-detail-meta">
        <h3>{yogaClass.title}</h3>
        <p>{yogaClass.description}</p>

        <div className="yoga-detail-pills">
          <Pill tone="neutral">{LEVEL_LABELS[yogaClass.level] || yogaClass.level}</Pill>
          {yogaClass.categoryMeta && <Pill tone="success">{yogaClass.categoryMeta.label}</Pill>}
          {yogaClass.subscriptionTier !== "none" && (
            <Pill tone="gold">{TIER_LABELS[yogaClass.subscriptionTier]} subscribers</Pill>
          )}
          {isLive && startsAt && (
            <Pill tone="warn">Starts {startsAt}</Pill>
          )}
        </div>
      </div>

      <div className="cc-grid-4">
        <StatCard
          icon={<Icon name="zap" />}
          label="Format"
          value={isLive ? "Live" : "Recorded"}
          accent="linear-gradient(135deg, #6366f1, #06b6d4)"
        />
        <StatCard
          icon={<Icon name="trophy" />}
          label="Rating"
          value={yogaClass.rating?.toFixed(1) || "—"}
          unit="/ 5"
          accent="linear-gradient(135deg, #facc15, #f97316)"
        />
        <StatCard
          icon={<Icon name="check-circle" />}
          label="Enrolled"
          value={yogaClass.enrolledCount || 0}
          accent="linear-gradient(135deg, #22c55e, #06b6d4)"
        />
        <StatCard
          icon={<Icon name="award" />}
          label="Views"
          value={yogaClass.viewCount || 0}
          accent="linear-gradient(135deg, #ec4899, #a855f7)"
        />
      </div>

      <Section title="Instructor">
        <div className="yoga-instructor">
          <div className="svc-trainer-avatar md">
            {yogaClass.instructor?.avatarUrl ? (
              <img src={yogaClass.instructor.avatarUrl} alt={yogaClass.instructor.name} />
            ) : (
              <span>{(yogaClass.instructor?.name || "?").charAt(0)}</span>
            )}
          </div>
          <div>
            <strong>{yogaClass.instructor?.name}</strong>
            <p>{yogaClass.instructor?.bio}</p>
            <div className="yoga-instructor-meta">
              <span>{yogaClass.instructor?.yearsOfExperience}+ yrs</span>
              {(yogaClass.instructor?.certifications || []).map((c) => (
                <span key={c} className="yoga-cert-tag">{c}</span>
              ))}
            </div>
          </div>
        </div>
      </Section>

      {!!(yogaClass.benefits || []).length && (
        <Section title="What you'll gain">
          <ul className="yoga-benefits">
            {yogaClass.benefits.map((b, i) => (
              <li key={i}>
                <Icon name="check" size={14} />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {!!(yogaClass.equipment || []).length && (
        <Section title="Equipment needed">
          <div className="svc-condition-tags">
            {yogaClass.equipment.map((e, i) => (
              <span key={i} className="svc-condition-tag">{e}</span>
            ))}
          </div>
        </Section>
      )}

      {!!(yogaClass.tags || []).length && (
        <div className="yoga-tag-row">
          {yogaClass.tags.map((t) => (
            <span key={t} className="yoga-pill-tag">#{t}</span>
          ))}
        </div>
      )}
    </div>
  );
};

const SubscriptionsPanel = ({ plans, billingCycle, setBillingCycle, subscription, activePlan, subscribingPlan, onSubscribe, onCancel }) => {
  const priceFor = (plan) =>
    billingCycle === "annual"
      ? plan.annualPrice
      : billingCycle === "quarterly"
      ? plan.quarterlyPrice
      : plan.monthlyPrice;

  const monthlyEquiv = (plan) => {
    if (billingCycle === "monthly") return null;
    const divisor = billingCycle === "annual" ? 12 : 3;
    return Math.round(priceFor(plan) / divisor);
  };

  return (
    <>
      {subscription && activePlan ? (
        <Section title="Your active subscription">
          <div className="yoga-active-sub">
            <div>
              <Pill tone="success">{activePlan.name} · {subscription.billingCycle}</Pill>
              <h3>{activePlan.tagline}</h3>
              <p>
                Renews / expires on{" "}
                <strong>{new Date(subscription.endDate).toLocaleDateString()}</strong>
              </p>
            </div>
            <div className="yoga-active-sub-actions">
              <button className="cc-cta cc-cta-ghost" onClick={onCancel}>Cancel auto-renew</button>
            </div>
          </div>
        </Section>
      ) : null}

      <div className="yoga-billing-toggle">
        <button
          type="button"
          className={`yoga-billing-btn${billingCycle === "monthly" ? " active" : ""}`}
          onClick={() => setBillingCycle("monthly")}
        >
          Monthly
        </button>
        <button
          type="button"
          className={`yoga-billing-btn${billingCycle === "quarterly" ? " active" : ""}`}
          onClick={() => setBillingCycle("quarterly")}
        >
          Quarterly
        </button>
        <button
          type="button"
          className={`yoga-billing-btn${billingCycle === "annual" ? " active" : ""}`}
          onClick={() => setBillingCycle("annual")}
        >
          Annual <span className="yoga-billing-badge">Save 25%</span>
        </button>
      </div>

      <div className="yoga-plan-grid">
        {plans.map((plan) => {
          const isActive = subscription?.plan === plan.id;
          const price = priceFor(plan);
          const monthly = monthlyEquiv(plan);
          return (
            <article
              key={plan.id}
              className={`yoga-plan-card${plan.recommended ? " recommended" : ""}${isActive ? " active" : ""}`}
              style={{ "--yoga-plan-color": plan.color }}
            >
              {plan.recommended && <span className="yoga-plan-ribbon">Most popular</span>}
              <header>
                <h3>{plan.name}</h3>
                <p>{plan.tagline}</p>
              </header>
              <div className="yoga-plan-price">
                <strong>{formatPrice(price, plan.currency)}</strong>
                <span>/{billingCycle === "monthly" ? "mo" : billingCycle === "quarterly" ? "quarter" : "yr"}</span>
              </div>
              {monthly && (
                <p className="yoga-plan-equiv">≈ {formatPrice(monthly, plan.currency)} / month</p>
              )}
              <ul className="yoga-plan-features">
                {plan.features.map((f, i) => (
                  <li key={i}>
                    <Icon name="check" size={14} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                className={`cc-cta cc-cta-primary yoga-plan-cta`}
                disabled={isActive || subscribingPlan === plan.id}
                onClick={() => onSubscribe(plan.id)}
              >
                {isActive ? "Current plan" : subscribingPlan === plan.id ? "Activating…" : "Subscribe"}
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
};

const SubscribeConfirm = ({ plan, billingCycle }) => {
  if (!plan) return null;
  const price =
    billingCycle === "annual"
      ? plan.annualPrice
      : billingCycle === "quarterly"
      ? plan.quarterlyPrice
      : plan.monthlyPrice;

  return (
    <div className="yoga-confirm">
      <header>
        <h3>{plan.name}</h3>
        <p>{plan.tagline}</p>
      </header>
      <div className="yoga-confirm-row">
        <span>Plan</span>
        <strong>{plan.name}</strong>
      </div>
      <div className="yoga-confirm-row">
        <span>Cycle</span>
        <strong>{billingCycle}</strong>
      </div>
      <div className="yoga-confirm-row total">
        <span>Total due</span>
        <strong>{formatPrice(price, plan.currency)}</strong>
      </div>
      <ul className="yoga-plan-features">
        {plan.features.map((f, i) => (
          <li key={i}>
            <Icon name="check" size={14} />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <p className="yoga-confirm-note">
        This is a demo — no payment is processed. Subscription activates immediately for testing.
      </p>
    </div>
  );
};

const LibraryPanel = ({ enrollments, loading, onRefresh, onCancel, onBrowse, subscription, activePlan }) => (
  <>
    <div className="cc-action-bar">
      <button className="cc-cta cc-cta-primary" onClick={onBrowse}>
        <Icon name="sparkles" /> Browse classes
      </button>
      <button className="cc-cta cc-cta-ghost" onClick={onRefresh}>Refresh</button>
      <div className="cc-action-spacer" />
      {subscription && activePlan && (
        <Pill tone="success">{activePlan.name} subscriber</Pill>
      )}
      <Pill tone="gold">{enrollments.length} enrollment{enrollments.length !== 1 ? "s" : ""}</Pill>
    </div>

    <Section title="Your yoga & meditation library" subtitle="Recorded sessions stay forever. Live classes show your schedule.">
      {loading && !enrollments.length ? (
        <div className="cc-loading">Loading library…</div>
      ) : !enrollments.length ? (
        <Empty
          icon="🧘"
          title="Your library is empty"
          hint="Enroll in a class or activate a subscription to start your practice."
        />
      ) : (
        <div className="yoga-library-grid">
          {enrollments.map((e) => (
            <LibraryRow key={e._id} enrollment={e} onCancel={() => onCancel(e)} />
          ))}
        </div>
      )}
    </Section>
  </>
);

const LibraryRow = ({ enrollment, onCancel }) => {
  const cls = enrollment.yogaClass || {};
  const isLive = enrollment.format === "live";
  const scheduled = formatScheduledAt(enrollment.scheduledAt || cls.scheduledAt);

  return (
    <article className="yoga-library-card">
      <div
        className="yoga-library-thumb"
        style={cls.thumbnailUrl ? { backgroundImage: `url(${cls.thumbnailUrl})` } : undefined}
      >
        <span className={`yoga-badge yoga-badge-${enrollment.accessType === "subscription" ? "premium" : cls.type || "yoga"}`}>
          {enrollment.accessType === "subscription" ? "Subscription" : "Purchased"}
        </span>
        {isLive && <span className="yoga-badge yoga-badge-live">● LIVE</span>}
      </div>
      <div className="yoga-library-body">
        <h3>{cls.title || "Class"}</h3>
        <p>
          {cls.instructor?.name && <span>by {cls.instructor.name} · </span>}
          {cls.durationMinutes} min
        </p>
        <div className="yoga-library-meta">
          <Pill tone={enrollment.status === "active" ? "success" : enrollment.status === "completed" ? "gold" : "neutral"}>
            {enrollment.status}
          </Pill>
          {isLive && scheduled && (
            <span className="yoga-library-schedule">
              <Icon name="zap" size={12} /> {scheduled}
            </span>
          )}
        </div>
        <div className="yoga-library-actions">
          {isLive && cls.meetingLink ? (
            <a href={cls.meetingLink} target="_blank" rel="noreferrer" className="cc-cta cc-cta-primary">
              Join live
            </a>
          ) : !isLive && cls.recordingUrl ? (
            <a href={cls.recordingUrl} target="_blank" rel="noreferrer" className="cc-cta cc-cta-primary">
              Watch now
            </a>
          ) : null}
          {enrollment.status === "active" && (
            <button className="cc-cta cc-cta-ghost" onClick={onCancel}>Cancel</button>
          )}
        </div>
      </div>
    </article>
  );
};

export default YogaSection;
