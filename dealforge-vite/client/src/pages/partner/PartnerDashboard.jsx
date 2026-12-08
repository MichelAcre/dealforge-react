import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import { filterPromoCodesByCreator } from "../../services/promoCodeUtils";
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
  const { user } = useAuth();
  const [codes, setCodes] = useState([]);
  const [games, setGames] = useState([]);
  const [stores, setStores] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [loadingCodes, setLoadingCodes] = useState(true);
  const [codesError, setCodesError] = useState("");
  const [codesRequestId, setCodesRequestId] = useState(0);
  const [loadingStores, setLoadingStores] = useState(true);
  const [storeError, setStoreError] = useState("");
  const [loadingPlatforms, setLoadingPlatforms] = useState(true);
  const [platformError, setPlatformError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .getMyPromoCodes()
      .then((response) => {
        if (active) setCodes(getArray(response));
      })
      .catch((error) => {
        if (!active) return;
        console.error("Erro ao carregar Promo Codes:", error);
        setCodesError(
          error?.message ||
            "Não foi possível carregar seus códigos promocionais.",
        );
      })
      .finally(() => {
        if (active) setLoadingCodes(false);
      });

    return () => {
      active = false;
    };
  }, [codesRequestId]);

  useEffect(() => {
    let active = true;

    const loadCatalog = async () => {
      const [gamesResult, storesResult, platformsResult] = await Promise.allSettled([
        api.getGames(),
        api.getStores(),
        api.getPlatforms(),
      ]);

      if (!active) return;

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
          storesResult.reason?.message || "Não foi possível carregar as lojas.",
        );
      }

      if (platformsResult.status === "fulfilled") {
        setPlatforms(
          getArray(platformsResult.value).map((platform) => ({
            ...platform,
            id: Number(platform.id),
          })),
        );
        setPlatformError("");
      } else {
        console.error("Erro ao carregar plataformas:", platformsResult.reason);
        setPlatformError(
          platformsResult.reason?.message ||
            "Não foi possível carregar as plataformas.",
        );
      }

      setLoadingStores(false);
      setLoadingPlatforms(false);
    };

    loadCatalog();

    return () => {
      active = false;
    };
  }, []);

  const reloadCodes = () => {
    setLoadingCodes(true);
    setCodesError("");
    setCodesRequestId((value) => value + 1);
  };

  const myCodes = useMemo(
    () => filterPromoCodesByCreator(codes, user?.id),
    [codes, user?.id],
  );

  const sharedProps = {
    codes: myCodes,
    loadingCodes,
    codesError,
    onReloadCodes: reloadCodes,
  };

  if (activeTab === "promotions") {
    return <PartnerPromotions {...sharedProps} />;
  }

  if (activeTab === "codes") {
    return (
      <PartnerCodes
        {...sharedProps}
        games={games}
        stores={stores}
        platforms={platforms}
        loadingStores={loadingStores}
        storeError={storeError}
        loadingPlatforms={loadingPlatforms}
        platformError={platformError}
      />
    );
  }

  if (activeTab === "reports") {
    return <PartnerReports {...sharedProps} />;
  }

  if (activeTab === "settings") {
    return <PartnerSettings />;
  }

  return (
    <PartnerOverview {...sharedProps} onNavigate={onNavigate} />
  );
}
