import { useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const createdAt = user?.createdAt ? new Date(user.createdAt) : null;
  const joiningDate =
    createdAt && !Number.isNaN(createdAt.getTime())
      ? createdAt.toISOString().slice(0, 10)
      : "2026-12-01";

  return (
    <div className="profile-page">
      <h1 className="profile-greeting">Hello {user?.username}</h1>
      <p className="profile-member-since">
        GameStats member since {joiningDate}
      </p>
      <button
        type="button"
        className="profile-logout-button"
        onClick={handleLogout}
      >
        Log out
      </button>
    </div>
  );
}
