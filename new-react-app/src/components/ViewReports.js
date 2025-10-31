import React, { useState, useEffect } from 'react';
import { fetchReportDetails, fetchReportCount } from '../services/contractService';
import { toast } from 'react-toastify';
import { ethers } from 'ethers';
import '../styles/ViewReports.css'; // Import the CSS file

const ViewReports = () => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(false);
    const [reportCount, setReportCount] = useState(0);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const loadReports = async () => {
            setLoading(true);
            console.log('Loading reports...');

            try {
                const count = await fetchReportCount();
                console.log('Total report count fetched:', count);
                setReportCount(count);

                const fetchedReports = [];
                for (let i = 1; i <= count; i++) {
                    console.log(`Fetching details for report ID: ${i}`);
                    const reportDetails = await fetchReportDetails(i);
                    console.log(`Fetched report details for ID ${i}:`, reportDetails);
                    fetchedReports.push({ id: i, ...reportDetails });
                }
                setReports(fetchedReports);
                console.log('All reports fetched:', fetchedReports);
            } catch (error) {
                console.error('Error fetching reports:', error);
                toast.error('Failed to fetch reports. Please try again.');
            } finally {
                setLoading(false);
                console.log('Finished loading reports.');
            }
        };

        loadReports();
    }, []);

    const handleSearch = (e) => {
        setSearchQuery(e.target.value);
        console.log('Search query updated:', e.target.value);
    };

    const filteredReports = reports.filter(report => {
        const { projectId, ipfsHash, metadata } = report;

        // Convert projectId to a string for comparison
        const projectIdString = ethers.utils.formatUnits(projectId, 0).toString();

        const isMatch =
            projectIdString === searchQuery || // Match project ID
            ipfsHash.includes(searchQuery) || // Match IPFS hash
            metadata.toLowerCase().includes(searchQuery.toLowerCase()); // Match metadata

        console.log(`Checking report ${projectIdString} for matches:`, isMatch);
        return isMatch;
    });

    const renderReports = () => {
        if (filteredReports.length === 0) {
            console.log('No reports found matching the search criteria.');
            return <p className="no-reports-message">No reports found matching the search criteria.</p>;
        }

        return filteredReports.map((report, index) => {
            const projectIdString = ethers.utils.formatUnits(report.projectId, 0).toString();

            return (
                <div key={index} className="report-card">
                    <h3>Report ID: {report.id}</h3>
                    <p><strong>IPFS Hash:</strong> <a href={`https://ipfs.io/ipfs/${report.ipfsHash}`} target="_blank" rel="noopener noreferrer">{report.ipfsHash}</a></p>
                    <p><strong>Project ID:</strong> {projectIdString}</p>
                    <p><strong>Metadata:</strong> {report.metadata}</p>
                    <p><strong>Approved:</strong> {report.approved ? 'Yes' : 'No'}</p>
                    {report.rejectionReason && <p><strong>Rejection Reason:</strong> {report.rejectionReason}</p>}
                </div>
            );
        });
    };

    return (
        <div className="view-reports-container">
            <h2 className="title">View Reports</h2>
            <input
                type="text"
                placeholder="Search Reports by ID, IPFS Hash, or Metadata..."
                value={searchQuery}
                onChange={handleSearch}
                className="search-input"
            />
            {loading ? (
                <p>Loading reports...</p>
            ) : (
                <>
                    <p>Total Reports: {reportCount}</p>
                    {renderReports()}
                </>
            )}
        </div>
    );
};

export default ViewReports;
