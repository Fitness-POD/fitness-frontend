import React, { useEffect, useMemo, useState } from "react";
import { TabHeroBanner } from "../components/ImmersivePanel.jsx";
import { THEME_IMAGES } from "../constants/themeImages.js";
import DietPage from "./DietPage.jsx";
import NutritionPage from "./NutritionPage.jsx";
import OrderPage from "./OrderPage.jsx";
import MyOrdersPage from "./MyOrdersPage.jsx";
import { useFeatureFlags } from "../features/FeatureFlagsContext.jsx";
import { FeatureGate } from "../features/FeatureGate.jsx";
import { filterByFeature } from "../features/featureCatalog.js";

const SUB_TABS = [
  { id: "diet", label: "Diet plans", feature: "nutrition.diet" },
  { id: "tools", label: "Macros & analysis", feature: "nutrition.tools" },
  { id: "order", label: "Order meals", feature: "nutrition.orders" },
  { id: "orders", label: "My orders", feature: "nutrition.orders_history" },
];

export default function NutritionHub({ token }) {
  const { isEnabled } = useFeatureFlags();
  const visibleTabs = useMemo(
    () => filterByFeature(SUB_TABS, isEnabled, "diet"),
    [isEnabled]
  );
  const [subTab, setSubTab] = useState(visibleTabs[0]?.id || "diet");

  useEffect(() => {
    if (!visibleTabs.some((t) => t.id === subTab)) {
      setSubTab(visibleTabs[0]?.id || "diet");
    }
  }, [visibleTabs, subTab]);

  return (
    <div className="tab-immersive-wrap">
      <TabHeroBanner
        eyebrow="Nutrition"
        title="FUEL YOUR BODY RIGHT"
        subtitle="AI diet plans · macro tools · healthy meal delivery"
        image={THEME_IMAGES.dietHero}
      />

      <div className="tab-immersive-body">
        <nav className="nutrition-hub-tabs" aria-label="Nutrition sections">
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`nutrition-hub-tab${subTab === t.id ? " active" : ""}`}
              onClick={() => setSubTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="nutrition-hub-content glass-panel">
          {subTab === "diet" && (
            <FeatureGate feature="nutrition.diet">
              <DietPage token={token} embedded />
            </FeatureGate>
          )}
          {subTab === "tools" && (
            <FeatureGate feature="nutrition.tools">
              <NutritionPage token={token} embedded />
            </FeatureGate>
          )}
          {subTab === "order" && (
            <FeatureGate feature="nutrition.orders">
              <OrderPage token={token} embedded />
            </FeatureGate>
          )}
          {subTab === "orders" && (
            <FeatureGate feature="nutrition.orders_history">
              <MyOrdersPage token={token} embedded />
            </FeatureGate>
          )}
        </div>
      </div>
    </div>
  );
}
