
import { Link } from "react-router-dom";
import { useWeb3 } from "../Web3Context";

const ADMIN = import.meta.env.VITE_ADMIN_ADDRESS?.toLowerCase();

export default function NavBar() {
  const { account } = useWeb3();

  const isAdmin =
    account && ADMIN && account.toLowerCase() === ADMIN;

  return (
    <nav style={{ display: "flex", gap: "1rem", padding: "1rem" }}>
      <Link to="/">Home</Link>
      <Link to="/drafts">Drafts</Link>
      <Link to="/props">Propositions</Link>

      {/* 👇 THIS IS THE ADMIN BUTTON */}
      {isAdmin && <Link to="/admin">Admin</Link>}
    </nav>
  );
}
