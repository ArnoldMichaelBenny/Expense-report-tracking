import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { submitReport, fetchReportCount, initializeContract } from '../services/contractService';
import { toast } from 'react-toastify';
import { ethers } from 'ethers';

const FileUpload = () => {
    const [file, setFile] = useState(null);
    const [ipfsHash, setIpfsHash] = useState('');
    const [projectId, setProjectId] = useState('');
    const [metadata, setMetadata] = useState('');
    const [loading, setLoading] = useState(false);
    const [reportCount, setReportCount] = useState(0);
    const [accountAddress, setAccountAddress] = useState('');
    const contractRef = useRef(null);

    useEffect(() => {
        const initialize = async () => {
            try {
                console.log('Initializing contract...');
                const contractInstance = await initializeContract();
                contractRef.current = contractInstance;

                const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
                const currentAccount = accounts[0];
                setAccountAddress(currentAccount);
                console.log('Connected account:', currentAccount);

                if (contractInstance) {
                    const count = await fetchReportCount(contractInstance);
                    setReportCount(count);
                    localStorage.setItem('reportCount', count);
                    console.log('Fetched report count:', count);
                } else {
                    toast.error('Contract initialization failed. Please connect your wallet.');
                }
            } catch (error) {
                console.error('Error initializing contract:', error);
                toast.error('Error initializing contract. Please connect your wallet.');
            }
        };

        const loadSavedData = () => {
            console.log('Loading saved data from localStorage...');
            const savedReport = localStorage.getItem('reportDetails');
            const savedCount = localStorage.getItem('reportCount');
            if (savedReport) {
                const { ipfsHash, metadata, projectId } = JSON.parse(savedReport);
                setIpfsHash(ipfsHash);
                setMetadata(metadata);
                setProjectId(projectId);
                console.log('Loaded saved report details:', { ipfsHash, metadata, projectId });
            }
            if (savedCount) {
                setReportCount(Number(savedCount));
                console.log('Loaded saved report count:', savedCount);
            }
        };

        loadSavedData();
        initialize();
    }, []);

    const handleFileChange = (event) => {
        const selectedFile = event.target.files[0];
        setFile(selectedFile);
        console.log('Selected file:', selectedFile);
    };

    const handleUpload = async () => {
        if (!file || !projectId || !metadata) {
            toast.error('Please fill in all fields.');
            console.log('Upload failed: missing file, projectId, or metadata');
            return;
        }

        setLoading(true);
        console.log('Uploading report...');
        try {
            if (!contractRef.current) {
                throw new Error('Contract is not initialized. Please connect your wallet.');
            }

            const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
            const currentAccount = accounts[0];
            console.log('Current account:', currentAccount);

            const isRegistered = await contractRef.current.registeredContractors(currentAccount);
            console.log('Is current account registered as contractor:', isRegistered);
            if (!isRegistered) {
                toast.error('Account is not registered as a contractor.');
                return;
            }

            // Upload the file to IPFS and get the CID
            const ipfsHash = await uploadFileToIPFS(file);
            setIpfsHash(ipfsHash); // Set IPFS hash after upload
            console.log('Uploaded file to IPFS, received hash:', ipfsHash);

            // Submit the report with the IPFS hash and metadata
            await submitReport(ipfsHash, projectId, ipfsHash, metadata, contractRef.current);
            console.log('Report submitted with IPFS hash:', ipfsHash);

            // Fetch and update the report count
            const updatedReportCount = await fetchReportCount(contractRef.current);
            setReportCount(updatedReportCount);
            localStorage.setItem('reportCount', updatedReportCount.toString());
            console.log('Updated report count:', updatedReportCount);

            // Clear the input fields
            resetForm();

            toast.success('Report submitted successfully!');
        } catch (error) {
            console.error('Error during submission:', error);
            const errorMessage = error.response?.data?.message || error.message;
            toast.error(`Error during submission: ${errorMessage}`);
        } finally {
            setLoading(false);
            console.log('Upload process completed, loading state set to false.');
        }
    };

    const uploadFileToIPFS = async (file) => {
        const formData = new FormData();
        formData.append('file', file);

        try {
            console.log('Uploading file to IPFS...');
            const response = await axios.post(`${process.env.REACT_APP_BACKEND_URL}/upload`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const { IpfsHash } = response.data;
            console.log('IPFS upload response:', response.data);

            if (IpfsHash) {
                return IpfsHash;
            } else {
                throw new Error('Invalid response from server: Missing IpfsHash.');
            }
        } catch (error) {
            console.error('IPFS upload error:', error);
            throw new Error('Error uploading file to IPFS.');
        }
    };

    const resetForm = () => {
        console.log('Resetting form fields...');
        setFile(null);
        setIpfsHash('');
        setProjectId('');
        setMetadata('');
    };

    return (
        <div>
            <input
                type="file"
                onChange={handleFileChange}
                disabled={loading}
            />
            <input
                type="text"
                placeholder="Project ID"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                disabled={loading}
            />
            <input
                type="text"
                placeholder="Metadata"
                value={metadata}
                onChange={(e) => setMetadata(e.target.value)}
                disabled={loading}
            />
            <button onClick={handleUpload} disabled={loading}>
                {loading ? 'Uploading...' : 'Upload to IPFS and Submit Report'}
            </button>
            {ipfsHash && <p>IPFS Hash: {ipfsHash}</p>}
            {reportCount > 0 && <p>Total Reports Available: {reportCount}</p>}
        </div>
    );
};

export default FileUpload;
