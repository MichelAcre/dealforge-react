import { useAuth } from "../../context/AuthContext";
import CardUser from "../../components/CardUser";
import { useState, useRef, useEffect } from "react";
import { supabase } from "../../lib/supabaseClient";

const UserProfile = () => {
  const DEFAULT_AVATAR = "https://placehold.co/256/orange/white";

  const { user, setUser } = useAuth();
  const [description, setDescription] = useState(
    "Clique no botão para adicionar uma descrição."
  )
  const [editingDescription, setEditingDescription] = useState(false);

  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef(null);

  const currentAvatar = user?.profile_image_url || DEFAULT_AVATAR;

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
      setUser?.((prev) => (prev ? { ...prev, profile_image_url: finalUrl } : prev));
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
          <img
              className="profile-img"
              src={currentAvatar}
              alt="Foto de Perfil"
              onClick={openAvatarModal}
              style={{ cursor: "pointer" }}
              title="Clique para mudar a foto de perfil"
            />

        <div className="profile-info">


            <div className="aligned-info">

            <div>
              <h1 className="user-name">{user.name}</h1>
              <p>{user.email}</p>
            </div>

            <div className="profile-badges">
              <img src="https://placehold.co/100"></img>
            </div>

            </div>

            <div className="profile-editables">
            { editingDescription ? (
              <>
              <textarea
              maxLength={200}
              value={description}
              onChange={(e) => setDescription(e.target.value)} />
              <p>{description.length}/200</p>
              </>
            ) : (
              <p>{description}</p>
            )
            }

            { editingDescription ? (
              <button onClick={() => setEditingDescription(false)} className="profile-edit-btn">Salvar Mudanças</button>
            ) : (<button onClick={() => setEditingDescription(true)} className="profile-edit-btn">Editar Perfil</button>)
            }

            </div>


        </div>
          </div>
        </div>
      </div>
      <div className="d-flex container mt-5 favorites">
        <h2>Jogos Favoritos</h2>
        <div className="favorite-games">
        <CardUser img="https://placehold.co/200x200" nome="Terraria" />
        <CardUser img="https://placehold.co/200x200" nome="Bloons:TD 6" />
        <CardUser img="https://placehold.co/200x200" nome="Terraria" />
        <CardUser img="https://placehold.co/200x200" nome="Terraria" />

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
