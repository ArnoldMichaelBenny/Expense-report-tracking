import React from 'react';
import { Link } from 'react-router-dom';
import '../styles/Navbar.css'; // Ensure this file exists for styling

const Navbar = () => {
    return (
        <nav className="navbar"> {/* Ensure the navbar has the correct class */}
            <ul className="navbar-links"> {/* Ensure the links have the correct class */}
                <li><Link to="/">Home</Link></li>
                <li><Link to="/upload">Submit Report</Link></li>
                <li><Link to="/view">View Reports</Link></li>
                <li><Link to="/role-assignment">Role Assignment</Link></li>
                <li><Link to="/audit">Audit Reports</Link></li>
            </ul>
        </nav>
    );
};

export default Navbar;
