import React, { useEffect, useState } from 'react';
import { fetchReportCount, fetchReportDetails, approveReport, rejectReport, checkAuditorRole } from '../services/contractService';
import { toast } from 'react-toastify';

function AuditReports() {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isAuditor, setIsAuditor] = useState(false);

    const fetchReports = async () => {
        try {
            console.log('Fetching report count...');
            const reportCount = await fetchReportCount();
            console.log('Total report count:', reportCount); // Log total report count
            const fetchedReports = [];

            for (let i = 1; i <= reportCount; i++) {
                console.log(`Fetching details for report ID: ${i}`);
                const reportDetails = await fetchReportDetails(i);
                fetchedReports.push({
                    id: i, // Add the report ID for easier reference
                    ...reportDetails,
                });
            }

            console.log('Fetched reports:', fetchedReports); // Log fetched reports
            setReports(fetchedReports);
        } catch (error) {
            console.error('Error fetching reports:', error);
            toast.error('Failed to fetch reports.');
        } finally {
            setLoading(false);
            console.log('Loading state set to false.');
        }
    };

    const checkRole = async () => {
        try {
            console.log('Checking if user has auditor role...');
            const hasRole = await checkAuditorRole();
            console.log('User has auditor role:', hasRole);
            toast.info(`User has auditor role: ${hasRole}`); // Show a notification
            setIsAuditor(hasRole);
        } catch (error) {
            console.error('Error checking auditor role:', error);
            toast.error('Failed to check auditor role.');
        }
    };

    const handleApprove = async (reportId) => {
        console.log('Approving report with ID:', reportId);
        try {
            await approveReport(reportId);
            toast.success(`Report ${reportId} approved successfully!`);
            fetchReports(); // Refresh reports after approving
        } catch (error) {
            console.error('Error approving report:', error);
            toast.error('Failed to approve report.');
        }
    };

    const handleReject = async (reportId) => {
        console.log('Rejecting report with ID:', reportId);
        const reason = prompt('Enter the reason for rejection:');
        if (!reason) {
            toast.error('Rejection reason is required.');
            return;
        }

        try {
            await rejectReport(reportId, reason);
            toast.success(`Report ${reportId} rejected with reason: ${reason}`);
            fetchReports(); // Refresh reports after rejecting
        } catch (error) {
            console.error('Error rejecting report:', error);
            toast.error('Failed to reject report.');
        }
    };

    useEffect(() => {
        console.log('Component mounted, fetching reports and checking user role...');
        fetchReports();
        checkRole();
    }, []);

    if (loading) {
        return <div>Loading reports...</div>;
    }

    return (
        <div>
            <h2>Audit Reports</h2>
            <ul>
                {reports.map((report) => (
                    <li key={report.id}>
                        <p>Report ID: {report.id}</p>
                        <p>
                            IPFS Hash:{' '}
                            <a href={`https://ipfs.io/ipfs/${report.ipfsHash}`} target="_blank" rel="noopener noreferrer">
                                {report.ipfsHash}
                            </a>
                        </p>
                        <p>Metadata: {report.metadata}</p>
                        <p>Submitted By: {report.submittedBy}</p>
                        <p>Approved: {report.approved ? 'Yes' : 'No'}</p>
                        {report.rejectionReason && <p>Rejection Reason: {report.rejectionReason}</p>}
                        {isAuditor && !report.approved && !report.rejectionReason && (
                            <div>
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
