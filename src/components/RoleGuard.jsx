import { Navigate } from "react-router-dom";
import { ShieldOff, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

function AccessDenied() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-8">
      <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-5">
        <ShieldOff className="w-10 h-10 text-red-500" />
      </div>
      <h2 className="text-2xl font-bold text-foreground mb-2">Access Denied</h2>
      <p className="text-muted-foreground text-sm max-w-sm mb-6">
        You don't have permission to view this page. Contact your administrator if you believe this is an error.
      </p>
      <Link
        to="/dashboard"
        className="flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>
    </div>
  );
}

export default function RoleGuard({ allowed, children }) {
  const auth = localStorage.getItem("ims_auth");
  if (!auth) return <Navigate to="/" replace />;
  const { role } = JSON.parse(auth);
  if (!allowed.includes(role)) return <AccessDenied />;
  return children;
}