import React, { useState } from "react";
import { TabHeroBanner } from "../components/ImmersivePanel.jsx";
import { THEME_IMAGES } from "../constants/themeImages.js";
import DietPage from "./DietPage.jsx";
import NutritionPage from "./NutritionPage.jsx";
import OrderPage from "./OrderPage.jsx";
import MyOrdersPage from "./MyOrdersPage.jsx";

const SUB_TABS = [
  { id: "diet", label: "Diet plans" },
  { id: "tools", label: "Macros & analysis" },
  { id: "order", label: "Order meals" },
  { id: "orders", label: "My orders" },
];

export default function NutritionHub({ token }) {
  const [subTab, setSubTab] = useState("diet");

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
          {SUB_TABS.map((t) => (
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
          {subTab === "diet" && <DietPage token={token} embedded />}
          {subTab === "tools" && <NutritionPage token={token} embedded />}
          {subTab === "order" && <OrderPage token={token} embedded />}
          {subTab === "orders" && <MyOrdersPage token={token} embedded />}
        </div>
      </div>
    </div>
  );
}
