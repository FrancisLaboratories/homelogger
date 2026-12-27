import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Alert, Button, Row } from "react-bootstrap";
import AddApplianceModal from "@/components/AddApplianceModal";
import ApplianceCard from "@/components/ApplianceCard";
import BlankCard from "@/components/BlankCard";
import { SERVER_URL } from "@/config";

interface Appliance {
  id: number;
  applianceName: string;
  manufacturer: string;
  modelNumber: string;
  serialNumber: string;
  yearPurchased: string;
  purchasePrice: string;
  location: string;
  type: string;
}

const appliancesUrl = `${SERVER_URL}/appliances`;
const appliancesAddUrl = `${SERVER_URL}/appliances/add`;

const AppliancesPage: React.FC = () => {
  const [appliances, setAppliances] = useState<Appliance[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const navigate = useNavigate();

  const loadAppliances = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch(appliancesUrl, { signal });
      if (!response.ok) throw new Error("Request failed");
      const data: Appliance[] = await response.json();
      if (!Array.isArray(data)) throw new Error("Invalid response");
      if (!signal?.aborted) setAppliances(data);
    } catch {
      if (!signal?.aborted) {
        setLoadError(
          "We couldn't load your appliances. Check your connection and try again.",
        );
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => loadAppliances(controller.signal));
    return () => controller.abort();
  }, [loadAppliances]);

  const handleSave = async (
    applianceName: string,
    manufacturer: string,
    modelNumber: string,
    serialNumber: string,
    yearPurchased: string,
    purchasePrice: string,
    location: string,
    type: string,
  ) => {
    const newAppliance = {
      applianceName,
      manufacturer,
      modelNumber,
      serialNumber,
      yearPurchased,
      purchasePrice,
      location,
      type,
    };
    try {
      const response = await fetch(appliancesAddUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newAppliance),
      });

      if (!response.ok) {
        throw new Error(
          "We couldn't save this appliance. Your details are still here; please try again.",
        );
      }

      const addedAppliance = await response.json();
      setAppliances((prevAppliances) => [...prevAppliances, addedAppliance]);
    } catch (error) {
      throw error instanceof Error
        ? error
        : new Error(
            "We couldn't save this appliance. Your details are still here; please try again.",
          );
    }
  };

  return (
    <div>
      <h4 id="maintext">Appliances</h4>
      {loadError && (
        <Alert variant="danger" role="alert">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <span>{loadError}</span>
            <Button
              variant="outline-danger"
              size="sm"
              onClick={() => {
                setIsLoading(true);
                setLoadError("");
                void loadAppliances();
              }}
              disabled={isLoading}
            >
              {isLoading ? "Trying again…" : "Try again"}
            </Button>
          </div>
        </Alert>
      )}
      {isLoading && (
        <div role="status" className="text-muted mb-3">
          Loading your appliances…
        </div>
      )}
      <Row
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "flex-start",
          padding: "0",
        }}
      >
        {appliances.map((a) => (
          <div key={a.id} style={{ flex: "0 0 18rem", margin: "0.25rem" }}>
            <ApplianceCard
              id={a.id}
              applianceName={a.applianceName}
              location={a.location}
              type={a.type}
              onClick={() => navigate(`/appliance?id=${a.id}`)}
            />
          </div>
        ))}
        {!isLoading && !loadError && (
          <div style={{ flex: "0 0 18rem", margin: "0.25rem" }}>
            <BlankCard onClick={() => setShowAdd(true)} />
          </div>
        )}
      </Row>

      <AddApplianceModal
        show={showAdd}
        handleClose={() => setShowAdd(false)}
        handleSave={handleSave}
      />
    </div>
  );
};

export default AppliancesPage;
