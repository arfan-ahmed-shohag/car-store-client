import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useAppSelector } from "../redux/hooks";
import { currentToken, user } from "../redux/fetchers/auth/authSlice";
import type { Role } from "../types/api";

interface ProtectedRouteProps {
  children: ReactNode;
  /** Only this role may open the route; anyone else goes to their own dashboard. */
  role?: Role;
}

const ProtectedRoute = ({ children, role }: ProtectedRouteProps) => {
  const location = useLocation();
  const token = useAppSelector(currentToken);
  const currentUser = useAppSelector(user);

  if (!token) return <Navigate to="/login" state={{ from: location }} replace />;
  if (role && currentUser?.role !== role) {
    const home = currentUser?.role === "admin" || currentUser?.role === "user" ? `/${currentUser.role}/dashboard` : "/";
    return <Navigate to={home} replace />;
  }
  return children;
};

export default ProtectedRoute;
