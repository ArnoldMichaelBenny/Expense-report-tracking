import { ethers } from 'ethers';
import ExpenseReportABI from './ExpenseReportABI.json';

const contractAddress = '0x6b2a08c3e4c3357005d47b5629bfb7e0636d1dbb';
let contract;
let provider;
let signer;

const AUDITOR_ROLE = ethers.utils.id("AUDITOR_ROLE");

const handleError = (context, error) => {
    console.error(context, error);
    // You can customize the message based on the error type
    if (error.message.includes("execution reverted")) {
        alert("Transaction failed due to contract execution error. Please check the parameters.");
    } else {
        alert("An error occurred: " + error.message);
    }
};

export const initializeContract = async () => {
    console.log("Initializing contract...");
    try {
        provider = new ethers.providers.Web3Provider(window.ethereum);
        await provider.send("eth_requestAccounts", []);
        signer = provider.getSigner();
        contract = new ethers.Contract(contractAddress, ExpenseReportABI, signer);
        console.log("Contract initialized successfully:", contract);
        return contract;
    } catch (error) {
        handleError('Failed to initialize contract', error);
    }
};

// Function to check if the user has the contractor role
export const checkContractorRole = async () => {
    console.log("Checking contractor role...");
    if (!contract) {
        throw new Error('Contract is not initialized. Please connect your wallet.');
    }

    try {
        const signerAddress = await signer.getAddress();
        const hasRole = await contract.isRegisteredContractor(signerAddress); // Assuming this function exists
        console.log(`Contractor role check for ${signerAddress}:`, hasRole);
        return hasRole; 
    } catch (error) {
        handleError('Error checking contractor role', error);
    }
};

// Function to add a contractor
export const registerContractor = async (userAddress) => {
    console.log("Registering contractor:", userAddress);
    if (!contract) {
        throw new Error('Contract is not initialized. Please connect your wallet.');
    }

    try {
        // Ensure you're calling the right function
        const transaction = await contract.registerContractor(userAddress);
        await transaction.wait();
        console.log('Contractor registered successfully:', transaction);
        return transaction;
    } catch (error) {
        handleError('Error registering contractor', error);
    }
};


// Function to revoke a contractor
export const deregisterContractor = async (userAddress) => {
    console.log("Deregistering contractor:", userAddress);
    if (!contract) {
        throw new Error('Contract is not initialized. Please connect your wallet.');
    }

    try {
        const transaction = await contract.deregisterContractor(userAddress); // Call the new contract function
        await transaction.wait();
        console.log('Contractor deregistered successfully:', transaction);
        return transaction;
    } catch (error) {
        handleError('Error deregistering contractor', error);
    }
};


export const fetchReportDetails = async (reportId) => {
    console.log("Fetching report details for Report ID:", reportId);
    if (!contract) {
        throw new Error('Contract is not initialized.');
    }

    if (reportId <= 0) {
        throw new Error('Report ID must be greater than zero.');
    }

    try {
        const report = await contract.getReportDetails(reportId);
        console.log(`Report details for Report ID ${reportId}:`, report);
        return report;
    } catch (error) {
        handleError('Error fetching report details', error);
    }
};

export const fetchReportCount = async () => {
    console.log("Fetching report count...");
    if (!contract) {
        throw new Error('Contract is not initialized. Please connect your wallet.');
    }

    try {
        const reportCount = await contract.getTotalReports(); // Use the getter function
        console.log('Total report count:', reportCount.toNumber());
        return reportCount.toNumber();
    } catch (error) {
        handleError('Error fetching report count', error);
    }
};

// Function to approve a report
export const approveReport = async (reportId) => {
    console.log("Approving report ID:", reportId);
    if (!contract) {
        throw new Error('Contract is not initialized. Please connect your wallet.');
    }

    if (reportId <= 0) {
        throw new Error('Report ID must be greater than zero.');
    }

    try {
        const transaction = await contract.approveReport(reportId);
        await transaction.wait();
        console.log('Report approved successfully:', transaction);
        return transaction;
    } catch (error) {
        handleError('Error approving report', error);
    }
};

// Function to reject a report
export const rejectReport = async (reportId, reason) => {
    console.log("Rejecting report ID:", reportId, "for reason:", reason);
    if (!contract) {
        throw new Error('Contract is not initialized. Please connect your wallet.');
    }

    if (reportId <= 0) {
        throw new Error('Report ID must be greater than zero.');
    }

    if (!reason || reason.trim().length === 0) {
        throw new Error('Rejection reason cannot be empty.');
    }

    try {
        const transaction = await contract.rejectReport(reportId, reason);
        await transaction.wait();
        console.log('Report rejected successfully:', transaction);
        return transaction;
    } catch (error) {
        handleError('Error rejecting report', error);
    }
};

