import React, { useEffect, useState } from 'react';
import { fetchReportCount, fetchReportDetails, approveReport, rejectReport, checkAuditorRole } from '../services/contractService';
import { toast } from 'react-toastify';
import '../styles/AuditReports.css';

function AuditReports() {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isAuditor, setIsAuditor] = useState(false);
    const [filterStatus, setFilterStatus] = useState('all'); // all, audited, notAudited, approved, rejected

    const fetchReports = async () => {
        setLoading(true);
        try {
            const reportCount = await fetchReportCount();
            const fetchedReports = [];

            for (let i = 1; i <= reportCount; i++) {
                const reportDetails = await fetchReportDetails(i);
                fetchedReports.push({
                    id: i,
                    ...reportDetails,
                });
            }

            setReports(fetchedReports);
        } catch (error) {
            console.error('Error fetching reports:', error);
            toast.error('Failed to fetch reports.');
        } finally {
            setLoading(false);
        }
    };

    const checkRole = async () => {
        try {
            const hasRole = await checkAuditorRole();
            setIsAuditor(hasRole);
        } catch (error) {
            console.error('Error checking auditor role:', error);
            toast.error('Failed to check auditor role.');
        }
    };

    const handleApprove = async (reportId) => {
        try {
            await approveReport(reportId);
            toast.success(`Report ${reportId} approved successfully!`);
            fetchReports();
        } catch (error) {
            console.error('Error approving report:', error);
            toast.error('Failed to approve report.');
        }
    };

    const handleReject = async (reportId) => {
        const reason = prompt('Enter the reason for rejection:');
        if (!reason) {
            toast.error('Rejection reason is required.');
            return;
        }

        try {
            await rejectReport(reportId, reason);
            toast.success(`Report ${reportId} rejected with reason: ${reason}`);
            fetchReports();
        } catch (error) {
            console.error('Error rejecting report:', error);
            toast.error('Failed to reject report.');
        }
    };

    const getFilteredReports = () => {
        switch (filterStatus) {
            case 'audited':
                return reports.filter((report) => report.approved || report.rejectionReason);
            case 'notAudited':
                return reports.filter((report) => !report.approved && !report.rejectionReason);
            case 'approved':
                return reports.filter((report) => report.approved);
            case 'rejected':
                return reports.filter((report) => report.rejectionReason);
            default:
                return reports;
        }
    };

    useEffect(() => {
        fetchReports();
        checkRole();
    }, []);

    if (loading) {
        return <div>Loading reports...</div>; // Consider using a spinner here
    }

    return (
        <div className="auditReports">
            <h2>Audit Reports</h2>
            <div className="filterContainer">
                <label>Filter Reports: </label>
                <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                    <option value="all">All</option>
                    <option value="audited">Audited</option>
                    <option value="notAudited">Not Audited</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                </select>
            </div>
            <ul className="reportList">
                {getFilteredReports().map((report) => (
                    <li className="reportItem" key={report.id}>
                        <p>Report ID: {report.id}</p>
                        <p>
                            IPFS Hash:{' '}
                            <a href={`https://ipfs.io/ipfs/${report.ipfsHash}`} target="_blank" rel="noopener noreferrer">
                                {report.ipfsHash}
                            </a>
                        </p>
                        <p>Metadata: {report.metadata}</p>
                        <p>Approved: {report.approved ? 'Yes' : 'No'}</p>
                        {report.rejectionReason && <p>Rejection Reason: {report.rejectionReason}</p>}
                        {isAuditor && !report.approved && !report.rejectionReason && (
                            <div className="buttonContainer">
                                <button onClick={() => handleApprove(report.id)}>Approve</button>
                                <button onClick={() => handleReject(report.id)}>Reject</button>
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default AuditReports;
