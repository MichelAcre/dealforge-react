import { useAuth } from "../../context/AuthContext";
import CardUser from "../../components/CardUser";

const UserProfile = () => {
  const { user, logout } = useAuth();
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
            </div>

            </div>

            <div className="profile-editables">
              <p>Descrição do usuário</p>
              <button className="profile-edit-btn">Editar Perfil</button>
            </div>


        </div>
          </div>
        </div>
      </div>
      <div className="d-flex container mt-5 favorites">
        <h2>Jogos Favoritos</h2>
        <div className="favorite-games">
        <CardUser />
        <CardUser />
        <CardUser />
        <CardUser />

        </div>
      </div>
    </>
  );
};

export default UserProfile;
