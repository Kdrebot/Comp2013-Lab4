import { Link } from "react-router-dom";
export default function HomePage() {
  return (
    <div>
      <br />
      <h1>Welcome to Home Page</h1>
      <Link to="/login">Login</Link>
      <br />
      <Link to="/register">Register</Link>
    </div>
  );
}
