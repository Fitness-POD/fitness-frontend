import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createApiClient } from "../api/client.js";
import { userApi } from "../api/user.js";
import { buildDefaultFeatures, FEATURE_LABELS } from "./featureCatalog.js";

const FeatureFlagsContext = createContext(null);

export function FeatureFlagsProvider({ token, children }) {
  const [features, setFeatures] = useState(buildDefaultFeatures);
  const [subscriptionTier, setSubscriptionTier] = useState("free");
  const [loading, setLoading] = useState(Boolean(token));

  const refresh = useCallback(async () => {
    if (!token) {
      setFeatures(buildDefaultFeatures());
      setSubscriptionTier("free");
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const client = createApiClient(() => token);
      const data = await userApi(client).features();
      setFeatures({ ...buildDefaultFeatures(), ...(data.features || {}) });
      setSubscriptionTier(data.subscriptionTier || "free");
    } catch {
      setFeatures(buildDefaultFeatures());
      setSubscriptionTier("free");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const isEnabled = useCallback(
    (key) => Boolean(features?.[key]),
    [features]
  );

  const getLabel = useCallback((key) => FEATURE_LABELS[key] || key, []);

  const value = useMemo(
    () => ({
      features,
      subscriptionTier,
      loading,
      isEnabled,
      getLabel,
      refresh,
    }),
    [features, subscriptionTier, loading, isEnabled, getLabel, refresh]
  );

  return (
    <FeatureFlagsContext.Provider value={value}>
      {children}
    </FeatureFlagsContext.Provider>
  );
}

export function useFeatureFlags() {
  const ctx = useContext(FeatureFlagsContext);
  if (!ctx) {
    return {
      features: buildDefaultFeatures(),
      subscriptionTier: "free",
      loading: false,
      isEnabled: () => true,
      getLabel: (key) => FEATURE_LABELS[key] || key,
      refresh: () => {},
    };
  }
  return ctx;
}
