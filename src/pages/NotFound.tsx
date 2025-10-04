import { useLocation, Link } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-space p-6">
      <div className="text-center">
        <h1 className="mb-4 text-6xl font-bold hud-text glow-accent">404</h1>
        <p className="mb-6 text-2xl text-muted-foreground">Oops! Page not found</p>
        <Link
          to="/"
          className="text-blue-400 hud-text glow-primary underline hover:text-blue-600"
        >
          Return to Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
