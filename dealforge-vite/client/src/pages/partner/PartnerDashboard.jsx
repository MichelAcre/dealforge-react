import { useState, useEffect, useCallback } from "react";
import { api } from "../../services/api";
import PartnerOverview from "./PartnerOverview";
import PartnerPromotions from "./PartnerPromotions";
import PartnerCodes from "./PartnerCodes";
import PartnerReports from "./PartnerReports";
import PartnerSettings from "./PartnerSettings";

const getArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

export default function PartnerDashboard({ activeTab = "dashboard", onNavigate }) {
  const [codes, setCodes] = useState([]);
  const [games, setGames] = useState([]);
  const [stores, setStores] = useState([]);
  const [loadingStores, setLoadingStores] = useState(true);
  const [storeError, setStoreError] = useState("");

  const loadCodes = useCallback(async () => {
    const response = await api.getPromoCodes();
    setCodes(getArray(response));
  }, []);

  useEffect(() => {
    const loadData = async () => {
      const [codesResult, gamesResult, storesResult] =
        await Promise.allSettled([
          api.getPromoCodes(),
          api.getGames(),
          api.getStores(),
        ]);

      if (codesResult.status === "fulfilled") {
        setCodes(getArray(codesResult.value));
      } else {
        console.error("Erro ao carregar Promo Codes:", codesResult.reason);
      }

      if (gamesResult.status === "fulfilled") {
        setGames(getArray(gamesResult.value));
      } else {
        console.error("Erro ao carregar jogos:", gamesResult.reason);
      }

      if (storesResult.status === "fulfilled") {
        const storeList = getArray(storesResult.value).map((store) => ({
          ...store,
          id: Number(store.id),
        }));

        setStores(storeList);

        if (storeList.length === 0) {
          setStoreError("Nenhuma loja foi encontrada no banco de dados.");
        } else {
          setStoreError("");
        }
      } else {
        console.error("Erro ao carregar lojas:", storesResult.reason);
        setStoreError(
          storesResult.reason?.message || "Não foi possível carregar as lojas."
        );
      }

      setLoadingStores(false);
    };

    loadData();
  }, []);

  if (activeTab === "promotions") {
    return <PartnerPromotions codes={codes} />;
  }

  if (activeTab === "codes") {
    return (
      <PartnerCodes
        codes={codes}
        games={games}
        stores={stores}
        loadingStores={loadingStores}
        storeError={storeError}
        onReloadCodes={loadCodes}
      />
    );
  }

  if (activeTab === "reports") {
    return <PartnerReports codes={codes} />;
  }

  if (activeTab === "settings") {
    return <PartnerSettings />;
  }

  return <PartnerOverview codes={codes} onNavigate={onNavigate} />;
}