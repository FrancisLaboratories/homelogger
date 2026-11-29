import React, { lazy, Suspense } from "react";
import { Routes, Route, useLocation } from "react-router";
import { Helmet } from "react-helmet-async";
import MyNavbar from "@/components/Navbar";
import ImportOverlay from "@/components/ImportOverlay";
import { APP_VERSION } from "./version";

const HomePage = lazy(() => import("./pages/HomePage"));
const AppliancesPage = lazy(() => import("./pages/AppliancesPage"));
const AppliancePage = lazy(() => import("./pages/AppliancePage"));
const SpacePage = lazy(() => import("./pages/SpacePage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

const getPageName = (p: string) => {
  if (!p || p === "/") return "Home";
  const first = p.split("/").filter(Boolean)[0] || "Home";
  return first
    .split(/[-_]/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

const App: React.FC = () => {
  const location = useLocation();
  const pageName = getPageName(location.pathname);

  return (
    <>
      <Helmet>
        <title>{`HomeLogger | ${pageName}`}</title>
      </Helmet>
      <ImportOverlay />
      <div className="container">
        <MyNavbar />
        <main style={{ marginTop: 18 }}>
          <Suspense
            fallback={
              <div className="d-flex justify-content-center py-4" role="status">
                <span className="spinner-border" aria-hidden="true" />
                <span className="visually-hidden">Loading page…</span>
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/appliances" element={<AppliancesPage />} />
              <Route path="/appliance" element={<AppliancePage />} />

              <Route
                path="/building-exterior"
                element={
                  <SpacePage
                    spaceType="BuildingExterior"
                    title="Building Exterior"
                  />
                }
              />
              <Route
                path="/building-interior"
                element={
                  <SpacePage
                    spaceType="BuildingInterior"
                    title="Building Interior"
                  />
                }
              />
              <Route
                path="/electrical"
                element={
                  <SpacePage spaceType="Electrical" title="Electrical" />
                }
              />
              <Route
                path="/hvac"
                element={<SpacePage spaceType="HVAC" title="HVAC" />}
              />
              <Route
                path="/plumbing"
                element={<SpacePage spaceType="Plumbing" title="Plumbing" />}
              />
              <Route
                path="/yard"
                element={<SpacePage spaceType="Yard" title="Yard" />}
              />

              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<div>Not found</div>} />
            </Routes>
          </Suspense>
        </main>
        <footer style={{ padding: "12px 0", marginTop: "24px" }}>
          <div
            style={{
              textAlign: "center",
              color: "#6c757d",
              fontSize: "0.9rem",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <img
                src="/logoname.png"
                alt="HomeLogger"
                style={{ height: 22 }}
              />
              <span>v{APP_VERSION}</span>
              <a
                href="https://github.com/FrancisLaboratories/homelogger"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  color: "#6c757d",
                  textDecoration: "none",
                  marginLeft: 8,
                }}
              >
                <img
                  src="/github.png"
                  alt="GitHub"
                  style={{ width: 16, height: 16, marginLeft: 6 }}
                />
              </a>
            </span>
          </div>
          <div
            style={{
              textAlign: "center",
              color: "#6c757d",
              fontSize: "0.8rem",
              marginTop: "4px",
            }}
          >
            Made with &#x2665; in Detroit
          </div>
        </footer>
      </div>
    </>
  );
};

export default App;
