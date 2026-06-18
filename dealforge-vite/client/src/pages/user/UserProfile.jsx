import { useAuth } from "../../context/AuthContext";
import CardUser from "../../components/CardUser";
import { useState } from "react";

const UserProfile = () => {
  const { user, logout } = useAuth();
  const [description, setDescription] = useState(
    "Clique no botão para adicionar uma descrição."
  )
  const [editingDescription, setEditingDescription] = useState(false);
  return (
    <>
      <div className="d-flex container">
        <div className="user-info">
          <div className="profile">
            <img
              className="profile-img"
              src="https://placehold.co/256/orange/white"
              alt="Foto de Perfil"
            ></img>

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
    </>
  );
};

export default UserProfile;
