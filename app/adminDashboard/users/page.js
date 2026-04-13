// app/admin/users/page.js
"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { db } from '../../../firebase/config';
import * as XLSX from 'xlsx'; // For Excel export

// Main component for the Users Report page
export default function UsersPage() {
  // --- State Management ---
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const tableRef = useRef(null); // Ref for the table element for Excel export

  // --- Real-time Data Fetching ---
  useEffect(() => {
    setLoading(true);
    const unsubscribe = db.collection('users').orderBy('name')
      .onSnapshot(snapshot => {
        const usersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setUsers(usersData);
        setLoading(false);
      }, err => {
        console.error("Error fetching users:", err);
        setError('Failed to load user data.');
        setLoading(false);
      });

    // Cleanup subscription on component unmount
    return () => unsubscribe();
  }, []);

  // --- Derived State for Filtering ---
  const filteredUsers = useMemo(() => {
    if (!searchQuery) return users;
    const q = searchQuery.toLowerCase();
    
    return users.filter(user => 
      user.name?.toLowerCase().includes(q) ||
      user.email?.toLowerCase().includes(q) ||
      user.role?.toLowerCase().includes(q)
    );
  }, [users, searchQuery]);

  // --- Event Handlers ---
  const handleExport = useCallback(() => {
    if (!tableRef.current || filteredUsers.length === 0) {
      return alert("There is no user data to export.");
    }
    
    const timestamp = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
    const fileName = `user_report_${timestamp}.xlsx`;
      
    const wb = XLSX.utils.table_to_book(tableRef.current, { sheet: 'Users' });
    XLSX.writeFile(wb, fileName);
  }, [filteredUsers]);

  // --- JSX Rendering ---
  return (
    <div className="container mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">👥 User Report</h1>

      <div className="bg-white p-4 rounded-lg shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input 
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, or role…"
            className="p-2 border border-gray-300 rounded-md w-full"
          />
          <button 
            onClick={handleExport}
            disabled={users.length === 0}
            className="font-bold py-2 px-4 rounded text-white bg-green-600 hover:bg-green-700 disabled:bg-gray-400 w-full md:w-auto md:justify-self-end"
          >
            📥 Export to Excel
          </button>
        </div>
      </div>
      
      {error && <p className="text-center text-red-600">{error}</p>}

      <div className="overflow-x-auto bg-white rounded-lg shadow-md">
        <table className="min-w-full divide-y divide-gray-200" ref={tableRef}>
          <thead className="bg-gray-100">
            <tr>
              {['Sl. No.', 'Name', 'Email', 'Role'].map(h => 
                <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">{h}</th>
              )}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan="4" className="text-center py-4">Loading users...</td></tr>
            ) : filteredUsers.length > 0 ? (
              filteredUsers.map((user, index) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{index + 1}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{user.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{user.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{user.role || 'N/A'}</td>
                </tr>
              ))
            ) : (
              <tr><td colSpan="4" className="text-center py-4 text-gray-500">No users found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}