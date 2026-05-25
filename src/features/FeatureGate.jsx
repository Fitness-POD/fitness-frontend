import React from "react";
import { useFeatureFlags } from "./FeatureFlagsContext.jsx";
import "./featureFlags.css";

export default function FeatureLocked({ feature, title, hint }) {
  const { getLabel, subscriptionTier } = useFeatureFlags();
  const label = title || getLabel(feature) || "This feature";

  return (
    <div className="ff-locked">
      <div className="ff-locked-icon" aria-hidden="true">🔒</div>
      <h3>{label} is not on your plan</h3>
      <p>
        {hint || `Upgrade your subscription to unlock this. Current plan: ${subscriptionTier}.`}
      </p>
    </div>
  );
}

export function FeatureGate({ feature, children, fallback = null }) {
  const { isEnabled, loading } = useFeatureFlags();

  if (loading) return children;
  if (!feature || isEnabled(feature)) return children;
  return fallback ?? <FeatureLocked feature={feature} />;
}
