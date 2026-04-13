// app/admin/notifications/page.js
"use client";

import { useState, useEffect } from 'react';
// CORRECTED: Using the standard path alias for consistency
import { db, functions } from '../../../firebase/config';

export default function NotificationsPage() {
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState(new Set());
  
  const [isSending, setIsSending] = useState(false);
  const [status, setStatus] = useState({ message: '', type: '' });

  // Fetch users who have FCM tokens
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const usersSnapshot = await db.collection('users').where('fcmTokens', '>', []).get();
        if (!usersSnapshot.empty) {
          const userList = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setUsers(userList);
        }
      } catch (error) {
        console.error("Error fetching users:", error);
        setStatus({ message: 'Failed to load users.', type: 'error' });
      } finally {
        setLoadingUsers(false);
      }
    };
    fetchUsers();
  }, []);
  
  const handleUserSelect = (userId) => {
    const newSelection = new Set(selectedUserIds);
    if (newSelection.has(userId)) {
      newSelection.delete(userId);
    } else {
      newSelection.add(userId);
    }
    setSelectedUserIds(newSelection);
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedUserIds(new Set(users.map(u => u.id)));
    } else {
      setSelectedUserIds(new Set());
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !body) return alert('Please provide a title and a message.');
    if (selectedUserIds.size === 0) return alert('Please select at least one user.');

    setIsSending(true);
    setStatus({ message: `Sending notification to ${selectedUserIds.size} user(s)...`, type: 'info' });

    try {
      const sendNotifications = functions.httpsCallable('sendNotifications');
      const result = await sendNotifications({ userIds: Array.from(selectedUserIds), title, body });
      setStatus({ message: result.data.message, type: 'success' });
    } catch (error) {
      console.error('Error calling sendNotifications function:', error);
      setStatus({ message: `Error: ${error.message}`, type: 'error' });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="container mx-auto">
      <h1 className="text-3xl font-bold mb-6">📢 Send Push Notification</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form Section */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div><label className="font-medium">Title</label><input type="text" value={title} onChange={e => setTitle(e.target.value)} required className="w-full p-2 border rounded mt-1"/></div>
            <div><label className="font-medium">Message</label><textarea value={body} onChange={e => setBody(e.target.value)} required rows="4" className="w-full p-2 border rounded mt-1"></textarea></div>
            <button type="submit" disabled={isSending} className="w-full bg-blue-500 text-white font-bold py-2 px-4 rounded hover:bg-blue-600 disabled:bg-gray-400">
              {isSending ? 'Sending...' : 'Send Notification'}
            </button>
            {status.message && (
              <div className={`p-3 rounded text-center ${
                status.type === 'success' ? 'bg-green-100 text-green-700' : 
                status.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
              }`}>
                {status.message}
              </div>
            )}
          </form>
        </div>

        {/* User List Section */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold border-b pb-2 mb-4">Select Users</h2>
          {loadingUsers ? <p>Loading users...</p> : (
            <>
              <div className="mb-3"><input type="checkbox" id="selectAll" onChange={handleSelectAll} checked={users.length > 0 && selectedUserIds.size === users.length} className="mr-2"/><label htmlFor="selectAll">Select All ({selectedUserIds.size}/{users.length})</label></div>
              <div className="max-h-80 overflow-y-auto border rounded-md">
                {users.map(user => (
                  <div key={user.id} className="p-2 border-b flex items-center">
                    <input type="checkbox" checked={selectedUserIds.has(user.id)} onChange={() => handleUserSelect(user.id)} className="mr-3"/>
                    <div>
                      <p className="font-semibold">{user.name || user.email}</p>
                      <p className="text-xs text-gray-500">{user.fcmTokens.length} device(s)</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}