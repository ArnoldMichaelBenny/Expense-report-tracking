import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { submitReport, fetchReportCount, initializeContract } from '../services/contractService';
import { toast } from 'react-toastify';
import '../styles/FileUpload.css'; // Add this line for custom styles

const FileUpload = () => {
    const [file, setFile] = useState(null);
    const [projectId, setProjectId] = useState('');
    const [metadata, setMetadata] = useState('');
    const [loading, setLoading] = useState(false);
    const [reportCount, setReportCount] = useState(0);
    const contractRef = useRef(null);
    const fileInputRef = useRef(null); // Create a ref for the file input

    useEffect(() => {
        const initialize = async () => {
            try {
                const contractInstance = await initializeContract();
                contractRef.current = contractInstance;

                const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
                const currentAccount = accounts[0];

                if (contractInstance) {
                    const count = await fetchReportCount(contractInstance);
                    setReportCount(count);
                    localStorage.setItem('reportCount', count);
                } else {
                    toast.error('Contract initialization failed. Please connect your wallet.');
                }
            } catch (error) {
                toast.error('Error initializing contract. Please connect your wallet.');
            }
        };

        initialize();
    }, []);

    const handleUpload = async () => {
        if (!file || !projectId || !metadata) {
            toast.error('Please fill in all fields.');
            return;
        }

        setLoading(true);
        try {
            if (!contractRef.current) {
                throw new Error('Contract is not initialized. Please connect your wallet.');
            }

            const ipfsHash = await uploadFileToIPFS(file);

            await submitReport(ipfsHash, projectId, ipfsHash, metadata, contractRef.current);
            const updatedReportCount = await fetchReportCount(contractRef.current);
            setReportCount(updatedReportCount);
            localStorage.setItem('reportCount', updatedReportCount.toString());

            resetForm();

            toast.success('Report submitted successfully!');
        } catch (error) {
            const errorMessage = error.response?.data?.message || error.message;
            toast.error(`Error during submission: ${errorMessage}`);
        } finally {
            setLoading(false);
        }
    };

    const uploadFileToIPFS = async (file) => {
        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await axios.post(`${process.env.REACT_APP_BACKEND_URL}/upload`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const { IpfsHash } = response.data;
            if (IpfsHash) {
                return IpfsHash;
            } else {
                throw new Error('Invalid response from server: Missing IpfsHash.');
            }
        } catch (error) {
            throw new Error('Error uploading file to IPFS.');
        }
    };

    const resetForm = () => {
        setFile(null);
        setProjectId('');
        setMetadata('');
        // Optionally reset the file input's value
        fileInputRef.current.value = '';
    };

    return (
        <div className="file-upload-container">
            <div className="upload-card">
                {/* Custom File Input Button */}
                <label 
                    htmlFor="file-upload" 
                    className="upload-button" 
                    onClick={() => fileInputRef.current.click()} // Open file picker
                    aria-label="Upload file"
                >
                    {file ? file.name : 'Choose File'}
                </label>
                <input
                    id="file-upload"
                    type="file"
                    ref={fileInputRef}
                    onChange={(e) => setFile(e.target.files[0])}
                    disabled={loading}
                    style={{ display: 'none' }} // Hide the default input
                    aria-label="File input" // Accessibility
                />

                <input
                    type="text"
                    placeholder="Project ID"
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    disabled={loading}
                    aria-label="Project ID" // Accessibility
                />
                <input
                    type="text"
                    placeholder="Metadata"
                    value={metadata}
                    onChange={(e) => setMetadata(e.target.value)}
                    disabled={loading}
                    aria-label="Metadata" // Accessibility
                />
                <button onClick={handleUpload} disabled={loading} className="upload-button" aria-label="Upload report">
                    {loading ? 'Uploading...' : 'Upload Report'}
                </button>
                <p className="report-count">
                    Total Reports: <strong>{reportCount}</strong>
                </p>
            </div>
        </div>
    );
};

export default FileUpload;
