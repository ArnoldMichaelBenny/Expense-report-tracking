import React from 'react';
import '../styles/Home.css'; // Make sure to keep the styles

const Home = () => {
    return (
        <div className="home-container">
            <h1 className="home-title">Welcome to the Expense Reporting System</h1>
            <p className="home-description">
                This application allows you to seamlessly manage your expense reports
                using blockchain technology. You can easily upload reports, assign roles,
                and view all submitted reports in one place.
            </p>

            <div className="home-grid">
                <div className="home-feature">
                    <h2>Features:</h2>
                    <ul>
                        <li>Upload expense reports with attached files.</li>
                        <li>View and filter reports based on various criteria.</li>
                        <li>Assign roles and manage user permissions.</li>
                        <li>Audit reports for accountability and transparency.</li>
                    </ul>
                </div>

                <div className="home-call-to-action">
                    <h2>Get Started</h2>
                    <p>
                        To begin, connect your wallet and navigate to the upload section
                        to start submitting your expense reports!
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Home;
