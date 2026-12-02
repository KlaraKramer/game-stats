import { useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="profile-page">
      <h1 className="profile-greeting">Hello {user?.username}</h1>
      <button type="button" className="profile-logout-button" onClick={handleLogout}>
        Log out
      </button>
    </div>
  );
}
