import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Section, Empty, Icon, Pill, Modal, StatCard } from "../commandCenter/components/Primitives.jsx";

const SORT_OPTS = [
  { id: "rating", label: "Top rated" },
  { id: "price_low", label: "Price: low → high" },
  { id: "price_high", label: "Price: high → low" },
  { id: "experience", label: "Most experienced" },
];

const MODE_FILTER_OPTS = [
  { id: "", label: "Any service mode" },
  { id: "video_consultation", label: "Video consultation" },
  { id: "home_visit", label: "Home visit" },
  { id: "clinic_visit", label: "Clinic visit" },
];

const SERVICE_MODE_META = {
  video_consultation: { label: "Video Consult", icon: "sparkles", color: "linear-gradient(135deg, #6366f1, #06b6d4)" },
  home_visit: { label: "Home Visit", icon: "shield", color: "linear-gradient(135deg, #22c55e, #06b6d4)" },
  clinic_visit: { label: "Clinic Visit", icon: "heart", color: "linear-gradient(135deg, #ec4899, #f97316)" },
};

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

const weekday = (idx) =>
  ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][idx] || `Day ${idx}`;

const PhysioSection = ({ api, notify, onBookingCreated }) => {
  const [specializations, setSpecializations] = useState([]);
  const [serviceModes, setServiceModes] = useState([]);
  const [physios, setPhysios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    specialization: "",
    serviceMode: "",
    city: "",
    search: "",
    sort: "rating",
  });
  const [selected, setSelected] = useState(null);
  const [bookingTarget, setBookingTarget] = useState(null);
  const [bookingForm, setBookingForm] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const seededRef = useRef(false);
  const inFlight = useRef(false);

  const loadMeta = useCallback(async () => {
    try {
      const data = await api.physioMeta();
      setSpecializations(data.specializations || []);
      setServiceModes(data.serviceModes || []);
    } catch (e) {
      notify(e.response?.data?.msg || "Could not load physio metadata");
    }
  }, [api, notify]);

  const loadPhysios = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const data = await api.listPhysios(params);
      let list = data.physios || [];

      if (!list.length && !seededRef.current) {
        seededRef.current = true;
        try {
          await api.seedPhysios(false);
          const retry = await api.listPhysios(params);
          list = retry.physios || [];
        } catch {
          // seeding requires writable DB; ignore on failure
        }
      }
      setPhysios(list);
    } catch (e) {
      if (e.response?.status !== 429) {
        notify(e.response?.data?.msg || "Failed to load physiotherapists");
      }
    } finally {
      setLoading(false);
      inFlight.current = false;
    }
  }, [api, filters, notify]);

  useEffect(() => { loadMeta(); }, [loadMeta]);
  useEffect(() => { loadPhysios(); }, [loadPhysios]);

  const openProfile = async (physio) => {
    setSelected({ physio, reviews: [], loading: true });
    try {
      const data = await api.getPhysio(physio._id);
      setSelected({ physio: data.physio, reviews: data.reviews || [], loading: false });
    } catch (e) {
      notify(e.response?.data?.msg || "Could not load physio profile");
      setSelected(null);
    }
  };

  const openBooking = (physio, pricingIndex = 0) => {
    const plan = physio.pricing?.[pricingIndex];
    if (!plan) {
      notify("This physiotherapist has no plans configured yet.");
      return;
    }
    setBookingTarget(physio);
    setBookingForm({
      pricingIndex,
      condition: "",
      painLevel: "",
      notes: "",
      preferredDate: "",
      preferredTime: "",
      visitAddress: "",
      visitCity: physio.city || "",
      visitPincode: "",
    });
  };

  const submitBooking = async (e) => {
    e?.preventDefault?.();
    if (!bookingTarget || !bookingForm) return;
    const plan = bookingTarget.pricing?.[bookingForm.pricingIndex];
    if (!plan) {
      notify("Pick a plan to continue.", "warn");
      return;
    }
    if (plan.serviceMode === "home_visit" && !bookingForm.visitAddress.trim()) {
      notify("Home visit needs an address.", "warn");
      return;
    }
    setSubmitting(true);
    try {
      const result = await api.bookPhysio(bookingTarget._id, {
        pricingIndex: Number(bookingForm.pricingIndex),
        condition: bookingForm.condition,
        painLevel: bookingForm.painLevel || null,
        notes: bookingForm.notes,
        preferredDate: bookingForm.preferredDate || null,
        preferredTime: bookingForm.preferredTime || null,
        visitAddress: bookingForm.visitAddress,
        visitCity: bookingForm.visitCity,
        visitPincode: bookingForm.visitPincode,
      });
      notify(
        `Booked ${result.physioName} — ${result.serviceModeLabel}. We'll be in touch!`,
        "success"
      );
      setBookingTarget(null);
      onBookingCreated?.();
    } catch (err) {
      notify(
        err.response?.data?.error ||
          err.response?.data?.msg ||
          "Booking failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const updateFilter = (k, v) => setFilters((p) => ({ ...p, [k]: v }));

  const featured = useMemo(
    () => physios.filter((p) => p.isFeatured).slice(0, 3),
    [physios]
  );

  return (
    <>
      <div className="svc-hero svc-hero-physio">
        <div>
          <h2>Heal smarter, recover faster</h2>
          <p>Licensed physiotherapists for injury recovery, posture correction, sports rehab, and post-op care — at home or online.</p>
        </div>
        <div className="svc-hero-meta">
          <Pill tone="success">
            <Icon name="shield" size={14} /> {physios.length} licensed physios
          </Pill>
        </div>
      </div>

      <div className="svc-mode-strip">
        {Object.entries(SERVICE_MODE_META).map(([id, meta]) => {
          const active = filters.serviceMode === id;
          return (
            <button
              key={id}
              type="button"
              className={`svc-mode-card${active ? " active" : ""}`}
              onClick={() => updateFilter("serviceMode", active ? "" : id)}
              style={{ "--svc-mode-color": meta.color }}
            >
              <span className="svc-mode-icon"><Icon name={meta.icon} /></span>
              <span className="svc-mode-label">{meta.label}</span>
            </button>
          );
        })}
      </div>

      <div className="svc-category-rail">
        <button
          type="button"
          className={`svc-category-chip${!filters.specialization ? " active" : ""}`}
          onClick={() => updateFilter("specialization", "")}
          style={{ "--svc-chip-color": "linear-gradient(135deg, #6366f1, #06b6d4)" }}
        >
          <span className="svc-category-icon"><Icon name="sparkles" /></span>
          <div className="svc-category-meta">
            <span className="svc-category-label">All Specializations</span>
            <span className="svc-category-desc">Browse every area</span>
          </div>
        </button>
        {specializations.map((sp) => (
          <button
            key={sp.id}
            type="button"
            className={`svc-category-chip${filters.specialization === sp.id ? " active" : ""}`}
            onClick={() => updateFilter("specialization", sp.id)}
            style={{ "--svc-chip-color": sp.color }}
          >
            <span className="svc-category-icon"><Icon name={sp.icon} /></span>
            <div className="svc-category-meta">
              <span className="svc-category-label">{sp.label}</span>
              <span className="svc-category-desc">{sp.description}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="svc-filter-bar">
        <div className="svc-search">
          <Icon name="sparkles" size={16} />
          <input
            placeholder="Search physios, conditions, cities…"
            value={filters.search}
            onChange={(e) => updateFilter("search", e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadPhysios()}
          />
          <button type="button" onClick={loadPhysios}>Search</button>
        </div>
        <select value={filters.serviceMode} onChange={(e) => updateFilter("serviceMode", e.target.value)}>
          {MODE_FILTER_OPTS.map((m) => (
            <option key={m.id || "any"} value={m.id}>{m.label}</option>
          ))}
        </select>
        <input
          className="svc-text-input"
          placeholder="City"
          value={filters.city}
          onChange={(e) => updateFilter("city", e.target.value)}
        />
        <select value={filters.sort} onChange={(e) => updateFilter("sort", e.target.value)}>
          {SORT_OPTS.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>

      {!!featured.length && !filters.specialization && !filters.search && (
        <Section title="Top physiotherapists" subtitle="Featured by our team this month">
          <div className="svc-featured-grid">
            {featured.map((p) => (
              <FeaturedPhysio key={p._id} physio={p} onOpen={() => openProfile(p)} onBook={() => openBooking(p)} />
            ))}
          </div>
        </Section>
      )}

      <Section
        title={filters.specialization
          ? specializations.find((s) => s.id === filters.specialization)?.label || "Physiotherapists"
          : "All physiotherapists"}
        subtitle={loading ? "Loading…" : `${physios.length} match${physios.length === 1 ? "" : "es"}`}
      >
        {loading && !physios.length ? (
          <div className="cc-loading">Loading physios…</div>
        ) : !physios.length ? (
          <Empty icon="🩺" title="No physios match those filters" hint="Try clearing filters or another specialization." />
        ) : (
          <div className="svc-trainer-grid">
            {physios.map((p) => (
              <PhysioCard
                key={p._id}
                physio={p}
                onOpen={() => openProfile(p)}
                onBook={() => openBooking(p)}
              />
            ))}
          </div>
        )}
      </Section>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.physio?.name || "Physiotherapist"}
        size="lg"
      >
        {selected && (
          <PhysioProfile
            data={selected}
            serviceModes={serviceModes}
            onBook={(idx) => {
              setSelected(null);
              openBooking(selected.physio, idx);
            }}
          />
        )}
      </Modal>

      <Modal
        open={!!bookingTarget}
        onClose={() => setBookingTarget(null)}
        title={bookingTarget ? `Book ${bookingTarget.name}` : "Book physiotherapist"}
        size="md"
        footer={
          <>
            <button className="cc-cta cc-cta-ghost" onClick={() => setBookingTarget(null)}>Cancel</button>
            <button
              className="cc-cta cc-cta-primary"
              onClick={submitBooking}
              disabled={submitting}
            >
              {submitting ? "Booking…" : "Confirm booking"}
            </button>
          </>
        }
      >
        {bookingTarget && bookingForm && (
          <PhysioBookingForm
            physio={bookingTarget}
            form={bookingForm}
            setForm={setBookingForm}
            onSubmit={submitBooking}
          />
        )}
      </Modal>
    </>
  );
};

const PhysioCard = ({ physio, onOpen, onBook }) => (
  <article className="svc-trainer-card">
    <div
      className="svc-trainer-cover"
      style={physio.coverImageUrl ? { backgroundImage: `url(${physio.coverImageUrl})` } : undefined}
    >
      {physio.isFeatured && <span className="svc-featured-badge">Top Rated</span>}
    </div>
    <div className="svc-trainer-body">
      <div className="svc-trainer-head">
        <div className="svc-trainer-avatar">
          {physio.avatarUrl ? <img src={physio.avatarUrl} alt={physio.name} /> : <span>{(physio.name || "?").charAt(0)}</span>}
        </div>
        <div className="svc-trainer-meta">
          <h3>{physio.name}</h3>
          <p>{physio.headline}</p>
          <div className="svc-trainer-stats">
            <span className="svc-rating">
              <Stars value={physio.rating} />
              <strong>{physio.rating?.toFixed(1) || "—"}</strong>
              <span className="svc-rating-count">({physio.reviewCount || 0})</span>
            </span>
            <span className="svc-dot" />
            <span>{physio.yearsOfExperience}+ yrs</span>
            <span className="svc-dot" />
            <span>{physio.city || "Online"}</span>
          </div>
        </div>
      </div>
      <div className="svc-trainer-tags">
        {(physio.specializationLabels || []).slice(0, 3).map((label) => (
          <span key={label} className="svc-tag">{label}</span>
        ))}
        {physio.isOnline && <span className="svc-tag svc-tag-online">Video</span>}
        {physio.isHomeVisit && <span className="svc-tag svc-tag-home">Home visit</span>}
        {physio.isClinicVisit && <span className="svc-tag svc-tag-inperson">Clinic</span>}
      </div>
      <div className="svc-trainer-foot">
        <div>
          <span className="svc-price-label">Starts from</span>
          <span className="svc-price-value">{formatPrice(physio.minPrice)}</span>
        </div>
        <div className="svc-trainer-actions">
          <button className="cc-cta cc-cta-ghost" onClick={onOpen}>View profile</button>
          <button className="cc-cta cc-cta-primary" onClick={onBook}>Book</button>
        </div>
      </div>
    </div>
  </article>
);

const FeaturedPhysio = ({ physio, onOpen, onBook }) => (
  <article className="svc-featured-card" onClick={onOpen}>
    <div
      className="svc-featured-cover"
      style={physio.coverImageUrl ? { backgroundImage: `url(${physio.coverImageUrl})` } : undefined}
    />
    <div className="svc-featured-body">
      <div className="svc-featured-row">
        <div className="svc-trainer-avatar lg">
          {physio.avatarUrl ? <img src={physio.avatarUrl} alt={physio.name} /> : <span>{(physio.name || "?").charAt(0)}</span>}
        </div>
        <div>
          <h3>{physio.name}</h3>
          <p>{physio.headline}</p>
        </div>
      </div>
      <div className="svc-featured-stats">
        <span><Stars value={physio.rating} /> {physio.rating?.toFixed(1)}</span>
        <span>{physio.reviewCount} reviews</span>
        <span>{physio.patientsHelped}+ patients</span>
      </div>
      <div className="svc-featured-foot">
        <span className="svc-price-value">{formatPrice(physio.minPrice)}</span>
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

const PhysioProfile = ({ data, serviceModes, onBook }) => {
  const { physio, reviews, loading } = data;
  if (loading) return <div className="cc-loading">Loading profile…</div>;
  if (!physio) return null;

  return (
    <div className="svc-profile">
      <div
        className="svc-profile-cover"
        style={physio.coverImageUrl ? { backgroundImage: `url(${physio.coverImageUrl})` } : undefined}
      />
      <div className="svc-profile-head">
        <div className="svc-trainer-avatar xl">
          {physio.avatarUrl ? <img src={physio.avatarUrl} alt={physio.name} /> : <span>{(physio.name || "?").charAt(0)}</span>}
        </div>
        <div className="svc-profile-title">
          <h3>{physio.name}</h3>
          <p>{physio.headline}</p>
          <div className="svc-trainer-stats">
            <span className="svc-rating">
              <Stars value={physio.rating} />
              <strong>{physio.rating?.toFixed(1) || "—"}</strong>
              <span className="svc-rating-count">({physio.reviewCount || 0})</span>
            </span>
            <span className="svc-dot" />
            <span>{physio.yearsOfExperience}+ yrs exp</span>
            <span className="svc-dot" />
            <span>{physio.patientsHelped}+ patients</span>
            <span className="svc-dot" />
            <span>{physio.city}</span>
          </div>
          {physio.registrationNumber && (
            <div className="svc-reg-line">
              <Icon name="shield" size={12} />
              <span>Reg. {physio.registrationNumber}</span>
            </div>
          )}
        </div>
      </div>

      <div className="cc-grid-4 svc-profile-stats">
        <StatCard
          icon={<Icon name="trophy" />}
          label="Rating"
          value={physio.rating?.toFixed(1) || "—"}
          unit="/ 5"
          accent="linear-gradient(135deg, #facc15, #f97316)"
        />
        <StatCard
          icon={<Icon name="award" />}
          label="Reviews"
          value={physio.reviewCount || 0}
          accent="linear-gradient(135deg, #6366f1, #a855f7)"
        />
        <StatCard
          icon={<Icon name="zap" />}
          label="Experience"
          value={physio.yearsOfExperience}
          unit="yrs"
          accent="linear-gradient(135deg, #ef4444, #f97316)"
        />
        <StatCard
          icon={<Icon name="check-circle" />}
          label="Patients helped"
          value={physio.patientsHelped}
          accent="linear-gradient(135deg, #22c55e, #06b6d4)"
        />
      </div>

      <Section title="Available service modes">
        <div className="svc-mode-summary">
          {physio.isOnline && (
            <div className="svc-mode-summary-item" style={{ "--svc-mode-color": SERVICE_MODE_META.video_consultation.color }}>
              <span><Icon name="sparkles" /></span>
              <div>
                <strong>Video consultation</strong>
                <p>Connect online from anywhere</p>
              </div>
            </div>
          )}
          {physio.isHomeVisit && (
            <div className="svc-mode-summary-item" style={{ "--svc-mode-color": SERVICE_MODE_META.home_visit.color }}>
              <span><Icon name="shield" /></span>
              <div>
                <strong>Home visit</strong>
                <p>Within {physio.serviceAreaKm} km of {physio.city}</p>
              </div>
            </div>
          )}
          {physio.isClinicVisit && (
            <div className="svc-mode-summary-item" style={{ "--svc-mode-color": SERVICE_MODE_META.clinic_visit.color }}>
              <span><Icon name="heart" /></span>
              <div>
                <strong>Clinic visit</strong>
                <p>{physio.clinicAddress || physio.city}</p>
              </div>
            </div>
          )}
        </div>
      </Section>

      {physio.bio && (
        <Section title="About">
          <p className="svc-bio">{physio.bio}</p>
        </Section>
      )}

      {!!(physio.conditionsTreated || []).length && (
        <Section title="Conditions treated">
          <div className="svc-condition-tags">
            {physio.conditionsTreated.map((c, i) => (
              <span key={`${c}-${i}`} className="svc-condition-tag">{c}</span>
            ))}
          </div>
        </Section>
      )}

      <Section title="Plans & pricing" subtitle="Pick the format that works for you.">
        <div className="svc-pricing-grid">
          {(physio.pricing || []).map((p, idx) => {
            const meta = SERVICE_MODE_META[p.serviceMode] || {};
            const modeLabel =
              serviceModes.find((m) => m.id === p.serviceMode)?.label || p.serviceMode;
            return (
              <button
                key={`${p.serviceMode}-${idx}`}
                type="button"
                className="svc-pricing-card"
                onClick={() => onBook(idx)}
                style={{ "--svc-mode-color": meta.color }}
              >
                <header>
                  <h4>{p.name}</h4>
                  <Pill tone="success">{modeLabel}</Pill>
                </header>
                <div className="svc-price-large">{formatPrice(p.price, p.currency)}</div>
                <ul>
                  {p.sessionsIncluded > 1 ? <li>{p.sessionsIncluded} sessions included</li> : null}
                  {p.durationMinutes ? <li>{p.durationMinutes} min / session</li> : null}
                  {p.description ? <li>{p.description}</li> : null}
                </ul>
                <span className="svc-pricing-cta">Book this plan →</span>
              </button>
            );
          })}
        </div>
      </Section>

      {!!(physio.qualifications || []).length && (
        <Section title="Qualifications">
          <ul className="svc-cert-list">
            {physio.qualifications.map((q, i) => (
              <li key={`${q.degree}-${i}`}>
                <span><Icon name="award" size={14} /></span>
                <div>
                  <strong>{q.degree}</strong>
                  <p>{q.institution}{q.year ? ` · ${q.year}` : ""}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {!!(physio.certifications || []).length && (
        <Section title="Certifications">
          <ul className="svc-cert-list">
            {physio.certifications.map((c, i) => (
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

      {!!(physio.availability || []).length && (
        <Section title="Available slots" subtitle="Times shown in trainer's local time.">
          <div className="svc-slots-grid">
            {physio.availability.map((slot, i) => (
              <div key={i} className="svc-slot">
                <span className="svc-slot-day">{weekday(slot.dayOfWeek)}</span>
                <span className="svc-slot-time">{slot.startTime} – {slot.endTime}</span>
                <div className="svc-slot-modes">
                  {(slot.modes || []).map((m) => (
                    <span key={m} className="svc-slot-mode-tag">
                      {SERVICE_MODE_META[m]?.label || m}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {!!(physio.caseStudies || []).length && (
        <Section title="Patient outcomes" subtitle="Real recovery stories from past patients.">
          <div className="svc-gallery">
            {physio.caseStudies.map((g, i) => (
              <article key={i} className="svc-gallery-card">
                <div className="svc-gallery-images">
                  <figure>
                    {g.beforeImageUrl ? <img src={g.beforeImageUrl} alt={`${g.condition} before`} /> : <div className="svc-placeholder">Before</div>}
                    <figcaption>Before</figcaption>
                  </figure>
                  <figure>
                    {g.afterImageUrl ? <img src={g.afterImageUrl} alt={`${g.condition} after`} /> : <div className="svc-placeholder">After</div>}
                    <figcaption>After · {g.durationWeeks}w</figcaption>
                  </figure>
                </div>
                <div className="svc-gallery-meta">
                  <h4>{g.headline}</h4>
                  <p>{g.description}</p>
                  <span>— {g.condition}</span>
                </div>
              </article>
            ))}
          </div>
        </Section>
      )}

      <Section title="Patient reviews" subtitle={`${reviews.length} review${reviews.length === 1 ? "" : "s"}`}>
        {!reviews.length ? (
          <Empty icon="💬" title="No reviews yet" hint="Be the first to share a recovery story." />
        ) : (
          <div className="svc-reviews">
            {reviews.map((r) => (
              <div key={r._id} className="svc-review">
                <div className="svc-review-head">
                  <strong>{r.patientName}</strong>
                  <Stars value={r.rating} />
                  {r.isVerified && <Pill tone="success">Verified patient</Pill>}
                </div>
                {r.title && <h5>{r.title}</h5>}
                {r.comment && <p>{r.comment}</p>}
                {r.condition && <p className="svc-review-transform">Condition: {r.condition}</p>}
                {r.outcome && <p className="svc-review-transform">Outcome: {r.outcome}</p>}
                <span className="svc-review-date">{new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
};

const PhysioBookingForm = ({ physio, form, setForm, onSubmit }) => {
  const plans = physio.pricing || [];
  const selectedPlan = plans[form.pricingIndex] || plans[0];
  const isHome = selectedPlan?.serviceMode === "home_visit";

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  return (
    <form className="svc-book-form" onSubmit={onSubmit}>
      <div className="svc-book-summary">
        <div className="svc-trainer-avatar md">
          {physio.avatarUrl ? <img src={physio.avatarUrl} alt={physio.name} /> : <span>{(physio.name || "?").charAt(0)}</span>}
        </div>
        <div>
          <strong>{physio.name}</strong>
          <p>{physio.headline}</p>
        </div>
      </div>

      <label className="svc-field">
        <span>Choose plan *</span>
        <div className="svc-plan-options">
          {plans.map((p, idx) => {
            const meta = SERVICE_MODE_META[p.serviceMode] || {};
            return (
              <button
                key={idx}
                type="button"
                className={`svc-plan-option${Number(form.pricingIndex) === idx ? " active" : ""}`}
                onClick={() => update("pricingIndex", idx)}
              >
                <span className="svc-plan-label">{p.name}</span>
                <span className="svc-plan-price">{formatPrice(p.price, p.currency)}</span>
                <span className="svc-plan-desc">
                  {meta.label || p.serviceMode} · {p.durationMinutes} min{p.sessionsIncluded > 1 ? ` · ${p.sessionsIncluded} sessions` : ""}
                </span>
              </button>
            );
          })}
        </div>
      </label>

      <label className="svc-field">
        <span>What's the issue?</span>
        <input
          placeholder="e.g. ACL rehab, lower-back pain, post-natal recovery"
          value={form.condition}
          onChange={(e) => update("condition", e.target.value)}
        />
      </label>

      <div className="svc-grid-2">
        <label className="svc-field">
          <span>Pain level (0–10)</span>
          <input
            type="number" min={0} max={10}
            placeholder="e.g. 6"
            value={form.painLevel}
            onChange={(e) => update("painLevel", e.target.value)}
          />
        </label>
        <label className="svc-field">
          <span>Preferred date</span>
          <input
            type="date"
            value={form.preferredDate}
            onChange={(e) => update("preferredDate", e.target.value)}
          />
        </label>
      </div>

      <label className="svc-field">
        <span>Preferred time</span>
        <input
          type="time"
          value={form.preferredTime}
          onChange={(e) => update("preferredTime", e.target.value)}
        />
      </label>

      {isHome && (
        <>
          <label className="svc-field">
            <span>Visit address *</span>
            <textarea
              rows={2}
              placeholder="House / flat, street, landmark"
              value={form.visitAddress}
              onChange={(e) => update("visitAddress", e.target.value)}
              required
            />
          </label>
          <div className="svc-grid-2">
            <label className="svc-field">
              <span>City</span>
              <input value={form.visitCity} onChange={(e) => update("visitCity", e.target.value)} />
            </label>
            <label className="svc-field">
              <span>Pincode</span>
              <input value={form.visitPincode} onChange={(e) => update("visitPincode", e.target.value)} />
            </label>
          </div>
        </>
      )}

      <label className="svc-field">
        <span>Notes (optional)</span>
        <textarea
          rows={3}
          placeholder="Recent scans, medications, anything we should know?"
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

export default PhysioSection;