export const submitReport = async (ipfsHash, projectId, reportHash, metadata) => {
    console.log("Submitting report with IPFS Hash:", ipfsHash, "and Project ID:", projectId);
    if (!contract) {
        throw new Error('Contract is not initialized. Please connect your wallet.');
    }

    // Validate inputs
    if (!ipfsHash || !reportHash || !metadata) {
        throw new Error('IPFS hash, report hash, and metadata are required.');
    }

    if (projectId <= 0) {
        throw new Error('Project ID must be greater than zero.');
    }

    try {
        // Check if the caller is a registered contractor
        const isRegistered = await contract.registeredContractors(await contract.signer.getAddress());
        if (!isRegistered) {
            throw new Error('Caller is not a registered contractor');
        }

        // Estimate gas limit for the transaction
        let gasEstimate;
        try {
            gasEstimate = await contract.estimateGas.submitReport(ipfsHash, projectId, reportHash, metadata);
        } catch (estimationError) {
            console.warn("Gas estimation failed, using fallback gas limit", estimationError);
            gasEstimate = 1000000; // Start with a high limit
        }

        // Send the transaction with the defined gas limit
        const transaction = await contract.submitReport(ipfsHash, projectId, reportHash, metadata, {
            gasLimit: gasEstimate // Use the estimated or manual gas limit
        });

        await transaction.wait();
        console.log('Report submitted successfully:', transaction);
        return transaction; // Return transaction info
    } catch (error) {
        console.error("Error during submission:", error);
        alert(`Transaction failed: ${error.message}`); // Show alert with error message
        throw new Error(`Transaction failed: ${error.message}`); // Propagate error for further handling
    }
};

// Function to add an auditor
export const addAuditor = async (userAddress) => {
    console.log("Adding auditor:", userAddress);
    if (!contract) {
        throw new Error('Contract is not initialized. Please connect your wallet.');
    }

    try {
        const transaction = await contract.addAuditor(userAddress);
        await transaction.wait(); // Wait for the transaction to be confirmed
        console.log('Auditor added successfully:', transaction);
        return transaction;
    } catch (error) {
        handleError('Error adding auditor', error);
    }
};

// Function to revoke an auditor
export const revokeAuditor = async (userAddress) => {
    console.log("Revoking auditor:", userAddress);
    if (!contract) {
        throw new Error('Contract is not initialized. Please connect your wallet.');
    }

    try {
        const transaction = await contract.revokeAuditor(userAddress);
        await transaction.wait(); // Wait for the transaction to be confirmed
        console.log('Auditor revoked successfully:', transaction);
        return transaction;
    } catch (error) {
        handleError('Error revoking auditor', error);
    }
};

// Function to check if the user has the auditor role
export const checkAuditorRole = async () => {
    console.log("Checking auditor role...");
    if (!contract) {
        throw new Error('Contract is not initialized. Please connect your wallet.');
    }

    try {
        const signerAddress = await signer.getAddress(); // Get the connected user's address
        const hasRole = await contract.hasRole(AUDITOR_ROLE, signerAddress); // Corrected: Use hasRole instead of isAuditor
        console.log(`Auditor role check for ${signerAddress}:`, hasRole);
        return hasRole; // Return true or false
    } catch (error) {
        handleError('Error checking auditor role', error);
    }
};

// Function to get addresses with a specific role
export const getAddressesWithRole = async (role) => {
    if (!contract) {
        throw new Error('Contract is not initialized. Please connect your wallet.');
    }

    try {
        console.log(`Fetching addresses with role: ${role}`);
        const addresses = await contract.getAddressesWithRole(role);
        console.log('Addresses fetched successfully:', addresses);
        return addresses;
    } catch (error) {
        handleError('Error fetching addresses with role', error);
    }
};

// Function to transfer admin role
export const transferAdminRole = async (newAdminAddress) => {
    if (!contract) {
        throw new Error('Contract is not initialized. Please connect your wallet.');
    }

    try {
        console.log(`Transferring admin role to address: ${newAdminAddress}`);
        const transaction = await contract.transferAdminRole(newAdminAddress);
        await transaction.wait();
        console.log('Admin role transferred successfully:', transaction);
        return transaction;
    } catch (error) {
        handleError('Error transferring admin role', error);
    }
};
