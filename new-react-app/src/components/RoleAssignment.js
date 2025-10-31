import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ethers } from 'ethers';
import { initializeContract } from '../services/contractService';
import { toast } from 'react-toastify';
import '../styles/RoleAssignment.css';

const RoleAssignment = () => {
    const [selectedRole, setSelectedRole] = useState('');
    const [accountAddress, setAccountAddress] = useState('');
    const [rolesForAccount, setRolesForAccount] = useState([]);
    const [addressesWithRole, setAddressesWithRole] = useState([]);
    const [newOwnerAddress, setNewOwnerAddress] = useState(''); // New state for ownership transfer
    const [newAdminAddress, setNewAdminAddress] = useState(''); // New state for admin transfer
    const [loading, setLoading] = useState({
        assign: false,
        revoke: false,
        checkRoles: false,
        checkAddresses: false,
        transferOwnership: false,
        transferAdminRole: false,
    });

    const contractRef = useRef(null);
    const AUDITOR_ROLE_BYTES32 = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("AUDITOR_ROLE"));
    const CONTRACTOR_ROLE_BYTES32 = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("CONTRACTOR_ROLE"));
    const DEFAULT_ADMIN_ROLE_BYTES32 = ethers.constants.HashZero;

    const roleOptions = ["AUDITOR_ROLE", "CONTRACTOR_ROLE", "DEFAULT_ADMIN_ROLE"];

    // Utility function to convert role to Bytes32
    const getRoleBytes32 = (role) => {
        return ethers.utils.formatBytes32String(role);
    };

    const isContractInitialized = () => {
        if (!contractRef.current) {
            toast.error('Contract is not initialized. Please connect your wallet.');
            return false;
        }
        return true;
    };

    useEffect(() => {
        const initContract = async () => {
            try {
                const contractInstance = await initializeContract();
                contractRef.current = contractInstance;
                if (!contractInstance) {
                    toast.error('Failed to initialize contract. Please connect your wallet.');
                    return;
                }
                setupEventListeners(contractInstance);
            } catch (error) {
                toast.error('Failed to initialize contract. Please connect your wallet.');
            }
        };

        const setupEventListeners = (contractInstance) => {
            const refreshRoles = (user) => {
                if (user.toLowerCase() === accountAddress.toLowerCase()) {
                    checkRolesForAccount();
                }
            };

            contractInstance.on('AuditorAdded', refreshRoles);
            contractInstance.on('AuditorRevoked', refreshRoles);
            contractInstance.on('ContractorRegistered', refreshRoles);
            contractInstance.on('ContractorDeregistered', refreshRoles);
        };

        initContract();

        // Cleanup event listeners when component unmounts
        return () => {
            if (contractRef.current) {
                contractRef.current.removeAllListeners();
            }
        };
    }, [accountAddress]);

    const handleRoleAction = async (action) => {
        if (!selectedRole || !accountAddress) {
            toast.error('Please select a role and enter an account address.');
            return;
        }

        if (!ethers.utils.isAddress(accountAddress)) {
            toast.error('Invalid account address.');
            return;
        }

        if (!isContractInitialized()) return;

        setLoading((prev) => ({ ...prev, [action]: true }));
        try {
            const roleBytes32 = getRoleBytes32(selectedRole);

            if (selectedRole === 'CONTRACTOR_ROLE' && action === 'assign') {
                const isRegistered = await contractRef.current.isRegisteredContractor(accountAddress);
                if (isRegistered) {
                    toast.error('Contractor is already registered.');
                    return; // Exit if the contractor is already registered
                }
            }

            const transaction = action === 'assign'
                ? selectedRole === 'AUDITOR_ROLE'
                    ? await contractRef.current.addAuditor(accountAddress)
                    : await contractRef.current.registerContractor(accountAddress)
                : selectedRole === 'AUDITOR_ROLE'
                    ? await contractRef.current.revokeAuditor(accountAddress)
                    : await contractRef.current.deregisterContractor(accountAddress);

            await transaction.wait(); // Wait for the transaction to confirm
            await checkRolesForAccount(); // Refresh roles for the account

            toast.success(`Role ${selectedRole} ${action === 'assign' ? 'assigned to' : 'revoked from'} ${accountAddress} successfully!`);
            setAccountAddress(''); // Clear the input
            setRolesForAccount([]); // Clear roles after action
        } catch (error) {
            toast.error(`Failed to ${action} role: ${error.message}`);
        } finally {
            setLoading((prev) => ({ ...prev, [action]: false }));
        }
    };

    const checkRolesForAccount = useCallback(async () => {
        if (!ethers.utils.isAddress(accountAddress)) {
            toast.error('Invalid account address.');
            return;
        }
    
        if (!isContractInitialized()) return;
    
        setLoading((prev) => ({ ...prev, checkRoles: true }));
        try {
            const roles = [];
            const roleMappings = [
                { name: "AUDITOR_ROLE", value: AUDITOR_ROLE_BYTES32 },
                { name: "CONTRACTOR_ROLE", value: CONTRACTOR_ROLE_BYTES32 },
                { name: "DEFAULT_ADMIN_ROLE", value: DEFAULT_ADMIN_ROLE_BYTES32 }
            ];
    
            for (const role of roleMappings) {
                const hasRole = await contractRef.current.hasRole(role.value, accountAddress);
                if (hasRole) {
                    roles.push(role.name);
                }
            }
            console.log(`Roles for account ${accountAddress}:`, roles); // Log the roles for debugging
            setRolesForAccount(roles);
        } catch (error) {
            toast.error('Failed to check roles for account.');
        } finally {
            setLoading((prev) => ({ ...prev, checkRoles: false }));
        }
    }, [accountAddress]);
    
    

    const checkAddressesWithRole = async () => {
        if (!selectedRole) {
            toast.error('Please select a role to check.');
            return;
        }
    
        if (!isContractInitialized()) return;
    
        setLoading((prev) => ({ ...prev, checkAddresses: true }));
        try {
            // Get the bytes32 representation of the selected role
            const roleBytes32 = ethers.utils.keccak256(ethers.utils.toUtf8Bytes(selectedRole));
            
            console.log(`Checking addresses with role ${selectedRole}, bytes32: ${roleBytes32}`);
    
            // Call the smart contract function to get the addresses with the specified role
            const addresses = await contractRef.current.getAddressesWithRole(roleBytes32);
    
            // Check if addresses were found and log the appropriate message
            if (addresses && addresses.length > 0) {
                console.log(`Addresses with role ${selectedRole}:`, addresses);
                toast.success(`Found ${addresses.length} addresses with the ${selectedRole} role.`);
            } else {
                console.log(`No addresses found with role ${selectedRole}`);
                toast.info(`No addresses found with the ${selectedRole} role.`);
            }
    
            // Update the state with the list of addresses
            setAddressesWithRole(addresses || []);
        } catch (error) {
            toast.error('Failed to check addresses with role.');
            console.error('Error checking addresses with role:', error);
        } finally {
            setLoading((prev) => ({ ...prev, checkAddresses: false }));
        }
    };

    // Function to transfer contract ownership
