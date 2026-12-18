import MainLayout from "../../layout/DashboardLayout";
import AdminDemoProvider from "./admin/demo/AdminDemoProvider";

const Dashboard = () => {
    return (
        <div>
            <AdminDemoProvider><MainLayout /></AdminDemoProvider>
        </div>
    );
};

export default Dashboard;
