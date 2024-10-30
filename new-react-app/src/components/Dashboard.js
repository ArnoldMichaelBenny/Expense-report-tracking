import React from 'react';
import { Outlet } from 'react-router-dom';

function Dashboard() {
    return (
        <div>
            <h2>Dashboard</h2>
            <Outlet /> {/* This renders the nested routes */}
        </div>
    );
}

export default Dashboard;