const transferOwnership = async (newOwnerAddress) => {
    if (!newOwnerAddress) {
        toast.error("Please enter a valid address for the new owner.");
        return;
    }

    try {
        setLoading((prev) => ({ ...prev, transferOwnership: true }));
        const tx = await contractRef.current.transferOwnership(newOwnerAddress);
        await tx.wait();
        toast.success(`Ownership successfully transferred to ${newOwnerAddress}`);
    } catch (error) {
        toast.error("Failed to transfer ownership.");
        console.error(error);
    } finally {
        setLoading((prev) => ({ ...prev, transferOwnership: false }));
    }
};

// Function to transfer admin role
const transferAdminRole = async (newAdminAddress) => {
    if (!newAdminAddress) {
        toast.error("Please enter a valid address for the new admin.");
        return;
    }

    try {
        setLoading((prev) => ({ ...prev, transferAdminRole: true }));
        const tx = await contractRef.current.transferAdminRole(newAdminAddress);
        await tx.wait();
        toast.success(`Admin role successfully transferred to ${newAdminAddress}`);
    } catch (error) {
        toast.error("Failed to transfer admin role.");
        console.error(error);
    } finally {
        setLoading((prev) => ({ ...prev, transferAdminRole: false }));
    }
};

    
    
return (
    <div className="role-assignment-container">
        <h2 className="title">Role Assignment</h2>

        {/* Role Assignment and Revocation */}
        <div className="role-action-section">
            <h3>Assign or Revoke Role</h3>
            <select
                className="role-select"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                disabled={loading.assign || loading.revoke}
            >
                <option value="">Select Role</option>
                {roleOptions.map((role) => (
                    <option key={role} value={role}>{role}</option>
                ))}
            </select>
            <input
                type="text"
                className="address-input"
                placeholder="Account Address"
                value={accountAddress}
                onChange={(e) => setAccountAddress(e.target.value)}
                disabled={loading.assign || loading.revoke}
            />
            <button className="action-button" onClick={() => handleRoleAction('assign')} disabled={loading.assign}>
                {loading.assign ? 'Assigning Role...' : 'Assign Role'}
            </button>
            <button className="action-button" onClick={() => handleRoleAction('revoke')} disabled={loading.revoke}>
                {loading.revoke ? 'Revoking Role...' : 'Revoke Role'}
            </button>
        </div>

        {/* Check Roles for an Account */}
        <div className="check-roles-section">
            <h3>Check Roles for Account</h3>
            <input
                type="text"
                className="address-input"
                placeholder="Account Address"
                value={accountAddress}
                onChange={(e) => setAccountAddress(e.target.value)}
                disabled={loading.checkRoles}
            />
            <button className="action-button" onClick={checkRolesForAccount} disabled={loading.checkRoles}>
                {loading.checkRoles ? 'Checking...' : 'Check Roles'}
            </button>
            {rolesForAccount.length > 0 && (
                <div>
                    <h4>Roles for {accountAddress}:</h4>
                    <ul>
                        {rolesForAccount.map((role) => (
                            <li key={role}>{role}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>

        {/* Check Addresses with a Specific Role */}
        <div className="check-addresses-section">
            <h3>Check Addresses with Role</h3>
            <select
                className="role-select"
                value={selectedRole}
                onChange={(e) => {
                    setSelectedRole(e.target.value);
                    setAddressesWithRole([]); // Clear previous addresses
                }}
                disabled={loading.checkAddresses}
            >
                <option value="">Select Role</option>
                {roleOptions.map((role) => (
                    <option key={role} value={role}>{role}</option>
                ))}
            </select>
            <button className="action-button" onClick={checkAddressesWithRole} disabled={loading.checkAddresses}>
                {loading.checkAddresses ? 'Checking...' : 'Check Addresses'}
            </button>
            {addressesWithRole.length > 0 && (
                <div>
                    <h4>Addresses with {selectedRole}:</h4>
                    <ul>
                        {addressesWithRole.map((address) => (
                            <li key={address}>{address}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>

        {/* Transfer Ownership */}
        <div className="transfer-section">
            <h3>Transfer Ownership</h3>
            <input
                type="text"
                className="address-input"
                placeholder="Enter new owner's address"
                value={newOwnerAddress}
                onChange={(e) => setNewOwnerAddress(e.target.value)}
                disabled={loading.transferOwnership}
            />
            <button className="action-button" onClick={() => transferOwnership(newOwnerAddress)} disabled={loading.transferOwnership}>
                {loading.transferOwnership ? 'Transferring Ownership...' : 'Transfer Ownership'}
            </button>
        </div>

        {/* Transfer Admin Role */}
        <div className="transfer-section">
            <h3>Transfer Admin Role</h3>
            <input
                type="text"
                className="address-input"
                placeholder="Enter new admin's address"
                value={newAdminAddress}
                onChange={(e) => setNewAdminAddress(e.target.value)}
                disabled={loading.transferAdminRole}
            />
            <button className="action-button" onClick={() => transferAdminRole(newAdminAddress)} disabled={loading.transferAdminRole}>
                {loading.transferAdminRole ? 'Transferring Admin Role...' : 'Transfer Admin Role'}
            </button>
        </div>
    </div>
);

}

export default RoleAssignment;
