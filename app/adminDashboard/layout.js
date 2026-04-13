import { AdminProviders } from "./AdminProviders";
import AdminDashboard from "./AdminDashboard";

export default function AdminLayout({ children }) {
  return (
    <AdminProviders>
      <AdminDashboard>
        {children}
      </AdminDashboard>
    </AdminProviders>
  );
}