import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import ConnectWallet from './components/ConnectWallet';
import FileUpload from './components/FileUpload';
import ViewReports from './components/ViewReports';
import RoleAssignment from './components/RoleAssignment';
import AuditReports from './components/AuditReports';
import Navbar from './components/Navbar';
import Home from './components/Home';
import { initializeContract } from './services/contractService'; 
import { ToastContainer, toast } from 'react-toastify'; 
import 'react-toastify/dist/ReactToastify.css';
import './App.css'; // Overall app styles

function App() {
    const [loading, setLoading] = useState(true); 

    useEffect(() => {
        const init = async () => {
            try {
                const success = await initializeContract();
                if (!success) {
                    toast.error('Failed to initialize contract. Please check your wallet connection.');
                } else {
                    toast.success('Contract initialized successfully!');
                }
            } catch (error) {
                console.error('Error during contract initialization:', error);
                toast.error('An error occurred during contract initialization.'); 
            } finally {
                setLoading(false); 
            }
        };

        init();
    }, []); 

    return (
        <Router>
            <div className="App">
                <ToastContainer />

                {/* Main heading with enhanced styling */}
                <header className="main-heading">
                    <h1>Expense Reporting System</h1>
                </header>

                <Navbar /> {/* Navbar component */}
                <ConnectWallet /> {/* Connect Wallet component */}

                {loading ? (
                    <div className="spinner"></div> // Loading spinner
                ) : (
                    <div className="main-content">
                        <Routes>
                            <Route path="/" element={<Home />} />
                            <Route path="/upload" element={<FileUpload />} />
                            <Route path="/view" element={<ViewReports />} />
                            <Route path="/role-assignment" element={<RoleAssignment />} />
                            <Route path="/audit" element={<AuditReports />} />
                        </Routes>
                    </div>
                )}
            </div>
        </Router>
    );
}

export default App;
