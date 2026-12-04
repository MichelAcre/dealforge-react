import { useAuth } from "../../context/AuthContext";
import { useState, useRef, useEffect } from "react";
import { supabase } from "../../lib/supabaseClient";
import { useFavorites } from "../../context/FavoritesContext";
import { useCart } from "../../context/CartContext";
import ProfileBadges from "../../components/ProfileBadges/ProfileBadges";
import { useBadges } from "../../context/BadgesContext";

const UserProfile = () => {
  const DEFAULT_AVATAR =
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTOFQKU46GDzMUf8QTw2-wBM18tj39pY3x0X2JGisTWpw&s";

  const { user, setUser, profile, refreshProfile } = useAuth();
  const { favorites, loading, error, removeFromFavorites } = useFavorites();
  const { addToCart } = useCart();
  const { unlockBadge } = useBadges();

  const [editingProfile, setEditingProfile] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const [description, setDescription] = useState(profile?.description || "");

  const [savingProfile, setSavingProfile] = useState(false);

  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef(null);

  const saveProfile = async () => {
    if (!user?.id) return;

    setSavingProfile(true);

    const { error } = await supabase
      .from("profiles")
      .update({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        description: description.trim(),
      })
      .eq("id", user.id);

    if (error) {
      console.error("Erro ao salvar perfil:", error);
      setSavingProfile(false);
      return;
    }

    await refreshProfile(user.id);

    setEditingProfile(false);
    setSavingProfile(false);
  };

  const currentAvatar =
    profile?.profile_image_url || user?.profile_image_url || DEFAULT_AVATAR;

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const openAvatarModal = () => {
    setSuccessMsg("");
    setErrorMsg("");
    setPreviewUrl("");
    setIsAvatarModalOpen(true);
  };

  const closeAvatarModal = () => {
    if (previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl("");
    setSuccessMsg("");
    setErrorMsg("");
    setIsAvatarModalOpen(false);
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;

    setSuccessMsg("");
    setErrorMsg("");

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Escolha um arquivo de imagem válido.");
      return;
    }

    const blobUrl = URL.createObjectURL(file);
    setPreviewUrl(blobUrl);
    setUploading(true);

    try {
      const fileExt = file.name.split(".").pop() || "png";
      const filePath = `${user.id}/avatar.${fileExt}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });

      console.log("UPLOAD RESULT:", { filePath, uploadData, uploadError });

      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      const finalUrl = `${publicData.publicUrl}?t=${Date.now()}`;

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ profile_image_url: finalUrl })
        .eq("id", user.id);

      if (updateError) throw updateError;

      setPreviewUrl(finalUrl);

      setUser?.((prev) =>
        prev ? { ...prev, profile_image_url: finalUrl } : prev,
      );

      // Desbloquear badge Estiloso!
      try {
        await unlockBadge("Estiloso!");
      } catch (badgeError) {
        console.error("Erro ao desbloquear badge Estiloso:", badgeError);
      }

      setSuccessMsg("Foto de perfil trocada com sucesso");
    } catch (err) {
      console.error("Erro ao trocar foto de perfil:", err);
      setErrorMsg("Não foi possível trocar a foto de perfil.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <>
      <div className="d-flex container">
        <div className="user-info">
          <div className="profile">
            <div
              className="profile-img-container"
              onClick={openAvatarModal}
              title="Clique para mudar a foto de perfil"
            >
              <img
                className="profile-img"
                src={currentAvatar}
                alt="Foto de Perfil"
              />

              <div className="profile-img-overlay">
                <i className="bi bi-camera-fill"></i>
              </div>
            </div>

            <div className="profile-info">
              <div className="aligned-info">
                <div>
                  {editingProfile ? (
                    <div className="name-inputs">
                      <input
                        className="form-control"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Nome"
                      />

                      <input
                        className="form-control"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Sobrenome"
                      />
                    </div>
                  ) : (
                    <h1 className="user-name">
                      {[profile?.first_name, profile?.last_name]
                        .filter(Boolean)
                        .join(" ") ||
                        user?.email ||
                        "Usuário"}
                    </h1>
                  )}
                  <p>{user.email}</p>
                </div>

                <ProfileBadges editingProfile={editingProfile} />
              </div>

              <div className="profile-editables">
                {editingProfile ? (
                  <>
                    <textarea
                      className="form-control"
                      maxLength={200}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />

                    <p>{description.length}/200</p>
                  </>
                ) : (
                  <p>{description}</p>
                )}

                {editingProfile ? (
                  <button
                    onClick={saveProfile}
                    className="profile-edit-btn"
                    disabled={savingProfile}
                  >
                    {savingProfile ? "Salvando..." : "Salvar Mudanças"}
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setFirstName(profile?.first_name || "");
                      setLastName(profile?.last_name || "");
                      setDescription(profile?.description || "");
                      setEditingProfile(true);
                    }}
                    className="profile-edit-btn"
                  >
                    Editar Perfil
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="d-flex container mt-5 favorites">
        <h2>Jogos Favoritos</h2>
        <div className="row g-3 mt-2">
          {loading ? (
            <div className="p-4">Carregando favoritos...</div>
          ) : error ? (
            <div className="p-4">
              Erro ao carregar favoritos: {error.message}
            </div>
          ) : (
            favorites.map((item) => (
              <div className="col-md-6 col-xl-4" key={item.id}>
                <div className="" style={{ padding: "1rem" }}>
                  <img
                    src={
                      item.game?.coverImage ||
                      item.game?.cover_image_url ||
                      item.game?.cover_image ||
                      `https://placehold.co/400x160/333/666?text=${encodeURIComponent(
                        item.game?.title || "",
                      )}`
                    }
                    alt={item.game?.title}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = `https://placehold.co/400x160/333/666?text=${encodeURIComponent(
                        item.game?.title || "",
                      )}`;
                    }}
                    style={{
                      width: "350px",
                      height: "200px",
                      objectFit: "cover",
                      objectPosition: "center",
                      flexShrink: 0,
                    }}
                  />

                  <div
                    style={{
                      fontFamily: "var(--df-font-display)",
                      fontWeight: 900,
                      color: "white",
                    }}
                  >
                    {item.game?.title}
                  </div>

                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--df-text-muted)",
                      marginBottom: 12,
                    }}
                  >
                    {item.game?.developer}
                  </div>

                  <button
                    className="btn-df-ghost"
                    onClick={() => removeFromFavorites(item.game)}
                  >
                    Remover
                  </button>
                  <button
                    className="btn-df-ghost"
                    onClick={() => {
                      addToCart({ game: item.game });
                    }}
                  >
                    +Carrinho
                  </button>
                </div>
              </div>
            ))
          )}

          {!loading && !error && favorites.length === 0 && (
            <div
              className="text-center py-4"
              style={{ color: "var(--df-text-muted)" }}
            >
              Nenhum jogo favoritado.
            </div>
          )}
        </div>
      </div>

      {isAvatarModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.65)",
            display: "grid",
            placeItems: "center",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              background: "#1e1e24",
              color: "#fff",
              padding: "24px",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "360px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "14px",
            }}
          >
            <h3 style={{ margin: 0 }}>Mudar foto de perfil</h3>

            <img
              src={previewUrl || currentAvatar}
              alt="Prévia da foto de perfil"
              style={{
                width: "140px",
                height: "140px",
                objectFit: "cover",
                borderRadius: "999px",
              }}
            />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              style={{ display: "none" }}
            />

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? "Enviando..." : "Escolher arquivo"}
            </button>

            {successMsg && (
              <p style={{ margin: 0, color: "#4ade80", fontWeight: 500 }}>
                {successMsg}
              </p>
            )}

            {errorMsg && (
              <p style={{ margin: 0, color: "#f87171" }}>{errorMsg}</p>
            )}

            <button type="button" onClick={closeAvatarModal}>
              Sair
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default UserProfile;
